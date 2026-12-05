import {FormattedTask, RawTask, FreeBusyParams, BusySlots, TimeSlot, TimeSlotMs} from "../../../shared/types";
import { Env } from "./index";
import {
	ignoreWeekends,
	minTimeBeforeDeadline,
	nowOffset,
	timeZone, workdayEndTimeH, workdayEndTimeM,
	workdayStartTimeH,
	workdayStartTimeM
} from "../../../shared/siteSettings";
import {FindRecurringTimeSlot} from "./recurringScheduler";

// Converts a Date String, Time String and Time offset into an ISO String
export function AddToISOString(dateString: string, timeString: string, toAdd: number): string {
	const normalisedTime = timeString.length === 5 ? `${timeString}:00` : timeString;
	const dateTime = new Date(`${dateString}T${normalisedTime}Z`);

	if (Number.isNaN(dateTime.getTime())) {
		throw new Error("Invalid date or time");
	}

	const updatedTime = new Date(dateTime.getTime() + (toAdd * 3_600_000));
	return updatedTime.toISOString();
}

// Sends the task back to OmniTask
export async function SendTaskBack(scheduledTask: FormattedTask, env: Env): Promise<void> {

	console.log(`[Scheduler Queue] Sending task back: "${scheduledTask.summary}"...`);

	const res = await env.FRONT_END_WORKER.fetch(
		"https://omni-task/api/tasks/apply-task",
		{
			method: "POST",
			headers: { "Content-Type": "application/json" },
			body: JSON.stringify(scheduledTask),
		}
	);

	if (!res.ok) {
		const errorText = await res.text();
		throw new Error(`API Failed: ${errorText}`);
	}
}

export async function SendRecurringTasksBack(scheduledTasks: FormattedTask[], env: Env): Promise<void> {
	console.log(`[Scheduler Queue] Sending tasks back: "${scheduledTasks[0].summary}"...`);

	const res = await env.FRONT_END_WORKER.fetch(
		"https://omni-task/api/tasks/apply-recurring-tasks",
		{
			method: "POST",
			headers: { "Content-Type": "application/json" },
			body: JSON.stringify(scheduledTasks),
		}
	);

	if (!res.ok) {
		const errorText = await res.text();
		throw new Error(`API Failed: ${errorText}`);
	}
}

// Gets a list of busy slots from the users calendar
export async function GetBusySlots(minTime: string, maxTime: string, userId: string, env: Env) : Promise<BusySlots> {
	const freeBusyParams: FreeBusyParams = {
		timeMinISO: minTime,
		timeMaxISO: maxTime,
		timeZone: timeZone,
		calendarIds: [ "primary" ],
		userId: userId,
	}

	const busyRes = await env.FRONT_END_WORKER.fetch(
		"https://omni-task/api/calendar/google-free-busy",
		{
			method: "POST",
			headers: { "Content-Type": "application/json" },
			body: JSON.stringify(freeBusyParams),
		}
	);

	if (!busyRes.ok) {
		const errorText = await busyRes.text();
		throw new Error(`API Failed: ${errorText}`);
	}

	const busyJson = await busyRes.json() as { success: boolean, busySlots: BusySlots };
	console.log(busyJson.busySlots);
	console.log(`Found '${busyJson.busySlots.slots.length}' busy slots`);
	return busyJson.busySlots;
}

export function OrganiseSlots(busySlots: BusySlots): Array<TimeSlotMs> {
	// Sort Busy Slots
	const sorted = busySlots.slots
		.map((slot): TimeSlotMs => ({
			startMs: new Date(slot.timeStartISO).getTime(),
			endMs: new Date(slot.timeEndISO).getTime(),
		}))
		.filter((b) =>
			!Number.isNaN(b.startMs) &&
			!Number.isNaN(b.endMs) &&
			b.endMs > b.startMs
		)
		.sort((a, b) => a.startMs - b.startMs || a.endMs - b.endMs);


	// Combine Overlapping Slots
	const merged: Array<TimeSlotMs> = [];
	for (const interval of sorted) {
		const last = merged[merged.length - 1];
		if (!last || interval.startMs > last.endMs) {
			merged.push({...interval});
		} else if (interval.endMs > last.endMs) {
			last.endMs = interval.endMs;
		}
	}

	return merged;
}

export function FindTimeSlot(
	startTime: string, endTime: string, duration: number, busySlots: BusySlots
): TimeSlot | null {

	console.log("[Scheduler Queue] Finding a slot...")

	// Convert time to MS
	const durationMs = duration * 3_600_000;
	const searchStartMs = new Date(startTime).getTime();
	const searchEndMs = new Date(endTime).getTime();

	// Validate times
	if (
		Number.isNaN(searchStartMs) ||
		Number.isNaN(searchEndMs) ||
		durationMs <= 0 ||
		searchEndMs <= searchStartMs
	) {
		return null;
	}


	const mergedSlots = OrganiseSlots(busySlots);
	let cursor = searchStartMs;
	const day = new Date(cursor);
	day.setHours(0, 0, 0, 0);

	while (cursor < searchEndMs) {
		// Get bounds of current work day
		const dayStart = new Date(
			day.getFullYear(), day.getMonth(), day.getDate(),
			workdayStartTimeH, workdayStartTimeM, 0, 0
		).getTime();

		const dayEnd = new Date(
			day.getFullYear(), day.getMonth(), day.getDate(),
			workdayEndTimeH, workdayEndTimeM, 0, 0
		).getTime();

		if (dayStart >= searchEndMs) break; // Passed end of window

		// Skip weekends
		const isWeekend = ignoreWeekends && (day.getDay() === 6 || day.getDay() === 0);

		if (!isWeekend) {
			let current = Math.max(cursor, dayStart);
			const windowEnd = Math.min(dayEnd, searchEndMs);

			if (current < windowEnd) {
				// Find a gap in the busy slots
				for (const slot of mergedSlots) {
					if (slot.endMs < current) continue;
					if (slot.startMs >= windowEnd) break;

					if (slot.startMs > current && slot.startMs - current >= durationMs) {
						return {
							timeStartISO: new Date(current).toISOString(),
							timeEndISO: new Date(current + durationMs).toISOString()
						};
					}

					current = Math.max(current, slot.endMs);
					if (current >= windowEnd) break;
				}

				// Check after busy windows
				if (current < windowEnd && windowEnd - current >= durationMs) {
					return {
						timeStartISO: new Date(current).toISOString(),
						timeEndISO: new Date(current + durationMs).toISOString()
					};
				}
			}
		}

		// Advance Day
		day.setDate(day.getDate() + 1);
		cursor = new Date(
			day.getFullYear(), day.getMonth(), day.getDate(),
			workdayStartTimeH, workdayStartTimeM, 0, 0
		).getTime();
	}

	// No Slot
	return null;
}

// Main Scheudling Function
export async function ScheduleTask(task: RawTask, env: Env) {

	console.log(`[Scheduler Queue] Scheduling task: "${task.name}"...`);
	const userId = task.userId ? task.userId : "";
	if (!userId){
		throw new Error("Missing UserID");
	}

	const minTime = new Date(new Date().getTime() + (nowOffset * 3_600_000)).toISOString(); 	// From Now
	const maxTime = AddToISOString(task.dueDate, task.dueTime, -minTimeBeforeDeadline); 		// Before Deadline

	const busySlots = await GetBusySlots(minTime, maxTime, userId, env);

	if (!task.isRecurring) {
		const timeSlot = FindTimeSlot(minTime, maxTime, task.durationHours, busySlots);

		if (!timeSlot) return; // Todo: Handle no slot being found

		const scheduledTask: FormattedTask = {
			summary: task.name,
			startISO: timeSlot?.timeStartISO ? timeSlot.timeStartISO : "",
			endISO: timeSlot?.timeEndISO ? timeSlot.timeEndISO : "",
			timeZone: timeZone,
			userId: task.userId,
			taskId: task.taskId,
		};

		await SendTaskBack(scheduledTask, env);
	} else {
		const recurringTimeSlots =
			FindRecurringTimeSlot(minTime, maxTime, task.durationHours, task.frequency, busySlots);

		if (!recurringTimeSlots) return;

		let recurringFormatted: FormattedTask[] = [];
		for (const slot of recurringTimeSlots) {
			const scheduledTask: FormattedTask = {
				summary: task.name,
				startISO: slot?.timeStartISO ? slot.timeStartISO : "",
				endISO: slot?.timeEndISO ? slot.timeEndISO : "",
				timeZone: timeZone,
				userId: task.userId,
				taskId: task.taskId,
			};

			recurringFormatted.push(scheduledTask);
		}

		await SendRecurringTasksBack(recurringFormatted, env);
	}

}

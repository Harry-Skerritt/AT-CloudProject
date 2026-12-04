import {FormattedTask, RawTask, FreeBusyParams, BusySlots, TimeSlot, TimeSlotMs} from "../../../shared/types";
import { Env } from "./index";
import {minTimeBeforeDeadline, nowOffset, timeZone} from "../../../shared/siteSettings";

// Helpers
// Converts Date String and Time String to an ISO String
export function ToISOString(
	dateString: string,
	timeString: string,
): string {
	const normalisedTime = timeString.length === 5 ? `${timeString}:00` : timeString;
	const dateTime = new Date(`${dateString}T${normalisedTime}Z`);

	if (Number.isNaN(dateTime.getTime())) {
		throw new Error("Invalid date or time");
	}

	return dateTime.toISOString();
}

// Converts a Date String, Time String and Time offset into an ISO String
export function AddToISOString(
	dateString: string,
	timeString: string,
	toAdd: number,
): string {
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
	return busyJson.busySlots;
}



export function FindTimeSlot(
	minTime: string, maxTime: string, duration: number, busySlots: BusySlots, env: Env
): TimeSlot | null {

	const searchStartMS = new Date(minTime).getTime();
	const searchEndMS = new Date(maxTime).getTime();
	const durationMS = duration * 3_600_000;

	// Check everything is valid
	if (
		Number.isNaN(searchStartMS) ||
		Number.isNaN(searchEndMS) ||
		Number.isNaN(durationMS) ||
		durationMS <= 0 ||
		searchEndMS <= searchStartMS
	) {
		return null;
	}

	// Sort Busy Slots
	const sorted = busySlots.slots
		.map((slot): TimeSlotMs => ({
			startMs: new Date(slot.timeStartISO).getTime(),
			endMs: new Date(slot.timeEndISO).getTime(),
		}))
		.filter((b) =>
			!Number.isNaN(b.startMs) &&
			Number.isNaN(b.endMs) &&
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

	// Find a slot

	return { timeStartISO: new Date().toISOString(), timeEndISO: new Date().toISOString() };
}

// Main Scheudling Function
export async function ScheduleTask(task: RawTask, env: Env) {

	console.log(`[Scheduler Queue] Scheduling task: "${task.name}"...`);
	const userId = task.userId ? task.userId : "";
	if (!userId){
		throw new Error("Missing UserID");
	}

	const minTime = new Date(new Date().getTime() + (nowOffset * 3_600_000)).toISOString();
	const maxTime = AddToISOString(task.dueDate, task.dueTime, -minTimeBeforeDeadline);

	const busySlots = await GetBusySlots(minTime, maxTime, userId, env);
	const timeSlot = FindTimeSlot(minTime, maxTime, task.durationHours, busySlots, env);

	console.log(busySlots);


	// Fake a scheduled task Todo: Implement the scheduler
	const scheduledTask: FormattedTask = {
		summary: task.name,
		startISO: ToISOString(task.dueDate, task.dueTime),
		endISO: AddToISOString(task.dueDate, task.dueTime, task.durationHours),
		timeZone: timeZone,
		userId: task.userId,
		taskId: task.taskId,
	};

	await SendTaskBack(scheduledTask, env);
}

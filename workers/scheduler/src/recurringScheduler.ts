import {BusySlots, TimeSlot} from "../../../shared/types";
import {FindTimeSlot} from "./scheduler";

// Recurring
export function FindDailyRecurring(
	startTime: string, endTime: string, duration: number, amt: number, busySlots: BusySlots
) : TimeSlot[] | null {
	// Check full bounds
	const searchStartMs = new Date(startTime).getTime();
	const searchEndMs = new Date(endTime).getTime();
	if (Number.isNaN(searchStartMs) || Number.isNaN(searchEndMs) || duration <= 0 || amt < 0) {
		return null;
	}

	// Build a working list of busy slots
	const workingBusy: BusySlots = {
		...busySlots,
		slots: [...busySlots.slots]
	}
	const slots: TimeSlot[] = [];
	const startDate = new Date(searchStartMs);

	for (let i = 0; i <= amt; i++) {
		// Get the current day bounds
		const targetDay = new Date(
			startDate.getFullYear(),
			startDate.getMonth(),
			startDate.getDate() + i
		);

		const dayStartMs = Math.max(
			new Date(targetDay.getFullYear(), targetDay.getMonth(), targetDay.getDate(), 0, 0, 0, 0).getTime(),
			searchStartMs
		);
		const dayEndMs = Math.min(
			new Date(targetDay.getFullYear(), targetDay.getMonth(), targetDay.getDate(), 23, 59, 59, 999).getTime(),
			searchEndMs
		);

		if (dayEndMs <= dayStartMs) continue;

		// Find a slot in that day
		const slot = FindTimeSlot(
			new Date(dayStartMs).toISOString(),
			new Date(dayEndMs).toISOString(),
			duration,
			workingBusy
		);

		// Add it to the lists
		if (slot) {
			slots.push(slot);
			workingBusy.slots.push(slot as BusySlots["slots"][number]);
		}
	}

	return slots.length > 0 ? slots : null;
}

export function FindWeeklyRecurring(
	startTime: string, endTime: string, duration: number, amt: number, busySlots: BusySlots
) : TimeSlot[] | null {
	// Check full bounds
	const searchStartMs = new Date(startTime).getTime();
	const searchEndMs = new Date(endTime).getTime();
	if (Number.isNaN(searchStartMs) || Number.isNaN(searchEndMs) || duration <= 0 || amt < 0) {
		return null;
	}

	// Build a working list of busy slots
	const workingBusy: BusySlots = {
		...busySlots,
		slots: [...busySlots.slots]
	}
	const slots: TimeSlot[] = [];
	const startDate = new Date(searchStartMs);

	for (let i = 0; i <= amt; i++) {
		// Get the current week bounds
		const windowStart = new Date(
			startDate.getFullYear(),
			startDate.getMonth(),
			startDate.getDate() + i * 7,
			0, 0, 0, 0
		);

		const windowEnd = new Date(
			startDate.getFullYear(),
			startDate.getMonth(),
			startDate.getDate() + (i + 1) * 7,
			0, 0, 0, 0
		);

		const windowStartMs = Math.max(windowStart.getTime(), searchStartMs);
		const windowEndMs = Math.min(windowEnd.getTime(), searchEndMs);

		if (windowEndMs <= windowStartMs) continue;

		// Find a slot in that day
		const slot = FindTimeSlot(
			new Date(windowStartMs).toISOString(),
			new Date(windowEndMs).toISOString(),
			duration,
			workingBusy
		);

		// Add it to the lists
		if (slot) {
			slots.push(slot);
			workingBusy.slots.push(slot as BusySlots["slots"][number]);
		}
	}

	return slots.length > 0 ? slots : null;
}


export function FindFortnightlyRecurring(
	startTime: string, endTime: string, duration: number, amt: number, busySlots: BusySlots
) : TimeSlot[] | null {
	// Check full bounds
	const searchStartMs = new Date(startTime).getTime();
	const searchEndMs = new Date(endTime).getTime();
	if (Number.isNaN(searchStartMs) || Number.isNaN(searchEndMs) || duration <= 0 || amt < 0) {
		return null;
	}

	// Build a working list of busy slots
	const workingBusy: BusySlots = {
		...busySlots,
		slots: [...busySlots.slots]
	}
	const slots: TimeSlot[] = [];
	const startDate = new Date(searchStartMs);

	for (let i = 0; i <= amt; i++) {
		// Get the current two-week bounds
		const windowStart = new Date(
			startDate.getFullYear(),
			startDate.getMonth(),
			startDate.getDate() + i * 14,
			0, 0, 0, 0
		);

		const windowEnd = new Date(
			startDate.getFullYear(),
			startDate.getMonth(),
			startDate.getDate() + (i + 1) * 14,
			0, 0, 0, 0
		);

		const windowStartMs = Math.max(windowStart.getTime(), searchStartMs);
		const windowEndMs = Math.min(windowEnd.getTime(), searchEndMs);

		if (windowEndMs <= windowStartMs) continue;

		// Find a slot in that day
		const slot = FindTimeSlot(
			new Date(windowStartMs).toISOString(),
			new Date(windowEndMs).toISOString(),
			duration,
			workingBusy
		);

		// Add it to the lists
		if (slot) {
			slots.push(slot);
			workingBusy.slots.push(slot as BusySlots["slots"][number]);
		}
	}

	return slots.length > 0 ? slots : null;
}

export function FindRecurringTimeSlot(
	startTime: string, endTime: string, duration: number, recurringFrequency: number, busySlots: BusySlots
): TimeSlot[] | null {

	const startDate = new Date(startTime);
	const endDate = new Date(endTime);
	if (Number.isNaN(startDate.getTime()) || Number.isNaN(endDate.getTime()) || duration <= 0) return null;

	const startUTC = Date.UTC(startDate.getFullYear(), startDate.getMonth(), startDate.getDate());
	const endUTC = Date.UTC(endDate.getFullYear(), endDate.getMonth(), endDate.getDate());

	const dayCount = Math.round((endUTC - startUTC) / 86_400_000);
	const weekCount = Math.trunc(dayCount / 7);
	const twoWeekCount = Math.trunc(dayCount / 14);

	// 0 = Daily | 1 = Weekly | 2 = Fortnightly
	switch (recurringFrequency) {
		case 0:
			return FindDailyRecurring(startTime, endTime, duration, dayCount, busySlots);
		case 1:
			return FindWeeklyRecurring(startTime, endTime, duration, weekCount, busySlots);
		case 2:
			return FindFortnightlyRecurring(startTime, endTime, duration, twoWeekCount, busySlots);
		default: return null;
	}
}

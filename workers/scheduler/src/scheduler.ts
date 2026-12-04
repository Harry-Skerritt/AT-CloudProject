import {FormattedTask, RawTask} from "../../../shared/types";
import { Env } from "./index";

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

// DEBUG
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

	const updatedTime = new Date(dateTime.getTime() + toAdd * 3_600_000);
	return updatedTime.toISOString();
}

export async function SendTaskBack(
	scheduledTask: FormattedTask,
	env: Env
): Promise<void> {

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

export async function ScheduleTask(task: RawTask, env: Env) {

	console.log(`[Scheduler Queue] Scheduling task: "${task.name}"...`);

	// Fake a scheduled task Todo: Implement the scheduler
	const scheduledTask: FormattedTask = {
		summary: task.name,
		startISO: ToISOString(task.dueDate, task.dueTime),
		endISO: AddToISOString(task.dueDate, task.dueTime, task.durationHours),
		timeZone: "Europe/London",
		userId: task.userId,
		taskId: task.taskId,
	};

	await SendTaskBack(scheduledTask, env);
}

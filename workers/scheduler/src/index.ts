import {FormattedTask, RawTask} from "../../../src/shared/types";

export interface Env {
	TASK_QUEUE: Queue<any>;
	FRONT_END_WORKER: Fetcher;
}

function ToISOString(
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
function AddToISOString(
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

export default {
	async fetch(request: Request, env: Env, ctx: ExecutionContext): Promise<Response> {
		// Reject anything BUT POST requests
		if (request.method !== "POST") {
			return new Response(
				JSON.stringify({ error: "Method Not Allowed" }),
				{ status: 405, headers: { "Content-Type": "application/json" }}
			);
		}

		try {
			const body = await request.json() as RawTask;

			// Enque Data
			await env.TASK_QUEUE.send(body);

			// Send 'Enqueued' Response
			return new Response(
				JSON.stringify({
					success: true,
					receivedTask: body.name,
					status: "enqueued",
					timestamp: new Date().toISOString()
				}),
				{
					status: 200,
					headers: { "Content-Type": "application/json" },
				}
			);
		} catch (err: any) {
			return new Response(JSON.stringify({ error: err.message }), { status: 500 });
		}
	},

	// Handle Queue
	async queue(batch: MessageBatch<any>, env: Env, ctx: ExecutionContext): Promise<void> {
		console.log(`Count: ${batch.messages.length}`);
		for (const message of batch.messages)
		{
			try {
				const task = message.body as RawTask;
				console.log(`[Scheduler Queue] Processing task: "${task.name}"...`);

				// Fake a scheduled task Todo: Implement the scheduler
				const scheduledTask: FormattedTask = {
					summary: task.name,
					startISO: ToISOString(task.dueDate, task.dueTime),
					endISO: AddToISOString(task.dueDate, task.dueTime, task.durationHours),
					timeZone: "Europe/London",
					userId: task.userId,
					taskId: task.taskId,
				};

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


				console.log(`[Scheduler Queue] Finished processing: "${task.name}"`);
				message.ack();
			} catch (err) {
				console.error("Failed to process queued task:", err);
				message.retry();
			}
		}
	}
} satisfies ExportedHandler<Env>;

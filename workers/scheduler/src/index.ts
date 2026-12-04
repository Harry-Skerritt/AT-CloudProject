import { RawTask } from "../../../shared/types";
import {ScheduleTask} from "./scheduler";

export interface Env {
	TASK_QUEUE: Queue<any>;
	FRONT_END_WORKER: Fetcher;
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

				await ScheduleTask(task, env);

				console.log(`[Scheduler Queue] Finished processing: "${task.name}"`);
				message.ack();
			} catch (err) {
				console.error("Failed to process queued task:", err);
				message.retry();
			}
		}
	}
} satisfies ExportedHandler<Env>;

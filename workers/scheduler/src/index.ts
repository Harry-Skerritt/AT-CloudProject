export interface Env {
	TASK_QUEUE: Queue<any>;
	FRONT_END_WORKER: Fetcher;
	INTERNAL_API_SECRET: string;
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
			const body = await request.json() as {
				name: string;
				priority: number;
				dueDate: string;
				dueTime: string;
				durationHours: number;
				isRecurring: boolean;
				frequency: number;
			};

			console.log("Worker received data: ", body);

			// Enque Data
			await env.TASK_QUEUE.send(body);

			// Send Response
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
				const task = message.body;
				console.log(`[Scheduler Queue] Processing task: "${task.name}"...`);

				// Debug Timeout Todo: Make this the scheduler

				const response = await env.FRONT_END_WORKER.fetch("https://omni-task/api/test",{
					headers: {
						Authorization: `Bearer ${env.INTERNAL_API_SECRET}`,
					}
				});

				const reply = await response.json() as { message?: string, error?: string };
				console.log("Response from front end: '", reply.message ? reply.message : reply.error, "'");

				await new Promise((resolve) => setTimeout(resolve, 2000));
				console.log(`[Scheduler Queue] Finished processing: "${task.name}"`);

				message.ack();
			} catch (err) {
				console.error("Failed to process queued task:", err);
				message.retry();
			}
		}
	}
} satisfies ExportedHandler<Env>;

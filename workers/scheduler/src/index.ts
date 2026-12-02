export interface Env {
	TASK_QUEUE: Queue<any>;
	FRONT_END_WORKER: Fetcher;
	INTERNAL_API_SECRET: string;
}

interface ReceivedBody {
	name: string;
	priority: number;
	dueDate: string;
	dueTime: string;
	durationHours: number;
	isRecurring: boolean;
	frequency: number;
	userId: string;
};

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

async function AddToCalendar(
	task: ReceivedBody,
	env: Env
) : Promise<void> {
	const formData = new FormData();
	formData.append("summary", task.name);
	formData.append("startIso", ToISOString(task.dueDate, task.dueTime));
	formData.append("endIso", AddToISOString(task.dueDate, task.dueTime, task.durationHours));
	// Duration?
	formData.append("userId", task.userId);

	const response = await env.FRONT_END_WORKER.fetch(
		"https://omni-task/api/calendar/google-add-event",
		{
			method: "POST",
			headers: {
				"Authorization": `Bearer ${env.INTERNAL_API_SECRET}`,
			},
			body: formData,
		});

	const rawBody = await response.text();
	let parsed: { error?: string; message?: string } | null = null;

	try {
		parsed = JSON.parse(rawBody) as { error?: string; message?: string };
	} catch {
		console.error("Recieved a plain text response")
	}

	if (!response.ok) {
		console.error(
			`Error Adding event to calendar (${response.status}): ${parsed?.error ?? rawBody} | ${parsed?.message ?? ""}`
		);
		return;
	}

	console.log("Calendar event response:", parsed?.message ?? rawBody);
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
			const body = await request.json() as ReceivedBody;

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
				const task = message.body as ReceivedBody;
				console.log(`[Scheduler Queue] Processing task: "${task.name}"...`);

				// Add To Calendar - Todo: Make this go through the scheduler first
				await AddToCalendar(task, env);

				console.log(`[Scheduler Queue] Finished processing: "${task.name}"`);

				message.ack();
			} catch (err) {
				console.error("Failed to process queued task:", err);
				message.retry();
			}
		}
	}
} satisfies ExportedHandler<Env>;

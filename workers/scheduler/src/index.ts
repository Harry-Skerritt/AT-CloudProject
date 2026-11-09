export default {
	async fetch(request: Request, env: Env, ctx: ExecutionContext): Promise<Response> {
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

			return new Response(
				JSON.stringify({
					success: true,
					receivedTask: body.name,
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
} satisfies ExportedHandler<Env>;

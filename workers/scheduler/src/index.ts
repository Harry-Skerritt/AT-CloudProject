export default {
	async fetch(request: Request, env: Env, ctx: ExecutionContext): Promise<Response> {
		return new Response(
			JSON.stringify({
				success: true,
				message: "Hello from the scheduler!"
			}),
			{
				status: 200,
				headers: { "Content-Type": "application/json" },
			}
		);
	},
} satisfies ExportedHandler<Env>;

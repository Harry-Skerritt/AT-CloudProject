import {
	env,
	createExecutionContext,
	waitOnExecutionContext,
	SELF,
} from "cloudflare:test";
import { describe, it, expect } from "vitest";
import worker from "../src/index";

// For now, you'll need to do something like this to get a correctly-typed
// `Request` to pass to `worker.fetch()`.
const IncomingRequest = Request<unknown, IncomingRequestCfProperties>;

describe("Hello World worker", () => {
	it("responds with success JSON (unit style)", async () => {
		const request = new IncomingRequest("http://example.com");
		const ctx = createExecutionContext();
		const response = await worker.fetch(request, env, ctx);
		await waitOnExecutionContext(ctx);

		const data = await response.json() as { success: boolean; message: string };

		expect(response.status).toBe(200);
		expect(data.success).toBe(true);
		expect(data.message).toBe("Hello from the scheduler!");
	});

	it("responds with success JSON (integration style)", async () => {
		const response = await SELF.fetch("https://example.com");
		const data = await response.json() as { success: boolean; message: string };

		expect(response.status).toBe(200);
		expect(data.success).toBe(true);
		expect(data.message).toBe("Hello from the scheduler!");
	});
});

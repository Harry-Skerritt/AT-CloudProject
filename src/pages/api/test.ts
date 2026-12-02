import type { APIRoute } from "astro";

export const GET: APIRoute = async ({ request }) => {
    const authHeader = request.headers.get("Authorization");
    const workerSecret = import.meta.env.INTERNAL_API_SECRET;
    const isWorkerCall = Boolean(workerSecret) && authHeader === `Bearer ${workerSecret}`;

    if (isWorkerCall) {
        return new Response(JSON.stringify({message: "Hello, World!"}), {
            status: 200,
            headers: { "Content-Type": "application/json" },
        });
    } else {
        return new Response(JSON.stringify({ message:"Unauthorized"}), {
            status: 401,
            headers: { "Content-Type": "application/json" },
        });
    }

}
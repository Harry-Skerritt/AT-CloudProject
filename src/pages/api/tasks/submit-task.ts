import type { APIRoute } from "astro";
import { CreateSupabaseServerClient } from "../../../lib/supabase.ts";
import { env } from "cloudflare:workers";
import type {RawTask} from "../../../../shared/types.ts";

export const POST: APIRoute = async ({ request, cookies }) => {
    try {
        // Check user is logged in
        const supabase = CreateSupabaseServerClient(request, cookies);
        const { data: userData, error:userError } = await supabase.auth.getUser();
        const user = userData?.user;

        if (!user) {
            return new Response(JSON.stringify({ error: "Unauthorised" }), { status: 401 });
        }

        const body = await request.json() as Partial<RawTask>;

        // Add data to database
        const { data: createdTask, error: insertError } = await supabase
            .from('todos')
            .insert([
                {
                    user_id: user.id,
                    is_completed: false,
                    name: body.name,
                    priority: body.priority,
                    due_date: body.dueDate,
                    due_time: `${body.dueTime}:00`,
                    duration_hours: body.durationHours,
                    is_recurring: body.isRecurring,
                    frequency: body.frequency,
                }
            ])
            .select("id")
            .single();

        if (insertError || !createdTask) {
            throw new Error(insertError.message);
        }

        body.taskId = createdTask.id;
        body.userId = user.id;

        let workerResult = null;
        const schedulerWorker = env.SCHEDULER_WORKER as Fetcher;

        // Todo: Finish this.
        if (schedulerWorker) {
            const workerResponse = await schedulerWorker.fetch(
                new Request('https://internal-worker/run', {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify(body),
                })
            );
            workerResult = await workerResponse.json();
        }

        // Return success
        return new Response(JSON.stringify({ success: true, workerResult: workerResult }), { status: 200 });
    } catch (error: any) {
        return new Response(JSON.stringify({ error: error.message }), { status: 500 });
    }
}
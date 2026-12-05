import type { APIRoute } from "astro";
import type {FormattedTask} from "../../../../shared/types.ts";
import {createClient} from "@supabase/supabase-js";
import {ApplyRecurringScheduledTasks} from "../../../lib/apply-recurring-tasks.ts";

export const POST: APIRoute = async ({ request }) => {
    try {
        const body = (await request.json()) as FormattedTask[];

        if (!body) {
            return new Response(
                JSON.stringify({ error: "Missing list of tasks to schedule" }),
                { status: 400, headers: { "content-type": "application/json" } }
            );
        }

        // Connect to Supabase
        const supabaseUrl = import.meta.env.SUPABASE_URL;
        const supabaseSecret = import.meta.env.SUPABASE_SECRET_KEY;
        if (!supabaseUrl || !supabaseSecret) {
            return new Response(
                JSON.stringify({ error: "Missing SUPABASE_URL or SUPABASE_SECRET_KEY" }),
                { status: 500, headers: { "content-type": "application/json" } }
            );
        }

        const supabase = createClient(supabaseUrl, supabaseSecret);

        const tasks: FormattedTask[] = body as FormattedTask[];
        const scheduled_successfully = await ApplyRecurringScheduledTasks(supabase, tasks, null);

        return new Response(JSON.stringify({ success: true }), {
            status: 200,
            headers: { "content-type": "application/json" },
        });
    } catch (error: any) {
        console.error("/api/tasks/apply-recurring-tasks error:", error);
        return new Response(
            JSON.stringify({ error: error?.message ?? "Failed to schedule tasks" }),
            {
                status: 500,
                headers: { "Content-Type": "application/json" },
            }
        );
    }
}
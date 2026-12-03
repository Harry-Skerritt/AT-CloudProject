import type { APIRoute } from "astro";
import { CreateSupabaseServerClient } from "../../../lib/supabase.ts";
import type {FormattedTask, RawTask} from "../../../shared/types.ts";
import {ApplyScheduledTask} from "../../../lib/apply-task.ts";
import {createClient} from "@supabase/supabase-js";

export const POST: APIRoute = async ({ request, cookies, url }) => {
    try {
        const body = (await request.json()) as Partial<FormattedTask>;

        if (!body.userId || !body.taskId || !body.startISO || !body.endISO || !body.timeZone || !body.summary) {
            return new Response(
                JSON.stringify({ error: "Missing required scheduled task fields" }),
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

        const task: FormattedTask = body as FormattedTask;
        await ApplyScheduledTask(supabase, task, null);

        return new Response(JSON.stringify({ success: true }), {
            status: 200,
            headers: { "content-type": "application/json" },
        });
    } catch (error: any) {
        console.error("/api/tasks/apply-task error:", error);
        return new Response(
            JSON.stringify({ error: error?.message ?? "Failed to schedule task" }),
            {
                status: 500,
                headers: { "Content-Type": "application/json" },
            }
        );
    }
}
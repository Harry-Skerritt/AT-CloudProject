import type { APIRoute } from "astro";
import { CreateSupabaseServerClient } from "../../../lib/supabase.ts";
import {CompleteOnGoogleCalendar} from "../../../lib/google-complete-event.ts";

export const PATCH: APIRoute = async ({ request, cookies }) => {
    try {
        // Check user is logged in
        const supabase = CreateSupabaseServerClient(request, cookies);
        const { data: userData, error:userError } = await supabase.auth.getUser();
        const user = userData?.user;

        if (!user || userError) {
            return new Response(JSON.stringify({ error: "Unauthorised" }), { status: 401 });
        }

        // Get data from body
        const body = await request.json() as { taskID?: string; completed?: boolean };
        if (!body.taskID || typeof body.completed !== "boolean") {
            return new Response(
                JSON.stringify({ success: false, error: "Missing taskID or completed value" }),
                { status: 400 }
            );
        }

        // Update DB
        const { error: updateError } = await supabase
            .from("todos")
            .update({ is_completed: body.completed })
            .eq("id", body.taskID)
            .eq("user_id", user.id);

        if (updateError) {
            return new Response(
                JSON.stringify({ success: false, error: updateError.message }),
                { status: 500 }
            );
        }

        // Get EventID from DB
        const { data: event, error: fetchError } = await supabase
            .from("todos")
            .select("google_cal_id, name")
            .eq('id', body.taskID)
            .eq("user_id", user.id)
            .maybeSingle();

        if (fetchError) {
            return new Response(JSON.stringify({ success: false, error: fetchError }), {
                status: 500,
                headers: { "content-type": "application/json"
                }
            });
        }


        // Update on Google Calendar
        try {
            await CompleteOnGoogleCalendar(supabase, event?.google_cal_id, event?.name, user.id, cookies);
        } catch (error: any) {
            throw new Error("Failed to complete task on Google");
        }

        return new Response(JSON.stringify({ success: true, completed: body.completed }), { status: 200 });
    } catch (error: any) {
        return new Response(
            JSON.stringify({ success: false, error: error?.message ?? "Server error" }),
            { status: 500 }
        );
    }
}
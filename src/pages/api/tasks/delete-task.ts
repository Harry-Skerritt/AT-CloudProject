import type { APIRoute } from "astro";
import { CreateSupabaseServerClient } from "../../../lib/supabase.ts";
import {DeleteFromGoogleCalendar} from "../../../lib/google-delete-event.ts";

export const DELETE: APIRoute = async ({ request, cookies, url }) => {
    try {
        // Check user is logged in
        const supabase = CreateSupabaseServerClient(request, cookies);
        const { data: userData, error:userError } = await supabase.auth.getUser();
        const user = userData?.user;

        if (!user || userError) {
            return new Response(JSON.stringify({ error: "Unauthorised" }), { status: 401 });
        }

        // Check task id is present
        const taskID = url.searchParams.get("taskID");
        if (!taskID) {
            return new Response(JSON.stringify({ success: false, error: "Missing taskID" }), { status: 400 });
        }

        // Get Google Event ID
        const { data: event, error: fetchError } = await supabase
            .from("todos")
            .select("google_cal_id")
            .eq('id', taskID)
            .eq("user_id", user.id)
            .maybeSingle();

        if (fetchError) {
            return new Response(JSON.stringify({ success: false, error: fetchError }), {
                status: 500,
                headers: { "content-type": "application/json"
                }
            });
        }

        // Delete from google calendar
        if (event?.google_cal_id)
        {
            try {
                await DeleteFromGoogleCalendar(supabase, event.google_cal_id, user.id, cookies);
            } catch (error: any)
            {
                throw new Error("Failed to delete task from Google");
            }
        }


        // Delete from db
        const { error: deleteError } = await supabase
            .from('todos')
            .delete()
            .eq('id', taskID)
            .eq('user_id', user.id);

        if (deleteError) {
            return new Response(JSON.stringify({ success: false, error: deleteError.message }), { status: 401 });
        }

        return new Response(JSON.stringify({ success: true }),  { status: 200 });

    } catch (error: any) {
        return new Response(JSON.stringify({ success: false, error: error.message }), { status: 500 });
    }
}
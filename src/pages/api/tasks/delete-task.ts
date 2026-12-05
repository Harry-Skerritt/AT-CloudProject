import type { APIRoute } from "astro";
import { CreateSupabaseServerClient } from "../../../lib/supabase.ts";
import {DeleteFromGoogleCalendar} from "../../../lib/google-delete-event.ts";

function NormaliseEventIds(rawCalIds: unknown): string[] {
    if (Array.isArray(rawCalIds)) {
        return rawCalIds.filter(
            (id): id is string => typeof id === "string" && id.trim() !== ""
        );
    }

    if (typeof rawCalIds === "string" && rawCalIds.trim() !== "") {
        try {
            const parsed: unknown = JSON.parse(rawCalIds);
            if (Array.isArray(parsed)) {
                return parsed.filter(
                    (id): id is string => typeof id === "string" && id.trim() !== ""
                );
            }
            return typeof parsed === "string" && parsed.trim() !== ""
                ? [parsed]
                : [rawCalIds];
        } catch {
            return [rawCalIds];
        }
    }

    return [];
}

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
        const calIds = NormaliseEventIds(event?.google_cal_id);

        for (const calId of calIds) {
            try {
                await DeleteFromGoogleCalendar(supabase, calId, user.id, cookies);
            } catch (error: any) {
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
import type {CreateSupabaseServerClient} from "./supabase.ts";
import type {FormattedTask, GoogleCalendarResponse} from "../../shared/types.ts";
import {AddToGoogleCalendar} from "./google-add-event.ts";
import type {AstroCookies} from "astro";

type ServerSupabaseClient = ReturnType<typeof CreateSupabaseServerClient>;

export async function ApplyScheduledTask(
    supabase: ServerSupabaseClient,
    task: FormattedTask,
    cookies: AstroCookies | null
): Promise<boolean> {
    if (!task.userId || !task.taskId) {
        throw new Error("Missing UserID or TaskID");
    }

    // Add to google calendar
    let success: boolean;
    let eventID: string | null | undefined;
    try {
        const googleCalRes = await AddToGoogleCalendar(supabase, task, cookies);
        success = googleCalRes.success;
        eventID = googleCalRes.eventID;
    } catch (err: any) {
        console.error("Failed to submit task: ", err.message)
        success = false;
    }

    // Submit to supabase
    const { error: updateError } = await supabase
        .from("todos")
        .update({
            successfully_scheduled: success,
            ...(eventID ? { google_cal_id : eventID} : {}),
        })
        .eq("id", task.taskId)
        .eq("user_id", task.userId);

    if (updateError) {
        throw new Error(updateError.message);
    }

    return success;
}
import type {CreateSupabaseServerClient} from "./supabase.ts";
import type {FormattedTask} from "../../shared/types.ts";
import type {AstroCookies} from "astro";
import {AddToGoogleCalendar} from "./google-add-event.ts";

type ServerSupabaseClient = ReturnType<typeof CreateSupabaseServerClient>;

export async function ApplyRecurringScheduledTasks(
    supabase: ServerSupabaseClient,
    tasks: FormattedTask[],
    cookies: AstroCookies | null
): Promise<boolean> {
    let eventIDs: string[] = [];
    let globalSuccess: boolean[] = [];

    for (const task of tasks) {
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

        if (eventID && success) {
            eventIDs.push(eventID)
        }

        globalSuccess.push(success);
    }

    // Submit to supabase
    const eventList = JSON.stringify(eventIDs);
    const success = eventIDs.length > 0;

    const { error: updateError } = await supabase
        .from("todos")
        .update({
            successfully_scheduled: success,
            ...(eventList ? { google_cal_id : eventList} : {}),
        })
        .eq("id", tasks[0].taskId)
        .eq("user_id", tasks[0].userId);

    if (updateError) {
        throw new Error(updateError.message);
    }

    return success;
}
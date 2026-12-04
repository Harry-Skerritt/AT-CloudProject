import type {CreateSupabaseServerClient} from "./supabase.ts";
import type {FormattedTask, GoogleCalendarResponse} from "../../shared/types.ts";
import {getValidGoogleAccessToken} from "./google-tokens.ts";
import {siteUrl} from "../../shared/siteSettings.ts";
import type {AstroCookies} from "astro";
type ServerSupabaseClient = ReturnType<typeof CreateSupabaseServerClient>;


export async function AddToGoogleCalendar(
    supabase: ServerSupabaseClient,
    task: FormattedTask,
    cookies: AstroCookies | null
) : Promise<GoogleCalendarResponse> {

    if (!task.userId || !task.taskId) {
        throw new Error("Missing UserID or TaskID");
    }

    // Get Google Tokens
    let accessToken;
    try {
        accessToken = await getValidGoogleAccessToken(supabase, cookies, task.userId);
    } catch (error: any) {
        console.error(error.message);
        throw new Error(`Failed to get Google credentials: ${error.message}`);
    }

    // Build Payload
    const payload = {
        summary: task.summary,
        start: {
            dateTime: task.startISO,
            timeZone: task.timeZone,
        },
        end: {
            dateTime: task.endISO,
            timeZone: task.timeZone,
        },
        source: {
            title: "OmniTask",
            url: siteUrl
        },
        colorId: "10",
        extendedProperties: {
            private: {
                createdByApp: "true",
            },
        },
    };

    // Make request
    const endpoint = "https://www.googleapis.com/calendar/v3/calendars/primary/events";
    const res = await fetch(endpoint, {
        method: "POST",
        headers: {
            "Authorization": `Bearer ${accessToken}`,
            "Content-Type": "application/json",
        },
        body: JSON.stringify(payload),
    });

    if (!res.ok) {
        const error = await res.text();
        throw new Error(`Google API Error: ${error}`);
    }

    const bodyJson = await res.json() as { id?: string };
    const eventID = bodyJson.id;

    return { success: true, eventID };
}
import type {CreateSupabaseServerClient} from "./supabase.ts";
import type {AstroCookies} from "astro";
import {getValidGoogleAccessToken} from "./google-tokens.ts";
type ServerSupabaseClient = ReturnType<typeof CreateSupabaseServerClient>;

export async function DeleteFromGoogleCalendar(
    supabase: ServerSupabaseClient,
    eventId: string,
    userId: string,
    cookies: AstroCookies | null
): Promise<boolean> {
    if (!eventId || !userId) {
        throw new Error("Missing eventId or userId");
    }

    // Get Google Tokens
    let accessToken;
    try {
        accessToken = await getValidGoogleAccessToken(supabase, cookies, userId);
    } catch (error: any) {
        console.error(error.message);
        throw new Error(`Failed to get Google credentials: ${error.message}`);
    }

    // Make Request
    const endpoint = `https://www.googleapis.com/calendar/v3/calendars/primary/events/${encodeURIComponent(eventId)}`;
    const res = await fetch(endpoint, {
        method: "DELETE",
        headers: {
            "Authorization": `Bearer ${accessToken}`,
        }
    });

    if (!res.ok) {
        const error = await res.text();
        throw new Error(`Google API Error: ${error}`);
    }

    return true;
}
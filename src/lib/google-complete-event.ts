import type {CreateSupabaseServerClient} from "./supabase.ts";
import type {AstroCookies} from "astro";
import {getValidGoogleAccessToken} from "./google-tokens.ts";
type ServerSupabaseClient = ReturnType<typeof CreateSupabaseServerClient>;

export async function CompleteOnGoogleCalendar(
    supabase: ServerSupabaseClient,
    eventId: string,
    currentName: string,
    userId: string,
    cookies: AstroCookies | null
): Promise<boolean> {
    if (!eventId || !userId) {
        console.error("Missing eventId or userId");
        throw new Error("Missing eventId or userId");
    }

    // Update Summary
    const newSummary = currentName.startsWith("✅ ")
        ? currentName
        : `✅ ${currentName}`;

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
        method: "PATCH",
        headers: {
            "Authorization": `Bearer ${accessToken}`,
            "Content-Type": "application/json",
        },
        body: JSON.stringify({
            summary: newSummary,
            colorId: 8,
            extendedProperties: {
                private: {
                    complete: "true",
                },
            },
        }),
    });

    if (!res.ok) {
        const error = await res.text();
        console.error(`Google API Error: ${error}`)
        throw new Error(`Google API Error: ${error}`);
    }

    return true;
}
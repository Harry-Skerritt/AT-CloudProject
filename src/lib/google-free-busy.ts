import type {CreateSupabaseServerClient} from "./supabase.ts";
import type {AstroCookies} from "astro";
import {getValidGoogleAccessToken} from "./google-tokens.ts";
import type {BusySlots, FreeBusyParams, TimeSlot} from "../../shared/types.ts";
type ServerSupabaseClient = ReturnType<typeof CreateSupabaseServerClient>;

export async function GetBusySlotsFromGoogle(
    supabase: ServerSupabaseClient,
    params: FreeBusyParams,
    cookies: AstroCookies | null
): Promise<BusySlots> {
    if (!params.userId) {
        throw new Error("Missing userId");
    }

    // Get Google Tokens
    let accessToken;
    try {
        accessToken = await getValidGoogleAccessToken(supabase, cookies, params.userId);
    } catch (error: any) {
        console.error(error.message);
        throw new Error(`Failed to get Google credentials: ${error.message}`);
    }

    // Make Request
    const payload = {
        timeMin: new Date(params.timeMinISO),
        timeMax: new Date(params.timeMaxISO),
        timeZone: params.timeZone,
        items: params.calendarIds.map((id) => ({ id })),
    };

    const endpoint = `https://www.googleapis.com/calendar/v3/freeBusy`;
    const res = await fetch(endpoint, {
        method: "POST",
        headers: {
            "Authorization": `Bearer ${accessToken}`,
            "Content-Type": "application/json"
        },
        body: JSON.stringify(payload)
    });

    if (!res.ok) {
        const error = await res.text();
        throw new Error(`Google API Error: ${error}`);
    }

    const raw = (await res.json()) as {
        calendars?: Record<string, { busy?: Array<{ start?: string; end?: string }> }>;
    };

    return {
        slots: Object.values(raw?.calendars ?? {}).flatMap((cal: any) =>
            (cal?.busy ?? [])
                .filter((b: any) => b?.start && b?.end)
                .map((b: any): TimeSlot => ({
                    timeStartISO: b.start,
                    timeEndISO: b.end,
                }))
        ),
    };
}
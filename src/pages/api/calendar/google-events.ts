import type { APIRoute } from "astro";
import type { GoogleCalendarEventRaw, CalendarEventItem } from "../../../../shared/google-types.ts";
import { CreateSupabaseServerClient } from "../../../lib/supabase";
import { getValidGoogleAccessToken } from "../../../lib/google-tokens.ts";


// Get the first day of current month as Date objet
function getFirstDayOfMonth(date: Date = new Date()): Date {
    return new Date(date.getFullYear(), date.getMonth(), 1);
}

export const GET: APIRoute = async ({ request, cookies, url }) => {
    // Connect the superbase and retrieve user
    const supabase = CreateSupabaseServerClient(request, cookies);
    const { data: userData } = await supabase.auth.getUser();
    const user = userData?.user;

    if (!user) {
        return new Response(JSON.stringify({ error: "Unauthorized" }), { status: 401 });
    }

    const fromParam = url.searchParams.get("from");
    const toParam = url.searchParams.get("to");

    // Get data from google calendar
    const maxResults: number = 100;
    let accessToken;

    try {
        accessToken = await getValidGoogleAccessToken(supabase, cookies, user.id);
    } catch (error) {
        console.error(error);
        return new Response(JSON.stringify({ error: "An Error Occurred" }), { status: 400 });
    }

    const searchParms = new URLSearchParams({
        timeMin: getFirstDayOfMonth().toISOString(),
        singleEvents: "true",
        orderBy: "startTime",
        maxResults: String(maxResults)
    });

    const res = await fetch(
        `https://www.googleapis.com/calendar/v3/calendars/primary/events?${searchParms}`,
        {
            headers: {
                Authorization: `Bearer ${accessToken}`
            },
        }
    );

    const resJson: any = await res.json();

    if (!res.ok) {
        return new Response(JSON.stringify(`Error getting Google Calendar events: ${resJson.error}`), { status: 502 });
    }

    // Get returned items
    const items: GoogleCalendarEventRaw[] = resJson?.items ?? [];

    const events: CalendarEventItem[] = items.map((ev, index) => {
        const isAllDay = Boolean(ev.start?.date && !ev.start?.dateTime);
        const createdByApp = ev.extendedProperties?.private?.createdByApp === "true";
        const completed = ev.extendedProperties?.private?.completed === "true";
        return {
            id: ev.id ?? `event-${index}`,
            summary: ev.summary || "(No title)",
            startIso: ev.start?.dateTime ?? ev.start?.date ?? "",
            endIso: ev.end?.dateTime ?? ev.end?.date ?? "",
            isAllDay,
            htmlLink: ev.htmlLink,
            createdByApp,
            completed
        };
    });

    // Filter Events into correct order
    const fromMs = fromParam ? Date.parse(fromParam) : Number.NEGATIVE_INFINITY;
    const toMs = toParam ? Date.parse(toParam) : Number.POSITIVE_INFINITY;

    const filtered = events.filter((ev) => {
        const startMs = Date.parse(ev.startIso);
        if (Number.isNaN(startMs)) return false;
        return startMs >= fromMs && startMs <= toMs;
    });

    // Format into CalendarEventItem
    const formatted = filtered.map((ev) => ({
        id: ev.id,
        title: ev.summary,
        start: ev.startIso,
        end: ev.endIso || ev.startIso,
        allDay: ev.isAllDay,
        url: ev.htmlLink,
        createdByApp: ev.createdByApp,
    }));

    // Return result
    return new Response(JSON.stringify(formatted), {
        status: 200,
        headers: { "Content-Type": "application/json" },
    });
};
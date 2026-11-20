import type { APIRoute } from "astro";
import { createSupabaseServerClient } from "../../../lib/supabase";
import { GetGoogleCalenderEvents } from "../../../lib/google-calendar";

function getFirstDayOfMonth(date: Date = new Date()): Date {
    return new Date(date.getFullYear(), date.getMonth(), 1);
}

export const GET: APIRoute = async ({ request, cookies, url }) => {
    const supabase = createSupabaseServerClient(request, cookies);
    const { data: userData } = await supabase.auth.getUser();
    const user = userData?.user;

    if (!user) {
        return new Response(JSON.stringify({ error: "Unauthorized" }), {
            status: 401,
            headers: { "Content-Type": "application/json" },
        });
    }

    const fromParam = url.searchParams.get("from");
    const toParam = url.searchParams.get("to");

    const { events, error } = await GetGoogleCalenderEvents(supabase, getFirstDayOfMonth(), user.id, 100);

    if (error) {
        return new Response(JSON.stringify({ error }), {
            status: 502,
            headers: { "Content-Type": "application/json" },
        });
    }

    const fromMs = fromParam ? Date.parse(fromParam) : Number.NEGATIVE_INFINITY;
    const toMs = toParam ? Date.parse(toParam) : Number.POSITIVE_INFINITY;

    const filtered = events.filter((ev) => {
        const startMs = Date.parse(ev.startIso);
        if (Number.isNaN(startMs)) return false;
        return startMs >= fromMs && startMs <= toMs;
    });

    const formatted = filtered.map((ev) => ({
        id: ev.id,
        title: ev.summary,
        start: ev.startIso,
        end: ev.endIso || ev.startIso,
        allDay: ev.isAllDay,
        url: ev.htmlLink,
        createdByApp: ev.createdByApp,
    }));

    return new Response(JSON.stringify(formatted), {
        status: 200,
        headers: { "Content-Type": "application/json" },
    });
};
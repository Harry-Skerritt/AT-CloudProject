import type { APIRoute } from "astro";
import {getValidGoogleAccessToken} from "../../../lib/google-tokens.ts";
import {CreateSupabaseServerClient} from "../../../lib/supabase.ts";

export const DELETE: APIRoute = async ({ request, cookies, url }) => {
    // Connect To Supabase
    const supabase = CreateSupabaseServerClient(request, cookies);
    if (!supabase) {
        return new Response(JSON.stringify({ error: "Failed to connect to supabase"}),{
            status: 500,
            headers: { "Content-Type": "application/json" },
        });
    }

    const { data: userData } = await supabase.auth.getUser();
    const user = userData?.user;

    if (!user) {
        return new Response(JSON.stringify({ error: "Unauthorized" }), { status: 401 });
    }

    // Get Event ID from URL
    const eventID = url.searchParams.get("eventId");
    if (!eventID) {
        return new Response(JSON.stringify({ error: "No event ID" }), { status: 400 });
    }

    // Get Google Tokens
    let accessToken;
    try {
        accessToken = await getValidGoogleAccessToken(supabase, cookies, user.id);
    } catch (err: any) {
        console.error(err.message);
        return new Response(JSON.stringify({
            error: "Failed to get google credentials",
            message: err.message,
        }), {
            status: 500,
            headers: { "Content-Type": "application/json"
            }});
    }

    // Make Request
    const endpoint = `https://www.googleapis.com/calendar/v3/calendars/primary/events/${encodeURIComponent(eventID)}`;
    const res = await fetch(endpoint, {
        method: "DELETE",
        headers: {
            "Authorization": `Bearer ${accessToken}`,
        }
    });

    if (!res.ok) {
        const error = await res.text();
        return new Response(JSON.stringify({
            error: "Google API Error",
            message: error
        }), {
            status: 500,
            headers: { "Content-Type": "application/json" },
        });
    }

    return new Response(JSON.stringify({ message: "success" }), {
        status: 200,
        headers: { "Content-Type": "application/json" },
    });
}
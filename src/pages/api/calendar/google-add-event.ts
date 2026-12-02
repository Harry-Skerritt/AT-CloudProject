import type { APIRoute } from "astro";
import {createClient} from "@supabase/supabase-js";
import {getValidGoogleAccessToken} from "../../../lib/google-tokens.ts";
import {siteUrl} from "../../../config/siteSettings.ts";

export const POST: APIRoute = async ({ request, url }) => {
    // Handle Worker-To-Worker auth
    const authHeader = request.headers.get("Authorization");
    const workerSecret = import.meta.env.INTERNAL_API_SECRET;
    const isWorkerCall = Boolean(workerSecret) && authHeader === `Bearer ${workerSecret}`;

    if (!isWorkerCall) {
        return new Response(JSON.stringify({ message: "Unauthorized" }), { status: 401 });
    }

    // Connect To Supabase
    const supabaseURL = import.meta.env.SUPABASE_URL;
    const supabaseSecret = import.meta.env.SUPABASE_SECRET_KEY;

    if (!supabaseURL || !supabaseSecret) {
        return new Response(JSON.stringify({ error: "Missing supabase credentials"}),{
            status: 500,
            headers: { "Content-Type": "application/json" },
        });
    }

    const supabase = createClient(supabaseURL, supabaseSecret);
    if (!supabase) {
        return new Response(JSON.stringify({ error: "Failed to connect to supabase"}),{
            status: 500,
            headers: { "Content-Type": "application/json" },
        });
    }


    const formData = await request.formData();
    console.log("Received form entries:", [...formData.entries()]);
    const userID = formData.get("userId")?.toString();
    if (!userID) {
        return new Response(JSON.stringify({ error: `Invalid user ID: ${userID}` }), {
            status: 400,
            headers: { "Content-Type": "application/json" },
        });
    }


    // Extract data from param and form payload
    const summary = formData.get("summary")?.toString();
    const startIso = formData.get("startIso")?.toString();
    const endIso = formData.get("endIso")?.toString();
    const timeZone = "Europe/London"; // Todo: Make this dynamic?

    const payload = {
        summary,
        start: {
            dateTime: startIso,
            timeZone,
        },
        end: {
            dateTime: endIso,
            timeZone,
        },
        source: {
            title: "OmniTask",
            url: siteUrl
        },
        colorId: "10"
    };

    // Get Google Tokens
    let accessToken;
    try {
        accessToken = await getValidGoogleAccessToken(supabase, null, userID);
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
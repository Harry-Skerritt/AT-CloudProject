import type { APIRoute } from "astro";
import type {FreeBusyParams} from "../../../../shared/types.ts";
import {createClient} from "@supabase/supabase-js";
import {GetBusySlotsFromGoogle} from "../../../lib/google-free-busy.ts";

export const POST: APIRoute = async ({ request }) => {
    try {
        const body = (await request.json()) as FreeBusyParams;

        if (!body) {
            return new Response(
                JSON.stringify({ error: "Missing body" }),
                { status: 400, headers: { "content-type": "application/json" }}
            );
        }

        // Connect to Supabase
        const supabaseUrl = import.meta.env.SUPABASE_URL;
        const supabaseSecret = import.meta.env.SUPABASE_SECRET_KEY;
        if (!supabaseUrl || !supabaseSecret) {
            return new Response(
                JSON.stringify({ error: "Missing SUPABASE_URL or SUPABASE_SECRET_KEY" }),
                { status: 500, headers: { "content-type": "application/json" } }
            );
        }

        const supabase = createClient(supabaseUrl, supabaseSecret);

        const params: FreeBusyParams = body as FreeBusyParams;
        const busySlots = await GetBusySlotsFromGoogle(supabase, params, null);

        return new Response(
            JSON.stringify({ success: true, busySlots }), {
            status: 200, headers: { "content-type": "application/json" },
        });
    } catch (error: any) {
        console.error("/api/calendar/google-free-busy error:", error);
        return new Response(
            JSON.stringify({ error: error?.message ?? "Failed to get busy slots" }),
            {
                status: 500,
                headers: { "Content-Type": "application/json" },
            }
        );
    }


}
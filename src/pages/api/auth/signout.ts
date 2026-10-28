import type { APIRoute } from "astro";
import { createSupabaseServerClient } from "../../../lib/supabase.ts";

export const POST: APIRoute = async ({ request, cookies, redirect })=> {
    const supabase = createSupabaseServerClient(request, cookies);
    const { error } = await supabase.auth.signOut();

    if (error) return new Response(error.message, { status: 500 });
    return redirect("/auth/signin");
}
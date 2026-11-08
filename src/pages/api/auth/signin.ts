import type { APIRoute } from "astro";
import { createSupabaseServerClient } from "../../../lib/supabase.ts";

export const POST: APIRoute = async ({ request, cookies, redirect }) => {
    const formData = await request.formData();
    const email = formData.get("email")?.toString();
    const password = formData.get("password")?.toString();

    if (!email || !password) return new Response("All Fields are required", { status: 400 });

    const supabase = createSupabaseServerClient(request, cookies);

    const { error } = await supabase.auth.signInWithPassword({
        email, password,
    });

    if (error) return new Response(error.message, { status: 500 });

    return redirect("/dashboard");
}
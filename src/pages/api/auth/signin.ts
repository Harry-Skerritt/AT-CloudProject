import type { APIRoute } from "astro";
import { CreateSupabaseServerClient } from "../../../lib/supabase.ts";
import {googleConnectedCookie} from "../../../../shared/siteSettings.ts";

export const POST: APIRoute = async ({ request, cookies, redirect }) => {
    const formData = await request.formData();
    const email = formData.get("email")?.toString();
    const password = formData.get("password")?.toString();

    if (!email || !password) return new Response("All Fields are required", { status: 400 });
    const supabase = CreateSupabaseServerClient(request, cookies);

    const { error } = await supabase.auth.signInWithPassword({
        email, password,
    });

    if (error) return new Response(error.message, { status: 500 });

    const { data: userData } = await supabase.auth.getUser();
    const user = userData?.user;
    if (!user?.id) {
        return new Response("No user id", { status: 500 });
    }

    const googleConnected = await supabase
        .from("user_settings")
        .select("provider")
        .eq("user_id", user.id)
        .maybeSingle();

    if (googleConnected) {
        cookies.set(googleConnectedCookie, "true", {
            path: "/",
            httpOnly: true,
            sameSite: "lax",
            secure: import.meta.env.PROD,
            maxAge: 30 * 24 * 60 * 60
        });
    }

    return redirect("/dashboard");
}
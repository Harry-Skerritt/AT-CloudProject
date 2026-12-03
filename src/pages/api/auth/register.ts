import type { APIRoute} from "astro";
import { CreateSupabaseServerClient } from "../../../lib/supabase.ts";

export const POST: APIRoute = async ({ request, cookies, redirect }) => {
    const formData = await request.formData();
    const email = formData.get("email")?.toString();
    const password = formData.get("password")?.toString();
    const firstname = formData.get("firstname")?.toString();

    if (!firstname || !email || !password) return new Response("All Fields are required", { status: 400 });

    const supabase = CreateSupabaseServerClient(request, cookies);

    const { error } = await supabase.auth.signUp({
        email,
        password,
        options: {
            emailRedirectTo: "https://omnitask.harryskerritt.co.uk/auth/email-confirmed",
            data: {
                first_name: firstname
            }
        }
    });

    if (error) return new Response(error.message, { status: 500 });

    return redirect("/auth/confirm-email");
}
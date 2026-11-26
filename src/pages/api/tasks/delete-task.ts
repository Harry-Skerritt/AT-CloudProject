import type { APIRoute } from "astro";
import { createSupabaseServerClient } from "../../../lib/supabase.ts";

export const DELETE: APIRoute = async ({ request, cookies, url }) => {
    try {
        // Check user is logged in
        const supabase = createSupabaseServerClient(request, cookies);
        const { data: userData, error:userError } = await supabase.auth.getUser();
        const user = userData?.user;

        if (!user || userError) {
            return new Response(JSON.stringify({ error: "Unauthorised" }), { status: 401 });
        }

        // Check task id is present
        const taskID = url.searchParams.get("taskID");
        if (!taskID) {
            return new Response(JSON.stringify({ success: false, error: "Missing taskID" }), { status: 400 });
        }

        // Delete from db
        const { error: deleteError } = await supabase
            .from('todos')
            .delete()
            .eq('id', taskID)
            .eq('user_id', user.id);

        if (deleteError) {
            return new Response(JSON.stringify({ success: false, error: deleteError.message }), { status: 401 });
        }

        return new Response(JSON.stringify({ success: true }),  { status: 200 });
    } catch (error: any) {
        return new Response(JSON.stringify({ success: false, error: error.message }), { status: 500 });
    }
}
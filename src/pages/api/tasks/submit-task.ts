import type { APIRoute } from "astro";
import { createSupabaseServerClient } from "../../../lib/supabase.ts";

export const POST: APIRoute = async ({ request, cookies }) => {
    try {
        // Check user is logged in
        const supabase = createSupabaseServerClient(request, cookies);
        const { data: userData, error:userError } = await supabase.auth.getUser();
        const user = userData?.user;

        if (!user) {
            return new Response(JSON.stringify({ error: "Unauthorised" }), { status: 401 });
        }

        const body = await request.json() as {
            name: string;
            priority: number;
            dueDate: string;
            dueTime: string;
            durationHours: number;
            isRecurring: boolean;
            frequency: number;
        };

        // Add data to database
        const { error: insertError } = await supabase.from('todos').insert([
            {
                user_id: user.id,
                is_completed: false,
                name: body.name,
                priority: body.priority,
                due_date: body.dueDate,
                due_time: `${body.dueTime}:00`,
                duration_hours: body.durationHours,
                is_recurring: body.isRecurring,
                frequency: body.frequency,
            }
        ]);

        if (insertError) {
            throw new Error(insertError.message);
        }

        // Send to Scheduler worker
        const workerUrl = import.meta.env.DEV ? "http://localhost:8787" : "proper-url-here";
        /*fetch(workerUrl, {
            method: "POST",
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(body)
        }).catch(error => console.error("Worker failed: ", error));*/

        // For testing
        const workerResponse = await fetch(workerUrl, {
            method: "POST",
            headers: {'Content-Type': 'application/json'},
            body: JSON.stringify(body)
        });

        const workerResult = await workerResponse.json() as any;

        // Return success
        return new Response(JSON.stringify({ success: true, workerResult: workerResult }), { status: 200 });
    } catch (error: any) {
        return new Response(JSON.stringify({ error: error.message }), { status: 500 });
    }
}
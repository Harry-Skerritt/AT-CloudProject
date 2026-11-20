import type { APIRoute } from 'astro';
import { createSupabaseServerClient } from "../../../lib/supabase.ts";
import { googleRedirectUri } from "../../../config/siteSettings.ts";


export const GET: APIRoute = async ({ request, redirect, cookies }) => {
    const url = new URL(request.url);
    const code = url.searchParams.get('code');
    const error = url.searchParams.get('error');

    if (error) {
        return redirect('/dashboard?error=access_denied');
    }

    if (!code) {
        return new Response('Missing authorization code from Google', { status: 400 });
    }

    const clientId =  import.meta.env.GOOGLE_CLIENT_ID;
    const clientSecret = import.meta.env.GOOGLE_CLIENT_SECRET;

    try {
        // Exchange code for token
        const tokenResponse = await fetch('https://oauth2.googleapis.com/token', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/x-www-form-urlencoded',
            },
            body: new URLSearchParams({
                code,
                client_id: clientId,
                client_secret: clientSecret,
                redirect_uri: googleRedirectUri,
                grant_type: 'authorization_code',
            }).toString(),
        });

        const tokens = await tokenResponse.json() as {
            refresh_token?: string;
            access_token?: string;
            error?: any;
            error_description?: string;
        };;

        if (!tokenResponse.ok)
        {
            console.error('Google Token API Error:', tokens);
            const errorMessage = tokens.error?.message || tokens.error_description || JSON.stringify(tokens);
            return new Response(`Token exchange failed: ${errorMessage}`, { status: 500 });
        }

        const refreshToken = tokens.refresh_token;

        if (!refreshToken) {
            return new Response(
                'No refresh token received from Google',  { status: 400 }
            );
        }

        console.log('SUCCESS! Refresh Token acquired:', refreshToken);

        // Set a cookie
        // Todo: Unset this if disconnected
        cookies.set('google_connected', 'true', {
            path: '/',
            httpOnly: true,
            secure: import.meta.env.PROD,
            maxAge: 60 * 60 * 24 * 30, // 30 days
        });

        // Push to supabse
        const supabase = createSupabaseServerClient(request, cookies);
        const { data: userData, error: userError } = await supabase.auth.getUser();
        const user = userData?.user;

        if (!user) {
            return new Response(JSON.stringify({ error: "Unauthorised" }), { status: 401 });
        }

        const { error: upsertError } = await supabase.from('user_settings').upsert([
            {
                user_id: user.id,
                provider: 'google',
                refresh_token: refreshToken,
                updated_at: new Date().toISOString(),
            }
        ]);

        if (upsertError) {
            throw new Error(upsertError.message);
        }

        // Return to dashboard
        return redirect('/dashboard?connected=true');

    } catch (err) {
        console.error('Error exchanging code for tokens:', err);
        return new Response('Authentication failed during token exchange', { status: 500 });
    }
}
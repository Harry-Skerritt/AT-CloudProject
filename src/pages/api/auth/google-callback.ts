import type { APIRoute } from 'astro';
import {googleOAuthStateCookie, googleRedirectUri} from "../../../../shared/siteSettings.ts";
import { saveGoogleTokens, type GoogleTokens } from "../../../lib/google-tokens.ts";
import { CreateSupabaseServerClient } from "../../../lib/supabase.ts";

// API Route for the google auth callback to exchange code for token
export const GET: APIRoute = async ({ url, cookies, redirect, request }) => {
    // Handle errors
    const error = url.searchParams.get("error");

    if (error) {
        return new Response(JSON.stringify(`Google OAuth Error: ${error}`), { status: 400 });
    }

    // Get code from URL
    const code = url.searchParams.get("code");

    if (!code) {
        return new Response(JSON.stringify("Did not recieve a code from Google OAuth2"), { status: 400 });
    }

    // Check State
    const returnedState = url.searchParams.get("state");
    const savedState = cookies.get(googleOAuthStateCookie)?.value;

    if (!returnedState || !savedState || returnedState !== returnedState) {
        return new Response(JSON.stringify("Invalid state"), { status: 400 });
    }

    cookies.delete(googleOAuthStateCookie, { path: "/" });

    // Get User from DB
    const supabase = CreateSupabaseServerClient(request, cookies);
    const { data: userData, error: userError } = await  supabase.auth.getUser();
    const user = userData.user;

    if (userError || !user) {
        return new Response(JSON.stringify("Unauthorised"), { status: 401 });
    }

    // Exchange Token
    const clientId = import.meta.env.GOOGLE_CLIENT_ID;
    const clientSecret = import.meta.env.GOOGLE_CLIENT_SECRET;

    if (!clientId || !clientSecret) {
        return new Response(JSON.stringify("Missing GOOGLE_CLIENT_ID or GOOGLE_CLIENT_SECRET"), { status: 500 });
    }

    const tokenRes = await fetch("https://oauth2.googleapis.com/token", {
        method: "POST",
        headers: { "Content-Type": "application/x-www-form-urlencoded" },
        body: new URLSearchParams({
            code: code,
            client_id: clientId,
            client_secret: clientSecret,
            redirect_uri: googleRedirectUri,
            grant_type: 'authorization_code',
        }),
    });

    const tokenJson: any = await tokenRes.json();

    if (!tokenRes.ok) {
        console.error("Token exchange failed:", tokenRes.status, tokenJson);
        return new Response(JSON.stringify("Token exchange failed"), { status: 500 });
    }

    const tokens: GoogleTokens = {
        access_token: tokenJson.access_token,
        refresh_token: tokenJson.refresh_token,
        expiry_date: Date.now() + tokenJson.expires_in * 1000,
    }

    await saveGoogleTokens(supabase, cookies, user.id, tokens);

    // Todo: Add 'connected=true' handling
    return redirect("/calendar?connected=true", 302);
}
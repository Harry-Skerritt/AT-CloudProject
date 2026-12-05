import type { APIRoute } from "astro";
import * as crypto from 'crypto';
import {googleOAuthStateCookie, googleRedirectUri} from "../../../../shared/siteSettings.ts";

// API Route to generate authorisation URL
export const GET: APIRoute = async ({ redirect, cookies }) => {
    const clientId =  import.meta.env.GOOGLE_CLIENT_ID;

    if (!clientId) {
        return new Response('Missing GOOGLE_CLIENT_ID in .env', { status: 500 });
    }


    const state = crypto.randomBytes(32).toString('hex');

    cookies.set(googleOAuthStateCookie, state, {
        path: "/",
        httpOnly: true,
        sameSite: "lax",
        secure: import.meta.env.PROD,
        maxAge: 60 * 10,
    });

    const params = new URLSearchParams({
        client_id: clientId,
        redirect_uri: googleRedirectUri,
        response_type: 'code',
        scope: "https://www.googleapis.com/auth/calendar",
        access_type: "offline",
        prompt: "consent",
        include_granted_scopes: "true",
        state
    });

    return redirect(`https://accounts.google.com/o/oauth2/v2/auth?${params}`);
}
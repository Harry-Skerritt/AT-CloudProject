import type { AstroCookies } from "astro";
import type { CreateSupabaseServerClient } from "./supabase";
import {googleConnectedCookie} from "../../shared/siteSettings.ts";
type ServerSupabaseClient = ReturnType<typeof CreateSupabaseServerClient>;

export interface GoogleTokens {
    access_token?: string | null;
    refresh_token?: string | null;
    expiry_date?: number | null;
}

// Get store tokens from DB
export async function getGoogleTokens(
    supabase: ServerSupabaseClient,
    userID: string
) {
    const { data, error: dbError } = await supabase
        .from("user_settings")
        .select("access_token, refresh_token, expiry_date")
        .eq("user_id", userID)
        .eq("provider", "google")
        .maybeSingle();

    if (dbError) {
        throw new Error(`Error getting google token: ${dbError}`);
    }

    return data;
}

// Save tokens to DB
export async function saveGoogleTokens(
    supabase: ServerSupabaseClient,
    cookies: AstroCookies | null,
    userID: string,
    incoming: GoogleTokens,
) {
    const current = await getGoogleTokens(supabase, userID);

    const expiryMs = incoming.expiry_date ?? null;
    const expiryDate = expiryMs !== null
        ? new Date(expiryMs).toISOString()
        : (current?.expiry_date ?? null);

    const { data, error, status, statusText } = await supabase
        .from("user_settings")
        .upsert(
            {
                user_id: userID,
                provider: "google",
                access_token: incoming.access_token ?? current?.access_token ?? null,
                refresh_token: incoming.refresh_token ?? current?.refresh_token ?? null,
                expiry_date: expiryDate,
                updated_at: new Date().toISOString()
            },
            { onConflict: "user_id" }
        )
        .select();

    console.log({ data, error, status, statusText });

    if (error) {
        throw new Error(`Error saving google token: ${error.message}`);
    }

    if (cookies) setGoogleConnectedCookie(cookies, expiryDate);
}

// Handle refreshing access token
export async function getValidGoogleAccessToken(
    supabase: ServerSupabaseClient,
    cookies: AstroCookies | null,
    userID: string
): Promise<string> {
    // Check the user has connected at least once
    const current = await getGoogleTokens(supabase, userID);

    if (!current?.access_token && !current?.refresh_token) {
        throw new Error("Not store data found for Google Calendar");
    }

    // Check if token is within 60s of expiring
    const expireMS = current.expiry_date
        ? new Date(current.expiry_date).getTime()
        : 0;

    if (current.access_token && Date.now() < expireMS - 60_000) {
        return current.access_token;
    }

    // Refresh token
    if (!current.refresh_token) {
        throw new Error("Google token expired and no refresh available");
    }

    const clientId = import.meta.env.GOOGLE_CLIENT_ID;
    const clientSecret = import.meta.env.GOOGLE_CLIENT_SECRET;

    if (!clientId || !clientSecret) {
        throw new Error('Missing GOOGLE_CLIENT_ID or GOOGLE_CLIENT_SECRET in .env');
    }

    const res = await fetch("https://oauth2.googleapis.com/token", {
        method: "POST",
        headers: { "Content-Type": "application/x-www-form-urlencoded" },
        body: new URLSearchParams({
            client_id: clientId,
            client_secret: clientSecret,
            refresh_token: current.refresh_token,
            grant_type: "refresh_token",
        }),
    });

    const resJson: any = await res.json();

    if (!res.ok) {
        throw new Error(`Google token refresh failed: ${resJson.error ?? res.status}`)
    }

    await saveGoogleTokens(supabase, cookies, userID, {
        access_token: resJson.access_token,
        refresh_token: resJson.refresh_token,
        expiry_date: Date.now() + resJson.expires_in * 1000
    });

    return resJson.access_token;
}

// Cookie helper
function setGoogleConnectedCookie(
    cookies: AstroCookies,
    expiryDate?: number | null
) {
    cookies.set(googleConnectedCookie, "true", {
        path: "/",
        httpOnly: true,
        sameSite: "lax",
        secure: import.meta.env.PROD,
        maxAge: 30 * 24 * 60 * 60
    });
}
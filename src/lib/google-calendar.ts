import type { createSupabaseServerClient } from "./supabase";
type ServerSupabaseClient = ReturnType<typeof createSupabaseServerClient>;

// Interfaces
export interface CalendarEventItem {
    id: string;
    summary: string;
    startIso: string;
    endIso: string;
    isAllDay: boolean;
    htmlLink?: string;
    createdByApp: boolean;
}

interface GoogleTokenResponse {
    access_token?: string;
    expires_in?: number;
    scope?: string;
    token_type?: string;
    error?: unknown;
    error_description?: unknown;
    message?: unknown;
}

interface GoogleCalendarEventRaw {
    id?: string;
    summary?: string;
    start?: { date?: string; dateTime?: string };
    end?: { date?: string; dateTime?: string };
    htmlLink?: string;
    extendedProperties?: {
        private?: Record<string, string | undefined>;
        shared?: Record<string, string | undefined>;
    };
}

interface GoogleCalendarListResponse {
    items?: GoogleCalendarEventRaw[];
    error?: unknown;
    message?: unknown;
}

// Helper Funcs
function formatError(err: unknown, fallback = "Unknown error"): string {
    if (!err) return fallback;

    if (typeof err === "string") return err.trim() || fallback;

    if (err instanceof Error) return err.message || fallback;

    if (typeof err === "object") {
        const obj = err as Record<string, unknown>;

        if (typeof obj.error_description === "string" && obj.error_description.trim()) {
            return obj.error_description;
        }

        if (typeof obj.message === "string" && obj.message.trim()) {
            return obj.message;
        }

        if (typeof obj.error === "string" && obj.error.trim()) {
            return obj.error;
        }

        try {
            return JSON.stringify(err);
        } catch {
            return fallback;
        }
    }
    return String(err);
}

async function parseJson<T>(res: Response): Promise<{ data?: T; rawText: string }> {
    const rawText = await res.text();
    try {
        return { data: JSON.parse(rawText) as T, rawText };
    } catch {
        return { rawText };
    }
}

// API Funcs
export async function RefreshGoogleAccessToken(refreshToken: string)
    : Promise<{ accessToken?: string; error?: string }>
{
    const clientId = import.meta.env.GOOGLE_CLIENT_ID;
    const clientSecret = import.meta.env.GOOGLE_CLIENT_SECRET;

    if (!clientId || !clientSecret) {
        return { error: "Missing Google Credentials" };
    }

    try {
        const body = new URLSearchParams({
            client_id: String(clientId).trim(),
            client_secret: String(clientSecret).trim(),
            refresh_token: String(refreshToken).trim(),
            grant_type: "refresh_token",
        }).toString();

        const res = await fetch("https://oauth2.googleapis.com/token", {
            method: "POST",
            headers: { "Content-Type": "application/x-www-form-urlencoded" },
            body,
        });

        const { data, rawText } = await parseJson<GoogleTokenResponse>(res);

        if (!res.ok || !data?.access_token) {
            return {
                error: formatError(
                    data?.error_description ?? data?.error ?? data?.message ?? rawText,
                    "Failed to refresh Google access token."
                ),
            };
        }

        return { accessToken: data.access_token };
    } catch (err) {
        return { error: formatError(err, "Network error refreshing Google access token.") };
    }
}

export async function GetGoogleCalenderEvents(
    supabase: ServerSupabaseClient,
    minDate: Date,
    userId: string,
    maxResults: number = 30
): Promise<{ events: CalendarEventItem[]; error?: string; needsReconnect?: boolean }>
{
    const { data: settings, error: dbError } = await supabase
        .from("user_settings")
        .select("refresh_token")
        .eq("user_id", userId)
        .eq("provider", "google")
        .maybeSingle();

    if (dbError) {
        return {
            events: [],
            error: formatError(dbError, `Error reading user_settings: ${dbError.message}`),
        };
    }

    if (!settings?.refresh_token) {
        return {
            events: [],
            error: "No Google Calendar connection found for your account.",
            needsReconnect: true,
        };
    }

    const { accessToken, error: tokenError } = await RefreshGoogleAccessToken(settings.refresh_token);

    if (tokenError || !accessToken) {
        return {
            events: [],
            error: formatError(tokenError, "Unable to get Google access token"),
            needsReconnect: true,
        };
    }

    try {
        const params = new URLSearchParams({
            timeMin: minDate.toISOString(),
            singleEvents: "true",
            orderBy: "startTime",
            maxResults: String(maxResults),
        });

        const calRes = await fetch(
            `https://www.googleapis.com/calendar/v3/calendars/primary/events?${params.toString()}`,
            {
                headers: {
                    Authorization: `Bearer ${accessToken}`,
                },
            }
        );

        const { data: json, rawText } = await parseJson<GoogleCalendarListResponse>(calRes);

        if (!calRes.ok) {
            const detail = formatError(json?.error ?? json?.message ?? rawText, calRes.statusText);
            return {
                events: [],
                error: `Google Calendar API error (${calRes.status}): ${detail}`,
            };
        }

        const items = json?.items ?? [];

        const events: CalendarEventItem[] = items.map((ev, index) => {
            const isAllDay = Boolean(ev.start?.date && !ev.start?.dateTime);
            const createdByApp = ev.extendedProperties?.private?.createdByApp === "true";
            return {
                id: ev.id ?? `event-${index}`,
                summary: ev.summary || "(No title)",
                startIso: ev.start?.dateTime ?? ev.start?.date ?? "",
                endIso: ev.end?.dateTime ?? ev.end?.date ?? "",
                isAllDay,
                htmlLink: ev.htmlLink,
                createdByApp
            };
        });

        return { events };
    } catch (err) {
        return {
            events: [],
            error: formatError(err, "Network error fetching Google Calendar events."),
        };
    }
}
import type { APIRoute } from "astro";
import { google } from 'googleapis';
import * as crypto from 'crypto';
import { googleRedirectUri } from "../../../config/siteSettings.ts";

export const GET: APIRoute = async ({ redirect }) => {
    const clientId =  import.meta.env.GOOGLE_CLIENT_ID;
    const clientSecret = import.meta.env.GOOGLE_CLIENT_SECRET;

    if (!clientId || !clientSecret) {
        return new Response(
            'Missing GOOGLE_CLIENT_ID or GOOGLE_CLIENT_SECRET in .env',
            { status: 500 }
        );
    }

    const oauth2Client = new google.auth.OAuth2(
        clientId,
        clientSecret,
        googleRedirectUri
    );

    const state = crypto.randomBytes(32).toString('hex');

    const authorizeUrl = oauth2Client.generateAuthUrl({
        client_id: clientId,
        redirect_uri: googleRedirectUri,
        scope: ['https://www.googleapis.com/auth/calendar'],
        access_type: 'offline',
        prompt: 'consent',
        include_granted_scopes: true,
        state: state,

    });

    return redirect(authorizeUrl);
}
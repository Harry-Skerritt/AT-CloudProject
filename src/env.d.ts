declare module 'simple-calendar-js';

interface ImportMetaEnv {
    readonly SUPABASE_URL: string
    readonly SUPABASE_ANON_KEY: string
    readonly GOOGLE_CLIENT_ID: string
    readonly GOOGLE_CLIENT_SECRET: string
}

interface ImportMeta {
    readonly env: ImportMetaEnv
}
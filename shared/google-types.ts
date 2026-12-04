// Raw data structure returned from the API
export interface GoogleCalendarEventRaw {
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

// Formatted data structure used by OmniTask
export interface CalendarEventItem {
    id: string;
    summary: string;
    startIso: string;
    endIso: string;
    isAllDay: boolean;
    htmlLink?: string;
    createdByApp: boolean;
    completed: boolean;
}
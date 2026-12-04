// Task struct returned from add-task
export interface RawTask {
    userId?: string;
    taskId?: string;
    name: string;
    priority: number;
    dueDate: string;
    dueTime: string;
    durationHours: number;
    isRecurring: boolean;
    frequency: number;
}

// A Scheduled Task
export interface FormattedTask {
    userId?: string;
    taskId?: string;
    summary: string;
    startISO: string;
    endISO: string;
    timeZone: string;
}


// Raw data structure returned from the Google API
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

// Formatted data structure for SimpleCalendarJS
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

// Scheduling Status Response
export interface GoogleCalendarResponse {
    success: boolean;
    eventID?: string;
}

// Body for FreeBusy query
export interface FreeBusyParams {
    timeMinISO: string;
    timeMaxISO: string;
    timeZone: string;
    calendarIds: string[];
    userId: string;
}

// For FreeBusy Return
export interface TimeSlot {
    timeStartISO: string;
    timeEndISO: string;
}

export interface TimeSlotMs {
    startMs: number;
    endMs: number;
}

// Reutnred by FreeBusy
export interface BusySlots {
    slots: TimeSlot[];
}
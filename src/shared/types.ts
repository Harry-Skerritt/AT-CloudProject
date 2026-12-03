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

export interface FormattedTask {
    userId?: string;
    taskId?: string;
    summary: string;
    startISO: string;
    endISO: string;
    timeZone: string;
}

export interface GoogleCalendarResponse {
    success: boolean;
    eventID?: string;
}
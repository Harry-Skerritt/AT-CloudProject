
export const googleRedirectUri = 'http://localhost:4321/api/auth/google-callback';
export const googleConnectedCookie = "google_connected";
export const googleOAuthStateCookie = "google_oauth_state";

export const siteUrl = "https://omnitask.harryskerritt.co.uk";

// Todo: Make these user settings eventually
export const timeZone = "Europe/London";      // For Google Calendar
export const workdayStartTime = "09:00";      // The time the workday starts
export const workdayEndTime = "17:00";        // The time the workday ends
export const minTimeBeforeDeadline = 24;      // The minimum amount of hours to look before a deadline
export const absMinTimeBeforeDeadline = 6;    // The ABSOLUTE minimum hours to look before a deadline if the calendar is packed
export const nowOffset = 1;                   // Earliest time after creating a task that it can be scheduled
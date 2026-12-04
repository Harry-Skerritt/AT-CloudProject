
export const googleRedirectUri = 'http://localhost:4321/api/auth/google-callback';
export const googleConnectedCookie = "google_connected";
export const googleOAuthStateCookie = "google_oauth_state";

export const siteUrl = "https://omnitask.harryskerritt.co.uk";

// Todo: Make these user settings eventually
export const timeZone = "Europe/London";        // For Google Calendar
export const workdayStartTimeH = 9;             // The time the workday starts, hour
export const workdayStartTimeM = 0;             // The time the workday starts, minute
export const workdayEndTimeH = 17;              // The time the workday ends, hour
export const workdayEndTimeM = 0;               // The time the workday ends, minute
export const minTimeBeforeDeadline = 24;        // The minimum amount of hours to look before a deadline
export const ignoreWeekends = true;             // Weather to schedule tasks on weekends or not
export const nowOffset = 1;                     // Earliest time after creating a task that it can be scheduled
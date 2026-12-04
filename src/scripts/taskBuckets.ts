const SEVEN_DAYS_MS = 7 * 24 * 60 * 60 * 1000;

export interface TaskRow {
    id?: string;
    name: string;
    due_date?: string;
    due_time?: string;
    priority?: number;
    is_completed?: boolean | null;
    successfully_scheduled?: boolean | null;
}

export interface TaskBuckets {
    overdueTasks: TaskRow[];
    upcomingTasks: TaskRow[];
    otherOpenTasks: TaskRow[];
    completedTasks: TaskRow[];
}

export function getDueTimestamp(task: TaskRow): number | null {
    if (!task.due_date) return null;

    if (!task.due_time) {
        const [year, month, day] = task.due_date.split("-").map(Number);
        return new Date(year, month - 1, day, 23, 59, 59, 999).getTime();
    }

    const normalizedOffset = task.due_time.trim().replace(/([+-]\d{2})$/, "$1:00");
    const ts = Date.parse(`${task.due_date}T${normalizedOffset}`);
    return Number.isNaN(ts) ? null : ts;
}

export function isTaskOverdue(task: TaskRow): boolean {
    if (task.is_completed) return false;
    const dueTs = getDueTimestamp(task);
    if (dueTs === null) return false;
    return dueTs < Date.now();
}

export function isUpcomingWithinWeek(task: TaskRow): boolean {
    if (task.is_completed || isTaskOverdue(task)) return false;
    const dueTs = getDueTimestamp(task);
    if (dueTs === null) return false;
    const now = Date.now();
    return dueTs >= now && dueTs <= now + SEVEN_DAYS_MS;
}

export function compareByDueDate(a: TaskRow, b: TaskRow, direction: "asc" | "desc" = "asc"): number {
    const aTs = getDueTimestamp(a);
    const bTs = getDueTimestamp(b);

    if (aTs === null && bTs === null) return 0;
    if (aTs === null) return 1;
    if (bTs === null) return -1;

    return direction === "asc" ? aTs - bTs : bTs - aTs;
}

export function partitionTasks(tasks: TaskRow[] | null | undefined): TaskBuckets {
    const allFetchedTasks = tasks ?? [];

    const overdueTasks = allFetchedTasks
        .filter((task) => isTaskOverdue(task))
        .sort((a, b) => compareByDueDate(a, b, "asc"));

    const upcomingTasks = allFetchedTasks
        .filter((task) => isUpcomingWithinWeek(task))
        .sort((a, b) => compareByDueDate(a, b, "asc"));

    const otherOpenTasks = allFetchedTasks
        .filter(
            (task) => !task.is_completed && !isTaskOverdue(task) && !isUpcomingWithinWeek(task)
        )
        .sort((a, b) => compareByDueDate(a, b, "asc"));

    const completedTasks = allFetchedTasks
        .filter((task) => Boolean(task.is_completed))
        .sort((a, b) => compareByDueDate(a, b, "desc"));

    return {
        overdueTasks,
        upcomingTasks,
        otherOpenTasks,
        completedTasks,
    };
}
// Assets use the YYYY-MM-DD part of the stored ISO value, just like the edit
// form and CSV export. Actual events and "today" follow the lab's clock.
const businessTimeZone = "Asia/Kolkata";
const dateStyle = { day: "numeric", month: "short", year: "numeric" } as const;
const calendar = new Intl.DateTimeFormat("en-GB", { ...dateStyle, timeZone: "UTC" });
const event = new Intl.DateTimeFormat("en-GB", { ...dateStyle, timeZone: businessTimeZone });
const businessDay = new Intl.DateTimeFormat("en-GB", {
    timeZone: businessTimeZone, year: "numeric", month: "numeric", day: "numeric",
});
const dayMs = 86_400_000;

export function formatCalendarDate(value: Date | string) {
    const date = new Date(value);
    return Number.isNaN(date.getTime()) ? "—" : calendar.format(date);
}

export function formatEventDate(value: Date | string | null) {
    return value === null ? "—" : event.format(new Date(value));
}

// Encode the local calendar day at UTC midnight for date-only database comparisons.
export function getTodayStart(now = new Date()): Date {
    const parts = businessDay.formatToParts(now);
    const part = (type: string) => Number(parts.find(p => p.type === type)!.value);
    return new Date(Date.UTC(part("year"), part("month") - 1, part("day")));
}

export function addCalendarDays(date: Date, days: number) {
    return new Date(date.getTime() + days * dayMs);
}

export function addCalendarMonths(date: Date, months: number) {
    const year = date.getUTCFullYear();
    const month = date.getUTCMonth() + months;
    const lastDay = new Date(Date.UTC(year, month + 1, 0)).getUTCDate();
    return new Date(Date.UTC(year, month, Math.min(date.getUTCDate(), lastDay)));
}

export function calendarRange(now: Date, days: number) {
    const start = getTodayStart(now);
    const end = new Date(addCalendarDays(start, days + 1).getTime() - 1);
    return { start, end };
}

export function getWarrantyRange(now = new Date()) {
    return calendarRange(now, 30);
}

export function formatDueDistance(value: string | Date, today: Date) {
    const dayDiff = Math.floor((new Date(value).getTime() - today.getTime()) / dayMs);
    if (dayDiff < 0) {
        const days = -dayDiff;
        return `${days} day${days === 1 ? "" : "s"} overdue`;
    }
    if (dayDiff === 0) return "Due today";
    if (dayDiff === 1) return "Due tomorrow";
    return `Due in ${dayDiff} days`;
}

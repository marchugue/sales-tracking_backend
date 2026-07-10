import { HttpError } from "./HttpError";

export type ReportPeriod = "daily" | "weekly" | "monthly" | "custom";

const DATE_REGEX = /^\d{4}-\d{2}-\d{2}$/;
const MONTH_REGEX = /^\d{4}-\d{2}$/;

// Validates plain YYYY-MM-DD strings. Deliberately strict (regex + Date parse)
// so malformed dates fail fast in the service layer rather than reaching Supabase.
export function assertValidDate(date: string, fieldName = "date"): void {
  if (!DATE_REGEX.test(date) || Number.isNaN(new Date(`${date}T00:00:00Z`).getTime())) {
    throw new HttpError(400, `${fieldName} must be a valid date in YYYY-MM-DD format`);
  }
}

// Normalizes a "YYYY-MM" input into the first-of-month "YYYY-MM-01" used to
// store/query billing_month.
export function toBillingMonth(input: string): string {
  if (!MONTH_REGEX.test(input)) {
    throw new HttpError(400, "billingMonth must be in YYYY-MM format");
  }
  return `${input}-01`;
}

export function daysInMonth(billingMonth: string): number {
  const [year, month] = billingMonth.split("-").map(Number);
  // Day 0 of the next month = last day of this month.
  return new Date(Date.UTC(year, month, 0)).getUTCDate();
}

interface PeriodQuery {
  period?: string;
  date?: string;
  startDate?: string;
  endDate?: string;
}

// Resolves ?period=daily|weekly|monthly|custom (+ date / startDate / endDate)
// into a concrete [startDate, endDate] range. Shared by every report endpoint
// so "weekly" and "monthly" don't need bespoke handling per resource.
export function resolveDateRange(query: PeriodQuery): { startDate: string; endDate: string } {
  const period = (query.period ?? "custom") as ReportPeriod;

  if (period === "custom") {
    if (!query.startDate || !query.endDate) {
      throw new HttpError(400, "startDate and endDate are required when period=custom");
    }
    assertValidDate(query.startDate, "startDate");
    assertValidDate(query.endDate, "endDate");
    if (query.startDate > query.endDate) {
      throw new HttpError(400, "startDate must not be after endDate");
    }
    return { startDate: query.startDate, endDate: query.endDate };
  }

  const anchor = query.date ?? new Date().toISOString().slice(0, 10);
  assertValidDate(anchor, "date");
  const anchorDate = new Date(`${anchor}T00:00:00Z`);

  if (period === "daily") {
    return { startDate: anchor, endDate: anchor };
  }

  if (period === "weekly") {
    const dayOfWeek = anchorDate.getUTCDay(); // 0 = Sunday
    const start = new Date(anchorDate);
    start.setUTCDate(anchorDate.getUTCDate() - dayOfWeek);
    const end = new Date(start);
    end.setUTCDate(start.getUTCDate() + 6);
    return { startDate: start.toISOString().slice(0, 10), endDate: end.toISOString().slice(0, 10) };
  }

  if (period === "monthly") {
    const year = anchorDate.getUTCFullYear();
    const month = anchorDate.getUTCMonth();
    const start = new Date(Date.UTC(year, month, 1));
    const end = new Date(Date.UTC(year, month + 1, 0));
    return { startDate: start.toISOString().slice(0, 10), endDate: end.toISOString().slice(0, 10) };
  }

  throw new HttpError(400, "period must be one of: daily, weekly, monthly, custom");
}

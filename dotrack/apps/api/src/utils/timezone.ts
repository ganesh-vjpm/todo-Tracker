import { getTodayInTimezone } from "@dotrack/shared";
export { getTodayInTimezone };

export function getLocalHour(timezone: string): number {
  return parseInt(
    new Intl.DateTimeFormat("en", { hour: "numeric", hour12: false, timeZone: timezone }).format(new Date())
  );
}

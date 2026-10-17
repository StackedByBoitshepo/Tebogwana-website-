export function southAfricaDay(value: string | Date) {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Africa/Johannesburg",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(new Date(value));
  const get = (type: string) => parts.find((part) => part.type === type)!.value;
  return `${get("year")}-${get("month")}-${get("day")}`;
}
export function currentMonth(now = new Date()) {
  return southAfricaDay(now).slice(0, 7);
}
export function shiftMonth(month: string, amount: number) {
  const [year, index] = month.split("-").map(Number);
  return new Date(Date.UTC(year, index - 1 + amount, 1))
    .toISOString()
    .slice(0, 7);
}
export function monthCells(month: string) {
  const [year, index] = month.split("-").map(Number);
  return {
    days: new Date(Date.UTC(year, index, 0)).getUTCDate(),
    offset: (new Date(Date.UTC(year, index - 1, 1)).getUTCDay() + 6) % 7,
  };
}
export function eventTouchesDay(
  event: { starts_at?: string; ends_at?: string },
  day: string,
) {
  if (!event.starts_at) return false;
  return (
    southAfricaDay(event.starts_at) <= day &&
    southAfricaDay(event.ends_at || event.starts_at) >= day
  );
}

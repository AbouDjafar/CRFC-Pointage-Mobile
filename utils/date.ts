export function toDayKey(date: Date) {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(
    date.getDate(),
  ).padStart(2, "0")}`;
}

export function todayKey() {
  return toDayKey(new Date());
}

export function parseDayKey(day: string) {
  const [year, month, date] = day.split("-").map(Number);
  return new Date(year, month - 1, date);
}

export function formatLongFrenchDate(day: string | Date) {
  const date = typeof day === "string" ? parseDayKey(day) : day;
  return date.toLocaleDateString("fr-FR", {
    day: "numeric",
    month: "long",
    year: "numeric",
  });
}

export function formatReportFrenchDate(day: string | Date) {
  const date = typeof day === "string" ? parseDayKey(day) : day;
  return date.toLocaleDateString("fr-FR", {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
  });
}

export function isValidTime(value: string) {
  return /^\d{2}:\d{2}$/.test(value);
}

export function minutesLateFromArrival(arrivalTime: string, expected = "08:00") {
  const [arrivalHours, arrivalMinutes] = arrivalTime.split(":").map(Number);
  const [expectedHours, expectedMinutes] = expected.split(":").map(Number);
  return Math.max(
    0,
    arrivalHours * 60 + arrivalMinutes - (expectedHours * 60 + expectedMinutes),
  );
}

export function formatArrivalForDocument(arrivalTime: string) {
  const [hour, minute] = arrivalTime.split(":");
  return `${hour}h${minute}`;
}

export function subtractDays(count: number, base = new Date()) {
  const date = new Date(base);
  date.setDate(date.getDate() - count);
  return toDayKey(date);
}

export function average(values: number[]) {
  if (values.length === 0) {
    return 0;
  }

  return values.reduce((sum, value) => sum + value, 0) / values.length;
}

export function formatClock(totalMinutes: number) {
  const safeMinutes = Math.max(0, Math.round(totalMinutes));
  const hours = String(Math.floor(safeMinutes / 60)).padStart(2, "0");
  const minutes = String(safeMinutes % 60).padStart(2, "0");
  return `${hours}h${minutes}`;
}

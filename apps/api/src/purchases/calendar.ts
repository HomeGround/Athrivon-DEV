function ics(value: string): string {
  return value
    .replace(/\\/g, "\\\\")
    .replace(/;/g, "\\;")
    .replace(/,/g, "\\,")
    .replace(/\r?\n/g, "\\n");
}

function stamp(date: Date): string {
  return date
    .toISOString()
    .replace(/[-:]/g, "")
    .replace(/\.\d{3}/, "");
}

export interface CalendarEvent {
  id: string;
  startAt: Date;
  endAt: Date;
  title: string;
  location: string;
  description: string;
}

/** A standard iCalendar file the phone's calendar app can import. */
export function buildCalendar(events: CalendarEvent[]): string {
  const lines = [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//Athrivon//Training//EN",
    "CALSCALE:GREGORIAN",
    "METHOD:PUBLISH",
  ];
  const now = stamp(new Date());
  for (const event of events) {
    lines.push(
      "BEGIN:VEVENT",
      `UID:${event.id}@athrivon`,
      `DTSTAMP:${now}`,
      `DTSTART:${stamp(event.startAt)}`,
      `DTEND:${stamp(event.endAt)}`,
      `SUMMARY:${ics(event.title)}`,
      `LOCATION:${ics(event.location)}`,
      `DESCRIPTION:${ics(event.description)}`,
      "END:VEVENT",
    );
  }
  lines.push("END:VCALENDAR");
  return lines.join("\r\n") + "\r\n";
}

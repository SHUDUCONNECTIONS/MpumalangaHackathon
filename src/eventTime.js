// Where the event is in time, for the public website: applications open, applications closed,
// happening now, or over. Pure functions, so they can be tested with any clock.

const ms = (v) => (v == null || v === '' ? null : new Date(v).getTime());

export function eventPhase(event, now = Date.now()) {
  const start = ms(event.start), end = ms(event.end) ?? start + 12 * 3600e3;
  const close = ms(event.applyUntil) ?? start;
  if (now >= end) return 'over';
  if (now >= start) return 'live';
  return now >= close ? 'closed' : 'open';
}

// Whole days, hours, minutes and seconds until `target`, never negative.
export function timeLeft(target, now = Date.now()) {
  const left = Math.max(0, Math.floor((ms(target) - now) / 1000));
  return { d: Math.floor(left / 86400), h: Math.floor((left % 86400) / 3600), m: Math.floor((left % 3600) / 60), s: left % 60, left };
}

// Short label for the hero: "7 days to go", "5 h 20 min to go", "Happening now", "That's a wrap".
export function countdownLabel(event, now = Date.now()) {
  const phase = eventPhase(event, now);
  if (phase === 'live') return 'Happening now';
  if (phase === 'over') return 'That’s a wrap';
  const { d, h, m } = timeLeft(event.start, now);
  if (d >= 1) return `${d} ${d === 1 ? 'day' : 'days'} to go`;
  return h ? `${h} h ${m} min to go` : `${Math.max(1, m)} min to go`;
}

// ---------- calendar file ----------
const stamp = (t) => new Date(t).toISOString().replace(/[-:]/g, '').replace(/\.\d{3}/, '');
const esc = (s) => String(s).replace(/\\/g, '\\\\').replace(/;/g, '\\;').replace(/,/g, '\\,').replace(/\r?\n/g, '\\n');
// Lines longer than 75 bytes are folded onto continuation lines that start with a space (RFC 5545).
const fold = (line) => {
  const out = [];
  let cur = '';
  for (const ch of line) {
    if (new TextEncoder().encode(cur + ch).length > (out.length ? 74 : 75)) { out.push(cur); cur = ''; }
    cur += ch;
  }
  out.push(cur);
  return out.join('\r\n ');
};

// One calendar event for the whole day, with the programme in the description.
export function eventIcs(event, programmeLines = [], url = '', now = Date.now()) {
  const end = ms(event.end) ?? ms(event.start) + 12 * 3600e3;
  const desc = [event.tagline, programmeLines.length ? `Programme:\n${programmeLines.join('\n')}` : '', url].filter(Boolean).join('\n\n');
  return [
    'BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Mpumalanga Tourism Hackathon//Website//EN', 'CALSCALE:GREGORIAN', 'METHOD:PUBLISH',
    'BEGIN:VEVENT',
    `UID:${stamp(event.start)}-hackathon@${(url && new URL(url).hostname) || 'mpumalanga-hackathon'}`,
    `DTSTAMP:${stamp(now)}`, `DTSTART:${stamp(event.start)}`, `DTEND:${stamp(end)}`,
    `SUMMARY:${esc(event.name)}`, `LOCATION:${esc(event.venue || event.place)}`,
    ...(desc ? [`DESCRIPTION:${esc(desc)}`] : []), ...(url ? [`URL:${url}`] : []),
    'END:VEVENT', 'END:VCALENDAR',
  ].map(fold).join('\r\n') + '\r\n';
}

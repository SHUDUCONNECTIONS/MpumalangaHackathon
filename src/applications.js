// Application rules and exports shared by the sign-up form and the organisers' Applications screen.

// No age limit (the event is aimed at tertiary students, but anyone can apply): the range only catches typos.
// The database checks the same range (supabase/application-details.sql).
export const AGE_MIN = 10;
export const AGE_MAX = 100;
export const validAge = (v) => /^\d{1,3}$/.test(String(v)) && Number(v) >= AGE_MIN && Number(v) <= AGE_MAX;

const STATUS = { pending: 'Pending', approved: 'Accepted', rejected: 'Rejected' };
// Applicants write these values, so a leading = + - @ is made plain text: Excel would run it as a formula.
const cell = (v) => `"${String(v ?? '').replace(/^[=+\-@\t\r]/, "'$&").replace(/"/g, '""')}"`;
// Every application, one row per person, for spreadsheets and follow-up emails.
export const applicationsCsv = (profiles, apps) => {
  const byId = Object.fromEntries(apps.map((a) => [a.id, a]));
  const rows = profiles.filter((p) => byId[p.id])
    .sort((a, b) => a.team.localeCompare(b.team) || new Date(byId[a.id].created_at) - new Date(byId[b.id].created_at))
    .map((p) => {
      const a = byId[p.id];
      return [p.team, p.name, STATUS[p.status] || p.status, a.age, a.email, a.phone, a.organisation, a.skills, a.motivation, a.note, new Date(a.created_at).toISOString()];
    });
  return [['Team', 'Name', 'Status', 'Age', 'Email', 'Phone', 'Organisation', 'Skills', 'Solution', 'Note', 'Applied'], ...rows].map((r) => r.map(cell).join(',')).join('\n');
};

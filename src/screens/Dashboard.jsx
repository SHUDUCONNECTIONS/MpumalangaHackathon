import { downloadCsv } from '../lib.js';
import { Page } from '../ui.jsx';

export function Dashboard({ back, profiles, submissions, scores, messages, pending, gallery, setGallery }) {
  const hackers = profiles.filter((p) => p.role === 'Hackers');
  const teams = [...new Set(hackers.map((p) => p.team))];
  const submitted = new Set(submissions.map((x) => x.team));
  const judged = new Set(scores.map((x) => x.submission_id));
  const stats = [
    ['Hackers', hackers.length], ['Teams', teams.length], ['Mentors', profiles.filter((p) => p.role === 'Mentor').length],
    ['Judges', profiles.filter((p) => p.role === 'Judge').length], ['Submissions', submissions.length],
    ['Judged', `${submissions.filter((x) => judged.has(x.id)).length}/${submissions.length}`], ['Messages', messages],
    ['Pending applications', pending],
  ];
  const missing = teams.filter((t) => !submitted.has(t));
  return (
    <Page title="Dashboard" photo="p4" back={back}>
      <div className="statGrid">{stats.map(([l, v]) => <div key={l} className="stat"><b>{v}</b><small>{l}</small></div>)}</div>
      <label className="toggleRow"><input type="checkbox" checked={gallery} onChange={(e) => setGallery(e.target.checked)} /> Show projects on the public website</label>
      <p className="credit">Lists each team's title, challenge, description and links on the website for anyone to see. Uploaded files and scores stay private. Turn this on after judging.</p>
      <h3 className="pageTitle">Teams without a submission</h3>
      {missing.length === 0 ? <p className="empty">Every team has submitted.</p> : missing.map((t) => <p key={t} className="credit">{t}</p>)}
      <button className="btn small" onClick={() => downloadCsv('participants.csv', ['Name,Team,Role', ...profiles.map((p) => [p.name, p.team, p.role].map((v) => `"${String(v).replace(/"/g, '""')}"`).join(','))].join('\n'))}>Export participants CSV</button>
    </Page>
  );
}

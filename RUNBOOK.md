# Event-day runbook

Fill in the names and numbers before the event, and print this page.

## Roles
| Job | Person | Phone |
| --- | --- | --- |
| Lead organiser (app admin) | | |
| Backup organiser | | |
| Technical contact (Supabase / hosting logins) | | |

## Before the event
- [ ] All SQL files run, in the README's order, ending with `application-details.sql`.
- [ ] Supabase > Authentication > Providers > Email: **Confirm email** is off (applications fail without this).
- [ ] Access codes read from `role_codes` and shared only with the right people.
- [ ] `VITE_DEMO_MODE` is not `true` on the live site (otherwise the website and sign-up are skipped).
- [ ] Supabase plan can take everyone at once (free plan: about 200 open connections).
- [ ] Push notifications set up and tested on one Android and one iPhone (added to Home Screen), or skipped on purpose.
- [ ] Afrikaans / isiZulu text checked by a first-language speaker, or those languages removed from `src/i18n.jsx`.
- [ ] Code-freeze time set on the timer screen (organiser login, Home > timer).
- [ ] Criterion weights and judges per submission set (organiser login, Judging > Results).
- [ ] Real programme, FAQs and resources in `src/data.js`, then redeployed.
- [ ] `event` in `src/data.js`: `start` and `end` times right, `applyUntil` set if applications close before the day, `contact` email and `venue` filled in.
- [ ] Link preview checked: paste the site address into WhatsApp. If no picture shows, put the full address in front of `og:image` in `index.html`.
- [ ] Tested on at least one iPhone and one low-end Android, on mobile data.
- [ ] Printed copy of the schedule at the registration desk.

## If something goes wrong
| Problem | Do this |
| --- | --- |
| All places are taken but someone dropped out | Organiser login: Applications > Accepted > Remove them from their team, then accept the next team from Pending. |
| A team needs a sixth member | Supabase > Table editor > `settings` > edit `max_team_size`, and update the Teams rule in `src/data.js`. |
| The venue can take more or fewer people | Supabase > Table editor > `settings` > edit `max_hackers`. |
| An accepted hacker cannot sign in | Have them use "Email me a sign-in link" on the Sign in page. If that fails: Supabase > Authentication > Users > find their email > send a password recovery. |
| A team code was forgotten | Supabase > Table editor > `teams` > read or edit the code, tell the team lead in person. |
| An access code leaked | Edit the row in `role_codes`. Existing signed-in users keep access, so remove any unwanted profile in `profiles`. |
| Someone is spamming chat | Organiser login: tap the ✕ on their messages. Remove their row from `profiles` to cut access. |
| Deadline was set wrong | Organiser login: Timer > Exact time > Set, or Clear. |
| A team cannot submit | Check the timer has not passed. Organisers can still submit. Fallback: collect a repo link by hand and enter it as that team. |
| App will not load / Supabase is down | Check status.supabase.com. Announce by voice and on the printed schedule. Keep a copy of the results CSV after judging. |
| A submission has too few judges | Judging > Results lists them at the top. Ask a free judge to open Judging, where those submissions are listed first. |
| A mentor request is stuck | Organiser login: Mentor Help > Hand back to queue. |
| Judging results needed | Judging > Results > Export CSV. For the ceremony: Present results, then Full screen on the projector laptop. |
| Someone joined the wrong team | They can move themselves under Profile > Team Finder with the right team's code, until code freeze. After that: Supabase > Table editor > `profiles` > edit `team`. |
| Push notifications not arriving | Check the person turned them on under Settings. Supabase > Edge Functions > push > Logs. Announce by voice as well. |

## After the event
- If you want to show off the projects: Dashboard > "Show projects on the public website".
- Stop the push reminder: `select cron.unschedule('freeze-reminder');` in the SQL Editor.
- Export results and participants CSV from the dashboard and keep them safe.
- Delete personal data once it is no longer needed: Supabase > Table editor, clear `messages`, `profiles`, and `auth.users`, or ask each participant to use Settings > Delete my data.
- Pause or delete the Supabase project.

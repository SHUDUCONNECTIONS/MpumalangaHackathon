# Mpumalanga Tourism Hackathon Hub

Mobile-first event app: team chat, announcements, code-freeze timer, the event brief, programme, project submissions, judging and an organiser dashboard. React + Vite front end, Supabase backend.

## Setup

1. Create a free project at [supabase.com](https://supabase.com).
2. **Authentication > Providers**: enable **Allow anonymous sign-ins**, and under **Email** turn **Confirm email** off. Applications will fail with it on, because each applicant's login is created as they apply.
   **Authentication > URL Configuration**: set Site URL to your deployed address (needed for email sign-in links).
3. **SQL Editor**: paste and run all of [supabase/schema.sql](supabase/schema.sql).
   Then run, in this order and the same way:
   [supabase/applications.sql](supabase/applications.sql) (sign-up approval),
   [supabase/mentors-judging.sql](supabase/mentors-judging.sql) (mentor help queue, private judge scores) and
   [supabase/improvements.sql](supabase/improvements.sql) (private files, push, Team Finder, team moves, public gallery),
   [supabase/photos.sql](supabase/photos.sql) (event photos) and
   [supabase/capacity.sql](supabase/capacity.sql) (the limit on accepted hackers) and
   [supabase/application-details.sql](supabase/application-details.sql) (age on the application, and the team size limit).
   The Mentor, Judge and Organiser access codes are random: read them in **Table editor > role_codes**.
4. Copy `.env.example` to `.env` and fill in the project URL and anon key (Project Settings > API).
5. `npm install`, then `npm run dev`.

## Scripts

| Command | What it does |
| --- | --- |
| `npm run dev` | Dev server |
| `npm run build` | Production build into `dist/` |
| `npm test` | Unit tests (scoring, CSV export, timestamps, translations, file links). Database rule tests run too when `SUPABASE_TEST_*` is set; see [src/rls.integration.test.js](src/rls.integration.test.js) |

## How roles work

- **Hackers** apply with their name, age, contact details, a password, a team name and a team code. There is no age limit: age is shown to organisers on each application and in the applications CSV. Sign in on the website takes them to the Hub once accepted, on any device, and shows their application status until then.
- Everyone enters as a team, and a team can be one person. The first person to use a team name sets its team code; teammates must enter the same one. A team holds up to 5 people (pending applicants hold a seat, rejected ones do not); the database blocks a sixth, whether they apply or move in through Team Finder. To change it, edit `max_team_size` in **Table editor > settings**.
- Applications wait until an Organiser accepts or rejects the whole team (sign in at `/staff`, or Profile > Applications). A team is only accepted if there are enough places for everyone in it. Until then the applicant sees only a status screen, and the database blocks them from chat, announcements and submissions.
- Only 100 hackers can be accepted. Applications stay open as a waiting list, and rejecting a team or removing an accepted hacker frees their places. Staff do not count. To change the limit, edit `max_hackers` in **Table editor > settings**, and `places` in [src/data.js](src/data.js) for the website.
- **Mentor / Judge / Organiser** need the access code from `role_codes`. The check runs in the database, not the browser.
- Only Organisers can post or delete announcements, move the timer, delete messages and submissions, and see the dashboard.
- Judges and Organisers can score submissions. Judges see only their own scores, and their list puts unscored submissions and those with the fewest judges first.
- Organisers see ranked results, set criterion weights and how many judges each submission needs (Judging > Results), can adjust for harsh or lenient judges, and can export CSV.
- **Mentor Help**: a team asks for help (topic, problem, table) and joins a queue with one live request per team. Mentors claim a request, then mark it done or hand it back. Organisers can do the same.
- Submissions lock when the code-freeze deadline passes (enforced in the database). So does moving team.
- **Team Finder** (Profile > Team Finder): hackers post that they are looking for a team, or that their team needs people. A hacker can move to another team with its name and team code.
- **Uploaded files** are private: only the team, judges and organisers can open them, through links that expire after an hour.
- **Results reveal** (Judging > Results > Present results): a full-screen view for the projector that reveals the top teams from last place to first. Space or the right arrow shows the next one.
- **Event photos** (Profile > Event Photos): organisers upload photos (images up to 15 MB, several at once). Anyone can view and download the originals, in the Hub and in a Photos section on the public website, which appears once there is at least one photo. Organisers can delete them.
- **Rules & Prizes** (Profile > Rules & Prizes, and on the public website).
- **Public gallery**: Dashboard > "Show projects on the public website" lists each team's title, description and links on the landing page. Turn it on after judging.

## Push notifications (optional)

Without this, reminders only appear while the app is open. With it, announcements and the 10-minute code-freeze warning reach phones with the app closed. iPhones need the app added to the Home Screen first (iOS 16.4+).

1. Make a key pair: `npx web-push generate-vapid-keys`.
2. Put the public key in `VITE_VAPID_PUBLIC_KEY` (in `.env` and on your host), then rebuild.
3. With the [Supabase CLI](https://supabase.com/docs/guides/cli): `supabase link`, then
   `supabase secrets set VAPID_PUBLIC_KEY=... VAPID_PRIVATE_KEY=... VAPID_SUBJECT=mailto:you@example.com CRON_SECRET=<any long random text>`
   and `supabase functions deploy push`.
4. For the code-freeze warning: fill in the placeholders in [supabase/push-cron.sql](supabase/push-cron.sql) and run it in the SQL Editor.

Each person turns it on under Profile > Settings > Notifications on this phone. Posting an announcement sends it to every phone that has.

## Capacity on the day

Every phone with the app open holds one live connection to Supabase. The free plan allows about 200 at once, so for an event with more than ~150 people, move to the Pro plan for the event (check the current limits at supabase.com/pricing). To stretch the limit, the app drops its connection two minutes after it goes into the background and catches up when reopened, and only organisers get live updates of the participant list.

## Languages

The main Hub screens can be shown in English, Afrikaans or isiZulu (Profile > Settings > Language). The text is in [src/i18n.jsx](src/i18n.jsx). The Afrikaans and isiZulu text is a **draft**: have a first-language speaker check it before the event. To add siSwati, add it to `LANGS` and `STRINGS`; `npm test` flags any missing keys.

## Demo mode

Set `VITE_DEMO_MODE=true` to open the Hub straight away as a demo organiser, without signing up, for showing the app off. The database still rejects anything the demo user tries to save. Keep it `false` for the event, or the public website and sign-up are skipped.

## Deploying

The `dist/` folder is a static site. Vercel and Netlify both work: set `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` as environment variables, build command `npm run build`, output directory `dist`. HTTPS is required for notifications and installing the app. If you use Vercel, copy the security headers from [netlify.toml](netlify.toml) into `vercel.json`.

## Code layout

[src/App.jsx](src/App.jsx) picks the website, sign-up, waiting screen or Hub. [src/Hub.jsx](src/Hub.jsx) is the signed-in app: data, actions and navigation. Each screen is in [src/screens/](src/screens/); shared pieces are in [src/ui.jsx](src/ui.jsx) and [src/lib.js](src/lib.js); everything that talks to Supabase is in [src/backend.js](src/backend.js) and [src/files.jsx](src/files.jsx).

## Event content

Programme, FAQs, rules, prizes and resource links live in [src/data.js](src/data.js) and are currently sample text.

The website follows the times in `event` there: it counts down to `start`, swaps "Apply now" for "Sign in" after `applyUntil` (or at `start` if that is empty), says "Happening now" until `end`, and offers an "Add to calendar" file until the event begins. Fill in `contact` to show the organisers' email in the footer, and `venue` for the calendar file. Closing applications is on the website only: the database still accepts late ones, which organisers can reject.

Link previews (WhatsApp, LinkedIn and so on) come from the `og:` tags in [index.html](index.html). Once the site has its address, put the full `https://` address in front of the `og:image` path, as some apps need it.

## Known limits

- Without the optional push setup, reminders fire only while the app is open.
- The public website, sign-up and less-used screens are English only.
- Mentors, judges and organisers are anonymous until they add an email under Settings > Save my account.
- "Email me a sign-in link" uses Supabase's built-in mailer, which only sends a few emails an hour. Add your own email provider (Authentication > Emails > SMTP) if many people forget their passwords.

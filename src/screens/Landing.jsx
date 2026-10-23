import { useEffect, useRef, useState } from 'react';
import { challenges, programme, days, faqs, event } from '../data.js';
import { startWorld } from '../world.js';
import credits from '../credits.json';
import { supabase } from '../backend.js';
import { safeHref } from '../safe.js';
import { pad, prefersReducedMotion } from '../lib.js';
import { Icon, I, Logo } from '../ui.jsx';

// Public website shown to signed-out visitors. "Apply now" opens the application (#apply);
// once an organiser accepts someone, the same address opens the Hub app for them.
export const HOW = [
  ['Apply', 'Tell us who you are and what you want to build. It takes about two minutes.'],
  ['Get accepted', 'The organisers review every application. Come back here to see their decision.'],
  ['Open the Hub', 'Once you are in, this site becomes your event app: team chat, announcements, the programme and the countdown.'],
  ['Build & pitch', 'Pick a challenge, build with your team and submit before code freeze. Judges score impact, innovation, tech and pitch.'],
];
export const HUB = [
  ['chat', 'Team chat', 'Your own team channel, plus general chat and a line to the mentors.'],
  ['mega', 'Announcements', 'Official updates from the organisers, the moment they post them.'],
  ['clock', 'Code-freeze countdown', 'One clock for every team, with a reminder before time runs out.'],
  ['cal', 'Programme', 'Every session, meal and deadline, day by day.'],
  ['upload', 'Submissions', 'Send your demo, repo and slides, and update them until code freeze.'],
  ['trophy', 'Judging', 'Judges score every project in the app, so results are ready on time.'],
];
export const SITE_FAQS = [
  ['How do I get in?', 'Apply on this site. The organisers review every application, and once you are accepted this site opens the Hackathon Hub app for you.'],
  ['Do I need a team to apply?', 'No. Enter a new team name and make up a team code, or join friends by using their team name and code.'],
  ...faqs.filter(([q]) => q !== 'Who can take part?'),
];

// Hero headline: "Code the <stop>", with a caption for each stop.
export const HERO_STOPS = [
  ['Panorama Route.', 'The R532, from Graskop past the waterfalls to the Blyde River Canyon.'],
  ['Big Five.', 'All five are out on the plain below. Look closely.'],
  ['Blyde River Canyon.', 'One of the largest green canyons on Earth.'],
  ["God's Window.", 'A sheer drop from the escarpment to the Lowveld, when the mist allows.'],
  ['road ahead.', 'Four challenges from the people who run tourism here.'],
];



// Adds .in to [data-reveal] elements the first time they scroll into view.
export function useReveal(root) {
  useEffect(() => {
    const io = new IntersectionObserver((entries) => entries.forEach((e) => {
      if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); }
    }), { threshold: 0.15 });
    root.current.querySelectorAll('[data-reveal]').forEach((el) => io.observe(el));
    return () => io.disconnect();
  }, [root]);
}

// Counts up from 0 the first time it scrolls into view.
export function CountUp({ to }) {
  const ref = useRef(null);
  const [n, setN] = useState(to);
  useEffect(() => {
    if (prefersReducedMotion()) return undefined;
    setN(0);
    let raf = 0;
    const io = new IntersectionObserver(([e]) => {
      if (!e.isIntersecting) return;
      io.disconnect();
      const start = performance.now();
      const tick = (now) => {
        const k = Math.min(1, (now - start) / 1300);
        setN(Math.round(to * (1 - (1 - k) ** 3)));
        if (k < 1) raf = requestAnimationFrame(tick);
      };
      raf = requestAnimationFrame(tick);
    });
    io.observe(ref.current);
    return () => { io.disconnect(); cancelAnimationFrame(raf); };
  }, [to]);
  return <b ref={ref}>{n}</b>;
}

// Challenge cards lean towards the pointer, with a soft highlight where it is.
export const tilt = (e) => {
  const el = e.currentTarget, r = el.getBoundingClientRect();
  const x = (e.clientX - r.left) / r.width, y = (e.clientY - r.top) / r.height;
  el.style.setProperty('--rx', `${(0.5 - y) * 9}deg`); el.style.setProperty('--ry', `${(x - 0.5) * 11}deg`);
  el.style.setProperty('--mx', `${x * 100}%`); el.style.setProperty('--my', `${y * 100}%`);
};
export const untilt = (e) => { e.currentTarget.style.setProperty('--rx', '0deg'); e.currentTarget.style.setProperty('--ry', '0deg'); };

// The low-poly 3D Mpumalanga behind the hero (dusk) and the closing section (night).
export function WorldCanvas({ night = false }) {
  const ref = useRef(null);
  const [ready, setReady] = useState(false);
  useEffect(() => {
    let stop = () => {}, alive = true;
    startWorld(ref.current, { night, reduced: prefersReducedMotion() })
      .then((s) => { if (alive) { stop = s; setReady(true); } else s(); })
      .catch(() => {}); // no WebGL: the painted gradient behind the canvas stays
    return () => { alive = false; stop(); };
  }, [night]);
  return <canvas ref={ref} className={`world${ready ? ' ready' : ''}`} aria-hidden="true" />;
}

// A small live copy of the app's home screen for the "Hub" section.
export function PhoneMock() {
  const [now, setNow] = useState(Date.now());
  useEffect(() => { const t = setInterval(() => setNow(Date.now()), 1000); return () => clearInterval(t); }, []);
  const left = Math.floor((86400000 - (now % 86400000)) / 1000); // ticks down to midnight, just for show
  const tiles = [['chat', '#22b573', 'Team Chat'], ['mega', '#f5a623', 'Updates'], ['bulb', '#7c5cff', 'Challenges'], ['cal', '#17b8a6', 'Programme'], ['team', '#eb4d6b', 'Mentors'], ['upload', '#2f80ed', 'Submit']];
  return (
    <div className="phoneMock" aria-hidden="true">
      <div className="pmScreen">
        <div className="pmHero"><Logo small /><b>Tourism Mpumalanga<br />Hackathon Hub</b></div>
        <div className="pmTimer">
          <small>Time remaining until code freeze</small>
          <div>{[Math.floor(left / 3600), Math.floor((left % 3600) / 60), left % 60].map((v, i) => <span key={i}>{pad(v)}</span>)}</div>
        </div>
        <div className="pmTiles">{tiles.map(([ic, c, l]) => <span key={l}><i style={{ background: `${c}22`, color: c }}><Icon d={I[ic]} size={15} /></i>{l}</span>)}</div>
        <div className="pmNav"><i /><i /><i /><i /></div>
      </div>
    </div>
  );
}

// What the teams built. Empty (and hidden) until an organiser turns on Dashboard > "Show projects on the
// public website"; the database function only ever returns titles, descriptions and links.
function Gallery() {
  const [rows, setRows] = useState([]);
  useEffect(() => { supabase.rpc('public_gallery').then(({ data }) => setRows(data || [])); }, []);
  if (rows.length === 0) return null;
  return (
    <section className="boneBg">
      <div className="siteSection" id="projects">
        <p className="siteEyebrow">Projects</p>
        <h2>What the teams built.</h2>
        <div className="siteGallery">
          {rows.map((r) => (
            <article key={r.id} className="galleryCard">
              <span>{challenges.find((c) => String(c.id) === String(r.category))?.title}</span>
              <h3>{r.title}</h3>
              <small>{r.team}</small>
              <p>{r.descr}</p>
              <div>
                {safeHref(r.demo) && <a href={safeHref(r.demo)} target="_blank" rel="noreferrer">Demo</a>}
                {safeHref(r.repo) && <a href={safeHref(r.repo)} target="_blank" rel="noreferrer">Code</a>}
              </div>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}

export function Landing({ apply, signIn }) {
  const root = useRef(null);
  const nav = useRef(null);
  const [scrolled, setScrolled] = useState(false);
  const [stop, setStop] = useState(0);
  useReveal(root);
  // The headline's last word cycles through stops on the route; the corner caption narrates each one.
  useEffect(() => {
    if (prefersReducedMotion()) return undefined;
    const t = setInterval(() => setStop((n) => (n + 1) % HERO_STOPS.length), 3400);
    return () => clearInterval(t);
  }, []);
  useEffect(() => {
    const on = () => {
      setScrolled(window.scrollY > 40);
      const max = document.documentElement.scrollHeight - window.innerHeight;
      nav.current?.style.setProperty('--p', max > 0 ? String(window.scrollY / max) : '0');
    };
    on();
    window.addEventListener('scroll', on, { passive: true });
    return () => window.removeEventListener('scroll', on);
  }, []);
  const ApplyBtn = ({ label = 'Applications open' }) => (
    <button type="button" className="goBtn" onClick={apply}>
      <span className="goText"><small>{label}</small><b>Apply now</b></span>
      <span className="goIcon" aria-hidden="true"><Icon d={I.arrowRight} size={20} /></span>
    </button>
  );
  return (
    <div className="site" ref={root}>
      <header ref={nav} className={`siteNav ${scrolled ? 'solid' : ''}`}>
        <a href="#top" aria-label={`${event.name}, back to top`}><Logo small /></a>
        <nav className="siteLinks" aria-label="Sections">
          <a href="#about">How it works</a><a href="#challenges">Challenges</a><a href="#programme">Programme</a><a href="#faq">FAQ</a>
        </nav>
        <div className="siteActions">
          <button type="button" className="siteGhost" onClick={signIn}>Sign in</button>
          <button type="button" className="sitePill" onClick={apply}>Apply now</button>
        </div>
        <i className="siteProgress" aria-hidden="true" />
      </header>

      <main>
        <section className="siteHero" id="top">
          <WorldCanvas />
          <div className="heroShade" aria-hidden="true" />
          <div className="siteHeroInner">
            <p className="heroMeta">
              <span className="routeShield" title="The R532, the Panorama Route">R532</span>
              <span>{event.dates}</span><i /><span>{event.place}</span><i /><span className="coords">24°52′S 30°53′E</span>
            </p>
            <h1 aria-label="Code the Panorama Route.">
              <span className="w" style={{ '--d': 0 }}>Code</span> <span className="w" style={{ '--d': 1 }}>the</span><br />
              <em className="w" style={{ '--d': 2 }}>
                <span className="rotator" aria-hidden="true">
                  {HERO_STOPS.map(([word], k) => <span key={word} className={k === stop ? 'on' : k === (stop + HERO_STOPS.length - 1) % HERO_STOPS.length ? 'off' : ''}>{word}</span>)}
                </span>
              </em>
              <svg className="routeLine" key={stop} viewBox="0 0 400 12" preserveAspectRatio="none" aria-hidden="true"><path d="M2 8 C 90 2, 180 11, 270 5 S 370 4, 398 7" /></svg>
            </h1>
            <p className="siteLead">
              <b>{days.length * 24} hours.</b> <b>{challenges.length} real briefs</b> from the people who run tourism here. One question: what would make a trip along this road easier to plan, safer to drive and open to everyone? Come build the answer.
            </p>
            <div className="siteCtas">
              <ApplyBtn />
              <a className="siteGhost big" href="#challenges">See the challenges</a>
            </div>
          </div>
          <p className="sceneNote" aria-live="off">
            <span className="noteKey" key={stop}><small>{String(stop + 1).padStart(2, '0')} / {String(HERO_STOPS.length).padStart(2, '0')}</small>{HERO_STOPS[stop][1]}</span>
          </p>
        </section>

        <div className="marquee" aria-hidden="true">
          <div>{[0, 1].map((k) => <span key={k}>Innovate <i>·</i> Collaborate <i>·</i> Transform tourism <i>·</i> Sawubona <i>·</i> Code the Panorama Route <i>·</i>&nbsp;</span>)}</div>
        </div>

        <section className="paperBg">
          <div className="siteSection" id="about">
            <div className="aboutGrid">
              <div>
                <p className="siteEyebrow" data-reveal>How it works</p>
                <h2 data-reveal>From application to awards in four stops.</h2>
              </div>
              <dl className="statsRow">
                <div data-reveal><dt>Days of building</dt><dd><CountUp to={days.length} /></dd></div>
                <div data-reveal style={{ '--delay': '.08s' }}><dt>Tourism challenges</dt><dd><CountUp to={challenges.length} /></dd></div>
                <div data-reveal style={{ '--delay': '.16s' }}><dt>App for the whole event</dt><dd><b>1</b></dd></div>
              </dl>
            </div>
            <ol className="siteSteps">
              {HOW.map(([title, body], i) => (
                <li key={title} data-reveal style={{ '--delay': `${i * 0.12}s` }}><span>{String(i + 1).padStart(2, '0')}</span><b>{title}</b><p>{body}</p></li>
              ))}
            </ol>
          </div>
        </section>

        <section className="forestBg">
          <div className="siteSection" id="challenges">
            <p className="siteEyebrow" data-reveal>The challenges</p>
            <h2 data-reveal>Real problems from the tourism industry.</h2>
            <div className="siteCards">
              {challenges.map((c, i) => (
                <article key={c.id} className="siteCard" data-reveal style={{ backgroundImage: `url(${c.img})`, '--delay': `${i * 0.1}s` }} onMouseMove={tilt} onMouseLeave={untilt}>
                  <div>
                    <span>Challenge {String(c.id).padStart(2, '0')}</span>
                    <h3>{c.title}</h3>
                    <p>{c.body}</p>
                  </div>
                </article>
              ))}
            </div>
          </div>
        </section>

        <section className="boneBg">
          <div className="siteSection" id="programme">
            <p className="siteEyebrow" data-reveal>Programme</p>
            <h2 data-reveal>{days.length} days on the hack floor.</h2>
            <div className="siteDays">
              {days.map(([d, w], i) => (
                <div key={d} className="siteDay" data-reveal style={{ '--delay': `${i * 0.12}s` }}>
                  <small>Day {i + 1}</small>
                  <h3>{w}, {d}</h3>
                  <ul>
                    {(programme[d] || []).map(([time, title, where]) => (
                      <li key={time + title}><b>{time}</b><span>{title}<small>{where}</small></span></li>
                    ))}
                  </ul>
                </div>
              ))}
            </div>
          </div>
        </section>

        <section className="siteHub">
          <div className="siteSection hubGrid">
            <div>
              <p className="siteEyebrow" data-reveal>Once you're in</p>
              <h2 data-reveal>Everything happens in the Hub.</h2>
              <div className="siteFeatures">
                {HUB.map(([ic, title, body], i) => (
                  <div key={title} data-reveal style={{ '--delay': `${i * 0.07}s` }}><span><Icon d={I[ic]} size={20} /></span><b>{title}</b><p>{body}</p></div>
                ))}
              </div>
            </div>
            <div data-reveal className="mockWrap"><PhoneMock /></div>
          </div>
        </section>

        <Gallery />

        <section className="paperBg">
          <div className="siteSection narrow" id="faq">
            <p className="siteEyebrow" data-reveal>FAQ</p>
            <h2 data-reveal>Good to know.</h2>
            {SITE_FAQS.map(([q, a], i) => (
              <details key={q} className="siteFaq" data-reveal open={i === 0}><summary>{q}</summary><p>{a}</p></details>
            ))}
          </div>
        </section>

        <section className="siteNight">
          <WorldCanvas night />
          <div className="nightShade" aria-hidden="true" />
          <div className="nightInner" data-reveal>
            <p className="siteEyebrow">Applications are open</p>
            <h2>Your seat on the Panorama Route is <em>waiting.</em></h2>
            <ApplyBtn label="Takes two minutes" />
          </div>
        </section>
      </main>

      <footer className="siteFoot">
        <div><Logo small /><p>{event.name} · {event.dates}</p></div>
        <details>
          <summary>Photo credits</summary>
          {credits.map((c) => (
            <p key={c.file}><a href={c.url} target="_blank" rel="noreferrer">{c.title.replace(/\.jpg$/, '')}</a> by {c.author}, {c.license}, via Wikimedia Commons</p>
          ))}
        </details>
      </footer>
    </div>
  );
}

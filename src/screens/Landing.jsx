import { useEffect, useRef, useState } from 'react';
import { brief, programme, days, faqs, event, rules, prizes, incubation } from '../data.js';
import credits from '../credits.json';
import { supabase } from '../backend.js';
import { safeHref } from '../safe.js';
import { pad, prefersReducedMotion, downloadCsv } from '../lib.js';
import { countdownLabel, eventIcs, eventPhase, timeLeft } from '../eventTime.js';
import { Icon, I, Logo } from '../ui.jsx';
import { usePhotos, PhotoGrid } from '../photos.jsx';

// Public website shown to signed-out visitors. "Apply now" opens the application (#apply);
// once an organiser accepts someone, the same address opens the Hub app for them.
export const HOW = [
  ['Apply', 'Tell us who you are and what you want to build. It takes about two minutes.', 'edit'],
  ['Get accepted', 'The organisers review every application. Sign in here any time to see their decision.', 'stamp'],
  ['Open the Hub', 'Once you are in, this site becomes your event app: team chat, announcements, the programme and the countdown.', 'phone'],
  ['Build & pitch', 'Find a problem worth solving, build the fix with your team and submit before code freeze. Judges score impact, innovation, tech and pitch.', 'trophy'],
];
export const HUB = [
  ['chat', 'Team chat', 'Your own team channel, plus general chat and a line to the mentors.'],
  ['mega', 'Announcements', 'Official updates from the organisers, the moment they post them.'],
  ['clock', 'Code-freeze countdown', 'One clock for every team, with a reminder before time runs out.'],
  ['cal', 'Programme', 'Every session, meal and deadline in one place.'],
  ['upload', 'Submissions', 'Send your demo, repo and slides, and update them until code freeze.'],
  ['trophy', 'Judging', 'Judges score every project in the app, so results are ready on time.'],
];
export const SITE_FAQS = [
  ['How do I get in?', `Apply on this site. There are only ${event.places} places, so the organisers review every application. Once you are accepted, Sign in opens the Hackathon Hub app for you.`, 'key'],
  ['Is there an age limit?', 'No. The hackathon is aimed at university and college students, but anyone can apply. We ask your age so the organisers know who is coming.', 'user'],
  ['Can I enter on my own?', 'Yes. Everyone enters as a team, but a team can be just you. Make up a team name and team code. To join friends, use their team name and code. A team can have up to 5 people.', 'team'],
  ...faqs.filter(([q]) => q !== 'Who can take part?'),
];

// Hero slideshow: photos along the Panorama Route. Each one changes the headline's last word
// ("Code the <word>") and the caption in the corner. Photos are in public/images/route, credited in credits.json.
export const HERO_SLIDES = [
  ['Panorama Route.', 'graskop', 'Graskop', 'The gateway to the Panorama Route, and home of the famous pancakes.'],
  ['Blyde River Canyon.', 'blyde', 'Blyde River Canyon', 'One of the largest green canyons on Earth.'],
  ["God's Window.", 'godswindow', "God's Window", 'A sheer drop from the escarpment to the Lowveld, when the mist allows.'],
  ['Lisbon Falls.', 'lisbon', 'Lisbon Falls', 'At 94 metres, the highest waterfall in Mpumalanga.'],
  ["Pilgrim's Rest.", 'pilgrims', "Pilgrim's Rest", 'A gold-rush town kept much as it was since gold was found here in 1873.'],
  ['road ahead.', 'bourkes', "Bourke's Luck Potholes", 'Rock carved by centuries of swirling water. One open brief: make tourism here better.'],
]; // [headline word, photo, place, caption]
const SLIDE_MS = 6500;
// Each route photo comes in four sizes, so a phone downloads a small one and a big screen a sharp one.
const routeSrcSet = (img) => [640, 960, 1280, 1920].map((w) => `/images/route/${img}-${w}.jpg ${w}w`).join(', ');

const NAV = [['#about', 'How it works', 'compass'], ['#brief', 'The brief', 'bulb'], ['#programme', 'Programme', 'cal'], ['#prizes', 'Prizes', 'trophy'], ['#rules', 'Rules', 'file'], ['#faq', 'FAQ', 'help']];

// The current time, updated every `every` ms. Kept in small components so the whole page does not re-render each second.
export function useNow(every) {
  const [now, setNow] = useState(Date.now());
  useEffect(() => { const t = setInterval(() => setNow(Date.now()), every); return () => clearInterval(t); }, [every]);
  return now;
}

// Downloads a calendar file for the event day, with the programme in its notes.
export function addToCalendar() {
  const lines = days.flatMap(([d]) => (programme[d] || []).map(([time, title, where]) => `${days.length > 1 ? `${d} ` : ''}${time}  ${title} (${where})`));
  downloadCsv('mpumalanga-hackathon.ics', eventIcs(event, lines, window.location.origin), 'text/calendar');
}

// "Apply now" while applications are open; afterwards the same spot opens Sign in, for accepted hackers.
function ApplyBtn({ phase, apply, signIn }) {
  const open = phase === 'open';
  return (
    <button type="button" className="goBtn" onClick={open ? apply : signIn}>
      <span className="goText"><small>{open ? 'Applications open' : phase === 'closed' ? 'Applications closed' : 'Accepted hackers'}</small><b>{open ? 'Apply now' : 'Sign in'}</b></span>
      <span className="goIcon" aria-hidden="true"><Icon d={open ? I.arrowRight : I.key} size={20} /></span>
    </button>
  );
}

// Big flip-card countdown to the doors opening, ticking every second.
function Countdown() {
  const { d, h, m, s } = timeLeft(event.start, useNow(1000));
  const units = [[d, d === 1 ? 'day' : 'days'], [h, 'hours'], [m, 'min'], [s, 'sec']];
  return (
    <div className="bigCount" role="timer" aria-label={`${d} days, ${h} hours and ${m} minutes until the hackathon`}>
      {units.map(([v, l]) => <div key={l} aria-hidden="true"><b>{pad(v)}</b><small>{l}</small></div>)}
    </div>
  );
}

// The last word before the footer: a countdown and the way in, changing with the event's phase.
const CLOSE = {
  open: ['Applications open', 'See you on the Panorama Route.', `There are ${event.places} places. Apply as a team of 1 to 5 people, and the organisers will let you know if you are in.`],
  closed: ['Applications closed', 'See you on the Panorama Route.', 'Applications have closed. Accepted? Sign in to open the Hub, where the programme and announcements are waiting.'],
  live: ['Happening now', 'The hack floor is open.', 'Teams are building right now. Accepted hackers: sign in for the team chat, announcements and the code-freeze countdown.'],
  over: ['That’s a wrap', 'Thank you for coming.', 'Thank you to every team, mentor, judge and organiser. Sign in to the Hub to see the results and your team’s project.'],
};
function Closing({ phase, apply, signIn }) {
  const [tag, title, body] = CLOSE[phase];
  const soon = phase === 'open' || phase === 'closed';
  return (
    <section className="bgPhoto siteClose">
      <Landmark img="graskop" name="Graskop" />
      <div className="siteSection" id="join">
        <p className="siteEyebrow" data-reveal><Icon d={soon ? I.clock : I.star} size={15} />{tag}</p>
        <h2 data-reveal>{title}</h2>
        {soon && <div data-reveal><Countdown /></div>}
        <p className="siteBrief" data-reveal>{body}</p>
        <div className="siteCtas" data-reveal>
          <ApplyBtn phase={phase} apply={apply} signIn={signIn} />
          {soon && <button type="button" className="siteGhost big" onClick={addToCalendar}><Icon d={I.cal} size={19} />Add to calendar</button>}
        </div>
      </div>
    </section>
  );
}
const DURATION = days.length === 1 ? 'One day' : `${days.length} days`;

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

// Idea cards lean towards the pointer, with a soft highlight where it is.
export const tilt = (e) => {
  const el = e.currentTarget, r = el.getBoundingClientRect();
  const x = (e.clientX - r.left) / r.width, y = (e.clientY - r.top) / r.height;
  el.style.setProperty('--rx', `${(0.5 - y) * 9}deg`); el.style.setProperty('--ry', `${(x - 0.5) * 11}deg`);
  el.style.setProperty('--mx', `${x * 100}%`); el.style.setProperty('--my', `${y * 100}%`);
};
export const untilt = (e) => { e.currentTarget.style.setProperty('--rx', '0deg'); e.currentTarget.style.setProperty('--ry', '0deg'); };

// The photos behind the hero, cross-fading with a slow zoom. Only photos already shown, the one on
// screen and the next one are downloaded, so a visitor who never waits for the slideshow loads one photo.
function HeroSlides({ slide, playing }) {
  const [seen, setSeen] = useState(2);
  useEffect(() => setSeen((n) => Math.max(n, slide + 2)), [slide]);
  return (
    <div className={`heroSlides ${playing ? '' : 'paused'}`} aria-hidden="true">
      {HERO_SLIDES.slice(0, seen).map(([, img], k) => (
        <img key={img} className={k === slide ? 'on' : ''} alt="" decoding="async" fetchpriority={k === 0 ? 'high' : 'low'}
          src={`/images/route/${img}-1280.jpg`} srcSet={routeSrcSet(img)} sizes="(max-width: 700px) 66vw, 100vw" />
      ))}
    </div>
  );
}

// Back, one dot per photo (the current one fills up until the next photo), next, and pause.
// A slideshow that moves by itself needs a pause button, for people who need time to read it.
function SlideControls({ slide, go, playing, setPlaying }) {
  return (
    <div className={`slideCtl ${playing ? '' : 'paused'}`} style={{ '--slide-ms': `${SLIDE_MS}ms` }}>
      <button type="button" onClick={() => go(slide - 1)} aria-label="Previous photo"><Icon d={I.back} size={18} /></button>
      <span className="slideDots">
        {HERO_SLIDES.map(([, img, place], k) => (
          <button key={img} type="button" className={k === slide ? 'on' : ''} onClick={() => go(k)}
            aria-label={`Photo ${k + 1} of ${HERO_SLIDES.length}: ${place}`} aria-current={k === slide ? 'true' : undefined} />
        ))}
      </span>
      <button type="button" onClick={() => go(slide + 1)} aria-label="Next photo"><Icon d={I.chevron} size={18} /></button>
      <button type="button" onClick={() => setPlaying(!playing)} aria-label={playing ? 'Pause the slideshow' : 'Play the slideshow'}>
        <Icon d={playing ? I.pause : I.play} size={16} />
      </button>
    </div>
  );
}

// A small live copy of the app's home screen for the "Hub" section.
export function PhoneMock() {
  const [now, setNow] = useState(Date.now());
  useEffect(() => { const t = setInterval(() => setNow(Date.now()), 1000); return () => clearInterval(t); }, []);
  const left = Math.floor((86400000 - (now % 86400000)) / 1000); // ticks down to midnight, just for show
  const tiles = [['chat', '#22b573', 'Team Chat'], ['mega', '#f5a623', 'Updates'], ['bulb', '#7c5cff', 'The Brief'], ['cal', '#17b8a6', 'Programme'], ['team', '#eb4d6b', 'Mentors'], ['upload', '#2f80ed', 'Submit']];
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
    <section className="ndebele ndCobalt">
      <div className="siteSection" id="projects">
        <div className="sectionHead">
          <p className="siteEyebrow"><Icon d={I.star} size={15} />Projects</p>
          <h2>What the teams built.</h2>
        </div>
        <div className="siteGallery">
          {rows.map((r) => (
            <article key={r.id} className="galleryCard">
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

// A full-bleed photo of a place visitors will know, behind a section and named in the corner.
function Landmark({ img, name }) {
  return (
    <>
      <img className="landmarkImg" src={`/images/route/${img}-1280.jpg`} srcSet={routeSrcSet(img)} sizes="(max-width: 700px) 66vw, 100vw" loading="lazy" decoding="async" alt="" />
      <span className="landmarkTag"><Icon d={I.pin} size={14} />{name}</span>
    </>
  );
}

// Event photos, newest first. Hidden until an organiser posts some (Hub > Profile > Event Photos).
function Photos() {
  const [photos] = usePhotos(48);
  if (!photos?.length) return null;
  return (
    <section className="ndebele ndCream">
      <div className="siteSection" id="photos">
        <div className="sectionHead">
          <p className="siteEyebrow"><Icon d={I.image} size={15} />Photos</p>
          <h2>The event in pictures.</h2>
          <p className="siteNote">Free to download and share. Please credit the {event.name}.</p>
        </div>
        <PhotoGrid photos={photos} />
      </div>
    </section>
  );
}

export function Landing({ apply, signIn }) {
  const root = useRef(null);
  const now = useNow(30000);
  const phase = eventPhase(event, now);
  const open = phase === 'open';
  const [menu, setMenu] = useState(false);
  useEffect(() => {
    if (!menu) return undefined;
    const esc = (e) => { if (e.key === 'Escape') setMenu(false); };
    window.addEventListener('keydown', esc);
    return () => window.removeEventListener('keydown', esc);
  }, [menu]);
  const nav = useRef(null);
  const [scrolled, setScrolled] = useState(false);
  const [slide, setSlide] = useState(0);
  // With reduced motion the slideshow starts paused; the buttons still change the photo.
  const [playing, setPlaying] = useState(() => !prefersReducedMotion());
  const go = (k) => setSlide((k + HERO_SLIDES.length) % HERO_SLIDES.length);
  useReveal(root);
  // A timeout rather than an interval, so the full time starts again after someone picks a photo.
  useEffect(() => {
    if (!playing) return undefined;
    const t = setTimeout(() => setSlide((n) => (n + 1) % HERO_SLIDES.length), SLIDE_MS);
    return () => clearTimeout(t);
  }, [slide, playing]);
  const [, , place, caption] = HERO_SLIDES[slide];
  const controls = <SlideControls slide={slide} go={go} playing={playing} setPlaying={setPlaying} />;
  useEffect(() => {
    // The page scrolls inside <body> on some browsers, and that scroll event only reaches window during capture.
    const on = () => {
      const el = document.body.scrollTop > 0 ? document.body : document.documentElement;
      setScrolled(el.scrollTop > 40);
      const max = el.scrollHeight - el.clientHeight;
      nav.current?.style.setProperty('--p', max > 0 ? String(el.scrollTop / max) : '0');
    };
    on();
    window.addEventListener('scroll', on, { passive: true, capture: true });
    return () => window.removeEventListener('scroll', on, { capture: true });
  }, []);
  return (
    <div className="site" ref={root}>
      <a className="skipLink" href="#main">Skip to content</a>
      <header ref={nav} className={`siteNav ${scrolled || menu ? 'solid' : ''}`}>
        <a href="#top" aria-label={`${event.name}, back to top`}><Logo small /></a>
        <nav className="siteLinks" aria-label="Sections">
          {NAV.map(([href, label, ic]) => <a key={href} href={href}><Icon d={I[ic]} size={15} />{label}</a>)}
        </nav>
        <div className="siteActions">
          {open ? <>
            <button type="button" className="siteGhost wideSignIn" onClick={signIn}><Icon d={I.user} size={15} />Sign in</button>
            <button type="button" className="sitePill" onClick={apply}><Icon d={I.send} size={15} />Apply now</button>
          </> : <button type="button" className="sitePill" onClick={signIn}><Icon d={I.user} size={15} />Sign in</button>}
          <button type="button" className="siteMenuBtn" aria-expanded={menu} aria-controls="siteMenu" aria-label={menu ? 'Close menu' : 'Open menu'} onClick={() => setMenu(!menu)}>
            <Icon d={menu ? I.x : I.menu} size={22} />
          </button>
        </div>
        <i className="siteProgress" aria-hidden="true" />
        {menu && (
          <nav id="siteMenu" className="siteMenu" aria-label="Sections">
            {NAV.map(([href, label, ic]) => <a key={href} href={href} onClick={() => setMenu(false)}><Icon d={I[ic]} size={18} />{label}</a>)}
            {open && <button type="button" className="siteGhost big" onClick={signIn}><Icon d={I.user} size={18} />Already applied? Sign in</button>}
          </nav>
        )}
      </header>

      <main id="main" tabIndex={-1}>
        <section className="siteHero" id="top">
          <HeroSlides slide={slide} playing={playing} />
          <div className="heroShade" aria-hidden="true" />
          <div className="siteHeroInner">
            <p className="heroMeta">
              <span className="routeShield" title="The R532, the Panorama Route">R532</span>
              <span><Icon d={I.cal} size={14} />{event.dates}</span><i /><span className="countChip"><Icon d={phase === 'live' ? I.spark : I.clock} size={14} />{countdownLabel(event, now)}</span><i /><span><Icon d={I.pin} size={14} />{event.place}</span><i /><span className="coords"><Icon d={I.compass} size={14} />24°52′S 30°53′E</span>
            </p>
            <h1 aria-label="Code the Panorama Route.">
              <span className="w" style={{ '--d': 0 }}>Code</span> <span className="w" style={{ '--d': 1 }}>the</span><br />
              <em className="w" style={{ '--d': 2 }}>
                <span className="rotator" aria-hidden="true">
                  {HERO_SLIDES.map(([word], k) => <span key={word} className={k === slide ? 'on' : k === (slide + HERO_SLIDES.length - 1) % HERO_SLIDES.length ? 'off' : ''}>{word}</span>)}
                </span>
              </em>
              <svg className="routeLine" key={slide} viewBox="0 0 400 12" preserveAspectRatio="none" aria-hidden="true"><path d="M2 8 C 90 2, 180 11, 270 5 S 370 4, 398 7" /></svg>
            </h1>
            <p className="siteLead">
              <b>{DURATION}.</b> <b>One open brief.</b> What would make tourism in Mpumalanga better, easier and more convenient? Come build the answer.
            </p>
            <div className="siteCtas">
              <ApplyBtn phase={phase} apply={apply} signIn={signIn} />
              <a className="siteGhost big" href="#brief"><Icon d={I.bulb} size={19} />See the brief</a>
            </div>
            {/* Phones and tablets: the place name and the controls, under the buttons. */}
            <div className="slideBar"><span><Icon d={I.pin} size={14} />{place}</span>{controls}</div>
          </div>
          <div className="sceneNote">
            <span className="noteKey" key={slide}><small><Icon d={I.pin} size={12} />{place} · {pad(slide + 1)} / {pad(HERO_SLIDES.length)}</small>{caption}</span>
            {controls}
          </div>
        </section>

        <div className="marquee" aria-hidden="true">
          <div>{[0, 1].map((k) => <span key={k}>Innovate <i>·</i> Collaborate <i>·</i> Transform tourism <i>·</i> Sawubona <i>·</i> Code the Panorama Route <i>·</i>&nbsp;</span>)}</div>
        </div>

        <section className="ndebele ndCream">
          <div className="siteSection" id="about">
            <div className="aboutGrid">
              <div className="sectionHead">
                <p className="siteEyebrow" data-reveal><Icon d={I.compass} size={15} />How it works</p>
                <h2 data-reveal>From application to awards in four stops.</h2>
              </div>
              <dl className="statsRow">
                <div data-reveal><dt><Icon d={I.code} size={17} />{days.length === 1 ? 'Day' : 'Days'} of building</dt><dd><CountUp to={days.length} /></dd></div>
                <div data-reveal style={{ '--delay': '.08s' }}><dt><Icon d={I.team} size={17} />Places available</dt><dd><CountUp to={event.places} /></dd></div>
                <div data-reveal style={{ '--delay': '.16s' }}><dt><Icon d={I.phone} size={17} />App for the whole event</dt><dd><b>1</b></dd></div>
              </dl>
            </div>
            <ol className="siteSteps">
              {HOW.map(([title, body, ic], i) => (
                <li key={title} data-reveal style={{ '--delay': `${i * 0.12}s` }}><i className="stepNo">{i + 1}</i><span><Icon d={I[ic]} size={24} /></span><b>{title}</b><p>{body}</p></li>
              ))}
            </ol>
          </div>
        </section>

        <section className="ndebele ndCobalt">
          <div className="siteSection" id="brief">
            <div className="sectionHead">
              <p className="siteEyebrow" data-reveal><Icon d={I.bulb} size={15} />The brief</p>
              <h2 data-reveal>{brief.title}.</h2>
              <p className="siteBrief" data-reveal>{brief.text} {brief.sparkNote}</p>
            </div>
            <div className="siteCards">
              {brief.ideas.map((c, i) => (
                <article key={c.title} className="siteCard" data-reveal style={{ backgroundImage: `url(${c.img})`, '--delay': `${i * 0.1}s` }} onMouseMove={tilt} onMouseLeave={untilt}>
                  <div>
                    <span><Icon d={I[c.icon]} size={14} />Idea {i + 1}</span>
                    <h3>{c.title}</h3>
                    <p>{c.body}</p>
                  </div>
                </article>
              ))}
            </div>
          </div>
        </section>

        <section className="bgPhoto">
          <Landmark img="godswindow" name="God's Window" />
          <div className="siteSection" id="programme">
            <p className="siteEyebrow" data-reveal><Icon d={I.cal} size={15} />Programme</p>
            <h2 data-reveal>{DURATION} on the hack floor.</h2>
            <div className="siteDays">
              {days.map(([d, w], i) => (
                <div key={d} className="siteDay" data-reveal style={{ '--delay': `${i * 0.12}s` }}>
                  <small>Day {i + 1}</small>
                  <h3>{w}, {d}</h3>
                  <ul>
                    {(programme[d] || []).map(([time, title, where, ic]) => (
                      <li key={time + title}><b>{time}</b><i className="rowIcon"><Icon d={I[ic]} size={17} /></i><span>{title}<small>{where}</small></span></li>
                    ))}
                  </ul>
                </div>
              ))}
            </div>
            {(phase === 'open' || phase === 'closed') && <button type="button" className="siteGhost big calBtn" data-reveal onClick={addToCalendar}><Icon d={I.cal} size={19} />Add to calendar</button>}
          </div>
        </section>

        <div className="siteBand" aria-hidden="true" />
        <section className="bgPhoto">
          <Landmark img="blyde" name="Blyde River Canyon" />
          <div className="siteSection hubGrid">
            <div>
              <p className="siteEyebrow" data-reveal><Icon d={I.phone} size={15} />Once you're in</p>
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

        <div className="siteBand" aria-hidden="true" />
        <section className="ndebele ndChili">
          <div className="siteSection" id="prizes">
            <div className="sectionHead">
              <p className="siteEyebrow" data-reveal><Icon d={I.trophy} size={15} />Prizes</p>
              <h2 data-reveal>What's up for grabs.</h2>
              <p className="siteBrief incubate" data-reveal><span><Icon d={I.rocket} size={22} /></span>{incubation}</p>
            </div>
            <div className="sitePrizes">
              {prizes.map((p, i) => (
                <div key={p.place} className={i === 0 ? 'first' : ''} data-reveal style={{ '--delay': `${i * 0.08}s` }}>
                  <small><Icon d={I[p.icon]} size={16} />{p.place}</small><b>{p.amount}</b><p>{p.note}</p>
                </div>
              ))}
            </div>
          </div>
        </section>

        <section className="bgPhoto">
          <Landmark img="bourkes" name="Bourke's Luck Potholes" />
          <div className="siteSection" id="rules">
            <p className="siteEyebrow" data-reveal><Icon d={I.file} size={15} />Rules</p>
            <h2 data-reveal>The fine print, kept short.</h2>
            <ol className="siteRules">
              {rules.map(([title, body, ic], i) => <li key={title} data-reveal style={{ '--delay': `${(i % 3) * 0.08}s` }}><span><Icon d={I[ic]} size={22} /></span><b>{title}</b><p>{body}</p></li>)}
            </ol>
          </div>
        </section>

        <Gallery />

        <Photos />

        <section className="bgPhoto">
          <Landmark img="lisbon" name="Lisbon Falls" />
          <div className="siteSection" id="faq">
            <p className="siteEyebrow" data-reveal><Icon d={I.help} size={15} />FAQ</p>
            <h2 data-reveal>Good to know.</h2>
            <div className="faqGrid">
              {SITE_FAQS.map(([q, a, ic], i) => (
                <article key={q} className="faqCard" data-reveal style={{ '--delay': `${(i % 3) * 0.08}s` }}>
                  <span><Icon d={I[ic]} size={26} /></span>
                  <h3>{q}</h3>
                  <p>{a}</p>
                </article>
              ))}
            </div>
          </div>
        </section>

        <div className="siteBand" aria-hidden="true" />
        <Closing phase={phase} apply={apply} signIn={signIn} />
      </main>
      <div className="siteBand" aria-hidden="true" />

      <footer className="siteFoot">
        <div className="footBrand">
          <Logo small />
          <p>{event.tagline}</p>
          <p><Icon d={I.cal} size={14} />{event.dates} · <Icon d={I.pin} size={14} />{event.place}</p>
          {event.contact && <p><Icon d={I.mail} size={14} /><a href={`mailto:${event.contact}`}>{event.contact}</a></p>}
        </div>
        <nav aria-label="On this page">
          <b>On this page</b>
          {NAV.map(([href, label]) => <a key={href} href={href}>{label}</a>)}
        </nav>
        <div className="footTake">
          <b>Take part</b>
          {open && <button type="button" className="linkInline" onClick={apply}>Apply now</button>}
          <button type="button" className="linkInline" onClick={signIn}>Sign in to the Hub</button>
          {(phase === 'open' || phase === 'closed') && <button type="button" className="linkInline" onClick={addToCalendar}>Add to calendar</button>}
          <a href="#top">Back to top ↑</a>
        </div>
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

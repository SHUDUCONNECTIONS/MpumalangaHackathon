import { createContext, useContext, useEffect } from 'react';
import { useStored } from './lib.js';

// Interface text for the main Hub screens. English is the source; a missing key falls back to it.
// DRAFT: the Afrikaans and isiZulu text below must be checked by a first-language speaker before the event.
// To add a language (siSwati is the most widely spoken in Mpumalanga), add it to LANGS and STRINGS.
export const LANGS = [['en', 'English'], ['af', 'Afrikaans'], ['zu', 'isiZulu']];

export const STRINGS = {
  en: {
    'nav.home': 'Home', 'nav.chat': 'Chat', 'nav.alerts': 'Alerts', 'nav.profile': 'Profile',
    'home.chat': 'Team Chat', 'home.chat.sub': 'Talk to your team',
    'home.alerts': 'Announcements', 'home.alerts.sub': 'Official updates',
    'home.brief': 'The Brief', 'home.brief.sub': 'What to build',
    'home.programme': 'Programme', 'home.programme.sub': 'Sessions & deadlines',
    'home.help': 'Mentor Help', 'home.help.sub': 'Get a mentor to your table', 'home.help.waiting': '{n} team(s) waiting',
    'home.applications': 'Applications', 'home.applications.sub': 'Review sign-ups', 'home.applications.pending': '{n} waiting for you',
    'home.submit': 'Submit Project', 'home.submit.sub': 'Upload your solution',
    'home.rules.sub': 'What to know, what to win', 'home.photos.sub': 'View & download',
    'timer.left': 'Time remaining until code freeze', 'timer.unset': 'Code freeze time not set yet',
    'timer.hours': 'Hours', 'timer.minutes': 'Minutes', 'timer.seconds': 'Seconds',
    'banner.offline': "You're offline — messages and changes won't be saved until you reconnect",
    'banner.soon': 'Code freeze in {t} — submit your final solution now',
    'banner.frozen': 'Code freeze — submissions are closed',
    'chat.all': 'All Chats', 'chat.team': 'My Team', 'chat.mentors': 'Mentors', 'chat.none': 'No messages yet',
    'chat.type': 'Type a message', 'chat.send': 'Send message', 'chat.search': 'Search chats', 'chat.pending': 'Waiting for connection…',
    'ann.none': 'No announcements yet.',
    'tag.All': 'All', 'tag.Important': 'Important', 'tag.Schedule': 'Schedule', 'tag.General': 'General',
    'programme.tba': 'Programme to be announced.',
    'menu.judging': 'Judging', 'menu.applications': 'Applications', 'menu.dashboard': 'Dashboard', 'menu.myteam': 'My Team',
    'menu.mysubs': 'My Submissions', 'menu.resources': 'Resources', 'menu.faqs': 'FAQs', 'menu.settings': 'Settings',
    'menu.help': 'Mentor Help', 'menu.finder': 'Team Finder', 'menu.logout': 'Logout', 'menu.more': 'More',
    'menu.rules': 'Rules & Prizes', 'menu.photos': 'Event Photos',
    'rules.rules': 'Rules', 'rules.prizes': 'Prizes', 'photos.none': 'No photos yet. The organisers will post them here during and after the event.',
    'settings.language': 'Language', 'settings.reminders': 'Code-freeze reminders', 'settings.push': 'Notifications on this phone',
    'settings.push.on': 'On. Announcements and the code-freeze reminder reach this phone even when the app is closed.',
    'settings.push.blocked': 'Notifications are blocked for this site. Allow them in your browser settings.',
    'settings.push.unsupported': 'This browser cannot receive notifications. On iPhone, add the app to your Home Screen first.',
    'back': 'Back',
  },
  af: {
    'nav.home': 'Tuis', 'nav.chat': 'Klets', 'nav.alerts': 'Kennisgewings', 'nav.profile': 'Profiel',
    'home.chat': 'Spanklets', 'home.chat.sub': 'Praat met jou span',
    'home.alerts': 'Aankondigings', 'home.alerts.sub': 'Amptelike nuus',
    'home.brief': 'Die Opdrag', 'home.brief.sub': 'Wat om te bou',
    'home.programme': 'Program', 'home.programme.sub': 'Sessies en sperdatums',
    'home.help': 'Mentorhulp', 'home.help.sub': "Kry 'n mentor na jou tafel", 'home.help.waiting': '{n} span(ne) wag',
    'home.applications': 'Aansoeke', 'home.applications.sub': 'Hersien aansoeke', 'home.applications.pending': '{n} wag vir jou',
    'home.submit': 'Dien projek in', 'home.submit.sub': 'Laai jou oplossing op',
    'home.rules.sub': 'Wat om te weet, wat om te wen', 'home.photos.sub': 'Kyk en laai af',
    'timer.left': 'Tyd oor tot kodevries', 'timer.unset': 'Kodevries-tyd is nog nie gestel nie',
    'timer.hours': 'Ure', 'timer.minutes': 'Minute', 'timer.seconds': 'Sekondes',
    'banner.offline': 'Jy is vanlyn — boodskappe en veranderinge word eers gestoor wanneer jy weer verbind',
    'banner.soon': 'Kodevries oor {t} — dien nou jou finale oplossing in',
    'banner.frozen': 'Kodevries — inskrywings is gesluit',
    'chat.all': 'Alle kletse', 'chat.team': 'My span', 'chat.mentors': 'Mentors', 'chat.none': 'Nog geen boodskappe nie',
    'chat.type': "Tik 'n boodskap", 'chat.send': 'Stuur boodskap', 'chat.search': 'Soek kletse', 'chat.pending': 'Wag vir verbinding…',
    'ann.none': 'Nog geen aankondigings nie.',
    'tag.All': 'Alles', 'tag.Important': 'Belangrik', 'tag.Schedule': 'Skedule', 'tag.General': 'Algemeen',
    'programme.tba': 'Program word nog aangekondig.',
    'menu.judging': 'Beoordeling', 'menu.applications': 'Aansoeke', 'menu.dashboard': 'Paneelbord', 'menu.myteam': 'My span',
    'menu.mysubs': 'My inskrywings', 'menu.resources': 'Hulpbronne', 'menu.faqs': 'Algemene vrae', 'menu.settings': 'Instellings',
    'menu.help': 'Mentorhulp', 'menu.finder': 'Spansoeker', 'menu.logout': 'Teken uit', 'menu.more': 'Meer',
    'menu.rules': 'Reëls en pryse', 'menu.photos': 'Geleentheidsfoto’s',
    'rules.rules': 'Reëls', 'rules.prizes': 'Pryse', 'photos.none': 'Nog geen foto’s nie. Die organiseerders plaas dit hier tydens en ná die geleentheid.',
    'settings.language': 'Taal', 'settings.reminders': 'Kodevries-herinneringe', 'settings.push': 'Kennisgewings op hierdie foon',
    'settings.push.on': 'Aan. Aankondigings en die kodevries-herinnering bereik hierdie foon selfs wanneer die toep toe is.',
    'settings.push.blocked': 'Kennisgewings is vir hierdie webwerf geblokkeer. Laat dit toe in jou blaaier se instellings.',
    'settings.push.unsupported': 'Hierdie blaaier kan nie kennisgewings ontvang nie. Op iPhone, voeg eers die toep by jou tuisskerm.',
    'back': 'Terug',
  },
  zu: {
    'nav.home': 'Ekhaya', 'nav.chat': 'Ingxoxo', 'nav.alerts': 'Izaziso', 'nav.profile': 'Iphrofayili',
    'home.chat': 'Ingxoxo Yeqembu', 'home.chat.sub': 'Khuluma neqembu lakho',
    'home.alerts': 'Izimemezelo', 'home.alerts.sub': 'Izibuyekezo ezisemthethweni',
    'home.brief': 'Umsebenzi', 'home.brief.sub': 'Okufanele ukwakhe',
    'home.programme': 'Uhlelo', 'home.programme.sub': 'Izikhathi nemingcele yesikhathi',
    'home.help': 'Usizo Lomeluleki', 'home.help.sub': 'Biza umeluleki etafuleni lakho', 'home.help.waiting': 'Amaqembu alindile: {n}',
    'home.applications': 'Izicelo', 'home.applications.sub': 'Buyekeza izicelo', 'home.applications.pending': 'Ezikulindile: {n}',
    'home.submit': 'Thumela Iphrojekthi', 'home.submit.sub': 'Layisha isixazululo sakho',
    'home.rules.sub': 'Okufanele ukwazi, ongakuwina', 'home.photos.sub': 'Buka futhi ulande',
    'timer.left': 'Isikhathi esisele ngaphambi kokuvalwa kwekhodi', 'timer.unset': 'Isikhathi sokuvalwa kwekhodi asikasethwa',
    'timer.hours': 'Amahora', 'timer.minutes': 'Imizuzu', 'timer.seconds': 'Imizuzwana',
    'banner.offline': 'Awuxhunyiwe — imilayezo nezinguquko ngeke kugcinwe uze uxhume futhi',
    'banner.soon': 'Ikhodi ivalwa ngo-{t} — thumela isixazululo sakho sokugcina manje',
    'banner.frozen': 'Ikhodi ivaliwe — ukuthumela kuvaliwe',
    'chat.all': 'Zonke izingxoxo', 'chat.team': 'Iqembu lami', 'chat.mentors': 'Abeluleki', 'chat.none': 'Ayikho imilayezo okwamanje',
    'chat.type': 'Bhala umlayezo', 'chat.send': 'Thumela umlayezo', 'chat.search': 'Sesha izingxoxo', 'chat.pending': 'Ilinde uxhumano…',
    'ann.none': 'Azikho izimemezelo okwamanje.',
    'tag.All': 'Konke', 'tag.Important': 'Kubalulekile', 'tag.Schedule': 'Uhlelo', 'tag.General': 'Okuvamile',
    'programme.tba': 'Uhlelo luzomenyezelwa.',
    'menu.judging': 'Ukwahlulela', 'menu.applications': 'Izicelo', 'menu.dashboard': 'Ideshibhodi', 'menu.myteam': 'Iqembu lami',
    'menu.mysubs': 'Engikuthumele', 'menu.resources': 'Izinsiza', 'menu.faqs': 'Imibuzo evamile', 'menu.settings': 'Izilungiselelo',
    'menu.help': 'Usizo Lomeluleki', 'menu.finder': 'Thola Iqembu', 'menu.logout': 'Phuma', 'menu.more': 'Okunye',
    'menu.rules': 'Imithetho Nemiklomelo', 'menu.photos': 'Izithombe Zomcimbi',
    'rules.rules': 'Imithetho', 'rules.prizes': 'Imiklomelo', 'photos.none': 'Azikho izithombe okwamanje. Abahleli bazozifaka lapha ngesikhathi nangemva komcimbi.',
    'settings.language': 'Ulimi', 'settings.reminders': 'Izikhumbuzo zokuvalwa kwekhodi', 'settings.push': 'Izaziso kule foni',
    'settings.push.on': 'Kuvuliwe. Izimemezelo nesikhumbuzo sokuvalwa kwekhodi zifika kule foni noma uhlelo luvaliwe.',
    'settings.push.blocked': 'Izaziso zivinjelwe kule sayithi. Zivumele kuzilungiselelo zesiphequluli sakho.',
    'settings.push.unsupported': 'Lesi siphequluli asikwazi ukwamukela izaziso. Ku-iPhone, qala ufake uhlelo esikrinini sasekhaya.',
    'back': 'Emuva',
  },
};

export function translate(lang, key, vars = {}) {
  const s = STRINGS[lang]?.[key] ?? STRINGS.en[key] ?? key;
  return s.replace(/\{(\w+)\}/g, (_, k) => String(vars[k] ?? ''));
}

const guess = () => {
  const n = (typeof navigator !== 'undefined' && navigator.language || 'en').slice(0, 2);
  return LANGS.some(([k]) => k === n) ? n : 'en';
};

const Ctx = createContext({ lang: 'en', setLang: () => {}, t: (k, v) => translate('en', k, v) });

export function LangProvider({ children }) {
  const [lang, setLang] = useStored('lang', guess());
  useEffect(() => { document.documentElement.lang = lang; }, [lang]);
  const t = (key, vars) => translate(lang, key, vars);
  return <Ctx.Provider value={{ lang, setLang, t }}>{children}</Ctx.Provider>;
}

export const useT = () => useContext(Ctx);

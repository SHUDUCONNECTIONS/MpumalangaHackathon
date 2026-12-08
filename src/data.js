// Channels every user gets. Team chat is added per user (see getChats).
const channels = [
  { id: 'general', name: 'General (All Hackers)', photo: 'p9', tab: 'all' },
  { id: 'mentors', name: 'Mentors', photo: 'p3', tab: 'mentors' },
  { id: 'judges', name: 'Judges', photo: 'p4', tab: 'mentors' },
];

export function getChats(user) {
  const teamChat = user?.team
    ? [{ id: `team:${user.team}`, name: user.team, photo: 'p8', tab: 'team' }]
    : [];
  return [...channels.slice(0, 1), ...teamChat, ...channels.slice(1)];
}

// NOTE: sample content - replace with the real event details. Shown on the public website.
export const event = {
  name: 'Mpumalanga Tourism Hackathon',
  dates: '10 December',
  place: 'Mpumalanga, South Africa',
  places: 100, // shown on the website; the limit itself is the max_hackers setting (supabase/capacity.sql)
  tagline: 'One day, one open brief: build something that makes tourism in Mpumalanga better.',
  // South African time (+02:00). The website counts down to `start`, and says "Happening now" until `end`.
  start: '2026-12-10T08:00:00+02:00',
  end: '2026-12-10T19:30:00+02:00',
  // After this the website swaps "Apply now" for "Sign in". Empty = applications close when the event starts.
  // The website only: the database still accepts applications (organisers can reject late ones).
  applyUntil: '',
  venue: '', // full venue name and address, for the calendar file; empty = use `place`
  contact: '', // organisers' email address, shown in the website footer when filled in
};

// There are no set challenges: one open brief, and some optional ideas to get teams thinking.
export const brief = {
  title: 'Make Mpumalanga tourism better',
  text: 'There are no set challenges. Find something about visiting Mpumalanga, or running a tourism business here, that could be better, easier or more convenient. Then build the solution.',
  sparkNote: 'These are only ideas. Build one of them, or something completely different.',
  ideas: [
    { title: 'Planning a trip', icon: 'compass', body: 'Help visitors find attractions, activities and itineraries that suit their interests, budget and location.', img: '/images/c1.jpg' },
    { title: 'Supporting local', icon: 'heart', body: 'Help visitors discover local guides, cultural experiences, artisans and small tourism businesses.', img: '/images/c2.jpg' },
    { title: 'Open to everyone', icon: 'access', body: 'Make tourism information and trip planning work for Deaf visitors, people with visual impairments and people with mobility disabilities.', img: '/images/c3.jpg' },
    { title: 'Travelling with confidence', icon: 'shield', body: 'Make it simple to get reliable safety information, emergency contacts, route information and alerts.', img: '/images/c4.jpg' },
  ],
};

// NOTE: sample content - replace times, venues and links with the real event details.
export const programme = {
  'Dec 10': [
    ['08:00', 'Registration & breakfast', 'Main foyer', 'food'],
    ['09:00', 'Opening ceremony & briefing', 'Main hall', 'mega'],
    ['10:00', 'Hacking begins', 'Hack floor', 'code'],
    ['11:30', 'Mentor round', 'Hack floor', 'team'],
    ['13:00', 'Lunch', 'Dining area', 'food'],
    ['15:00', 'Code freeze & final submissions', 'Hack floor', 'lock'],
    ['15:30', 'Judging & pitches', 'Main hall', 'mic'],
    ['18:30', 'Awards & closing ceremony', 'Main hall', 'trophy'],
  ],
}; // [time, title, location, icon]
export const days = [
  ['Dec 10', 'Thu'],
];
export const faqs = [
  ['Who can take part?', 'Any accepted hacker. Everyone enters as a team, and a team can be just one person.', 'team'],
  ['How do I submit my project?', 'Go to Home > Submit Project, fill in the details and add your demo and repository links. You can resubmit until code freeze.', 'upload'],
  ['When is code freeze?', 'The organisers control the countdown on the Home screen. It applies to all teams.', 'clock'],
  ['How do I get help?', 'Tap Mentor Help on the Home screen, describe the problem and give your table number. A mentor will come to you. You can also ask an organiser on the hack floor.', 'help'],
  ['How will projects be judged?', 'Judges score impact, innovation, technical quality and the pitch.', 'star'],
  ['What happens to the best projects?', 'As well as the prizes, the best solutions will be incubated, so they can keep growing after the hackathon.', 'rocket'],
]; // [question, answer, icon]
export const resources = [
  { title: 'Mpumalanga Tourism Authority', sub: 'Official tourism information', url: 'https://www.mpumalanga.com' },
  { title: 'SANParks', sub: 'Kruger National Park info', url: 'https://www.sanparks.org' },
  { title: 'OpenStreetMap', sub: 'Free map data for routes and places', url: 'https://www.openstreetmap.org' },
  { title: 'Web Content Accessibility Guidelines', sub: 'Design guide for accessible apps', url: 'https://www.w3.org/WAI/standards-guidelines/wcag/' },
]; // { title, sub, url }

// NOTE: sample content - replace with the real rules and prizes. Shown in the Hub and on the public website.
export const rules = [
  ['Teams', 'Everyone enters as a team of 1 to 5 people, so you can be a team of one. Looking for teammates? Use Profile > Team Finder in the app.', 'team'],
  ['Fresh work only', 'All code, design and content for your project must be made during the hackathon. You may plan ideas beforehand, and use open-source libraries, public APIs and AI tools, as long as you say so in your submission.', 'spark'],
  ['Open brief', 'There are no set challenges. Build anything that makes Mpumalanga tourism better, easier or more convenient. Each team submits one project.', 'bulb'],
  ['Code freeze', 'Submissions close when the countdown in the app reaches zero. Anything changed after code freeze is not judged.', 'lock'],
  ['What to submit', 'A title, a short description, and a link to a working demo or a video of it. A repository link and slides are strongly recommended.', 'upload'],
  ['Pitch', 'Each team gets 3 minutes to pitch and 2 minutes for judges’ questions. At least one team member must present in person.', 'mic'],
  ['Judging', 'Judges score impact, innovation, technical quality and the pitch. Their decision is final.', 'star'],
  ['Your work stays yours', 'Teams keep the rights to what they build. The organisers may show project titles, descriptions and event photos to promote the hackathon.', 'shield'],
  ['Conduct', 'Be respectful and inclusive. Harassment of any kind is not tolerated and can lead to removal from the event. Report problems to any organiser.', 'heart'],
]; // [title, rule, icon]
export const incubation = 'The best solutions will also be incubated, so they can keep growing after the hackathon.';
export const prizes = [
  { place: '1st place', icon: 'trophy', amount: 'R30 000', note: 'Plus a meeting with the Mpumalanga Tourism and Parks Agency to discuss a pilot.' },
  { place: '2nd place', icon: 'medal', amount: 'R20 000', note: 'Plus mentoring sessions with the tourism partners.' },
  { place: '3rd place', icon: 'medal', amount: 'R10 000', note: 'Plus vouchers from local tourism businesses.' },
  { place: 'Best accessible design', icon: 'access', amount: 'R5 000', note: 'For the project that does most for visitors with disabilities, from any team.' },
  { place: 'People’s choice', icon: 'heart', amount: 'R2 500', note: 'Voted for by everyone at the event.' },
]; // { place, icon, amount, note }

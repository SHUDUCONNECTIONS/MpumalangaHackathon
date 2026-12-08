import { useT } from './i18n.jsx';



// duo: two-tone, each shape also gets a soft fill.
export const Icon = ({ d, size = 22, duo }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill={duo ? 'currentColor' : 'none'} fillOpacity={duo ? 0.28 : undefined} stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
    {[].concat(d).map((p, i) => <path key={i} d={p} />)}
  </svg>
);
export const I = {
  home: 'M3 11l9-8 9 8M5 10v10h14V10',
  chat: 'M21 12a8 8 0 01-11.6 7.1L4 20l1-4.6A8 8 0 1121 12z',
  bell: ['M18 8a6 6 0 10-12 0c0 7-3 9-3 9h18s-3-2-3-9', 'M13.7 21a2 2 0 01-3.4 0'],
  user: ['M20 21v-2a4 4 0 00-4-4H8a4 4 0 00-4 4v2', 'M12 11a4 4 0 100-8 4 4 0 000 8z'],
  back: 'M15 18l-6-6 6-6',
  search: ['M11 19a8 8 0 100-16 8 8 0 000 16z', 'M21 21l-4.3-4.3'],
  chevron: 'M9 6l6 6-6 6',
  pin: ['M12 21s7-6.2 7-11a7 7 0 10-14 0c0 4.8 7 11 7 11z', 'M12 12a2 2 0 100-4 2 2 0 000 4z'],
  edit: ['M12 20h9', 'M16.5 3.5a2.1 2.1 0 113 3L7 19l-4 1 1-4z'],
  send: ['M22 2L11 13', 'M22 2l-7 20-4-9-9-4z'],
  cal: ['M4 5h16v16H4z', 'M16 3v4M8 3v4M4 10h16'],
  upload: ['M12 16V4', 'M7 9l5-5 5 5', 'M4 20h16'],
  download: ['M12 4v12', 'M7 11l5 5 5-5', 'M4 20h16'],
  image: ['M3 5h18v14H3z', 'M8.5 11a1.5 1.5 0 100-3 1.5 1.5 0 000 3z', 'M21 16l-5-5-9 8'],
  bulb: ['M9 18h6M10 21h4', 'M12 3a6 6 0 00-4 10.4c.7.7 1 1.4 1 2.6h6c0-1.2.3-1.9 1-2.6A6 6 0 0012 3z'],
  mega: ['M3 11v3l14 5V6z', 'M17 9a3 3 0 010 6'],
  team: ['M17 21v-2a4 4 0 00-4-4H5a4 4 0 00-4 4v2', 'M9 11a4 4 0 100-8 4 4 0 000 8z', 'M23 21v-2a4 4 0 00-3-3.9', 'M16 3.1a4 4 0 010 7.8'],
  file: ['M14 3H6a2 2 0 00-2 2v14a2 2 0 002 2h12a2 2 0 002-2V8z', 'M14 3v5h5'],
  help: ['M12 22a10 10 0 100-20 10 10 0 000 20z', 'M9.1 9a3 3 0 015.8 1c0 2-3 3-3 3', 'M12 17h.01'],
  gear: ['M12 15a3 3 0 100-6 3 3 0 000 6z', 'M19.4 15a1.7 1.7 0 00.3 1.8l.1.1a2 2 0 11-2.8 2.8l-.1-.1a1.7 1.7 0 00-1.8-.3 1.7 1.7 0 00-1 1.5V21a2 2 0 11-4 0v-.1a1.7 1.7 0 00-1.1-1.5 1.7 1.7 0 00-1.8.3l-.1.1a2 2 0 11-2.8-2.8l.1-.1a1.7 1.7 0 00.3-1.8 1.7 1.7 0 00-1.5-1H3a2 2 0 110-4h.1a1.7 1.7 0 001.5-1.1 1.7 1.7 0 00-.3-1.8l-.1-.1a2 2 0 112.8-2.8l.1.1a1.7 1.7 0 001.8.3H9a1.7 1.7 0 001-1.5V3a2 2 0 114 0v.1a1.7 1.7 0 001 1.5 1.7 1.7 0 001.8-.3l.1-.1a2 2 0 112.8 2.8l-.1.1a1.7 1.7 0 00-.3 1.8V9a1.7 1.7 0 001.5 1H21a2 2 0 110 4h-.1a1.7 1.7 0 00-1.5 1z'],
  logout: ['M9 21H5a2 2 0 01-2-2V5a2 2 0 012-2h4', 'M16 17l5-5-5-5', 'M21 12H9'],
  group: ['M17 21v-2a4 4 0 00-4-4H5a4 4 0 00-4 4v2', 'M9 11a4 4 0 100-8 4 4 0 000 8z'],
  trophy: ['M8 21h8M12 17v4', 'M7 4h10v5a5 5 0 01-10 0z', 'M17 5h3v2a3 3 0 01-3 3M7 5H4v2a3 3 0 003 3'],
  clock: ['M12 22a10 10 0 100-20 10 10 0 000 20z', 'M12 6v6l4 2'],
  arrowRight: ['M5 12h14', 'M13 6l6 6-6 6'],
  arrowLeft: ['M19 12H5', 'M11 6l-6 6 6 6'],
  stamp: ['M9.5 3h5v4.5l-1 4.5h-3l-1-4.5z', 'M4.5 13.5h15V17h-15z', 'M6 20.5h12'],
  mail: ['M3 6h18v12H3z', 'M3 7l9 6 9-6'],
  x: ['M18 6L6 18', 'M6 6l12 12'],
  menu: ['M4 7h16', 'M4 12h16', 'M4 17h16'],
  play: 'M7 4.5l12 7.5-12 7.5z',
  pause: ['M8 5v14', 'M16 5v14'],
  alert: ['M10.3 3.9L1.8 18a2 2 0 001.7 3h17a2 2 0 001.7-3L13.7 3.9a2 2 0 00-3.4 0z', 'M12 9v4', 'M12 17h.01'],
  key: ['M14.5 9.5a4 4 0 10-1.2 2.8', 'M13.3 12.3L21 20', 'M18 17l2-2', 'M16 15l1.5-1.5'],
  compass: ['M12 22a10 10 0 100-20 10 10 0 000 20z', 'M16.2 7.8l-2.1 6.3-6.3 2.1 2.1-6.3z'],
  heart: 'M20.8 4.6a5.5 5.5 0 00-7.8 0L12 5.7l-1-1.1a5.5 5.5 0 00-7.8 7.8l1 1.1L12 21.2l7.8-7.7 1-1.1a5.5 5.5 0 000-7.8z',
  shield: ['M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z', 'M9 12l2 2 4-4'],
  access: ['M12 6a2 2 0 100-4 2 2 0 000 4z', 'M5 8l7 1.5L19 8', 'M12 9.5V14', 'M12 14l-3.5 7M12 14l3.5 7'],
  food: ['M4 3v7a3 3 0 003 3v8', 'M7 3v6', 'M10 3v7a3 3 0 01-3 3', 'M17 21v-7', 'M17 14h3V7a4 4 0 00-3-4z'],
  code: ['M16 18l6-6-6-6', 'M8 6l-6 6 6 6'],
  lock: ['M5 11h14v10H5z', 'M8 11V7a4 4 0 018 0v4'],
  mic: ['M12 2a3 3 0 00-3 3v7a3 3 0 006 0V5a3 3 0 00-3-3z', 'M19 10v2a7 7 0 01-14 0v-2', 'M12 19v3M8 22h8'],
  star: 'M12 2l3.1 6.3 6.9 1-5 4.9 1.2 6.8-6.2-3.2L5.8 21 7 14.2 2 9.3l6.9-1z',
  medal: ['M12 22a6.5 6.5 0 100-13 6.5 6.5 0 000 13z', 'M8.5 10L5 3h5l2 4 2-4h5l-3.5 7'],
  rocket: ['M5 15c-1.5 1.3-2 5-2 5s3.7-.5 5-2c.8-.9.7-2.3-.1-3.1a2.2 2.2 0 00-2.9.1z', 'M12 15l-3-3a22 22 0 012-4A12.9 12.9 0 0122 2c0 2.7-.8 7.5-6 11a22 22 0 01-4 2z', 'M9 12H4s.5-3 2-4c1.6-1.1 5 0 5 0', 'M12 15v5s3-.5 4-2c1.1-1.6 0-5 0-5'],
  phone: ['M7 2h10a2 2 0 012 2v16a2 2 0 01-2 2H7a2 2 0 01-2-2V4a2 2 0 012-2z', 'M11 18h2'],
  spark: 'M12 3l2 6 6 2-6 2-2 6-2-6-6-2 6-2z',
};

export const Hero = ({ children, className = '' }) => <div className={`hero ${className}`}>{children}</div>;
export const Logo = ({ small }) => (
  <div className={`logo ${small ? 'small' : ''}`}>
    <svg viewBox="0 0 48 32" width={small ? 34 : 44}>
      <circle cx="24" cy="16" r="9" fill="#f5a623" />
      <path d="M2 24c8-8 14-8 22-2s16 4 22-4v10H2z" fill="#1fa463" />
    </svg>
    <div><b>Mpumalanga</b><i>— TOURISM —</i></div>
  </div>
);

export const img = (n) => `/images/${n}.jpg`;
export function Header({ title, onBack, right, photo }) {
  return (
    <div className={`header ${photo ? 'photo' : ''}`} style={photo ? { '--bg': `url(${img(photo)})` } : undefined}>
      {onBack && <BackButton onClick={onBack} />}
      <h2>{title}</h2>
      <div className="grow" />
      {right}
    </div>
  );
}

export function Page({ title, back, photo, children }) {
  return <div className="screen"><Header photo={photo} title={title} onBack={back} /><div className="sheet">{children}</div></div>;
}

function BackButton({ onClick }) {
  const { t } = useT();
  return <button onClick={onClick} aria-label={t('back')}><Icon d={I.back} /></button>;
}

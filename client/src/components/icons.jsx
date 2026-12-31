// Line icons for the redesign (2026-12-18), replacing emoji in navigation
// and the Обучение/Дашборд screens: one style -- 24px grid, stroke 1.8,
// round caps -- and currentColor, so each icon takes its colour from the
// surrounding text class and works in both themes.
function Svg({ size = 24, strokeWidth = 1.8, className = '', children }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={strokeWidth}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      className={className}
    >
      {children}
    </svg>
  );
}

export const HomeIcon = (p) => (
  <Svg {...p}>
    <path d="M3 11l9-8 9 8" />
    <path d="M5 9.5V20h5v-6h4v6h5V9.5" />
  </Svg>
);
export const CapIcon = (p) => (
  <Svg {...p}>
    <path d="M2 9l10-5 10 5-10 5L2 9z" />
    <path d="M6 11.5V16c0 1.5 2.7 3 6 3s6-1.5 6-3v-4.5" />
  </Svg>
);
export const ChartIcon = (p) => (
  <Svg {...p}>
    <path d="M3 17l6-6 4 4 8-8" />
    <path d="M15 7h6v6" />
  </Svg>
);
export const CardsIcon = (p) => (
  <Svg {...p}>
    <rect x="3" y="6" width="18" height="14" rx="2.5" />
    <path d="M7 6V4.5A1.5 1.5 0 018.5 3h7A1.5 1.5 0 0117 4.5V6" />
  </Svg>
);
export const GearIcon = (p) => (
  <Svg {...p}>
    <path d="M9.78 5.15L10.26 2.15L13.74 2.15L14.22 5.15L16.82 6.65L19.66 5.57L21.40 8.58L19.04 10.50L19.04 13.50L21.40 15.42L19.66 18.43L16.82 17.35L14.22 18.85L13.74 21.85L10.26 21.85L9.78 18.85L7.18 17.35L4.34 18.43L2.60 15.42L4.96 13.50L4.96 10.50L2.60 8.58L4.34 5.57L7.18 6.65Z" />
    <circle cx="12" cy="12" r="3" />
  </Svg>
);
export const SunIcon = (p) => (
  <Svg strokeWidth={2} {...p}>
    <circle cx="12" cy="12" r="4" />
    <path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4" />
  </Svg>
);
export const MoonIcon = (p) => (
  <Svg strokeWidth={2} {...p}>
    <path d="M20 14.5A8 8 0 019.5 4a8 8 0 1010.5 10.5z" />
  </Svg>
);
export const GlobeIcon = (p) => (
  <Svg {...p}>
    <circle cx="12" cy="12" r="9" />
    <path d="M3 12h18" />
    <path d="M12 3c2.6 2.5 3.9 5.5 3.9 9s-1.3 6.5-3.9 9c-2.6-2.5-3.9-5.5-3.9-9s1.3-6.5 3.9-9z" />
  </Svg>
);
export const PenIcon = (p) => (
  <Svg {...p}>
    <path d="M16.5 3.5a2.12 2.12 0 013 3L7 19l-4 1 1-4L16.5 3.5z" />
    <path d="M13 20h8" />
  </Svg>
);
export const CalendarIcon = (p) => (
  <Svg {...p}>
    <rect x="3" y="4.5" width="18" height="16.5" rx="3" />
    <path d="M3 10h18M8 2.5v4M16 2.5v4" />
    <path d="M8 14.5h3M8 17.5h6" />
  </Svg>
);
export const BookIcon = (p) => (
  <Svg {...p}>
    <path d="M4 19.5A2.5 2.5 0 016.5 17H20V3H6.5A2.5 2.5 0 004 5.5v14z" />
    <path d="M4 19.5A2.5 2.5 0 006.5 22H20v-5" />
  </Svg>
);
export const GrammarIcon = (p) => (
  <Svg {...p}>
    <path d="M3 18l4.5-12L12 18" />
    <path d="M4.6 14h5.8" />
    <path d="M15 11.5a2.5 2.5 0 015 0V18" />
    <path d="M20 14.5c-3.2 0-5 .8-5 2.2 0 .9.7 1.5 1.8 1.5 1.6 0 3.2-1.3 3.2-3.7" />
  </Svg>
);
export const TrophyIcon = (p) => (
  <Svg {...p}>
    <path d="M7 4h10v5a5 5 0 01-10 0V4z" />
    <path d="M7 6H4v1.5A3.5 3.5 0 007.3 11M17 6h3v1.5a3.5 3.5 0 01-3.3 3.5" />
    <path d="M12 14v3.5M8.5 21h7M9.5 17.5h5" />
  </Svg>
);
export const MusicIcon = (p) => (
  <Svg {...p}>
    <path d="M9 18V5l11-2v13" />
    <circle cx="6.5" cy="18" r="2.5" />
    <circle cx="17.5" cy="16" r="2.5" />
  </Svg>
);
export const TargetIcon = (p) => (
  <Svg strokeWidth={1.9} {...p}>
    <circle cx="12" cy="12" r="9" />
    <circle cx="12" cy="12" r="5" />
    <circle cx="12" cy="12" r="1" />
  </Svg>
);
export const CheckIcon = (p) => (
  <Svg strokeWidth={2.4} {...p}>
    <path d="M5 12.5l4.5 4.5L19 7.5" />
  </Svg>
);
export const CircleIcon = (p) => (
  <Svg strokeWidth={2} {...p}>
    <circle cx="12" cy="12" r="8" />
  </Svg>
);
export const ChevronRightIcon = (p) => (
  <Svg strokeWidth={2} {...p}>
    <path d="M9 6l6 6-6 6" />
  </Svg>
);
export const ZapIcon = (p) => (
  <Svg {...p}>
    <path d="M13 2L4.5 13.5H12L11 22l8.5-11.5H12L13 2z" />
  </Svg>
);
export const ListCheckIcon = (p) => (
  <Svg {...p}>
    <path d="M10 6h11M10 12h11M10 18h11" />
    <path d="M3 6l1.5 1.5L7 5M3 12l1.5 1.5L7 11M3 18l1.5 1.5L7 17" />
  </Svg>
);
export const ChatIcon = (p) => (
  <Svg {...p}>
    <path d="M21 12a8 8 0 01-11.8 7L4 20.5l1.4-4.6A8 8 0 1121 12z" />
  </Svg>
);
export const DocIcon = (p) => (
  <Svg {...p}>
    <path d="M14 3H7a2 2 0 00-2 2v14a2 2 0 002 2h10a2 2 0 002-2V8l-5-5z" />
    <path d="M14 3v5h5M9 13h6M9 17h6" />
  </Svg>
);
export const FilmIcon = (p) => (
  <Svg {...p}>
    <rect x="3" y="4" width="18" height="16" rx="2.5" />
    <path d="M7 4v16M17 4v16M3 9h4M3 15h4M17 9h4M17 15h4" />
  </Svg>
);
export const UsersIcon = (p) => (
  <Svg {...p}>
    <circle cx="9" cy="8" r="3.5" />
    <path d="M2.5 20a6.5 6.5 0 0113 0" />
    <path d="M16 4.6a3.5 3.5 0 010 6.8M18.5 14.2A6.5 6.5 0 0121.5 20" />
  </Svg>
);

export const BellIcon = (p) => (<Svg {...p}><path d="M18 8a6 6 0 0 0-12 0c0 7-3 7-3 9h18c0-2-3-2-3-9"/><path d="M10 21h4"/></Svg>);

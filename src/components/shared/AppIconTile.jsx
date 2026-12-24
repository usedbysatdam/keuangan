import {
  Apple,
  ArrowDownLeft,
  Award,
  Bell,
  BookOpen,
  Bus,
  CalendarDays,
  Clapperboard,
  Flame,
  Gift,
  Globe,
  GraduationCap,
  HeartPulse,
  House,
  Laptop,
  ListChecks,
  Lock,
  PenTool,
  Play,
  ReceiptText,
  ShieldCheck,
  Signal,
  Sparkles,
  Target,
  Ticket,
  UserRound,
  Utensils,
  Wallet,
  Wifi,
  Zap,
} from "lucide-react";

const ICONS = {
  apple: Apple,
  "arrow-down-left": ArrowDownLeft,
  award: Award,
  bell: Bell,
  "book-open": BookOpen,
  bus: Bus,
  "calendar-days": CalendarDays,
  clapperboard: Clapperboard,
  flame: Flame,
  gift: Gift,
  globe: Globe,
  "graduation-cap": GraduationCap,
  "heart-pulse": HeartPulse,
  house: House,
  laptop: Laptop,
  "list-checks": ListChecks,
  lock: Lock,
  "pen-tool": PenTool,
  play: Play,
  "receipt-text": ReceiptText,
  "shield-check": ShieldCheck,
  signal: Signal,
  sparkles: Sparkles,
  target: Target,
  ticket: Ticket,
  "user-round": UserRound,
  utensils: Utensils,
  wallet: Wallet,
  wifi: Wifi,
  zap: Zap,
};

const BRAND_SVGS = {
  "brand-bpjs": () => (
    <svg viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <circle cx="12" cy="12" r="7.2" stroke="#099c52" strokeWidth="2.4" strokeDasharray="6.5 3.2" />
      <circle cx="12" cy="12" r="4.3" stroke="#1860b4" strokeWidth="2" strokeDasharray="5 2.6" />
      <path d="M12 8.2v7.6M8.2 12h7.6" stroke="#099c52" strokeWidth="2" strokeLinecap="round" />
    </svg>
  ),
  "brand-netflix": () => (
    <svg viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <path d="M6.8 4.2h2.9v15.6H6.8V4.2Z" fill="#b80710" />
      <path d="M14.3 4.2h2.9v15.6h-2.9V4.2Z" fill="#b80710" />
      <path d="M6.8 4.2h2.9l7.5 15.6h-2.9L6.8 4.2Z" fill="#f50914" />
    </svg>
  ),
  "brand-xl": () => (
    <svg viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <path d="M4.6 7l4.1 5-4.1 5h3.1l2.5-3.2L12.7 17h3.1l-4.1-5 4.1-5h-3.1l-2.5 3.2L7.7 7H4.6Z" fill="#0c54b8" />
      <path d="M16.2 7h2.4v7.6h2.7V17h-5.1V7Z" fill="#18a957" />
    </svg>
  ),
  "brand-indihome": () => (
    <svg viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <path d="M4.5 11.4L12 5.4l7.5 6v7.1a1.2 1.2 0 0 1-1.2 1.2H5.7a1.2 1.2 0 0 1-1.2-1.2v-7.1Z" stroke="#fff" strokeWidth="2.1" strokeLinejoin="round" />
      <circle cx="12" cy="13.5" r="2.3" fill="#fff" />
    </svg>
  ),
  "brand-pln": () => (
    <svg viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <path d="M13.6 3.8L7.2 12.6h4.6l-1.4 7.6L16.8 11h-4.6l1.4-7.2Z" fill="#ffe14d" stroke="#fff" strokeWidth="1" strokeLinejoin="round" />
    </svg>
  ),
  "brand-canva": () => (
    <svg viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <circle cx="12" cy="12" r="8.6" fill="#ffffff" />
      <text
        x="12"
        y="14.1"
        textAnchor="middle"
        fill="#00a8b0"
        fontSize="5.4"
        fontWeight="800"
        fontFamily="system-ui, sans-serif"
      >
        Canva
      </text>
    </svg>
  ),
  "brand-apple": () => (
    <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
      <path d="M15.7 12.6c0-2 1.6-3 1.7-3.1-.9-1.4-2.4-1.6-2.9-1.6-1.2-.1-2.4.7-3 .7-.6 0-1.6-.7-2.6-.7-1.3 0-2.6.8-3.3 2-1.4 2.4-.4 6 1 8 .7 1 1.5 2.1 2.5 2 1 0 1.4-.7 2.6-.7 1.2 0 1.6.7 2.6.7 1.1 0 1.8-1 2.4-2 .8-1.1 1.1-2.2 1.1-2.3 0 0-2.1-.8-2.1-3Zm-2-6c.6-.7 1-1.7.9-2.6-.8 0-1.9.6-2.5 1.3-.5.6-1 1.6-.9 2.5 1 .1 1.9-.5 2.5-1.2Z" />
    </svg>
  ),
};

/**
 * App-icon style tile: colourful rounded square with a crisp brand mark or Lucide glyph.
 * Variants live in components.css (.app-icon--*).
 */
export default function AppIconTile({
  icon = "receipt-text",
  variant = "soft-navy",
  size = "md",
  className = "",
}) {
  const BrandSvg = BRAND_SVGS[icon];
  const Icon = ICONS[icon] || ReceiptText;
  return (
    <span
      className={`app-icon app-icon--${size} app-icon--${variant} ${className}`.trim()}
      aria-hidden="true"
    >
      {BrandSvg ? <BrandSvg /> : <Icon strokeWidth={2.25} />}
    </span>
  );
}

export { ICONS as APP_ICON_MAP };

import type { SVGProps } from "react";
type P = SVGProps<SVGSVGElement> & { size?: number };
function base({ size = 20, children, ...rest }: P & { children: React.ReactNode }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" {...rest}>{children}</svg>
  );
}
export const SearchIcon = (p: P) => base({ ...p, children: <><circle cx="11" cy="11" r="7" /><path d="m20 20-3.5-3.5" /></> });
export const CartIcon = (p: P) => base({ ...p, children: <><circle cx="9" cy="20" r="1.4" /><circle cx="17" cy="20" r="1.4" /><path d="M3 3h2l2.4 12.2a1.5 1.5 0 0 0 1.5 1.2h7.9a1.5 1.5 0 0 0 1.5-1.2L20 7H6" /></> });
export const HeartIcon = (p: P) => base({ ...p, children: <path d="M12 20.5C7 16.5 3.5 13.3 3.5 9.6 3.5 6.9 5.6 5 8.1 5c1.6 0 3.1.9 3.9 2.3C12.8 5.9 14.3 5 15.9 5c2.5 0 4.6 1.9 4.6 4.6 0 3.7-3.5 6.9-8.5 10.9Z" /> });
export const HeartFilledIcon = (p: P) => (
  <svg width={p.size ?? 20} height={p.size ?? 20} viewBox="0 0 24 24" fill="currentColor" aria-hidden="true" {...p}><path d="M12 20.5C7 16.5 3.5 13.3 3.5 9.6 3.5 6.9 5.6 5 8.1 5c1.6 0 3.1.9 3.9 2.3C12.8 5.9 14.3 5 15.9 5c2.5 0 4.6 1.9 4.6 4.6 0 3.7-3.5 6.9-8.5 10.9Z" /></svg>
);
export const PlayIcon = (p: P) => (
  <svg width={p.size ?? 20} height={p.size ?? 20} viewBox="0 0 24 24" fill="currentColor" aria-hidden="true" {...p}><path d="M7 4.5v15l13-7.5-13-7.5Z" /></svg>
);
export const DownloadIcon = (p: P) => base({ ...p, children: <><path d="M12 3v12" /><path d="m7 11 5 5 5-5" /><path d="M4 21h16" /></> });
export const TrashIcon = (p: P) => base({ ...p, children: <><path d="M4 7h16" /><path d="M9 7V4h6v3" /><path d="M6 7l1 13h10l1-13" /><path d="M10 11v6M14 11v6" /></> });
export const TrophyIcon = (p: P) => base({ ...p, children: <><path d="M8 21h8M12 17v4M7 4h10v5a5 5 0 0 1-10 0V4Z" /><path d="M7 6H4a2 2 0 0 0 2 4h1M17 6h3a2 2 0 0 1-2 4h-1" /></> });
export const ChevronLeftIcon = (p: P) => base({ ...p, children: <path d="m14 5-7 7 7 7" /> });
export const ChevronRightIcon = (p: P) => base({ ...p, children: <path d="m10 5 7 7-7 7" /> });
export const ChevronDownIcon = (p: P) => base({ ...p, children: <path d="m5 9 7 7 7-7" /> });
export const XIcon = (p: P) => base({ ...p, children: <path d="M5 5l14 14M19 5 5 19" /> });
export const PlusIcon = (p: P) => base({ ...p, children: <path d="M12 5v14M5 12h14" /> });
export const CheckIcon = (p: P) => base({ ...p, children: <path d="m4 12.5 5 5L20 6.5" /> });
export const ThumbsUpIcon = (p: P) => base({ ...p, children: <><path d="M7 11v9H4v-9h3Zm0 0 4-7c1.8 0 3 1.3 3 3l-.6 3H20a1.5 1.5 0 0 1 1.5 1.8l-1 6A2 2 0 0 1 18.5 20H7" /></> });
export const ThumbsDownIcon = (p: P) => base({ ...p, children: <><path d="M17 13V4h3v9h-3Zm0 0-4 7c-1.8 0-3-1.3-3-3l.6-3H4A1.5 1.5 0 0 1 2.5 12.2l1-6A2 2 0 0 1 5.5 4H17" /></> });
export const GamepadIcon = (p: P) => base({ ...p, children: <><path d="M6 9h12a5 5 0 0 1 5 5c0 2.2-1.8 4-4 4-1.2 0-2.3-.5-3-1.4H8C7.3 17.5 6.2 18 5 18c-2.2 0-4-1.8-4-4a5 5 0 0 1 5-5Z" /><path d="M7 12v3M5.5 13.5h3" /><circle cx="16" cy="12.5" r="0.6" fill="currentColor" /><circle cx="18" cy="14.5" r="0.6" fill="currentColor" /></> });
export const UsersIcon = (p: P) => base({ ...p, children: <><circle cx="9" cy="8" r="3.5" /><path d="M3 20c0-3.3 2.7-6 6-6s6 2.7 6 6" /><path d="M16 5a3.5 3.5 0 0 1 0 6.6M21 20c0-2.8-1.9-5.1-4.5-5.8" /></> });
export const ClockIcon = (p: P) => base({ ...p, children: <><circle cx="12" cy="12" r="9" /><path d="M12 7v5l3.5 2" /></> });
export const TagIcon = (p: P) => base({ ...p, children: <><path d="M3 12V4h8l9 9-8 8-9-9Z" /><circle cx="7.5" cy="8.5" r="1.2" fill="currentColor" /></> });
export const ListIcon = (p: P) => base({ ...p, children: <><path d="M8 6h13M8 12h13M8 18h13" /><circle cx="4" cy="6" r="1" fill="currentColor" /><circle cx="4" cy="12" r="1" fill="currentColor" /><circle cx="4" cy="18" r="1" fill="currentColor" /></> });
export const WalletIcon = (p: P) => base({ ...p, children: <><path d="M4 7a2 2 0 0 1 2-2h12v3" /><path d="M4 7v10a2 2 0 0 0 2 2h14a1 1 0 0 0 1-1v-8a1 1 0 0 0-1-1H6a2 2 0 0 1-2-2Z" /><circle cx="16.5" cy="14" r="1.2" fill="currentColor" /></> });
export const MessageIcon = (p: P) => base({ ...p, children: <path d="M21 12a8 8 0 0 1-8 8H4l2-3a8 8 0 1 1 15-5Z" /> });
export const GearIcon = (p: P) => base({ ...p, children: <><circle cx="12" cy="12" r="3.2" /><path d="M12 2.8v3M12 18.2v3M2.8 12h3M18.2 12h3M5.5 5.5l2.1 2.1M16.4 16.4l2.1 2.1M18.5 5.5l-2.1 2.1M7.6 16.4l-2.1 2.1" /></> });
export const LogoutIcon = (p: P) => base({ ...p, children: <><path d="M9 21H6a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h3" /><path d="m16 17 5-5-5-5M21 12H9" /></> });
export const FlameIcon = (p: P) => base({ ...p, children: <path d="M12 3c1 3-2 4.5-2 7a4 4 0 0 0 8 0c0-1.5-.5-2.5-1-3.5 2 1.2 3.5 3.4 3.5 6A8.5 8.5 0 0 1 12 21a8.5 8.5 0 0 1-8.5-8.5C3.5 8 7 5.5 12 3Z" /> });
export const SparkleIcon = (p: P) => base({ ...p, children: <path d="M12 3l1.8 5.2L19 10l-5.2 1.8L12 17l-1.8-5.2L5 10l5.2-1.8L12 3Z" /> });
export const LogoMark = (p: P) => (
  <svg width={p.size ?? 28} height={p.size ?? 28} viewBox="0 0 32 32" fill="none" aria-hidden="true" {...p}>
    <path d="M16 3 28 10v12L16 29 4 22V10L16 3Z" stroke="currentColor" strokeWidth="2" />
    <path d="M16 10v12M10 13l6 3 6-3" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
  </svg>
);

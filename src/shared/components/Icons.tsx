const base = { viewBox: "0 0 24 24", fill: "none", stroke: "currentColor", strokeWidth: 1.7, strokeLinecap: "round", strokeLinejoin: "round" } as const;
export const IconBook = ({ className = "size-6" }) => (<svg {...base} className={className}><path d="M12 6c-2-1.5-5-2-8-1.5v13c3-.5 6 0 8 1.5M12 6c2-1.5 5-2 8-1.5v13c-3-.5-6 0-8 1.5M12 6v13" /></svg>);
export const IconHeadphones = ({ className = "size-6" }) => (<svg {...base} className={className}><path d="M4 15v-3a8 8 0 0 1 16 0v3M4 15h3v5H5a1 1 0 0 1-1-1zM20 15h-3v5h2a1 1 0 0 0 1-1z" /></svg>);
export const IconHeart = ({ className = "size-6" }) => (<svg {...base} className={className}><path d="M12 20s-7-4.4-7-10a4 4 0 0 1 7-2.5A4 4 0 0 1 19 10c0 5.600-7 10-7 10z" /></svg>);
export const IconLibrary = ({ className = "size-6" }) => (<svg {...base} className={className}><path d="M5 4h4v16H5zM11 4h4v16h-4zM17 6l3 .8-3.500 13.200-3-.8" /></svg>);
export const IconSearch = ({ className = "size-5" }) => (<svg {...base} className={className}><circle cx="11" cy="11" r="6.500" /><path d="M16 16l4 4" /></svg>);
export const IconBookmark = ({ className = "size-6" }) => (<svg {...base} className={className}><path d="M6 4h12v16l-6-4-6 4z" /></svg>);
export const OpenQuran = ({ className = "" }: { className?: string }) => (
  <svg viewBox="0 0 120 80" className={className} aria-hidden>
    <path d="M60 22c-14-9-34-10-52-4v46c18-6 38-5 52 4z" fill="#5a3b1e" />
    <path d="M60 22c14-9 34-10 52-4v46c-18-6-38-5-52 4z" fill="#6d4824" />
    <path d="M60 28c-13-8-30-9-46-4v38c16-5 33-4 46 4z" fill="#f7ecd2" />
    <path d="M60 28c13-8 30-9 46-4v38c-16-5-33-4-46 4z" fill="#fbf3de" />
    <g stroke="#c79a4b" strokeWidth="1.600" strokeLinecap="round" opacity=".8">
      <path d="M22 36c10-2 20-1 30 3M22 44c10-2 20-1 30 3M22 52c10-2 20-1 30 3M98 36c-10-2-20-1-30 3M98 44c-10-2-20-1-30 3M98 52c-10-2-20-1-30 3" />
    </g>
    <path d="M60 22v46" stroke="#3e2c1a" strokeWidth="2" />
  </svg>
);
const fill = { viewBox: "0 0 24 24", fill: "currentColor" } as const;
export const IconPlay = ({ className = "size-5" }) => (<svg {...fill} className={className}><path d="M8 5.500v13a1 1 0 0 0 1.500.9l10.500-6.500a1 1 0 0 0 0-1.800L9.500 4.600A1 1 0 0 0 8 5.500z" /></svg>);
export const IconPause = ({ className = "size-5" }) => (<svg {...fill} className={className}><rect x="6" y="5" width="4.500" height="14" rx="1.200" /><rect x="13.500" y="5" width="4.500" height="14" rx="1.200" /></svg>);
export const IconNext = ({ className = "size-5" }) => (<svg {...fill} className={className}><path d="M6 6.500v11a1 1 0 0 0 1.600.8l7-5.500a1 1 0 0 0 0-1.600l-7-5.500A1 1 0 0 0 6 6.500zM17 6h2v12h-2z" /></svg>);
export const IconPrev = ({ className = "size-5" }) => (<svg {...fill} className={className}><path d="M18 6.500v11a1 1 0 0 1-1.600.8l-7-5.500a1 1 0 0 1 0-1.600l7-5.500A1 1 0 0 1 18 6.500zM5 6h2v12H5z" /></svg>);
export const IconRepeat = ({ className = "size-5" }) => (<svg {...base} className={className}><path d="M17 3l3 3-3 3M4 11V9a3 3 0 0 1 3-3h13M7 21l-3-3 3-3M20 13v2a3 3 0 0 1-3 3H4" /></svg>);
export const IconShuffle = ({ className = "size-5" }) => (<svg {...base} className={className}><path d="M16 3h5v5M4 20L21 3M21 16v5h-5M15 15l6 6M4 4l5 5" /></svg>);
export const IconBookmarkFill = ({ className = "size-6", on = false }: { className?: string; on?: boolean }) => (
  <svg viewBox="0 0 24 24" className={className} fill={on ? "currentColor" : "none"} stroke="currentColor" strokeWidth="1.7" strokeLinejoin="round" strokeLinecap="round"><path d="M6 4h12v16l-6-4-6 4z" /></svg>
);
export const HeartFill = ({ className = "size-5" }) => (<svg {...fill} className={className}><path d="M12 20.500s-7.500-4.700-7.500-10.500A4.300 4.300 0 0 1 12 7.500 4.300 4.300 0 0 1 19.500 10c0 5.800-7.500 10.500-7.500 10.500z" /></svg>);
export const IconTrash = ({ className = "size-5" }) => (<svg {...base} className={className}><path d="M4 7h16M10 7V4h4v3M6.500 7l.8 13h9.400l.8-13M10 11v6M14 11v6" /></svg>);
export const IconShare = ({ className = "size-5" }) => (<svg {...base} className={className}><circle cx="18" cy="5" r="2.500" /><circle cx="6" cy="12" r="2.500" /><circle cx="18" cy="19" r="2.500" /><path d="M8.200 10.800l7.600-4.600M8.200 13.200l7.600 4.600" /></svg>);
export const IconDownload = ({ className = "size-5" }) => (<svg {...base} className={className}><path d="M12 4v11M7 11l5 5 5-5M5 20h14" /></svg>);
export const IconMail = ({ className = "size-5" }) => (<svg {...base} className={className}><rect x="3.500" y="5.500" width="17" height="13" rx="2.500" /><path d="M4 7.500l8 6 8-6" /></svg>);
export const IconChat = ({ className = "size-5" }) => (<svg {...base} className={className}><path d="M5 5h14a1.500 1.500 0 0 1 1.500 1.500v8A1.500 1.500 0 0 1 19 16h-7l-4.500 3.500V16H5a1.500 1.500 0 0 1-1.500-1.500v-8A1.500 1.500 0 0 1 5 5z" /></svg>);
export const IconPhone = ({ className = "size-5" }) => (<svg {...base} className={className}><path d="M5 4h4l1.500 4-2 1.200a11 11 0 0 0 5.300 5.300L15 12.500l4 1.500v4a1.500 1.500 0 0 1-1.500 1.500A14.500 14.500 0 0 1 3.500 5.500 1.500 1.500 0 0 1 5 4z" /></svg>);
export const IconChevron = ({ className = "size-5" }) => (<svg {...base} className={className}><path d="M15 6l-6 6 6 6" /></svg>);
export const IconPin = ({ className = "size-4" }) => (<svg {...base} className={className}><path d="M12 21s-6-5.500-6-11a6 6 0 0 1 12 0c0 5.500-6 11-6 11z" /><circle cx="12" cy="10" r="2.200" /></svg>);
export const IconCheck = ({ className = "size-5", on = false }: { className?: string; on?: boolean }) => (<svg viewBox="0 0 24 24" className={className} fill={on ? "currentColor" : "none"} stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="12" r="8.500" /><path d={on ? "M8.500 12.300l2.500 2.500 4.500-5" : "M8.500 12.300l2.500 2.500 4.500-5"} stroke={on ? "#fffdf8" : "currentColor"} /></svg>);
export const IconLoop = ({ className = "size-5" }) => (<svg {...base} className={className}><path d="M17 3l3 3-3 3M4 11V9a3 3 0 0 1 3-3h13M7 21l-3-3 3-3M20 13v2a3 3 0 0 1-3 3H4" /><path d="M11.500 10.500l1-1v5" /></svg>);

export const IconDua = ({ className = "size-6" }) => (<svg {...base} className={className}><path d="M4 13c2 0 3 1 4 2l2-2M20 13c-2 0-3 1-4 2l-2-2M8 15l2.500 3.500h3L16 15M12 4v5M9.500 6.500L12 9l2.500-2.500" /></svg>);
export const IconBeads = ({ className = "size-6" }) => (<svg {...base} className={className}><circle cx="12" cy="5" r="1.800" /><circle cx="17.500" cy="8" r="1.800" /><circle cx="18" cy="14.500" r="1.800" /><circle cx="12" cy="19" r="1.800" /><circle cx="6" cy="14.500" r="1.800" /><circle cx="6.500" cy="8" r="1.800" /></svg>);

'use client';

import React from 'react';

export interface AnimatedIconProps {
  size?: number;
  className?: string;
  active?: boolean;
  strokeWidth?: number;
}

const baseSvgProps = (size: number, className: string, active: boolean) => ({
  width: size,
  height: size,
  viewBox: '0 0 24 24',
  fill: 'none',
  xmlns: 'http://www.w3.org/2000/svg',
  className: `nay-ico shrink-0 ${active ? 'nay-ico-active' : ''} ${className}`.trim(),
  'aria-hidden': true as const,
});

/** 1. Dashboard — 4 curved squircle tiles; top-right tile lifts & tilts */
export function DashboardAnimIcon({ size = 18, className = '', active = false, strokeWidth = 1.8 }: AnimatedIconProps) {
  return (
    <svg {...baseSvgProps(size, className, active)}>
      <rect x="3" y="3" width="7.5" height="7.5" rx="2.4" fill="currentColor" fillOpacity="0.16" stroke="currentColor" strokeWidth={strokeWidth} />
      <rect x="13.5" y="3" width="7.5" height="7.5" rx="2.4" fill="currentColor" fillOpacity="0.24" stroke="currentColor" strokeWidth={strokeWidth} className="nay-ico-lift-tr" />
      <rect x="3" y="13.5" width="7.5" height="7.5" rx="2.4" stroke="currentColor" strokeWidth={strokeWidth} />
      <rect x="13.5" y="13.5" width="7.5" height="7.5" rx="2.4" fill="currentColor" fillOpacity="0.12" stroke="currentColor" strokeWidth={strokeWidth} />
    </svg>
  );
}

/** 2. Analytics — 3 curved bars that stagger-bounce upward */
export function AnalyticsAnimIcon({ size = 18, className = '', active = false, strokeWidth = 1.8 }: AnimatedIconProps) {
  return (
    <svg {...baseSvgProps(size, className, active)}>
      <rect x="3.5" y="3.5" width="17" height="17" rx="4.5" fill="currentColor" fillOpacity="0.1" stroke="currentColor" strokeWidth={strokeWidth} />
      <path d="M8.5 16.5V12.5" stroke="currentColor" strokeWidth={strokeWidth + 0.3} strokeLinecap="round" className="nay-ico-bar-1" />
      <path d="M12 16.5V8.5" stroke="currentColor" strokeWidth={strokeWidth + 0.3} strokeLinecap="round" className="nay-ico-bar-2" />
      <path d="M15.5 16.5V10.5" stroke="currentColor" strokeWidth={strokeWidth + 0.3} strokeLinecap="round" className="nay-ico-bar-3" />
    </svg>
  );
}

/** 3. Orders — Luxury curved shopping bag that sways from its handle */
export function OrdersBagAnimIcon({ size = 18, className = '', active = false, strokeWidth = 1.8 }: AnimatedIconProps) {
  return (
    <svg {...baseSvgProps(size, className, active)}>
      <g className="nay-ico-sway">
        <path
          d="M6.2 8.2C6.4 6.9 7.5 6 8.8 6H15.2C16.5 6 17.6 6.9 17.8 8.2L19 16.2C19.3 18.2 17.8 20 15.8 20H8.2C6.2 20 4.7 18.2 5 16.2L6.2 8.2Z"
          fill="currentColor"
          fillOpacity="0.16"
          stroke="currentColor"
          strokeWidth={strokeWidth}
          strokeLinejoin="round"
        />
        <path
          d="M9 8.5V6.2C9 4.5 10.3 3.2 12 3.2C13.7 3.2 15 4.5 15 6.2V8.5"
          stroke="currentColor"
          strokeWidth={strokeWidth}
          strokeLinecap="round"
        />
        <circle cx="9.6" cy="11.5" r="0.9" fill="currentColor" />
        <circle cx="14.4" cy="11.5" r="0.9" fill="currentColor" />
      </g>
    </svg>
  );
}

/** 4. SAV & Support — Curved headset with gentle wave pulse */
export function HeadphonesAnimIcon({ size = 18, className = '', active = false, strokeWidth = 1.8 }: AnimatedIconProps) {
  return (
    <svg {...baseSvgProps(size, className, active)}>
      <path d="M4.5 13V11.8C4.5 7.5 7.9 4 12 4C16.1 4 19.5 7.5 19.5 11.8V13" stroke="currentColor" strokeWidth={strokeWidth} strokeLinecap="round" />
      <rect x="3.5" y="12.5" width="3.8" height="6.2" rx="1.9" fill="currentColor" fillOpacity="0.18" stroke="currentColor" strokeWidth={strokeWidth} className="nay-ico-tilt-l" />
      <rect x="16.7" y="12.5" width="3.8" height="6.2" rx="1.9" fill="currentColor" fillOpacity="0.18" stroke="currentColor" strokeWidth={strokeWidth} className="nay-ico-tilt-r" />
      <path d="M18.5 18.5C18.5 20 17.1 20.8 15 20.8H13.5" stroke="currentColor" strokeWidth={strokeWidth} strokeLinecap="round" />
    </svg>
  );
}

/** 5. Perfume Flacon (Bespoke Maison NAY Tester/Bottle) — Mist drifts upward */
export function PerfumeFlaskAnimIcon({ size = 18, className = '', active = false, strokeWidth = 1.8 }: AnimatedIconProps) {
  return (
    <svg {...baseSvgProps(size, className, active)}>
      <rect x="6.5" y="9" width="11" height="11.5" rx="3.2" fill="currentColor" fillOpacity="0.16" stroke="currentColor" strokeWidth={strokeWidth} />
      <path d="M9.5 9V6.8C9.5 6.1 10.1 5.5 10.8 5.5H13.2C13.9 5.5 14.5 6.1 14.5 6.8V9" stroke="currentColor" strokeWidth={strokeWidth} />
      <path d="M10.8 5.5V4.2C10.8 3.6 11.3 3.2 12 3.2C12.7 3.2 13.2 3.6 13.2 4.2V5.5" stroke="currentColor" strokeWidth={strokeWidth} />
      <rect x="9.2" y="12.5" width="5.6" height="4.2" rx="1.1" fill="currentColor" fillOpacity="0.22" stroke="currentColor" strokeWidth={strokeWidth - 0.3} />
      <circle cx="16.8" cy="4.2" r="0.9" fill="currentColor" className="nay-ico-mist-1" />
      <circle cx="19" cy="6.2" r="0.7" fill="currentColor" className="nay-ico-mist-2" />
    </svg>
  );
}

/** 6. Gift Coffret — Lid pops up & tilts gently */
export function GiftBoxAnimIcon({ size = 18, className = '', active = false, strokeWidth = 1.8 }: AnimatedIconProps) {
  return (
    <svg {...baseSvgProps(size, className, active)}>
      <path d="M5 11.5H19V17.5C19 19.2 17.7 20.5 16 20.5H8C6.3 20.5 5 19.2 5 17.5V11.5Z" fill="currentColor" fillOpacity="0.15" stroke="currentColor" strokeWidth={strokeWidth} />
      <path d="M12 11.5V20.5" stroke="currentColor" strokeWidth={strokeWidth} />
      <g className="nay-ico-lid">
        <rect x="3.5" y="7.5" width="17" height="4" rx="1.5" fill="currentColor" fillOpacity="0.22" stroke="currentColor" strokeWidth={strokeWidth} />
        <path d="M12 7.5C12 5.4 10.6 3.8 9 3.8C7.8 3.8 7 4.6 7 5.6C7 6.7 8.1 7.5 10.2 7.5H12Z" stroke="currentColor" strokeWidth={strokeWidth - 0.1} />
        <path d="M12 7.5C12 5.4 13.4 3.8 15 3.8C16.2 3.8 17 4.6 17 5.6C17 6.7 15.9 7.5 13.8 7.5H12Z" stroke="currentColor" strokeWidth={strokeWidth - 0.1} />
      </g>
    </svg>
  );
}

/** 7. Original Sealed Box — Isometric 3D cube lifts slightly */
export function OriginalBoxAnimIcon({ size = 18, className = '', active = false, strokeWidth = 1.8 }: AnimatedIconProps) {
  return (
    <svg {...baseSvgProps(size, className, active)}>
      <g className="nay-ico-float">
        <path d="M12 3L20 7.5V16.5L12 21L4 16.5V7.5L12 3Z" fill="currentColor" fillOpacity="0.14" stroke="currentColor" strokeWidth={strokeWidth} strokeLinejoin="round" />
        <path d="M4 7.5L12 12L20 7.5" stroke="currentColor" strokeWidth={strokeWidth} strokeLinejoin="round" />
        <path d="M12 12V21" stroke="currentColor" strokeWidth={strokeWidth} />
      </g>
    </svg>
  );
}

/** 8. Master Qualité — Dual precision layered cards; front glides diagonally */
export function MasterQualityAnimIcon({ size = 18, className = '', active = false, strokeWidth = 1.8 }: AnimatedIconProps) {
  return (
    <svg {...baseSvgProps(size, className, active)}>
      <rect x="4" y="4" width="11.5" height="11.5" rx="3" fill="currentColor" fillOpacity="0.12" stroke="currentColor" strokeWidth={strokeWidth} />
      <rect x="8.5" y="8.5" width="11.5" height="11.5" rx="3" fill="currentColor" fillOpacity="0.22" stroke="currentColor" strokeWidth={strokeWidth} className="nay-ico-shift-br" />
    </svg>
  );
}

/** 9. Inventory & Stock — Stacked shelves / warehouse cubes */
export function InventoryBoxesAnimIcon({ size = 18, className = '', active = false, strokeWidth = 1.8 }: AnimatedIconProps) {
  return (
    <svg {...baseSvgProps(size, className, active)}>
      <rect x="3.5" y="13" width="7.2" height="7.2" rx="2" fill="currentColor" fillOpacity="0.16" stroke="currentColor" strokeWidth={strokeWidth} />
      <rect x="13.3" y="13" width="7.2" height="7.2" rx="2" fill="currentColor" fillOpacity="0.16" stroke="currentColor" strokeWidth={strokeWidth} />
      <rect x="8.4" y="3.8" width="7.2" height="7.2" rx="2" fill="currentColor" fillOpacity="0.24" stroke="currentColor" strokeWidth={strokeWidth} className="nay-ico-drop" />
    </svg>
  );
}

/** 10. Suppliers — Handshake / partner badge */
export function SuppliersAnimIcon({ size = 18, className = '', active = false, strokeWidth = 1.8 }: AnimatedIconProps) {
  return (
    <svg {...baseSvgProps(size, className, active)}>
      <g className="nay-ico-sway">
        <path d="M3.5 11.5L7.5 7.5C8.5 6.5 10.1 6.5 11.1 7.5L12 8.4L12.9 7.5C13.9 6.5 15.5 6.5 16.5 7.5L20.5 11.5" stroke="currentColor" strokeWidth={strokeWidth} strokeLinecap="round" strokeLinejoin="round" />
        <path d="M5 13L10.2 18.2C11.2 19.2 12.8 19.2 13.8 18.2L19 13" fill="currentColor" fillOpacity="0.14" stroke="currentColor" strokeWidth={strokeWidth} strokeLinecap="round" strokeLinejoin="round" />
      </g>
    </svg>
  );
}

/** 11. Finance & Revenue — Rising curve + gliding arrow */
export function FinanceTrendAnimIcon({ size = 18, className = '', active = false, strokeWidth = 1.8 }: AnimatedIconProps) {
  return (
    <svg {...baseSvgProps(size, className, active)}>
      <path d="M3.5 17.5L9.2 11.8L13.2 15.2L20 7.5" stroke="currentColor" strokeWidth={strokeWidth} strokeLinecap="round" strokeLinejoin="round" className="nay-ico-draw" />
      <path d="M15.2 7.5H20V12.3" stroke="currentColor" strokeWidth={strokeWidth} strokeLinecap="round" strokeLinejoin="round" className="nay-ico-lift-tr" />
      <circle cx="9.2" cy="11.8" r="1.4" fill="currentColor" fillOpacity="0.35" />
    </svg>
  );
}

/** 12. Bills & Receipts — Curved invoice + lines */
export function ReceiptAnimIcon({ size = 18, className = '', active = false, strokeWidth = 1.8 }: AnimatedIconProps) {
  return (
    <svg {...baseSvgProps(size, className, active)}>
      <g className="nay-ico-float">
        <path d="M6 4.5C6 3.7 6.7 3 7.5 3H16.5C17.3 3 18 3.7 18 4.5V20.5L15.5 18.8L13.5 20.5L12 19L10.5 20.5L8.5 18.8L6 20.5V4.5Z" fill="currentColor" fillOpacity="0.14" stroke="currentColor" strokeWidth={strokeWidth} strokeLinejoin="round" />
        <path d="M9 8.5H15" stroke="currentColor" strokeWidth={strokeWidth} strokeLinecap="round" />
        <path d="M9 12.5H13.5" stroke="currentColor" strokeWidth={strokeWidth} strokeLinecap="round" />
      </g>
    </svg>
  );
}

/** 13. Luxury Brands Crown — Royal tilt */
export function CrownAnimIcon({ size = 18, className = '', active = false, strokeWidth = 1.8 }: AnimatedIconProps) {
  return (
    <svg {...baseSvgProps(size, className, active)}>
      <g className="nay-ico-sway">
        <path d="M3.8 17.5L5.2 8L9.5 11.5L12 6L14.5 11.5L18.8 8L20.2 17.5C20.3 18.4 19.6 19.2 18.7 19.2H5.3C4.4 19.2 3.7 18.4 3.8 17.5Z" fill="currentColor" fillOpacity="0.18" stroke="currentColor" strokeWidth={strokeWidth} strokeLinejoin="round" />
      </g>
    </svg>
  );
}

/** 14. Wallet & Expenses — Curved purse + clasp */
export function WalletAnimIcon({ size = 18, className = '', active = false, strokeWidth = 1.8 }: AnimatedIconProps) {
  return (
    <svg {...baseSvgProps(size, className, active)}>
      <rect x="3.5" y="6" width="17" height="13.5" rx="3.5" fill="currentColor" fillOpacity="0.14" stroke="currentColor" strokeWidth={strokeWidth} />
      <path d="M14.5 11H20.5V14.8H14.5C13.5 14.8 12.8 14 12.8 12.9C12.8 11.8 13.5 11 14.5 11Z" fill="currentColor" fillOpacity="0.22" stroke="currentColor" strokeWidth={strokeWidth} className="nay-ico-slide-r" />
      <circle cx="15.3" cy="12.9" r="0.9" fill="currentColor" />
    </svg>
  );
}

/** 15. Users / CRM / Team — Dual curved silhouettes */
export function UsersAnimIcon({ size = 18, className = '', active = false, strokeWidth = 1.8 }: AnimatedIconProps) {
  return (
    <svg {...baseSvgProps(size, className, active)}>
      <circle cx="9.5" cy="8" r="3.2" fill="currentColor" fillOpacity="0.18" stroke="currentColor" strokeWidth={strokeWidth} />
      <path d="M3.8 19.5C3.8 16.3 6.3 14.2 9.5 14.2C12.7 14.2 15.2 16.3 15.2 19.5" stroke="currentColor" strokeWidth={strokeWidth} strokeLinecap="round" />
      <g className="nay-ico-slide-r">
        <circle cx="16.2" cy="8.8" r="2.3" stroke="currentColor" strokeWidth={strokeWidth - 0.1} />
        <path d="M16.5 14.5C18.6 14.8 20.2 16.4 20.2 19" stroke="currentColor" strokeWidth={strokeWidth - 0.1} strokeLinecap="round" />
      </g>
    </svg>
  );
}

/** 16. Megaphone / Ads — Broadcast wave ripple */
export function MegaphoneAnimIcon({ size = 18, className = '', active = false, strokeWidth = 1.8 }: AnimatedIconProps) {
  return (
    <svg {...baseSvgProps(size, className, active)}>
      <g className="nay-ico-tilt-l">
        <path d="M4 10.5C4 9.5 4.8 8.7 5.8 8.7H9.5L16.5 5.2V17.8L9.5 14.3H5.8C4.8 14.3 4 13.5 4 12.5V10.5Z" fill="currentColor" fillOpacity="0.16" stroke="currentColor" strokeWidth={strokeWidth} strokeLinejoin="round" />
        <path d="M7.5 14.3L8.8 19" stroke="currentColor" strokeWidth={strokeWidth} strokeLinecap="round" />
      </g>
      <path d="M19.2 9.2C20.2 10.4 20.2 12.6 19.2 13.8" stroke="currentColor" strokeWidth={strokeWidth} strokeLinecap="round" className="nay-ico-wave" />
    </svg>
  );
}

/** 17. Star VIP — Gentle micro-spin & scale */
export function StarVipAnimIcon({ size = 18, className = '', active = false, strokeWidth = 1.8 }: AnimatedIconProps) {
  return (
    <svg {...baseSvgProps(size, className, active)}>
      <path
        d="M12 3.5L14.6 8.8L20.4 9.6L16.2 13.7L17.2 19.5L12 16.7L6.8 19.5L7.8 13.7L3.6 9.6L9.4 8.8L12 3.5Z"
        fill="currentColor"
        fillOpacity="0.18"
        stroke="currentColor"
        strokeWidth={strokeWidth}
        strokeLinejoin="round"
        className="nay-ico-spin-pop"
      />
    </svg>
  );
}

/** 18. Tasks & Missions — Curved box + drawing checkmark */
export function TasksAnimIcon({ size = 18, className = '', active = false, strokeWidth = 1.8 }: AnimatedIconProps) {
  return (
    <svg {...baseSvgProps(size, className, active)}>
      <rect x="3.8" y="3.8" width="16.4" height="16.4" rx="4.2" fill="currentColor" fillOpacity="0.14" stroke="currentColor" strokeWidth={strokeWidth} />
      <path d="M8.5 12.2L10.8 14.5L15.8 9.3" stroke="currentColor" strokeWidth={strokeWidth + 0.2} strokeLinecap="round" strokeLinejoin="round" className="nay-ico-check" />
    </svg>
  );
}

/** 19. Chat / Messages — Curved bubble with sequential typing dots */
export function ChatBubbleAnimIcon({ size = 18, className = '', active = false, strokeWidth = 1.8 }: AnimatedIconProps) {
  return (
    <svg {...baseSvgProps(size, className, active)}>
      <path d="M12 4C7.3 4 3.5 7.3 3.5 11.4C3.5 13.4 4.4 15.2 5.9 16.5L4.8 20L8.8 18.4C9.8 18.7 10.9 18.9 12 18.9C16.7 18.9 20.5 15.6 20.5 11.4C20.5 7.3 16.7 4 12 4Z" fill="currentColor" fillOpacity="0.15" stroke="currentColor" strokeWidth={strokeWidth} strokeLinejoin="round" />
      <circle cx="8.8" cy="11.5" r="1" fill="currentColor" className="nay-ico-dot-1" />
      <circle cx="12" cy="11.5" r="1" fill="currentColor" className="nay-ico-dot-2" />
      <circle cx="15.2" cy="11.5" r="1" fill="currentColor" className="nay-ico-dot-3" />
    </svg>
  );
}

/** 20. Bell Notification — Authentic pendulum ring on hover or active */
export function BellAnimIcon({ size = 18, className = '', active = false, strokeWidth = 1.8 }: AnimatedIconProps) {
  return (
    <svg {...baseSvgProps(size, className, active)}>
      <g className="nay-ico-ring">
        <path d="M18 10.2C18 6.8 15.3 4 12 4C8.7 4 6 6.8 6 10.2C6 14 4.4 15.5 3.8 16.2C3.5 16.6 3.8 17.2 4.3 17.2H19.7C20.2 17.2 20.5 16.6 20.2 16.2C19.6 15.5 18 14 18 10.2Z" fill="currentColor" fillOpacity="0.16" stroke="currentColor" strokeWidth={strokeWidth} strokeLinejoin="round" />
        <path d="M9.8 19.6C10.4 20.4 11.2 20.8 12 20.8C12.8 20.8 13.6 20.4 14.2 19.6" stroke="currentColor" strokeWidth={strokeWidth} strokeLinecap="round" />
      </g>
    </svg>
  );
}

/** 21. Inbox — Incoming arrow drops cleanly into curved tray */
export function InboxAnimIcon({ size = 18, className = '', active = false, strokeWidth = 1.8 }: AnimatedIconProps) {
  return (
    <svg {...baseSvgProps(size, className, active)}>
      <path d="M4 13.5H8.5L10 15.8H14L15.5 13.5H20V17.5C20 19.2 18.7 20.5 17 20.5H7C5.3 20.5 4 19.2 4 17.5V13.5Z" fill="currentColor" fillOpacity="0.16" stroke="currentColor" strokeWidth={strokeWidth} strokeLinejoin="round" />
      <g className="nay-ico-drop">
        <path d="M12 4V11.5" stroke="currentColor" strokeWidth={strokeWidth} strokeLinecap="round" />
        <path d="M9 8.8L12 11.8L15 8.8" stroke="currentColor" strokeWidth={strokeWidth} strokeLinecap="round" strokeLinejoin="round" />
      </g>
    </svg>
  );
}

/** 22. Storefront — Boutique awning lifts softly */
export function StorefrontAnimIcon({ size = 18, className = '', active = false, strokeWidth = 1.8 }: AnimatedIconProps) {
  return (
    <svg {...baseSvgProps(size, className, active)}>
      <path d="M5 10.5V18.5C5 19.6 5.9 20.5 7 20.5H17C18.1 20.5 19 19.6 19 18.5V10.5" fill="currentColor" fillOpacity="0.12" stroke="currentColor" strokeWidth={strokeWidth} />
      <path d="M9.8 20.5V15.5C9.8 14.7 10.4 14 11.2 14H12.8C13.6 14 14.2 14.7 14.2 15.5V20.5" stroke="currentColor" strokeWidth={strokeWidth} />
      <path d="M3.5 9.2L5.2 4.5H18.8L20.5 9.2C20.5 10.6 19.3 11.5 18 11.5C16.8 11.5 15.8 10.7 15.5 9.6C15.1 10.7 14 11.5 12 11.5C10 11.5 8.9 10.7 8.5 9.6C8.2 10.7 7.2 11.5 6 11.5C4.7 11.5 3.5 10.6 3.5 9.2Z" fill="currentColor" fillOpacity="0.2" stroke="currentColor" strokeWidth={strokeWidth} strokeLinejoin="round" className="nay-ico-lid" />
    </svg>
  );
}

/** 23. Health / Activity Pulse — ECG wave glides */
export function HeartPulseAnimIcon({ size = 18, className = '', active = false, strokeWidth = 1.8 }: AnimatedIconProps) {
  return (
    <svg {...baseSvgProps(size, className, active)}>
      <rect x="3.5" y="4.5" width="17" height="15" rx="4" fill="currentColor" fillOpacity="0.12" stroke="currentColor" strokeWidth={strokeWidth} />
      <path d="M6 12H8.8L10.4 8.5L13.3 15.5L15 12H18" stroke="currentColor" strokeWidth={strokeWidth} strokeLinecap="round" strokeLinejoin="round" className="nay-ico-draw" />
    </svg>
  );
}

/** 24. Appearance Palette — Artist palette gently pivots */
export function PaletteAnimIcon({ size = 18, className = '', active = false, strokeWidth = 1.8 }: AnimatedIconProps) {
  return (
    <svg {...baseSvgProps(size, className, active)}>
      <g className="nay-ico-spin-pop">
        <path d="M12 3.5C7.3 3.5 3.5 7.3 3.5 12C3.5 16.7 7.3 20.5 12 20.5C13.2 20.5 14 19.7 14 18.6C14 18 13.8 17.5 13.5 17.1C13.2 16.7 13 16.2 13 15.7C13 14.7 13.8 14 14.8 14H16.5C18.8 14 20.5 12.2 20.5 9.9C20.5 6.3 16.7 3.5 12 3.5Z" fill="currentColor" fillOpacity="0.16" stroke="currentColor" strokeWidth={strokeWidth} />
        <circle cx="8.2" cy="10.2" r="1.1" fill="currentColor" />
        <circle cx="11.5" cy="7.8" r="1.1" fill="currentColor" />
        <circle cx="15.5" cy="9.2" r="1.1" fill="currentColor" />
      </g>
    </svg>
  );
}

/** 25. Settings Gear — Silky 60° precision gear rotation */
export function SettingsGearAnimIcon({ size = 18, className = '', active = false, strokeWidth = 1.8 }: AnimatedIconProps) {
  return (
    <svg {...baseSvgProps(size, className, active)}>
      <g className="nay-ico-gear">
        <circle cx="12" cy="12" r="3.2" fill="currentColor" fillOpacity="0.2" stroke="currentColor" strokeWidth={strokeWidth} />
        <path d="M12 3.5V5.5M12 18.5V20.5M4.6 7.8L6.4 8.8M17.6 15.2L19.4 16.2M4.6 16.2L6.4 15.2M17.6 8.8L19.4 7.8" stroke="currentColor" strokeWidth={strokeWidth} strokeLinecap="round" />
        <circle cx="12" cy="12" r="6.8" stroke="currentColor" strokeWidth={strokeWidth} strokeDasharray="3.2 2.4" />
      </g>
    </svg>
  );
}

/** 26. Search Magnifier — Smooth inspect zoom & tilt */
export function SearchAnimIcon({ size = 18, className = '', active = false, strokeWidth = 1.8 }: AnimatedIconProps) {
  return (
    <svg {...baseSvgProps(size, className, active)}>
      <g className="nay-ico-tilt-l">
        <circle cx="11" cy="11" r="6.5" fill="currentColor" fillOpacity="0.14" stroke="currentColor" strokeWidth={strokeWidth} />
        <path d="M16 16L20 20" stroke="currentColor" strokeWidth={strokeWidth + 0.2} strokeLinecap="round" />
      </g>
    </svg>
  );
}

/** 27. Theme Sun / Moon — Smooth rotation & rock */
export function SunAnimIcon({ size = 18, className = '', active = false, strokeWidth = 1.8 }: AnimatedIconProps) {
  return (
    <svg {...baseSvgProps(size, className, active)}>
      <g className="nay-ico-gear">
        <circle cx="12" cy="12" r="4.2" fill="currentColor" fillOpacity="0.22" stroke="currentColor" strokeWidth={strokeWidth} />
        <path d="M12 3V5M12 19V21M3 12H5M19 12H21M5.6 5.6L7.1 7.1M16.9 16.9L18.4 18.4M18.4 5.6L16.9 7.1M7.1 16.9L5.6 18.4" stroke="currentColor" strokeWidth={strokeWidth} strokeLinecap="round" />
      </g>
    </svg>
  );
}

export function MoonAnimIcon({ size = 18, className = '', active = false, strokeWidth = 1.8 }: AnimatedIconProps) {
  return (
    <svg {...baseSvgProps(size, className, active)}>
      <path d="M19.5 14.2C18.3 14.8 17 15.1 15.5 15.1C11.1 15.1 7.6 11.6 7.6 7.2C7.6 5.8 8 4.4 8.6 3.3C5.3 4.5 3.2 7.8 3.5 11.6C3.9 16.3 7.9 20.1 12.6 20.4C15.9 20.6 18.7 18.8 19.9 16C20.1 15.3 19.9 14.5 19.5 14.2Z" fill="currentColor" fillOpacity="0.18" stroke="currentColor" strokeWidth={strokeWidth} strokeLinejoin="round" className="nay-ico-sway" />
    </svg>
  );
}

/** 28. Logout — Arrow slides cleanly outward */
export function LogoutAnimIcon({ size = 18, className = '', active = false, strokeWidth = 1.8 }: AnimatedIconProps) {
  return (
    <svg {...baseSvgProps(size, className, active)}>
      <path d="M14 4.5H7.5C5.8 4.5 4.5 5.8 4.5 7.5V16.5C4.5 18.2 5.8 19.5 7.5 19.5H14" stroke="currentColor" strokeWidth={strokeWidth} strokeLinecap="round" />
      <g className="nay-ico-slide-r">
        <path d="M10.5 12H19.5" stroke="currentColor" strokeWidth={strokeWidth} strokeLinecap="round" />
        <path d="M16.5 9L19.5 12L16.5 15" stroke="currentColor" strokeWidth={strokeWidth} strokeLinecap="round" strokeLinejoin="round" />
      </g>
    </svg>
  );
}

/** 29. Globe / SEO / Storefront Web — Rotates subtly */
export function GlobeAnimIcon({ size = 18, className = '', active = false, strokeWidth = 1.8 }: AnimatedIconProps) {
  return (
    <svg {...baseSvgProps(size, className, active)}>
      <g className="nay-ico-spin-pop">
        <circle cx="12" cy="12" r="8.2" fill="currentColor" fillOpacity="0.14" stroke="currentColor" strokeWidth={strokeWidth} />
        <ellipse cx="12" cy="12" rx="3.8" ry="8.2" stroke="currentColor" strokeWidth={strokeWidth - 0.1} />
        <path d="M4.2 12H19.8" stroke="currentColor" strokeWidth={strokeWidth - 0.1} />
      </g>
    </svg>
  );
}

/** 30. Target Marketing — Bullseye pulse zoom */
export function TargetAnimIcon({ size = 18, className = '', active = false, strokeWidth = 1.8 }: AnimatedIconProps) {
  return (
    <svg {...baseSvgProps(size, className, active)}>
      <circle cx="12" cy="12" r="8.2" fill="currentColor" fillOpacity="0.12" stroke="currentColor" strokeWidth={strokeWidth} />
      <circle cx="12" cy="12" r="4.6" stroke="currentColor" strokeWidth={strokeWidth} className="nay-ico-spin-pop" />
      <circle cx="12" cy="12" r="1.6" fill="currentColor" />
    </svg>
  );
}

/** 31. Ticket Promo — Gentle sway */
export function TicketAnimIcon({ size = 18, className = '', active = false, strokeWidth = 1.8 }: AnimatedIconProps) {
  return (
    <svg {...baseSvgProps(size, className, active)}>
      <g className="nay-ico-sway">
        <path d="M4 8.5C4 7.4 4.9 6.5 6 6.5H18C19.1 6.5 20 7.4 20 8.5V10.2C18.9 10.2 18 11 18 12C18 13 18.9 13.8 20 13.8V15.5C20 16.6 19.1 17.5 18 17.5H6C4.9 17.5 4 16.6 4 15.5V13.8C5.1 13.8 6 13 6 12C6 11 5.1 10.2 4 10.2V8.5Z" fill="currentColor" fillOpacity="0.15" stroke="currentColor" strokeWidth={strokeWidth} strokeLinejoin="round" />
        <path d="M13.5 6.8V17.2" stroke="currentColor" strokeWidth={strokeWidth - 0.2} strokeDasharray="2 2" />
      </g>
    </svg>
  );
}

/** 32. Send / Campaigns — Paper plane glides diagonally */
export function SendAnimIcon({ size = 18, className = '', active = false, strokeWidth = 1.8 }: AnimatedIconProps) {
  return (
    <svg {...baseSvgProps(size, className, active)}>
      <g className="nay-ico-lift-tr">
        <path d="M20 4L10.5 13.5" stroke="currentColor" strokeWidth={strokeWidth} strokeLinecap="round" />
        <path d="M20 4L14.2 20L10.5 13.5L4 9.8L20 4Z" fill="currentColor" fillOpacity="0.16" stroke="currentColor" strokeWidth={strokeWidth} strokeLinejoin="round" />
      </g>
    </svg>
  );
}

/** 33. History Clock — Hand rotates smoothly */
export function HistoryAnimIcon({ size = 18, className = '', active = false, strokeWidth = 1.8 }: AnimatedIconProps) {
  return (
    <svg {...baseSvgProps(size, className, active)}>
      <circle cx="12" cy="12" r="8.2" fill="currentColor" fillOpacity="0.13" stroke="currentColor" strokeWidth={strokeWidth} />
      <path d="M12 7.5V12L15 13.8" stroke="currentColor" strokeWidth={strokeWidth} strokeLinecap="round" strokeLinejoin="round" className="nay-ico-gear" />
    </svg>
  );
}

/** 34. Alert / Stock Warning — Subtle attention shake */
export function AlertAnimIcon({ size = 18, className = '', active = false, strokeWidth = 1.8 }: AnimatedIconProps) {
  return (
    <svg {...baseSvgProps(size, className, active)}>
      <g className="nay-ico-ring">
        <path d="M10.4 4.8C11.1 3.5 12.9 3.5 13.6 4.8L20 16.5C20.7 17.8 19.8 19.4 18.3 19.4H5.7C4.2 19.4 3.3 17.8 4 16.5L10.4 4.8Z" fill="currentColor" fillOpacity="0.16" stroke="currentColor" strokeWidth={strokeWidth} strokeLinejoin="round" />
        <path d="M12 9.5V13.2" stroke="currentColor" strokeWidth={strokeWidth} strokeLinecap="round" />
        <circle cx="12" cy="16.1" r="0.9" fill="currentColor" />
      </g>
    </svg>
  );
}

/** 35. Sliders / Recommendations — Knobs glide */
export function SlidersAnimIcon({ size = 18, className = '', active = false, strokeWidth = 1.8 }: AnimatedIconProps) {
  return (
    <svg {...baseSvgProps(size, className, active)}>
      <path d="M4.5 7.5H19.5M4.5 16.5H19.5" stroke="currentColor" strokeWidth={strokeWidth} strokeLinecap="round" />
      <circle cx="9.5" cy="7.5" r="2.3" fill="currentColor" fillOpacity="0.22" stroke="currentColor" strokeWidth={strokeWidth} className="nay-ico-slide-r" />
      <circle cx="14.5" cy="16.5" r="2.3" fill="currentColor" fillOpacity="0.22" stroke="currentColor" strokeWidth={strokeWidth} className="nay-ico-slide-l" />
    </svg>
  );
}

/** 36. Mail / Newsletter — Envelope flap opens slightly */
export function MailAnimIcon({ size = 18, className = '', active = false, strokeWidth = 1.8 }: AnimatedIconProps) {
  return (
    <svg {...baseSvgProps(size, className, active)}>
      <rect x="3.5" y="5.5" width="17" height="13" rx="3" fill="currentColor" fillOpacity="0.14" stroke="currentColor" strokeWidth={strokeWidth} />
      <path d="M4.5 7.2L12 12.6L19.5 7.2" stroke="currentColor" strokeWidth={strokeWidth} strokeLinecap="round" strokeLinejoin="round" className="nay-ico-lid" />
    </svg>
  );
}

/** 37. Shield / Risk / Roles — Subtle lift */
export function ShieldAnimIcon({ size = 18, className = '', active = false, strokeWidth = 1.8 }: AnimatedIconProps) {
  return (
    <svg {...baseSvgProps(size, className, active)}>
      <g className="nay-ico-float">
        <path d="M12 3.5L19 6.5V11.8C19 16.2 16 19.4 12 20.8C8 19.4 5 16.2 5 11.8V6.5L12 3.5Z" fill="currentColor" fillOpacity="0.16" stroke="currentColor" strokeWidth={strokeWidth} strokeLinejoin="round" />
        <path d="M9.5 12L11.2 13.7L14.8 10" stroke="currentColor" strokeWidth={strokeWidth} strokeLinecap="round" strokeLinejoin="round" />
      </g>
    </svg>
  );
}

/** 38. Book / Blog / Pages — Smooth float */
export function BookAnimIcon({ size = 18, className = '', active = false, strokeWidth = 1.8 }: AnimatedIconProps) {
  return (
    <svg {...baseSvgProps(size, className, active)}>
      <g className="nay-ico-float">
        <path d="M4.5 5.5C4.5 4.7 5.2 4 6 4H10.5C11.3 4 12 4.7 12 5.5V19.5C12 18.7 11.3 18 10.5 18H6C5.2 18 4.5 18.7 4.5 19.5V5.5Z" fill="currentColor" fillOpacity="0.14" stroke="currentColor" strokeWidth={strokeWidth} strokeLinejoin="round" />
        <path d="M19.5 5.5C19.5 4.7 18.8 4 18 4H13.5C12.7 4 12 4.7 12 5.5V19.5C12 18.7 12.7 18 13.5 18H18C18.8 18 19.5 18.7 19.5 19.5V5.5Z" fill="currentColor" fillOpacity="0.2" stroke="currentColor" strokeWidth={strokeWidth} strokeLinejoin="round" />
      </g>
    </svg>
  );
}

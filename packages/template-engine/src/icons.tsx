import type { ReactNode, SVGProps } from 'react';

/** One thin-stroke icon set for every template, so glyphs never fall back to emoji fonts. */
function Icon({ children, ...rest }: { children: ReactNode } & SVGProps<SVGSVGElement>) {
  return (
    <svg
      viewBox="0 0 24 24"
      width="1em"
      height="1em"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.5}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden
      focusable="false"
      {...rest}
    >
      {children}
    </svg>
  );
}

export const ArrowLeftIcon = () => (
  <Icon>
    <path d="M20 12H4m6.5-6.5L4 12l6.5 6.5" />
  </Icon>
);
export const ArrowRightIcon = () => (
  <Icon>
    <path d="M4 12h16m-6.5-6.5L20 12l-6.5 6.5" />
  </Icon>
);
export const PlayIcon = () => (
  <Icon>
    <path d="M8 5.5v13l10.5-6.5z" fill="currentColor" />
  </Icon>
);
export const MenuIcon = () => (
  <Icon>
    <path d="M4 8.5h16M4 15.5h16" />
  </Icon>
);
export const CloseIcon = () => (
  <Icon>
    <path d="m6 6 12 12M18 6 6 18" />
  </Icon>
);
export const ClockIcon = () => (
  <Icon>
    <circle cx="12" cy="12" r="8.5" />
    <path d="M12 7.5V12l3 2" />
  </Icon>
);
export const BuildingIcon = () => (
  <Icon>
    <path d="M5 20.5V5.5a1 1 0 0 1 1-1h12a1 1 0 0 1 1 1v15M3 20.5h18M12 8v5M9.5 10.5h5M10 20.5V17h4v3.5" />
  </Icon>
);
export const PulseIcon = () => (
  <Icon>
    <path d="M3 12h4l2.5-6 4 12 2.5-6h5" />
  </Icon>
);

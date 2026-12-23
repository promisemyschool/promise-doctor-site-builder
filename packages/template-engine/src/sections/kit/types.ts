import type { ReactNode } from 'react';
import type { LayoutStyle } from '../../types';
import type { SiteLocale } from '../../i18n';
import type { BookingChamber } from '../InteractiveSections';

/** Ready-made pieces of the hero. A scene only decides where they go and what is drawn around them. */
export interface HeroParts {
  layoutStyle: LayoutStyle;
  locale: SiteLocale;
  /** Eyebrow and doctor's name. */
  title: ReactNode;
  /** Degrees, post and one-line introduction. */
  about: ReactNode;
  /** Booking button and phone number. */
  actions: ReactNode;
  /** The portrait: `.cx-photo`, with `data-stock` when it is our demo picture. */
  photo: ReactNode;
  /** "Next chamber" link, `.cx-next`. Appears once the time is known in the browser. */
  next: ReactNode;
  chambers: BookingChamber[];
}

/** What one speciality brings. Everything here renders on the server, so keep it free of hooks. */
export interface KitModule {
  scene: (parts: HeroParts) => ReactNode;
  /** A 48x48 line icon chosen from a service's own name, in English or Bangla. */
  Icon: (props: { name: string }) => ReactNode;
  /** The drawing beside the services. It reacts to `[data-focus="kind"]` on its wrapper, in CSS. */
  Figure?: () => ReactNode;
  /** The kind of a service, from its name. Drives both the icon and the figure's focus. */
  kindOf: (name: string) => string;
  /** The header logo when the doctor has none: a 24x24 line drawing. Defaults to a pulse. */
  Mark?: () => ReactNode;
  /** Layouts that show the figure beside the services. */
  figureLayouts: readonly LayoutStyle[];
}

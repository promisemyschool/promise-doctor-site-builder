'use client';

import { useState, type ReactNode } from 'react';
import { Slider } from '../Slider';

export type ServiceItem = { name: string; description?: string; duration?: string; fee?: string };

/**
 * Services as a side-by-side row of cards. With a `figure`, the drawing beside the row is told which
 * kind of service is being read through `data-focus`, and reacts in CSS.
 */
export function KitServiceRow({
  items,
  icons,
  kinds,
  figure,
  label,
  labels,
  heading,
}: {
  items: ServiceItem[];
  icons: ReactNode[];
  kinds: string[];
  figure?: ReactNode;
  label: string;
  labels: { prev: string; next: string };
  heading: ReactNode;
}) {
  const [active, setActive] = useState(0);
  const row = (
    <Slider kind="services" label={label} labels={labels} heading={heading} onActive={setActive}>
      {items.map((item, i) => (
        <div
          key={`${item.name}-${i}`}
          className="cx-service"
          data-active={(Boolean(figure) && i === active) || undefined}
          onPointerEnter={(e) => e.pointerType === 'mouse' && setActive(i)}
        >
          {icons[i]}
          <h3>{item.name}</h3>
          {item.description ? <p>{item.description}</p> : null}
          {item.duration || item.fee ? <p className="cx-meta">{[item.duration, item.fee].filter(Boolean).join(' · ')}</p> : null}
        </div>
      ))}
    </Slider>
  );
  if (!figure) return row;
  return (
    <div className="cx-stage">
      <div className="cx-stage-figure" data-focus={kinds[active]}>
        {figure}
      </div>
      {row}
    </div>
  );
}

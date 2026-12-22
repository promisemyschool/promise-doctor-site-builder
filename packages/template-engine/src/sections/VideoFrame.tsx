'use client';

import { useState } from 'react';
import { PlayIcon } from '../icons';

/**
 * Shows the thumbnail until the visitor presses play. A live player inside a
 * slider would swallow swipes, and several of them make the page slow to load.
 */
export function VideoFrame({
  embed,
  thumb,
  title,
  playLabel,
}: {
  embed: string;
  thumb: string | null;
  title: string;
  playLabel: string;
}) {
  const [playing, setPlaying] = useState(false);
  return (
    <div className="ds-video-frame">
      {playing ? (
        <iframe
          src={`${embed}?autoplay=1`}
          title={title}
          allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
          allowFullScreen
        />
      ) : (
        <button
          type="button"
          className="ds-video-play"
          aria-label={`${playLabel}: ${title}`}
          onClick={() => setPlaying(true)}
        >
          {thumb ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={thumb} alt="" loading="lazy" decoding="async" />
          ) : null}
          <span aria-hidden>
            <PlayIcon />
          </span>
        </button>
      )}
    </div>
  );
}

type Digits = (n: number) => string;

const degree = (c: number) => 470 - (c - 35) * 57;

/** A clinical thermometer, 35 to 42 degrees, whose column rises once to 37. */
export function Thermometer({ digits, bn }: { digits: Digits; bn: boolean }) {
  const scale = [35, 36, 37, 38, 39, 40, 41, 42];
  return (
    <svg className="md-thermo" viewBox="0 0 600 620" role="img" aria-label={bn ? 'থার্মোমিটার, ৩৭ ডিগ্রি সেলসিয়াসে স্থির' : 'Thermometer resting at 37 degrees Celsius'}>
      <rect className="normal" x="126" y={degree(37.2)} width="474" height={degree(36.1) - degree(37.2)} rx="12" />
      <path className="glass" d="M133 48A23 23 0 0 1 179 48V510A42 42 0 1 1 133 510Z" />
      <path className="ticks" d={scale.slice(0, -1).map((c) => `M118 ${degree(c + 0.5)}H125`).join('')} />
      <path className="ticks major" d={scale.map((c) => `M111 ${degree(c)}H125`).join('')} />
      <path className="well" d="M156 62V520" />
      <path className="column" pathLength={1} d={`M156 545V${degree(37) + 7}`} />
      <circle className="bulb" cx="156" cy="545" r="29" />
      <circle className="glow" cx="156" cy="545" r="29" />
      {scale.filter((c) => c !== 37).map((c) => (
        <text key={c} x="98" y={degree(c)} dy="0.35em" textAnchor="end">{digits(c)}</text>
      ))}
      <text className="key" x="98" y={degree(37)} dy="0.3em" textAnchor="end">{bn ? '৩৭°সে' : '37°C'}</text>
    </svg>
  );
}

const ARC = 'M90 430A360 390 0 0 1 810 430';

function Capsule({ x, y, empty }: { x: number; y: number; empty?: boolean }) {
  return (
    <g className={empty ? 'cap empty' : 'cap'} transform={`translate(${x} ${y}) rotate(-24)`}>
      <rect x="-32" y="-14" width="64" height="28" rx="14" />
      {empty ? null : <path d="M0 -14H18A14 14 0 0 1 18 14H0Z" />}
    </g>
  );
}

/** One day from sunrise to moon, with the dose written the local way: 1 + 0 + 1. */
export function DoseDay({ digits, bn }: { digits: Digits; bn: boolean }) {
  return (
    <svg className="md-arc" viewBox="40 0 820 440" role="img" aria-label={bn ? 'সকালে একটি, দুপুরে নেই, রাতে একটি ওষুধ' : 'One dose in the morning, none at noon, one at night'}>
      <path className="path" pathLength={1} d={ARC} />
      <circle className="hour" r="8" style={{ offsetPath: `path('${ARC}')` }} />
      <g className="sun">
        <circle className="gap" cx="121" cy="268" r="40" />
        <path className="disc" d="M100 280A21 21 0 0 1 142 280Z" />
        <path d="M121 251V243M100.5 259.5L94.8 253.8M141.5 259.5L147.2 253.8M92 280H84M150 280H158M100 291H142" />
      </g>
      <g className="sun">
        <circle className="gap" cx="450" cy="40" r="41" />
        <circle className="disc" cx="450" cy="40" r="19" />
        <path d="M450 14V7M450 66V73M424 40H417M476 40H483M431.6 21.6L426.7 16.7M468.4 21.6L473.3 16.7M431.6 58.4L426.7 63.3M468.4 58.4L473.3 63.3" />
      </g>
      <g className="moon">
        <circle className="gap" cx="779" cy="272" r="38" />
        <path d="M787 249A25 25 0 1 0 802 285A21 21 0 0 1 787 249Z" />
      </g>
      <Capsule x={174} y={352} />
      <text className="dose" x="222" y="366">{digits(1)}</text>
      <text x="196" y="414" textAnchor="middle">{bn ? 'সকাল' : 'Morning'}</text>
      <Capsule x={406} y={112} empty />
      <text className="dose" x="450" y="126">{digits(0)}</text>
      <text x="482" y="123">{bn ? 'দুপুর' : 'Noon'}</text>
      <Capsule x={682} y={352} />
      <text className="dose" x="730" y="366">{digits(1)}</text>
      <text x="704" y="414" textAnchor="middle">{bn ? 'রাত' : 'Night'}</text>
      <path className="ground" pathLength={1} d="M40 431H860" />
    </svg>
  );
}

// Sample tubes: centre, cap colour, blood level, and whether the serum has separated.
const TUBES = [
  { x: 42, cap: 'lavender', level: 268 },
  { x: 128, cap: 'gold', level: 236, serum: true },
  { x: 472, cap: 'blue', level: 300 },
  { x: 558, cap: 'green', level: 252 },
];

/** Blood tubes in a rack. The large middle tube is left open for the portrait. */
export function TubeRack() {
  return (
    <svg className="md-rack" viewBox="0 0 600 600" aria-hidden focusable="false">
      <path className="post" d="M7 380V560M593 380V560" />
      <rect className="shelf" x="0" y="548" width="600" height="22" rx="6" />
      {TUBES.map(({ x, cap, level, serum }, i) => (
        <g key={cap} className={`tube ${cap}`}>
          <clipPath id={`md-tube-${i}`}>
            <path d={`M${x - 24} 150H${x + 24}V508A24 24 0 0 1 ${x - 24} 508Z`} />
          </clipPath>
          <path className="glass" d={`M${x - 28} 146H${x + 28}V508A28 28 0 0 1 ${x - 28} 508Z`} />
          <g clipPath={`url(#md-tube-${i})`}>
            <g className="fill">
              <rect className={serum ? 'serum' : 'blood'} x={x - 24} y={level} width="48" height="290" />
              {serum ? (
                <>
                  <rect className="gel" x={x - 24} y="372" width="48" height="16" />
                  <rect className="blood" x={x - 24} y="386" width="48" height="150" />
                </>
              ) : null}
            </g>
          </g>
          <rect className="label" x={x - 28} y="418" width="56" height="76" />
          <path className="ink" d={`M${x - 17} 436H${x + 17}M${x - 17} 448H${x + 6}M${x - 17} 464V480M${x - 11} 464V480M${x - 3} 464V480M${x + 3} 464V480M${x + 11} 464V480M${x + 17} 464V480`} />
          <rect className="cap" x={x - 33} y="92" width="66" height="58" rx="7" />
          <path className="ribs" d={`M${x - 18} 104V138M${x - 6} 104V138M${x + 6} 104V138M${x + 18} 104V138`} />
        </g>
      ))}
      <rect className="shelf front" x="0" y="374" width="600" height="22" rx="6" />
      <path className="big" d="M176 96H424V424A124 124 0 0 1 176 424Z" />
      <rect className="bigcap" x="164" y="22" width="272" height="80" rx="11" />
      <path className="ribs" d={Array.from({ length: 9 }, (_, i) => `M${204 + i * 24} 38V86`).join('')} />
    </svg>
  );
}

/** The prescription sheet: header, patient line, the Rx sign and written lines. */
export function Prescription() {
  return (
    <svg className="md-sheet" viewBox="0 0 560 680" aria-hidden focusable="false">
      <rect className="under" x="14" y="16" width="532" height="656" rx="8" />
      <rect className="paper" x="8" y="6" width="532" height="656" rx="8" />
      <path className="print" d="M348 62H504M348 84H462M348 106H486" />
      <path className="rule" d="M348 138H504" />
      <g className="rx" transform="translate(24 4)">
        <path pathLength={1} d="M352 300C350 260 350 220 352 184" />
        <path pathLength={1} d="M338 192C372 172 422 178 422 212C422 242 384 250 353 246" />
        <path pathLength={1} d="M380 248C402 274 430 306 462 340" />
        <path pathLength={1} d="M456 270C436 292 414 316 392 342" />
      </g>
      <g className="written">
        <path pathLength={1} d="M60 418H330M60 446H236" />
        <path pathLength={1} d="M60 494H366M60 522H262" />
      </g>
      <path className="rule" d="M330 604H504" />
      <path className="sign" pathLength={1} d="M340 590C352 556 374 540 372 562C370 584 350 598 362 592C378 584 384 566 394 566C402 566 392 588 402 586C414 584 416 564 426 566C434 568 424 588 436 586C450 584 462 576 484 572" />
      <g className="pen">
        <path className="nib" d="M484 572L489 550L502 559Z" />
        <path className="barrel" d="M487 550L546 465A9 9 0 0 1 561 475L502 560Z" />
        <path className="band" d="M521 501L536 511" />
      </g>
    </svg>
  );
}

export function PaperClip() {
  return (
    <svg className="md-clip" viewBox="0 0 40 96" aria-hidden focusable="false">
      <path d="M30 30V70A11 11 0 0 1 8 70V20A8 8 0 0 1 24 20V64A4 4 0 0 1 16 64V32" />
    </svg>
  );
}

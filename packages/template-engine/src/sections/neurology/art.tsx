import { flow, folds, limb, type Point } from './draw';

const AXON = 'M400 246C500 262 560 318 680 306C810 292 880 196 1040 216';

/* The cell body clockwise from its left shoulder: six dendrites, and the cone on the right where the axon leaves. */
const CELL: Point[] = [
  [112, 172], [124, 122], [110, 80], [72, 40], [82, 28], [134, 62], [176, 88], [216, 90],
  [252, 82], [276, 46], [292, 0], [306, 3], [298, 48], [308, 90], [334, 114],
  [372, 116], [404, 104], [456, 86], [462, 98], [418, 126], [392, 160], [388, 198],
  [414, 230], [476, 254], [474, 266], [408, 272], [366, 296], [346, 328],
  [330, 362], [330, 400], [348, 448], [336, 455], [306, 408], [284, 376], [246, 366],
  [196, 374], [150, 400], [110, 451], [98, 443], [122, 394], [126, 346], [110, 306],
  [82, 280], [46, 270], [0, 272], [0, 259], [48, 252], [90, 230], [108, 202],
];

/** One nerve cell from end to end: the cell body holds the portrait, a signal travels down the axon. */
export function Neuron() {
  return (
    <svg className="nr-neuron" viewBox="0 0 1240 460" aria-hidden focusable="false">
      <path className="core" d={AXON} />
      <g className="cell">
        <path d={flow(CELL, true)} />
        <path d={limb([158, 106], [122, 62], [128, 30], [116, 4], 22, 5)} />
        <path d={limb([372, 150], [414, 104], [402, 72], [420, 44], 22, 5)} />
        <path d={limb([70, 256], [40, 268], [40, 294], [16, 312], 9, 5)} />
      </g>
      <g className="axon">
        <path className="ends" d="M1040 216C1090 222 1104 176 1160 150M1070 214C1116 208 1140 208 1196 204M1040 216C1096 220 1120 246 1190 262M1092 229C1124 248 1132 280 1160 308" />
        <path className="myelin" d={AXON} />
        <circle cx="1166" cy="147" r="12" />
        <circle cx="1204" cy="203" r="12" />
        <circle cx="1198" cy="264" r="12" />
        <circle cx="1166" cy="314" r="12" />
      </g>
      <circle className="signal" r="8" style={{ offsetPath: `path('${AXON}')` }} />
    </svg>
  );
}

/* Up the nape, over the head and down the face, then back up the neck and round the brain without lifting the pen. */
const PROFILE: Point[] = [
  [410, 620], [388, 556], [378, 496], [386, 440], [410, 384], [430, 318], [436, 240], [416, 156], [358, 84], [270, 46], [186, 50], [120, 88], [84, 146], [76, 200],
  [80, 234], [72, 262], [54, 296], [40, 324], [52, 339], [72, 345], [68, 362], [77, 376], [71, 392], [82, 410], [78, 436], [92, 462], [128, 470], [170, 462], [198, 474], [212, 510], [208, 560],
  [218, 604], [254, 618], [300, 618], [334, 598], [342, 540], [330, 440], [296, 330],
];
const CORTEX: Point[] = [[296, 330], [250, 338], [204, 324], [178, 294], [132, 276], [112, 236], [118, 190], [146, 150], [188, 120], [238, 104], [292, 106], [340, 124], [376, 160], [392, 206], [382, 252], [350, 282]];
const FOLDING: Point[] = [
  [350, 282], [318, 296], [272, 284], [228, 280], [206, 262], [222, 240], [262, 244], [306, 250], [340, 232], [334, 204], [304, 200], [268, 208], [228, 202], [186, 226], [160, 212], [170, 184], [206, 170], [240, 160], [262, 138], [290, 146], [304, 166], [338, 168],
];
const ONE_LINE = `${flow(PROFILE)}${folds(CORTEX)}${flow(FOLDING).replace(/^M[^C]*/, '')}`;

/** A head in profile and the brain inside it, drawn with one unbroken line. */
export function OneLine() {
  return (
    <svg className="nr-line" viewBox="30 36 416 590" aria-hidden focusable="false">
      <path className="head" pathLength={1} d={ONE_LINE} />
      <circle className="pen" cx="338" cy="168" r="8" />
    </svg>
  );
}

const SPINE = 'M150 112V372';
const LEG = 'M150 350C152 392 118 402 114 450C108 520 108 580 106 652';
const LOBE = `M152 22${folds([[152, 22], [170, 24], [184, 40], [187, 60], [176, 78], [152, 84]])}Z`;
const ARM = 'M150 158C128 146 98 150 82 176C62 216 52 264 40 330';

/** The nervous system in a quiet standing figure: brain, spinal cord, and the long nerves to arms and legs. */
export function NervePath() {
  const half = (
    <>
      <path d={ARM} />
      <path d="M60 238C52 262 50 290 52 318" />
      <path d={LEG} />
      <path d="M112 480C124 530 122 580 120 628" />
      <path className="fine" d="M150 196C132 200 118 208 110 222M150 226C132 230 120 238 112 252M150 256C134 260 122 268 116 282M150 286C136 290 126 298 120 310" />
    </>
  );
  return (
    <svg className="nr-body" viewBox="0 0 300 700" aria-hidden focusable="false">
      <g className="figure">
        <ellipse cx="150" cy="58" rx="42" ry="52" />
        <path d="M150 90V150" strokeWidth="40" />
        <path d="M106 160C108 230 118 280 114 364H186C182 280 192 230 194 160Z" strokeWidth="44" />
        <path d="M100 158C68 176 62 250 40 346M200 158C232 176 238 250 260 346" strokeWidth="38" />
        <path d="M120 378C112 470 112 560 108 672M180 378C188 470 188 560 192 672" strokeWidth="56" />
      </g>
      <g className="nerves">
        {half}
        <g transform="translate(300 0) scale(-1 1)">{half}</g>
        <path className="cord" d={SPINE} />
      </g>
      <g className="mind">
        <path d={LOBE} />
        <path d={LOBE} transform="translate(300 0) scale(-1 1)" />
        <path d="M150 84V112" />
      </g>
      <circle className="impulse" r="6" style={{ offsetPath: `path('M150 96V350C152 392 118 402 114 450C108 520 108 580 106 652')` }} />
    </svg>
  );
}

const RIM: Point[] = [[206, 58], [250, 64], [296, 92], [330, 138], [350, 194], [354, 254], [344, 314], [316, 370], [272, 416], [206, 440]];
const FOLD_ENDS = ['M250 64C246 88 256 100 250 118', 'M296 92C282 110 290 124 276 138', 'M330 138C308 146 306 162 290 166', 'M350 194C326 196 318 210 300 206', 'M354 254C330 250 320 262 302 256', 'M344 314C322 306 312 314 296 304', 'M316 370C304 350 290 352 280 338', 'M272 416C268 394 256 388 254 370'];

/** One axial slice, as on an MRI film: skull, cortex, white matter and the ventricles in the middle. */
export function BrainSlice() {
  const half = (
    <>
      <path className="cortex" d={`M206 58${folds(RIM, 0.62)}Z`} />
      <path className="white" d="M212 96C262 98 318 160 320 246C320 330 270 398 212 404Z" />
      <path className="folds" d={FOLD_ENDS.join('')} />
      <path className="nucleus" d="M232 196C262 196 276 226 270 262C264 288 244 290 234 272C240 246 238 220 232 196Z" />
      <path className="fluid" d="M203 190C214 194 224 180 236 166C246 156 254 164 249 177C242 196 226 210 219 230C214 246 214 260 222 276C234 292 250 304 256 326C258 342 247 347 240 335C231 318 214 298 203 290Z" />
    </>
  );
  return (
    <svg className="nr-slice" viewBox="14 18 372 464" aria-hidden focusable="false">
      <ellipse className="skull" cx="200" cy="250" rx="186" ry="232" />
      <ellipse className="gap" cx="200" cy="250" rx="168" ry="212" />
      {half}
      <g transform="translate(400 0) scale(-1 1)">{half}</g>
      <path className="scan" d="M14 250H386" />
    </svg>
  );
}

const SIGNS = {
  face: (
    <>
      <path className="tint" d="M32 8C46 8 53 18 53 31C53 46 44 57 32 57S11 46 11 31C11 18 18 8 32 8Z" />
      <path d="M32 8C46 8 53 18 53 31C53 46 44 57 32 57S11 46 11 31C11 18 18 8 32 8Z" />
      <path d="M19 26C21 23.5 25 23.5 27 26M22 31V31.5" />
      <path className="hot" d="M37 29C39 27.5 43 28 45 30.5M41.5 34.5V35" />
      <path d="M23 41C26 44.5 29 45.5 32 45.5" />
      <path className="hot" d="M32 45.5C36 45.5 39.5 47 41.5 50" />
    </>
  ),
  arms: (
    <>
      <path className="tint" d="M23 25H41C42 36 42 46 44 58H20C22 46 22 36 23 25Z" />
      <circle cx="32" cy="12" r="7.5" />
      <path d="M20 58C22 46 22 40 22.5 33M41.5 33C42 40 42 46 44 58M4 25H36" />
      <path className="hot" d="M36 25C42 25 46 29 58 43M59 21V31M55.5 28L59 31.5L62.5 28" />
    </>
  ),
  speech: (
    <>
      <path className="tint" d="M10 11H54V44H32L20 55V44H10Z" />
      <path d="M14 11H50A5 5 0 0 1 55 16V39A5 5 0 0 1 50 44H32L20 55V44H14A5 5 0 0 1 9 39V16A5 5 0 0 1 14 11Z" />
      <path d="M18 22H30" />
      <path className="hot" d="M36 22C38 19 40 25 42 22S45 21 46 22M18 33C20 30 22 36 24 33S28 30 30 33" />
      <path d="M37 33H40" />
    </>
  ),
  time: (
    <>
      <circle className="tint" cx="32" cy="32" r="24" />
      <circle cx="32" cy="32" r="24" />
      <path d="M32 12V15M32 49V52M12 32H15M49 32H52M32 32V20" />
      <path className="hot hand" d="M32 32L42 38" />
    </>
  ),
};

export type StrokeSign = keyof typeof SIGNS;

/** The four signs of a stroke as one family of flat pictograms. */
export function SignIcon({ sign }: { sign: StrokeSign }) {
  return (
    <svg className="nr-sign" viewBox="0 0 64 64" aria-hidden focusable="false">
      {SIGNS[sign]}
    </svg>
  );
}

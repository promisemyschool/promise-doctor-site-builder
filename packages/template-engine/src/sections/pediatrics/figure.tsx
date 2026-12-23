/** A seated teddy bear. Each service adds one quiet thing to it, shown through `data-focus` in CSS. */
export function TeddyFigure() {
  return (
    <svg className="pd-teddy" viewBox="0 0 400 450" aria-hidden focusable="false">
      <ellipse className="ground" cx="200" cy="428" rx="172" ry="12" />
      <g className="fur">
        <circle cx="126" cy="66" r="34" />
        <circle cx="274" cy="66" r="34" />
        <path d="M200 206C276 206 300 268 300 316C300 378 262 414 200 414C138 414 100 378 100 316C100 268 124 206 200 206Z" />
      </g>
      <g className="pale">
        <circle cx="126" cy="66" r="18" />
        <circle cx="274" cy="66" r="18" />
        <ellipse cx="200" cy="318" rx="58" ry="66" />
      </g>
      <g className="limbs">
        <path d="M126 254C104 274 90 298 86 326" />
        <path d="M274 254C296 274 310 298 314 326" />
      </g>
      <g className="fur">
        <path d="M200 38C262 38 298 80 298 130C298 184 254 216 200 216C146 216 102 184 102 130C102 80 138 38 200 38Z" />
        <circle cx="116" cy="386" r="42" />
        <circle cx="284" cy="386" r="42" />
      </g>
      <g className="pale">
        <ellipse cx="200" cy="162" rx="42" ry="33" />
        <circle cx="116" cy="386" r="22" />
        <circle cx="284" cy="386" r="22" />
      </g>
      <g className="face">
        <circle cx="158" cy="122" r="6.5" />
        <circle cx="242" cy="122" r="6.5" />
        <path className="nose" d="M187 146C187 140 213 140 213 146C213 154 205 160 200 160C195 160 187 154 187 146Z" />
        <path d="M200 160V170M184 170C189 180 211 180 216 170" />
      </g>

      <g className="on on-checkup on-skin on-report">
        <path className="solid" d="M200 346C172 326 162 312 162 298A19 19 0 0 1 200 290A19 19 0 0 1 238 298C238 312 228 326 200 346Z" />
      </g>
      <g className="on on-vaccine">
        <g transform="rotate(-48 296 276)">
          <rect className="paper" x="264" y="264" width="64" height="25" rx="12.5" />
          <rect className="solid" x="284" y="264" width="24" height="25" />
        </g>
      </g>
      <g className="on on-growth">
        <rect className="paper" x="22" y="22" width="40" height="404" rx="6" />
        <path className="line" d="M62 58H44M62 94H50M62 130H44M62 166H50M62 202H44M62 238H50M62 274H44M62 310H50M62 346H44M62 382H50" />
        <path className="line strong" d="M30 38H214" />
      </g>
      <g className="on on-fever">
        <ellipse className="solid soft" cx="138" cy="156" rx="17" ry="11" />
        <ellipse className="solid soft" cx="262" cy="156" rx="17" ry="11" />
        <g transform="rotate(24 214 174)">
          <rect className="paper" x="208" y="166" width="104" height="17" rx="8.5" />
          <path className="line strong" d="M218 174.500H274" />
        </g>
      </g>
      <g className="on on-breathing">
        <path className="line hose" d="M200 196C200 256 262 250 322 256S372 330 366 424" />
        <path className="paper" d="M200 126C214 126 222 134 232 154C244 178 230 198 200 198C170 198 156 178 168 154C178 134 186 126 200 126Z" />
        <path className="line" d="M186 168H214M190 180H210" />
      </g>
      <g className="on on-nutrition">
        <path className="line strong" d="M236 306L276 250" />
        <ellipse className="paper" cx="283" cy="239" rx="12" ry="17" transform="rotate(35 283 239)" />
        <path className="paper" d="M132 304H268C268 350 240 374 200 374C160 374 132 350 132 304Z" />
        <path className="line" d="M146 322H254" />
        <path className="line" d="M182 288C174 278 190 272 182 260M212 288C204 278 220 272 212 260" />
      </g>
      <g className="on on-newborn">
        <path className="blanket" d="M112 196C140 224 260 224 288 196C334 236 348 318 324 380C306 424 262 434 200 434C138 434 94 424 76 380C52 318 66 236 112 196Z" />
        <path className="line" d="M112 196C190 232 268 300 306 408M288 196C262 220 232 238 204 250" />
      </g>
      <g className="on on-development">
        <rect className="paper" x="150" y="372" width="50" height="54" rx="6" />
        <rect className="paper" x="202" y="372" width="50" height="54" rx="6" />
        <rect className="paper" x="176" y="316" width="50" height="54" rx="6" />
        <circle className="solid" cx="201" cy="343" r="11" />
        <path className="line strong" d="M164 399H186M227 388V410M216 399H238" />
      </g>
      <g className="on on-tummy">
        <path className="line strong" d="M166 304C178 292 190 292 200 304S222 316 234 304M166 330C178 318 190 318 200 330S222 342 234 330" />
      </g>
    </svg>
  );
}

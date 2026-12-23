/** A quiet torso. The part a service is about gains colour, through `data-focus` in CSS. */
export function SurgeryFigure() {
  return (
    <svg className="sg-body" viewBox="40 0 320 530" aria-hidden focusable="false">
      <path className="skin" d="M168 0V36C168 60 138 70 102 84C70 96 60 120 64 150C68 180 82 198 86 226C90 262 98 290 96 320C92 360 74 392 72 440C70 470 72 500 74 530H188C190 506 194 488 200 482C206 488 210 506 212 530H326C328 500 330 470 328 440C326 392 308 360 304 320C302 290 310 262 314 226C318 198 332 180 336 150C340 120 330 96 298 84C262 70 232 60 232 36V0Z" />
      <g className="organs">
        <path className="colon" d="M142 402V340C142 318 152 316 166 323C190 334 214 334 236 322C254 313 262 320 262 338V396C262 420 238 412 220 424C206 434 201 446 201 464" />
        <path className="stomach" d="M214 200C214 220 222 224 236 218C262 208 282 226 278 254C274 284 246 302 214 296C206 294 204 284 212 281C226 277 232 262 224 246C216 232 206 222 206 200Z" />
        <path className="liver" d="M112 244C114 214 146 204 184 208C208 210 230 216 238 224C230 240 208 244 188 256C166 270 138 286 120 278C112 272 111 258 112 244Z" />
      </g>
      <g className="part gallstone">
        <path d="M163 255C174 259 180 274 177 290C174 305 154 306 151 291C148 276 154 262 163 255Z" />
        <circle className="stone" cx="160" cy="290" r="4.2" />
        <circle className="stone" cx="168.5" cy="292" r="3.3" />
        <circle className="stone" cx="165" cy="282" r="2.7" />
      </g>
      <g className="part appendix">
        <path className="worm" d="M139 410C133 424 138 438 149 440C157 441 160 434 156 428" />
      </g>
      <g className="part hernia">
        <path d="M232 432C234 418 254 414 262 426C269 438 260 452 247 450C237 448 231 442 232 432Z" />
      </g>
      <g className="part piles">
        <path d="M193 448C184 450 183 465 192 469C199 470 200 450 193 448ZM209 448C218 450 219 465 210 469C203 470 202 450 209 448Z" />
      </g>
      <g className="part thyroid">
        <path d="M200 38C194 38 195 24 188 24C180 24 179 52 188 53C195 53 194 47 200 47C206 47 205 53 212 53C221 52 220 24 212 24C205 24 206 38 200 38Z" />
      </g>
      <g className="part breast">
        <circle className="ring" cx="260" cy="150" r="30" />
        <circle className="ring" cx="140" cy="150" r="30" />
      </g>
      <g className="part bowel">
        <path className="colon" d="M142 402V340C142 318 152 316 166 323C190 334 214 334 236 322C254 313 262 320 262 338V396C262 420 238 412 220 424C206 434 201 446 201 464" />
      </g>
      <g className="part keyhole">
        <path className="scope" d="M330 268L213 346" />
        {[[200, 354], [200, 236], [146, 300], [118, 336]].map(([x, y]) => (
          <g key={y}>
            <circle className="ring" cx={x} cy={y} r="10" />
            <path className="cut" d={`M${x! - 4} ${y}H${x! + 4}`} />
          </g>
        ))}
      </g>
      <g className="part wound" transform="translate(74 -14)">
        <rect x="122" y="374" width="76" height="40" rx="10" transform="rotate(-32 160 394)" />
        <path className="cut" d="M143 405L177 383M147 396L153 405M155 391L161 400M163 386L169 395" />
      </g>
      <path className="navel" d="M200 350V357" />
    </svg>
  );
}

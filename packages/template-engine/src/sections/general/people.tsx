import type { ReactNode } from 'react';

export type Member = 'grandfather' | 'grandmother' | 'mother' | 'father' | 'girl' | 'boy';

/** A family in flat shapes. Every figure stands on (0, 0); a head is 40 to 50 units wide. */
const BODY: Record<Member, ReactNode> = {
  grandfather: (
    <>
      <path className="pale" d="M-29 -96L-25 -8H-5L-1 -84H1L5 -8H25L29 -96Z" />
      <path className="hair" d="M-27 -9H-4V0H-33C-33 -5 -31 -8 -27 -9ZM27 -9H4V0H33C33 -5 31 -8 27 -9Z" />
      <path className="line stick" d="M58 0V-112C58 -127 41 -127 41 -114" />
      <path className="cloth" d="M-14 -216C-34 -213 -46 -206 -48 -184L-43 -72C-16 -66 16 -66 43 -72L48 -184C46 -206 34 -213 14 -216Z" />
      <path className="sleeve" d="M-40 -192C-50 -168 -52 -146 -49 -122" />
      <path className="sleeve" d="M40 -192C50 -168 54 -146 55 -128" />
      <circle className="skin" cx="-48" cy="-110" r="8" />
      <circle className="skin" cx="56" cy="-116" r="8" />
      <path className="skin" d="M-9 -230H9V-215C5 -207 -5 -207 -9 -215Z" />
      <path className="detail" d="M0 -209V-164M-12 -215C-9 -206 9 -206 12 -215" />
      <path className="skin" d="M-21 -254C-21 -230 -12 -218 0 -218S21 -230 21 -254V-262H-21Z" />
      <path className="grey" d="M-22 -258H-17C-16 -240 -10 -238 0 -238S16 -240 17 -258H22C23 -226 14 -204 0 -204S-23 -226 -22 -258Z" />
      <path className="cap" d="M-23 -260C-23 -282 -13 -286 0 -286S23 -282 23 -260C10 -264 -10 -264 -23 -260Z" />
    </>
  ),
  grandmother: (
    <>
      <path className="pale" d="M-22 -180C-46 -172 -46 -140 -42 -112C-40 -76 -50 -34 -53 -2C-20 3 20 3 53 -2C50 -34 40 -76 42 -112C46 -140 46 -172 22 -180Z" />
      <path className="hem" d="M-52 -10C-20 -5 20 -5 52 -10" />
      <path className="pale" d="M0 -246C-28 -246 -33 -222 -32 -200C-32 -184 -42 -178 -45 -156C-24 -142 24 -142 45 -156C42 -178 32 -184 32 -200C33 -222 28 -246 0 -246Z" />
      <path className="skin" d="M-9 -194H9V-178C4 -170 -4 -170 -9 -178Z" />
      <path className="skin" d="M-19 -212C-19 -194 -10 -183 0 -183S19 -194 19 -212C19 -228 12 -235 0 -235S-19 -228 -19 -212Z" />
      <path className="grey" d="M0 -237C-13 -237 -21 -229 -20 -210C-14 -212 -4 -218 0 -229C4 -218 14 -212 20 -210C21 -229 13 -237 0 -237Z" />
      <path className="hem" d="M-23 -190C-28 -222 -20 -241 0 -241S28 -222 23 -190C18 -166 -10 -146 -43 -136" />
      <path className="wrap" d="M-41 -146C-38 -124 -20 -114 -4 -113M41 -146C38 -124 20 -114 4 -113" />
      <path className="fold" d="M-14 -96C-18 -66 -24 -40 -26 -18M4 -98C4 -66 4 -40 2 -18M22 -96C26 -66 30 -40 30 -20M-26 -152C-26 -140 -20 -130 -10 -122M26 -152C26 -140 20 -130 10 -122" />
      <ellipse className="skin" cx="0" cy="-112" rx="11" ry="8" />
    </>
  ),
  mother: (
    <>
      <path className="hair" d="M0 -268C-24 -268 -29 -250 -27 -232C-26 -220 -24 -210 -18 -206H18C24 -210 26 -220 27 -232C29 -250 24 -268 0 -268Z" />
      <circle className="hair" cx="21" cy="-216" r="13" />
      <path className="cloth" d="M-31 -138C-34 -94 -48 -40 -52 -2C-20 3 20 3 52 -2C48 -40 34 -94 31 -138Z" />
      <path className="hem" d="M-51 -10C-20 -5 20 -5 51 -10" />
      <path className="deep" d="M-12 -201C-30 -198 -40 -190 -41 -172L-31 -130H31L41 -172C40 -190 30 -198 12 -201Z" />
      <path className="skin" d="M-8 -218H8V-203C5 -193 -5 -193 -8 -203Z" />
      <path className="cloth" d="M-14 -201C-30 -198 -40 -190 -41 -174C-44 -120 -52 -84 -50 -56L-30 -62C-30 -86 -24 -104 -8 -116C8 -126 24 -128 33 -124L32 -146C10 -150 -4 -172 -14 -201Z" />
      <path className="fold" d="M-6 -106C-10 -70 -16 -40 -18 -18M8 -110C10 -70 10 -40 8 -18M21 -108C27 -70 30 -44 31 -20" />
      <path className="skin" d="M-18 -238C-18 -220 -9 -210 0 -210S18 -220 18 -238C18 -252 10 -258 0 -258S-18 -252 -18 -238Z" />
      <path className="hair" d="M0 -262C-14 -262 -22 -252 -20 -234C-12 -238 -3 -246 0 -255C3 -246 12 -238 20 -234C22 -252 14 -262 0 -262Z" />
      <g className="baby">
        <path className="wrap-baby" d="M-34 -163C-20 -176 20 -160 38 -142C46 -132 38 -120 24 -122C0 -124 -28 -134 -36 -146C-40 -153 -39 -159 -34 -163Z" />
        <circle className="skin" cx="-21" cy="-160" r="14" />
        <path className="hair" d="M-35 -160C-35 -170 -29 -175 -21 -175S-9 -170 -8 -163C-16 -168 -26 -168 -35 -160Z" />
      </g>
      <path className="arm" d="M38 -176C48 -154 44 -130 28 -126C10 -124 -6 -128 -16 -132" />
      <path className="short" d="M36 -182C41 -174 43 -166 43 -158" />
    </>
  ),
  father: (
    <>
      <path className="hair" d="M-28 -9H-4V0H-34C-34 -5 -32 -8 -28 -9ZM28 -9H4V0H34C34 -5 32 -8 28 -9Z" />
      <path className="deep" d="M-32 -140L-27 -8H-5L-1 -112H1L5 -8H27L32 -140Z" />
      <path className="cloth" d="M-14 -230C-36 -226 -48 -219 -49 -198L-36 -122C-14 -117 14 -117 36 -122L49 -198C48 -219 36 -226 14 -230Z" />
      <path className="arm" d="M-44 -196C-53 -168 -54 -144 -50 -118M44 -196C53 -168 54 -144 50 -118" />
      <path className="short" d="M-42 -206C-47 -192 -50 -180 -51 -170M42 -206C47 -192 50 -180 51 -170" />
      <path className="skin" d="M-9 -246H9V-230C5 -220 -5 -220 -9 -230Z" />
      <path className="detail" d="M-13 -230L0 -216L13 -230M0 -216V-124" />
      <path className="skin" d="M-20 -268C-20 -246 -11 -234 0 -234S20 -246 20 -268C20 -282 12 -288 0 -288S-20 -282 -20 -268Z" />
      <path className="hair" d="M-22 -262C-27 -288 -16 -299 2 -299C20 -299 26 -286 22 -262L17 -274C8 -273 -4 -276 -10 -282C-12 -276 -17 -274 -18 -270Z" />
    </>
  ),
  girl: (
    <>
      <path className="skin" d="M-15 -44H-4V-6H-15ZM15 -44H4V-6H15Z" />
      <path className="hair" d="M-16 -9H-3V0H-21C-21 -5 -20 -8 -16 -9ZM16 -9H3V0H21C21 -5 20 -8 16 -9Z" />
      <path className="arm small" d="M-23 -98C-31 -82 -33 -70 -32 -58M23 -98C31 -82 33 -70 32 -58" />
      <path className="cloth" d="M-9 -114C-22 -112 -28 -106 -30 -92L-20 -86L-20 -76C-24 -60 -32 -48 -36 -36C-14 -30 14 -30 36 -36C32 -48 24 -60 20 -76L20 -86L30 -92C28 -106 22 -112 9 -114Z" />
      <path className="hem" d="M-20 -77C-8 -74 8 -74 20 -77" />
      <path className="hair" d="M0 -166C-22 -166 -26 -150 -24 -134C-33 -130 -35 -112 -30 -101C-22 -104 -20 -116 -20 -124H20C20 -116 22 -104 30 -101C35 -112 33 -130 24 -134C26 -150 22 -166 0 -166Z" />
      <path className="skin" d="M-6 -122H6V-112C3 -106 -3 -106 -6 -112Z" />
      <path className="skin" d="M-19 -138C-19 -122 -10 -115 0 -115S19 -122 19 -138C19 -150 12 -156 0 -156S-19 -150 -19 -138Z" />
      <path className="hair" d="M-21 -136C-22 -154 -12 -161 0 -161S22 -154 21 -136C14 -146 -12 -146 -21 -136Z" />
    </>
  ),
  boy: (
    <>
      <path className="skin" d="M-18 -60H-5V-6H-18ZM18 -60H5V-6H18Z" />
      <path className="hair" d="M-19 -9H-4V0H-25C-25 -5 -23 -8 -19 -9ZM19 -9H4V0H25C25 -5 23 -8 19 -9Z" />
      <path className="deep" d="M-25 -88L-23 -42H-3L-1 -68H1L3 -42H23L25 -88Z" />
      <path className="arm small" d="M-28 -122C-36 -106 -38 -92 -36 -78M28 -122C36 -106 38 -92 36 -78" />
      <path className="cloth" d="M-9 -142C-24 -140 -33 -132 -38 -112L-27 -106L-26 -80C-8 -76 8 -76 26 -80L27 -106L38 -112C33 -132 24 -140 9 -142Z" />
      <path className="skin" d="M-6 -152H6V-141C3 -134 -3 -134 -6 -141Z" />
      <path className="skin" d="M-20 -168C-20 -151 -11 -143 0 -143S20 -151 20 -168C20 -182 12 -188 0 -188S-20 -182 -20 -168Z" />
      <path className="hair" d="M-22 -164C-26 -188 -14 -196 1 -196C18 -196 26 -186 22 -164C19 -173 14 -178 6 -179C-4 -177 -16 -178 -22 -164Z" />
    </>
  ),
};

export function Person({ who, x, y, scale = 1 }: { who: Member; x: number; y: number; scale?: number }) {
  return (
    <g className={`gp-person ${who}`} transform={`translate(${x} ${y}) scale(${scale})`}>
      {BODY[who]}
    </g>
  );
}

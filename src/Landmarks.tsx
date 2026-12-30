// Vorbilder für den Turm, passend zum Häufchen gezeichnet: Boden bei y = 0, 1 Einheit = 1 cm (Bauwerke: 1 dm).
import type { ReactNode } from 'react'

export type Look = 'farbe' | 'voll' | 'umriss'
export type LandmarkId = 'zwerg' | 'mensch' | 'giraffe' | 'haus' | 'tor' | 'pisa' | 'freiheit' | 'dom' | 'eiffel'

type F = (hex: string) => string
type Drawing = (f: F, ink: string, detail: boolean) => ReactNode

const DRAW: Record<LandmarkId, Drawing> = {
  zwerg: (f, ink, detail) => (
    <>
      <path d="M-7 0h6v-4h-6zM1 0h6v-4H1z" fill={f('#4a2a12')}/>
      <path d="M-8 -3.5C-9 -11 -6 -15 0 -15s9 4 8 11.5z" fill={f('#3f7a8c')}/>
      <circle cx="0" cy="-16.5" r="4.6" fill={f('#f1c7a0')}/>
      <path d="M-5 -16c0 5 2 8 5 8.5 3-.5 5-3.5 5-8.5-2 1.2-3 1.2-5 1.2s-3 0-5-1.2z" fill={f('#fffaf2')}/>
      <path d="M-5.8 -18.5C-4 -23 -2 -26 1.5 -30c1 4 3 7 4.3 11.5-3 1.4-8.6 1.4-11.6 0z" fill={f('#c8402f')}/>
      {detail && (
        <>
      <circle cx="0" cy="-15.8" r="1.3" fill={f('#e59c78')} stroke="none"/>
      <circle cx="-2" cy="-18" r=".6" fill={ink} stroke="none"/>
      <circle cx="2" cy="-18" r=".6" fill={ink} stroke="none"/>
        </>
      )}
    </>
  ),
  mensch: (f, ink, detail) => (
    <>
      <path d="M-17 -82 -15 -14h13l3-52 5 52h13l1-68z" fill={f('#3d5a80')}/>
      <path d="M-15 -20v14c-5 1-9 2-9 6h22v-20zM5 -20v14c-5 1-7 2-7 6h22v-20z" fill={f('#5c8a4a')}/>
      <path d="M17 -132c9 5 12 22 13 44l-8 2c-2-14-5-22-9-27z" fill={f('#f0b429')}/>
      <path d="M-12 -138C-20 -134 -21 -100 -22 -74h43c0-26-1-58-9-64-7-3-17-3-24 0z" fill={f('#f0b429')}/>
      <path d="M-13 -130c-9 4-17 17-24 27l6 7c9-6 15-13 19-21z" fill={f('#f0b429')}/>
      <circle cx="-36" cy="-98" r="5" fill={f('#f1c7a0')}/>
      <circle cx="27" cy="-84" r="5" fill={f('#f1c7a0')}/>
      <path d="M-38 -93c-6 6-8 12-7 18 4 3 11 3 14-1 0-7-2-13-6-17z" fill={f('#2f3b33')}/>
      <path d="M-5 -146h11v9c-3 3-8 3-11 0z" fill={f('#f1c7a0')}/>
      <circle cx="-1" cy="-157" r="14" fill={f('#f1c7a0')}/>
      <path d="M-13 -163c0-9 7-13 14-12 9 1 14 8 13 17 0 6-2 10-5 12-1-6-2-11-5-14-6 1-12 0-17-3z" fill={f('#6b3d1e')}/>
      {detail && (
        <>
      <g fill="none"><path d="M0 -137v62M-8 -88h-8M8 -88h8"/>
      <path d="M-11 -149q3 2.5 6 .8"/>
      </g>
      <circle cx="-9" cy="-157" r="1.5" fill={ink} stroke="none"/>
      <circle cx="-1" cy="-157" r="1.5" fill={ink} stroke="none"/>
        </>
      )}
    </>
  ),
  giraffe: (f, ink, detail) => (
    <>
      <path d="M262 -262c14 26 16 56 10 92" fill="none"/>
      <path d="M267 -172l11-1 1 20-9 4-6-6z" fill={f('#5a3418')}/>
      <path d="M206 -200l6 88-6 104h20l12-108 8-90zM92 -200l2 90-2 102h19l8-104 10-90z" fill={f('#a8632a')}/>
      <path d="M50 -508 C58 -430 52 -350 52 -292 C46 -250 54 -214 62 -196 L62 -104 L56 -8 H78 L86 -104 L96 -186 C130 -174 180 -174 214 -186 L232 -104 L230 -8 H252 L256 -106 L262 -196 C274 -230 272 -262 254 -276 C220 -296 170 -300 134 -308 C108 -330 94 -430 86 -506 Z" fill={f('#efb85c')}/>
      <path d="M55 -8h24V0H53zM229 -8h24V0h-27zM91 -8h21V0H89zM205 -8h22V0h-25z" fill={f('#5a3418')}/>
      <path d="M88 -508c22 60 28 150 50 198l-10-4c-20-50-34-130-46-190z" fill={f('#a8632a')}/>
      <path d="M84 -514c14-8 24-6 30 2-8 8-20 12-30 8z" fill={f('#efb85c')}/>
      <path d="M66 -530l-2-17M80 -530l3-17" fill="none"/>
      <circle cx="64" cy="-546" r="4" fill={f('#5a3418')}/>
      <circle cx="83" cy="-546" r="4" fill={f('#5a3418')}/>
      <path d="M88 -524C80 -536 62 -536 52 -528 L14 -504 C2 -500 -2 -488 4 -480 C12 -474 26 -476 38 -482 C54 -484 72 -488 86 -500 C92 -508 92 -516 88 -524z" fill={f('#efb85c')}/>
      <path d="M14 -504C2 -500 -2 -488 4 -480c8 6 18 4 26 0 4-10-4-22-16-24z" fill={f('#f7dcae')}/>
      {detail && (
        <>
      <g fill={f('#a8632a')} stroke="none"><polygon points="60,-470 74,-476 78,-460 68,-450 58,-456"/>
      <polygon points="62,-436 82,-442 88,-424 76,-410 60,-418"/>
      <polygon points="60,-396 74,-400 78,-382 66,-370 58,-378"/>
      <polygon points="84,-398 94,-400 98,-376 88,-374"/>
      <polygon points="58,-352 78,-358 86,-338 76,-322 58,-328"/>
      <polygon points="92,-352 104,-350 110,-326 98,-322"/>
      <polygon points="62,-302 86,-308 100,-290 88,-268 62,-274"/>
      <polygon points="112,-296 144,-292 146,-264 122,-256 106,-272"/>
      <polygon points="160,-288 194,-284 198,-256 170,-248 154,-262"/>
      <polygon points="212,-280 240,-274 246,-250 222,-242 208,-258"/>
      <polygon points="66,-250 90,-252 96,-226 80,-208 66,-222"/>
      <polygon points="110,-240 140,-242 148,-214 126,-200 106,-212"/>
      <polygon points="162,-236 194,-238 202,-212 182,-198 160,-208"/>
      <polygon points="216,-228 244,-228 250,-206 234,-192 216,-202"/>
      <polygon points="66,-180 80,-182 82,-156 70,-150"/>
      <polygon points="236,-172 250,-174 250,-146 240,-144"/>
      </g>
      <ellipse cx="58" cy="-513" rx="5" ry="6" fill={f('#fff')}/>
      <circle cx="56.5" cy="-511" r="3" fill={ink} stroke="none"/>
      <circle cx="12" cy="-493" r="2" fill={ink} stroke="none"/>
      <path d="M8 -482q12 3 22-4" fill="none"/>
        </>
      )}
    </>
  ),
  haus: (f, _ink, detail) => (
    <>
      <path d="M330 -760h70v-120h-70z" fill={f('#a8693a')}/>
      <path d="M20 0V-500H520V0z" fill={f('#fff3dc')}/>
      <path d="M-30 -480L270 -900 570 -480z" fill={f('#c8402f')}/>
      {detail && (
        <>
      <path d="M225 0v-210h95V0z" fill={f('#7a4520')}/>
      <g fill={f('#9fcbd6')}><path d="M70 -110h105v-120H70zM370 -110h105v-120H370zM70 -320h105v-120H70zM370 -320h105v-120H370zM220 -320h105v-120H220z"/>
      <circle cx="270" cy="-640" r="48"/>
      </g>
        </>
      )}
    </>
  ),
  tor: (f, _ink, _detail) => (
    <>
      <path d="M-160 0v-14h320V0z" fill={f('#e2c48f')}/>
      <path d="M-150 -14v-126h25v126z" fill={f('#e2c48f')}/>
      <path d="M-95 -14v-126h25v126z" fill={f('#e2c48f')}/>
      <path d="M-40 -14v-126h25v126z" fill={f('#e2c48f')}/>
      <path d="M15 -14v-126h25v126z" fill={f('#e2c48f')}/>
      <path d="M70 -14v-126h25v126z" fill={f('#e2c48f')}/>
      <path d="M125 -14v-126h25v126z" fill={f('#e2c48f')}/>
      <path d="M-160 -140h320v-38h-320zM-120 -178h240v-26h-240z" fill={f('#e2c48f')}/>
      <path d="M-26 -204c0-20 8-30 14-30s8 8 12 8 8-14 14-14 12 16 12 36z" fill={f('#e2c48f')}/>
      <path d="M0 -226v-34" fill="none"/>
    </>
  ),
  pisa: (f, _ink, _detail) => (
    <>
      <g transform="rotate(4)"><path d="M-75 0v-90H75V0z" fill={f('#f7ecd6')}/>
      <path d="M-70 -90v-65H70v65z" fill={f('#f7ecd6')}/>
      <path d="M-70 -155v-65H70v65z" fill={f('#f7ecd6')}/>
      <path d="M-70 -220v-65H70v65z" fill={f('#f7ecd6')}/>
      <path d="M-70 -285v-65H70v65z" fill={f('#f7ecd6')}/>
      <path d="M-70 -350v-65H70v65z" fill={f('#f7ecd6')}/>
      <path d="M-70 -415v-65H70v65z" fill={f('#f7ecd6')}/>
      <path d="M-50 -480v-75H50v75z" fill={f('#f7ecd6')}/>
      </g>
    </>
  ),
  freiheit: (f, _ink, detail) => (
    <>
      <path d="M-170 0v-60h340V0zM-110 -60l20-330h180l20 330zM-120 -390h240v-60h-240z" fill={f('#d9c9a6')}/>
      <path d="M62 -770L104 -872 82 -884 26 -790z" fill={f('#7fb9a4')}/>
      <path d="M-72 -450C-66 -560 -62 -660 -40 -730 -20 -760 30 -765 52 -735 70 -650 72 -550 78 -450z" fill={f('#7fb9a4')}/>
      <path d="M-44 -716l-34 78 44 34 24-60z" fill={f('#7fb9a4')}/>
      <path d="M-84 -640l40-18 14 62-42 18z" fill={f('#d9c9a6')}/>
      <path d="M-22 -752v-46c0-30 50-30 50 0v46c-14 12-36 12-50 0z" fill={f('#7fb9a4')}/>
      <path d="M-30 -806l-22-34 30 14 4-38 18 32 20-34 4 38 32-14-22 36z" fill={f('#7fb9a4')}/>
      <path d="M80 -880h30v-14h-30z" fill={f('#d9c9a6')}/>
      <path d="M95 -930c16 18 16 36 0 36s-16-18 0-36z" fill={f('#f0b429')}/>
      {detail && (
        <>
      <path d="M-30 -470c2-90 10-170 34-220M20 -460c4-80 4-150-2-230" fill="none"/>
        </>
      )}
    </>
  ),
  dom: (f, _ink, detail) => (
    <>
      <path d="M190 0V-520L300 -690 760 -690V0z" fill={f('#8d9690')}/>
      <path d="M420 -690l14 -180 14 180z" fill={f('#8d9690')}/>
      <path d="M-180 0V-820l30-90 35 60 40-90 40 90 35-60 30 90V0z" fill={f('#8d9690')}/>
      <path d="M-145 -860L-75 -1570 -5 -860z" fill={f('#8d9690')}/>
      <path d="M50 0V-820l30-90 35 60 40-90 40 90 35-60 30 90V0z" fill={f('#8d9690')}/>
      <path d="M85 -860L155 -1570 225 -860z" fill={f('#8d9690')}/>
      {detail && (
        <>
      <path d="M20 0v-240q40-90 80 0V0M-110 -300v-260q40-70 80 0v260zM115 -300v-260q40-70 80 0v260z" fill="none"/>
        </>
      )}
    </>
  ),
  eiffel: (f, _ink, detail) => (
    <>
      <path fillRule="evenodd" d="M-620 0C-420 -240 -300 -560 -235 -1150 C-160 -1700 -70 -2300 -45 -2760 L-45 -3000 L-12 -3060 L0 -3300 L12 -3060 L45 -3000 L45 -2760 C70 -2300 160 -1700 235 -1150 C300 -560 420 -240 620 0H380C330 -250 170 -400 0 -400S-330 -250 -380 0z M-190 -640C-170 -800 -150 -950 -130 -1090H130C150 -950 170 -800 190 -640z" fill={f('#a0673a')}/>
      <path d="M-340 -570h680v-70h-680zM-250 -1090h500v-70h-500zM-70 -2700h140v-60h-140z" fill={f('#a0673a')}/>
      {detail && (
        <>
      <g fill="none"><path d="M-215 -1180L165 -1500M215 -1180L-165 -1500"/>
      <path d="M-165 -1500L125 -1800M165 -1500L-125 -1800"/>
      <path d="M-125 -1800L92 -2080M125 -1800L-92 -2080"/>
      <path d="M-92 -2080L70 -2340M92 -2080L-70 -2340"/>
      <path d="M-70 -2340L48 -2680M70 -2340L-48 -2680"/>
      </g>
        </>
      )}
    </>
  ),
}

/** Linkes und rechtes Ende sowie Höhe in cm */
export const SIZE: Record<LandmarkId, { l: number; r: number; h: number }> = {
  zwerg: { l: -9, r: 9, h: 30 },
  mensch: { l: -46, r: 32, h: 175 },
  giraffe: { l: -2, r: 282, h: 550 },
  haus: { l: -30, r: 570, h: 900 },
  tor: { l: -1600, r: 1600, h: 2600 },
  pisa: { l: -750, r: 1150, h: 5600 },
  freiheit: { l: -1700, r: 1700, h: 9300 },
  dom: { l: -1800, r: 7600, h: 15700 },
  eiffel: { l: -6200, r: 6200, h: 33000 },
}

const IN_DM = new Set<LandmarkId>(['tor', 'pisa', 'freiheit', 'dom', 'eiffel'])

/** Zeichnet ein Vorbild mit der Bodenmitte bei x/y. pxPerCm = Maßstab. */
export function Landmark({ id, x, y, pxPerCm, look, stroke = 2 }: { id: LandmarkId; x: number; y: number; pxPerCm: number; look: Look; stroke?: number }) {
  const s = pxPerCm * (IN_DM.has(id) ? 10 : 1)
  const voll = look === 'voll'
  const f: F = look === 'farbe' ? (hex) => hex : () => (voll ? 'var(--tw-ink)' : 'var(--tw-bg)')
  const ink = look === 'farbe' ? '#3b2414' : 'var(--tw-ink)'
  // Ausgemalte Bauwerke bekommen feine helle Fugen, sonst wären sie nur ein Klotz
  const line = look === 'farbe' ? '#4a2a12' : voll && IN_DM.has(id) ? 'var(--tw-bg)' : 'var(--tw-ink)'
  return (
    <g
      transform={`translate(${x} ${y}) scale(${s})`}
      stroke={line}
      strokeWidth={(voll ? 1 : stroke) / s}
      strokeLinejoin="round"
      strokeLinecap="round"
    >
      {DRAW[id](f, ink, !voll)}
    </g>
  )
}

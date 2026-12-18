// All artwork is drawn here as inline SVG/CSS — no image files, no external fonts. The functions
// return markup strings the UI drops into the page: the tower hall behind the table, one portrait
// per monster, the small glyph on each card, the relic seals and the intent icons.

const EMBER = '#ff9a3c';
const GOLD = '#ffd479';

/** The hall behind every screen: a pointed window of ember light, stone piers, a tiled floor. */
export function backgroundSvg() {
  return `
<svg class="hall" viewBox="0 0 1280 720" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
  <defs>
    <linearGradient id="sky" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stop-color="#160d24"/><stop offset=".55" stop-color="#241333"/>
      <stop offset="1" stop-color="#0a0812"/>
    </linearGradient>
    <radialGradient id="emberGlow" cx="50%" cy="42%" r="62%">
      <stop offset="0" stop-color="#ffb35c" stop-opacity=".55"/>
      <stop offset=".45" stop-color="#c94a1e" stop-opacity=".22"/>
      <stop offset="1" stop-color="#000" stop-opacity="0"/>
    </radialGradient>
    <linearGradient id="window" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stop-color="#ffd9a0"/><stop offset=".4" stop-color="#ff8a3a"/>
      <stop offset=".8" stop-color="#8f2b16"/><stop offset="1" stop-color="#2a0d10"/>
    </linearGradient>
    <linearGradient id="stone" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stop-color="#2b2233"/><stop offset="1" stop-color="#100d18"/>
    </linearGradient>
    <linearGradient id="floor" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stop-color="#241a2c"/><stop offset="1" stop-color="#0b0910"/>
    </linearGradient>
    <pattern id="bricks" width="120" height="56" patternUnits="userSpaceOnUse">
      <path d="M0 0h120v56H0z" fill="none"/>
      <path d="M0 56h120M0 28h120M60 0v28M0 28v28M120 28v28" stroke="#000" stroke-opacity=".22" stroke-width="2"/>
    </pattern>
  </defs>
  <rect width="1280" height="720" fill="url(#sky)"/>
  <rect width="1280" height="720" fill="url(#emberGlow)"/>
  <!-- distant spires -->
  <path d="M120 520 L160 360 L200 520 Z M980 520 L1030 330 L1090 520 Z M330 500 L360 390 L392 500 Z" fill="#1a1024" opacity=".8"/>
  <!-- the great window -->
  <path d="M470 470 L470 250 Q470 120 640 96 Q810 120 810 250 L810 470 Z" fill="#0c0912" opacity=".9"/>
  <path d="M492 462 L492 254 Q492 146 640 124 Q788 146 788 254 L788 462 Z" fill="url(#window)" opacity=".72"/>
  <g stroke="#3a2a3f" stroke-width="4" fill="none" opacity=".85">
    <path d="M640 124 L640 462 M560 140 L560 462 M720 140 L720 462 M492 300 L788 300 M492 388 L788 388"/>
  </g>
  <path d="M470 470 L470 250 Q470 120 640 96 Q810 120 810 250 L810 470" fill="none" stroke="#4a3550" stroke-width="10"/>
  <!-- piers -->
  <rect x="0" y="0" width="150" height="720" fill="url(#stone)"/>
  <rect x="0" y="0" width="150" height="720" fill="url(#bricks)" opacity=".5"/>
  <rect x="1130" y="0" width="150" height="720" fill="url(#stone)"/>
  <rect x="1130" y="0" width="150" height="720" fill="url(#bricks)" opacity=".5"/>
  <g fill="#0a0812">
    <path d="M120 0 L150 0 L150 720 L120 720 Q150 360 120 0Z" opacity=".6"/>
    <path d="M1160 0 L1130 0 L1130 720 L1160 720 Q1130 360 1160 0Z" opacity=".6"/>
  </g>
  <!-- floor -->
  <path d="M0 600 L1280 600 L1280 720 L0 720 Z" fill="url(#floor)"/>
  <g stroke="#3a2a44" stroke-width="2" opacity=".55">
    <path d="M0 640 L1280 640 M0 686 L1280 686"/>
    <path d="M640 600 L640 720 M320 600 L180 720 M960 600 L1100 720 M160 600 L40 720 M1120 600 L1240 720"/>
  </g>
  <!-- rim light from the window -->
  <path d="M470 470 L810 470 L980 720 L300 720 Z" fill="#ff9a3c" opacity=".05"/>
  <g fill="#ffce8a" opacity=".7">
    <circle cx="588" cy="250" r="2.5"/><circle cx="700" cy="210" r="2"/><circle cx="640" cy="330" r="2.2"/>
    <circle cx="540" cy="410" r="1.8"/><circle cx="760" cy="360" r="2.4"/><circle cx="660" cy="430" r="1.6"/>
  </g>
</svg>`;
}

/** A soft radial glow element placed behind a monster, tinted per foe. */
export function auraSvg(tint = '#ff8a3a') {
  return `<svg class="aura" viewBox="0 0 300 240" aria-hidden="true">
    <defs><radialGradient id="aur"><stop offset="0" stop-color="${tint}" stop-opacity=".55"/><stop offset="1" stop-color="${tint}" stop-opacity="0"/></radialGradient></defs>
    <ellipse cx="150" cy="128" rx="150" ry="120" fill="url(#aur)"/>
  </svg>`;
}

const BODY = '#1b1420';
const BODY2 = '#2b2033';
const RIM = '#ff8a4a';

/** One monster portrait, 300x240, drawn from primitives. `phase` 1 brightens the boss. */
export function monsterSvg(art, phase = 0) {
  const hot = phase > 0;
  const eye = hot ? '#fff2b0' : '#ffcf6a';
  switch (art) {
    case 'hound':
      return `<svg viewBox="0 0 300 240" class="mon" aria-hidden="true">
        <path d="M60 196 Q70 150 120 146 L196 142 Q246 146 254 180 Q250 208 214 210 L96 212 Q66 210 60 196Z" fill="${BODY2}"/>
        <path d="M96 152 Q74 128 86 106 Q96 128 112 140Z" fill="${BODY}"/>
        <path d="M198 148 Q224 126 220 104 Q208 128 190 138Z" fill="${BODY}"/>
        <path d="M112 150 Q126 118 160 116 Q196 118 210 146 Q206 176 178 184 L134 184 Q110 176 112 150Z" fill="${BODY}"/>
        <path d="M170 150 Q196 150 212 162 Q206 176 186 178 Q168 172 170 150Z" fill="#241a29"/>
        <circle cx="188" cy="160" r="3.2" fill="${eye}"/><circle cx="147" cy="158" r="3.6" fill="${eye}"/>
        <path d="M118 208 L112 226 M150 210 L148 230 M200 208 L206 226" stroke="${BODY}" stroke-width="7" stroke-linecap="round"/>
        <path d="M60 196 Q40 178 52 160" stroke="${BODY2}" stroke-width="9" fill="none" stroke-linecap="round"/>
        <path d="M128 176 L132 196 M146 178 L150 200 M164 176 L162 198" stroke="${RIM}" stroke-width="1.6" opacity=".55"/>
        <path d="M120 148 Q150 136 186 146" stroke="${RIM}" stroke-width="1.5" fill="none" opacity=".5"/>
      </svg>`;
    case 'wisp':
      return `<svg viewBox="0 0 300 240" class="mon" aria-hidden="true">
        <path d="M150 40 Q206 96 200 148 Q196 194 150 200 Q104 194 100 148 Q94 96 150 40Z" fill="${BODY}"/>
        <path d="M150 66 Q186 110 182 148 Q178 180 150 184 Q122 180 118 148 Q114 110 150 66Z" fill="#3a1b3f"/>
        <ellipse cx="150" cy="150" rx="26" ry="30" fill="#0c0912"/>
        <circle cx="138" cy="146" r="4.2" fill="${eye}"/><circle cx="162" cy="146" r="4.2" fill="${eye}"/>
        <path d="M132 168 Q150 176 168 168" stroke="${RIM}" stroke-width="2" fill="none" opacity=".7"/>
        <g stroke="${RIM}" stroke-width="2.4" fill="none" opacity=".65">
          <path d="M112 120 Q84 138 92 170"/><path d="M188 120 Q216 138 208 170"/>
          <path d="M126 96 Q98 92 86 118"/><path d="M174 96 Q202 92 214 118"/>
        </g>
        <g fill="#ffcf8a" opacity=".85"><circle cx="104" cy="74" r="2.4"/><circle cx="206" cy="88" r="2"/><circle cx="196" cy="58" r="1.7"/></g>
      </svg>`;
    case 'brute':
      return `<svg viewBox="0 0 300 240" class="mon" aria-hidden="true">
        <path d="M74 214 Q60 150 96 112 Q120 88 150 88 Q180 88 204 112 Q240 150 226 214Z" fill="${BODY2}"/>
        <path d="M104 92 Q96 60 122 44 Q112 74 126 90Z" fill="${BODY}"/>
        <path d="M196 92 Q204 60 178 44 Q188 74 174 90Z" fill="${BODY}"/>
        <path d="M112 106 Q150 88 188 106 Q192 140 150 148 Q108 140 112 106Z" fill="${BODY}"/>
        <circle cx="132" cy="120" r="5" fill="${eye}"/><circle cx="168" cy="120" r="5" fill="${eye}"/>
        <path d="M122 214 Q104 188 84 186 M178 214 Q196 188 216 186" stroke="${BODY}" stroke-width="20" stroke-linecap="round"/>
        <g stroke="${RIM}" stroke-width="1.8" opacity=".55" fill="none">
          <path d="M150 96 L142 132 L158 150 L146 190"/><path d="M120 150 Q150 162 180 150"/>
        </g>
        <circle cx="150" cy="170" r="10" fill="${RIM}" opacity=".35"/>
      </svg>`;
    case 'cantor':
      return `<svg viewBox="0 0 300 240" class="mon" aria-hidden="true">
        <path d="M150 34 Q206 40 216 108 L232 216 L68 216 L84 108 Q94 40 150 34Z" fill="${BODY2}"/>
        <path d="M150 34 Q188 40 196 92 Q170 74 150 74 Q130 74 104 92 Q112 40 150 34Z" fill="${BODY}"/>
        <path d="M118 92 Q150 76 182 92 Q186 128 150 138 Q114 128 118 92Z" fill="#0d0a12"/>
        <circle cx="136" cy="104" r="4.4" fill="${eye}"/><circle cx="164" cy="104" r="4.4" fill="${eye}"/>
        <path d="M138 122 L150 130 L162 122" stroke="${RIM}" stroke-width="1.8" fill="none" opacity=".6"/>
        <rect x="222" y="60" width="7" height="156" rx="3" fill="#3a2a3f"/>
        <circle cx="226" cy="58" r="15" fill="#2a1730" stroke="${RIM}" stroke-width="2"/>
        <circle cx="226" cy="58" r="7" fill="${RIM}" opacity=".6"/>
        <g stroke="${RIM}" stroke-width="1.4" opacity=".4" fill="none"><path d="M96 150 L88 216"/><path d="M204 150 L212 216"/></g>
      </svg>`;
    case 'minion':
      return `<svg viewBox="0 0 300 240" class="mon" aria-hidden="true">
        <path d="M150 80 Q196 80 200 128 Q204 176 150 190 Q96 176 100 128 Q104 80 150 80Z" fill="#9a8b78" stroke="#d8c6a8" stroke-width="2"/>
        <path d="M124 100 Q150 88 176 100 Q180 122 150 130 Q120 122 124 100Z" fill="#241a1e"/>
        <circle cx="138" cy="110" r="3.6" fill="${eye}"/><circle cx="162" cy="110" r="3.6" fill="${eye}"/>
        <g stroke="#4a3f36" stroke-width="3"><path d="M124 142 L176 142 M128 152 L172 152 M134 162 L166 162"/></g>
        <path d="M110 176 L90 206 M190 176 L210 206" stroke="#9a8b78" stroke-width="10" stroke-linecap="round"/>
        <path d="M150 80 L150 62 M134 68 L150 58 L166 68" stroke="#d8c6a8" stroke-width="3" fill="none"/>
      </svg>`;
    case 'warden':
      return `<svg viewBox="0 0 300 240" class="mon" aria-hidden="true">
        <path d="M96 216 Q88 140 118 104 Q134 84 150 84 Q166 84 182 104 Q212 140 204 216Z" fill="#2e3440"/>
        <path d="M118 104 Q150 82 182 104 Q186 134 150 142 Q114 134 118 104Z" fill="${BODY}"/>
        <path d="M126 112 L174 112 L170 126 L130 126Z" fill="${eye}" opacity=".85"/>
        <path d="M150 82 Q150 56 166 44 Q156 72 172 84Z" fill="#b8452a"/>
        <path d="M92 150 L92 210 Q60 206 58 168 Q56 146 92 150Z" fill="#3a4452" stroke="${GOLD}" stroke-width="2"/>
        <path d="M92 158 L92 200" stroke="${GOLD}" stroke-width="3"/>
        <path d="M190 150 Q216 156 214 186 Q210 210 188 212Z" fill="#3a4452"/>
        <g stroke="${GOLD}" stroke-opacity=".5" stroke-width="1.6"><path d="M108 176 L192 176 M112 196 L188 196"/></g>
      </svg>`;
    case 'golem':
      return `<svg viewBox="0 0 300 240" class="mon" aria-hidden="true">
        <path d="M78 216 L70 130 L104 96 L128 106 L172 106 L196 96 L230 130 L222 216Z" fill="#3a3038"/>
        <path d="M110 96 Q150 72 190 96 Q200 130 150 140 Q100 130 110 96Z" fill="#2a222c"/>
        <circle cx="134" cy="112" r="5" fill="${eye}"/><circle cx="166" cy="112" r="5" fill="${eye}"/>
        <circle cx="150" cy="166" r="22" fill="${RIM}" opacity=".28"/>
        <circle cx="150" cy="166" r="11" fill="#ffb35c"/>
        <g stroke="${RIM}" stroke-width="2" opacity=".6" fill="none">
          <path d="M150 140 L150 144 M118 150 L104 166 M182 150 L196 166 M126 196 L112 210 M174 196 L188 210"/>
        </g>
      </svg>`;
    case 'shades':
      return `<svg viewBox="0 0 300 240" class="mon" aria-hidden="true">
        <path d="M104 216 Q88 150 104 112 Q118 84 142 84 Q166 84 178 112 Q192 152 178 216Z" fill="#141019"/>
        <path d="M196 216 Q184 158 196 122 Q208 96 228 96 Q250 96 262 122 Q272 160 260 216Z" fill="#1d1626"/>
        <circle cx="126" cy="126" r="4" fill="${eye}"/><circle cx="152" cy="126" r="4" fill="${eye}"/>
        <circle cx="214" cy="138" r="3.6" fill="${eye}" opacity=".8"/><circle cx="238" cy="138" r="3.6" fill="${eye}" opacity=".8"/>
        <g stroke="${RIM}" stroke-width="1.4" opacity=".4" fill="none"><path d="M108 160 Q140 176 176 160"/><path d="M198 172 Q228 184 258 172"/></g>
      </svg>`;
    case 'king':
      return `<svg viewBox="0 0 300 240" class="mon" aria-hidden="true">
        <path d="M52 220 Q70 150 150 146 Q230 150 248 220Z" fill="#221529"/>
        <path d="M98 216 Q96 140 120 100 Q134 76 150 76 Q166 76 180 100 Q204 140 202 216Z" fill="${BODY2}"/>
        <path d="M122 100 Q150 80 178 100 Q182 136 150 146 Q118 136 122 100Z" fill="#0b0810"/>
        <circle cx="136" cy="116" r="5" fill="${eye}"/><circle cx="164" cy="116" r="5" fill="${eye}"/>
        <path d="M132 134 L150 142 L168 134" stroke="${RIM}" stroke-width="1.8" fill="none" opacity=".6"/>
        <path d="M112 78 L120 56 L136 70 L150 46 L164 70 L180 56 L188 78 Z" fill="${GOLD}" opacity=".9"/>
        <g fill="#ffce8a" opacity=".9"><circle cx="120" cy="56" r="2.4"/><circle cx="150" cy="46" r="2.6"/><circle cx="180" cy="56" r="2.4"/></g>
        <rect x="222" y="56" width="6" height="164" rx="3" fill="#3a2a3f"/>
        <circle cx="225" cy="52" r="10" fill="${RIM}" opacity=".7"/>
        <g stroke="${RIM}" stroke-width="1.4" opacity=".35" fill="none"><path d="M60 190 Q150 210 240 190"/></g>
      </svg>`;
    case 'wraith':
      return `<svg viewBox="0 0 300 240" class="mon" aria-hidden="true">
        <path d="M150 60 Q200 78 202 140 Q204 188 180 216 L172 194 L160 216 L150 196 L140 216 L128 194 L120 216 Q96 188 98 140 Q100 78 150 60Z" fill="#6b5d86" opacity=".9" stroke="#b7a5d8" stroke-width="1.6"/>
        <ellipse cx="150" cy="120" rx="24" ry="28" fill="#1a1526"/>
        <circle cx="140" cy="116" r="4" fill="${eye}"/><circle cx="160" cy="116" r="4" fill="${eye}"/>
        <path d="M136 138 Q150 146 164 138" stroke="${RIM}" stroke-width="1.6" fill="none" opacity=".8"/>
      </svg>`;
    default:
      return `<svg viewBox="0 0 300 240" class="mon"><circle cx="150" cy="120" r="70" fill="${BODY2}"/></svg>`;
  }
}

const GLYPHS = {
  flame: '<path d="M16 3 C21 10 26 14 26 20 A10 10 0 0 1 6 20 C6 15 10 12 12 7 C13 11 15 12 16 13 C17 10 16 6 16 3Z"/>',
  fang: '<path d="M8 4 L20 12 L8 20 L11 12 Z"/><path d="M20 4 L26 12 L20 20 L23 12 Z"/>',
  shield: '<path d="M16 3 L27 7 V15 C27 22 22 26 16 29 C10 26 5 22 5 15 V7 Z"/>',
  sweep: '<path d="M4 22 Q16 2 28 10 Q20 16 12 26 Z"/>',
  wall: '<path d="M4 10 H28 V14 H4Z M4 18 H28 V22 H4Z M10 10 V18 M22 10 V18"/>',
  wing: '<path d="M4 20 Q14 4 28 8 Q22 14 14 16 Q22 16 26 14 Q22 22 4 20Z"/>',
  eye: '<path d="M3 16 Q16 4 29 16 Q16 28 3 16Z"/><circle cx="16" cy="16" r="4" fill="#0b0a10"/>',
  leaf: '<path d="M16 3 C26 8 26 20 16 29 C6 20 6 8 16 3Z M16 9 V23"/>',
  spark: '<path d="M16 2 L19 13 L30 16 L19 19 L16 30 L13 19 L2 16 L13 13 Z"/>',
  scythe: '<path d="M6 28 Q8 10 26 5 Q18 12 16 18 Q12 24 6 28Z"/>',
  blades: '<path d="M6 26 L24 6 M10 6 L26 22"/>',
  frost: '<path d="M16 3 V29 M5 10 L27 22 M27 10 L5 22"/>',
  horn: '<path d="M4 20 Q12 8 28 6 Q22 14 20 22 Q12 24 4 20Z"/>',
  smoke: '<path d="M6 22 Q10 12 16 16 Q22 20 26 12 Q24 24 16 26 Q10 26 6 22Z"/>',
  blood: '<path d="M16 3 C22 12 26 16 26 21 A10 10 0 0 1 6 21 C6 16 10 12 16 3Z"/>',
  bolt: '<path d="M18 2 L8 17 H15 L12 30 L24 13 H17 Z"/>',
  banner: '<path d="M8 3 V29 M8 5 H26 L22 11 L26 17 H8"/>',
  meteor: '<path d="M16 2 L19.2 11.8 L29 12 L21.2 18 L24 28 L16 22 L8 28 L10.8 18 L3 12 L12.8 11.8 Z"/>',
  aegis: '<path d="M16 3 L28 8 V16 C28 24 16 29 16 29 C16 29 4 24 4 16 V8 Z M16 9 V22"/>',
  siphon: '<circle cx="16" cy="20" r="7"/><path d="M16 4 V10 M10 8 L16 12 L22 8"/>',
  wings: '<path d="M16 16 Q4 8 3 20 Q10 22 16 26 Q22 22 29 20 Q28 8 16 16Z"/>',
  hourglass: '<path d="M8 3 H24 L16 15 Z M8 29 H24 L16 17 Z"/>',
  axe: '<path d="M10 28 L20 6 M18 4 Q28 6 28 14 Q22 12 16 12"/>',
  skull: '<path d="M16 3 C9 3 5 8 5 14 C5 18 7 20 7 23 L9 27 H23 L25 23 C25 20 27 18 27 14 C27 8 23 3 16 3Z"/><circle cx="12" cy="14" r="3" fill="#0b0a10"/><circle cx="20" cy="14" r="3" fill="#0b0a10"/><path d="M13 22 H19" stroke="#0b0a10" stroke-width="2"/>',
  fist: '<path d="M8 14 Q8 8 12 8 Q16 8 16 12 Q16 8 20 8 Q24 8 24 14 L24 22 Q24 28 16 28 Q8 28 8 22 Z"/>',
  sword: '<path d="M16 2 L19 8 L19 20 L13 20 L13 8 Z M10 20 H22 M16 22 V30"/>',
  claw: '<path d="M6 28 Q8 14 12 4 L14 12 Q16 6 16 4 Q18 10 18 12 Q20 6 22 4 Q22 16 22 28 Z"/>',
  poison: '<path d="M16 3 C22 12 26 16 26 21 A10 10 0 0 1 6 21 C6 16 10 12 16 3Z"/><path d="M13 21 L16 17 L19 21" stroke="#0b0a10" stroke-width="1.6" fill="none"/>',
  coin: '<circle cx="16" cy="16" r="11"/><path d="M16 7 V25 M11 12 H19 M11 20 H19"/>',
  heart: '<path d="M16 27 C4 18 4 9 10 7 C14 5 16 9 16 11 C16 9 18 5 22 7 C28 9 28 18 16 27Z"/>',
  sigil: '<path d="M16 3 L27 10 L23 25 L9 25 L5 10 Z"/><path d="M16 9 L21 18 L11 18 Z" fill="#0b0a10"/>',
  thorn: '<path d="M16 3 L19 12 L28 15 L19 18 L16 29 L13 18 L4 15 L13 12 Z"/>',
  lens: '<circle cx="14" cy="14" r="8"/><path d="M20 20 L28 28"/>',
  feather: '<path d="M26 4 C14 6 8 14 8 22 L6 28 L8 24 Q20 22 26 4Z"/><path d="M9 22 Q17 16 22 9" fill="none" stroke="#0b0a10" stroke-width="1.4"/>',
};

/** The small emblem at a card's centre; `accent` tints it. */
export function cardGlyphSvg(art) {
  const body = GLYPHS[art] ?? GLYPHS.spark;
  return `<svg class="glyph" viewBox="0 0 32 32" aria-hidden="true"><g fill="currentColor" stroke="currentColor" stroke-width="1.3" stroke-linejoin="round">${body}</g></svg>`;
}

/** Icons for intent cards and relic seals, keyed like card art. */
export function iconSvg(icon) {
  const body = GLYPHS[icon] ?? GLYPHS.spark;
  return `<svg class="ico" viewBox="0 0 32 32" aria-hidden="true"><g fill="currentColor" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round">${body}</g></svg>`;
}

/** The relic seals, drawn as a ringed glyph. */
export function relicSvg(icon) {
  const body = GLYPHS[icon] ?? GLYPHS.spark;
  return `<svg viewBox="0 0 48 48" class="relic-svg" aria-hidden="true">
    <circle cx="24" cy="24" r="21" fill="#1a1424" stroke="#ffcf5a" stroke-width="2"/>
    <circle cx="24" cy="24" r="16" fill="none" stroke="#ffcf5a" stroke-opacity=".35"/>
    <g transform="translate(8 8) scale(1)" fill="#ffcf5a" stroke="#ffcf5a" stroke-width="1.2" stroke-linejoin="round">${body}</g>
  </svg>`;
}

/** A flame-shaped energy spark for the energy orb. */
export function energySvg() {
  return `<svg viewBox="0 0 32 32" class="energy-svg"><path d="M16 3 C21 10 26 14 26 20 A10 10 0 0 1 6 20 C6 15 10 12 12 7 C13 11 15 12 16 13 C17 10 16 6 16 3Z" fill="#ffb347"/></svg>`;
}

/** The player: a hooded wanderer carrying an ember lantern. */
export function wandererSvg() {
  return `<svg viewBox="0 0 120 120" class="wanderer" aria-hidden="true">
    <defs><radialGradient id="lant"><stop offset="0" stop-color="#ffe6a8"/><stop offset="1" stop-color="#ff8a2a" stop-opacity="0"/></radialGradient></defs>
    <circle cx="60" cy="60" r="52" fill="#1a1424" stroke="#4a3550" stroke-width="2"/>
    <path d="M60 22 Q82 24 88 52 L96 104 L24 104 L32 52 Q38 24 60 22Z" fill="#241a2e"/>
    <path d="M60 22 Q76 24 82 46 Q70 38 60 38 Q50 38 38 46 Q44 24 60 22Z" fill="#141019"/>
    <ellipse cx="60" cy="52" rx="14" ry="16" fill="#0a0810"/>
    <circle cx="54" cy="50" r="2.6" fill="#ffd479"/><circle cx="66" cy="50" r="2.6" fill="#ffd479"/>
    <path d="M92 70 L92 96 M86 70 Q92 62 98 70 L98 82 Q92 88 86 82Z" fill="#2a2138" stroke="#ffcf5a" stroke-width="1.4"/>
    <circle cx="92" cy="76" r="5" fill="#ffb347"/>
    <circle cx="92" cy="76" r="13" fill="url(#lant)"/>
    <path d="M40 96 Q60 88 80 96" stroke="${GOLD}" stroke-width="1.4" opacity=".5" fill="none"/>
  </svg>`;
}

/** The title emblem: a spire rising inside a burning ring. */
export function emblemSvg() {
  return `<svg viewBox="0 0 220 220" class="emblem" aria-hidden="true">
    <defs>
      <linearGradient id="emSpire" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ffe6b0"/><stop offset=".5" stop-color="#ff9a3c"/><stop offset="1" stop-color="#7a2312"/></linearGradient>
      <radialGradient id="emGlow"><stop offset="0" stop-color="#ff9a3c" stop-opacity=".55"/><stop offset="1" stop-color="#ff9a3c" stop-opacity="0"/></radialGradient>
    </defs>
    <circle cx="110" cy="110" r="104" fill="url(#emGlow)"/>
    <circle cx="110" cy="110" r="86" fill="none" stroke="${GOLD}" stroke-width="2" stroke-opacity=".55"/>
    <circle cx="110" cy="110" r="76" fill="none" stroke="${GOLD}" stroke-width="1" stroke-opacity=".3"/>
    <path d="M110 34 L138 96 L132 176 L88 176 L82 96 Z" fill="url(#emSpire)"/>
    <path d="M110 34 L118 70 L110 64 L102 70 Z" fill="#fff0c8"/>
    <g fill="#1b1020">
      <rect x="100" y="108" width="8" height="16" rx="3"/><rect x="114" y="108" width="8" height="16" rx="3"/>
      <rect x="98" y="138" width="10" height="18" rx="3"/><rect x="114" y="138" width="10" height="18" rx="3"/>
      <rect x="104" y="86" width="12" height="12" rx="4"/>
    </g>
    <g fill="${GOLD}" opacity=".8">
      <circle cx="70" cy="70" r="2.2"/><circle cx="152" cy="86" r="2"/><circle cx="66" cy="140" r="1.8"/><circle cx="158" cy="150" r="2.4"/>
    </g>
  </svg>`;
}


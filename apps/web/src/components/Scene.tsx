/**
 * The shop at night, behind the header: an illustration, so it has colors of its own. Only the light
 * of the mirror changes, with the color each shop chose (--shop).
 */
export const Scene = () => (
  <div className="scene" aria-hidden="true">
    <svg viewBox="0 0 420 460" preserveAspectRatio="xMaxYMin slice">
      <defs>
        <linearGradient id="scene-wall" x1="1" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#33241a" /><stop offset=".6" stopColor="#17120f" /><stop offset="1" stopColor="#0b0b0d" /></linearGradient>
        <radialGradient id="scene-halo"><stop offset=".35" stopColor="var(--shop)" stopOpacity=".62" /><stop offset=".68" stopColor="var(--shop)" stopOpacity=".16" /><stop offset="1" stopColor="var(--shop)" stopOpacity="0" /></radialGradient>
        <linearGradient id="scene-glass" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#4a3a30" /><stop offset=".5" stopColor="#1d1715" /><stop offset="1" stopColor="#2c211b" /></linearGradient>
        <linearGradient id="scene-hide" x1="1" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#57402f" /><stop offset=".45" stopColor="#29201b" /><stop offset="1" stopColor="#12100f" /></linearGradient>
        <linearGradient id="scene-steel" x1="0" x2="1"><stop offset="0" stopColor="#241f1c" /><stop offset=".6" stopColor="#8d7768" /><stop offset="1" stopColor="#2b2420" /></linearGradient>
      </defs>
      <rect width="420" height="460" fill="url(#scene-wall)" />
      <path d="M196 0v270M276 0v270M356 0v270" stroke="#000" strokeOpacity=".22" strokeWidth="2" />
      <ellipse cx="334" cy="112" rx="150" ry="168" fill="url(#scene-halo)" />
      <ellipse cx="334" cy="112" rx="58" ry="80" fill="url(#scene-glass)" />
      <path transform="translate(0 -16)" d="M300 92c14-30 38-42 58-34-24 14-44 48-50 98-10-18-14-42-8-64Z" fill="#fff" opacity=".07" />
      <ellipse cx="334" cy="112" rx="60" ry="82" fill="none" stroke="var(--shop)" strokeWidth="7" />
      <ellipse cx="334" cy="112" rx="60" ry="82" fill="none" stroke="#ffe9d4" strokeWidth="2.2" />
      <g fill="#221b17"><path d="M232 238c-4-40-22-60-34-66 6 22 14 44 30 66Z" /><path d="M234 238c0-46 10-74 22-86 4 30-2 60-18 86Z" /><path d="M236 238c10-30 26-44 42-48-8 20-20 38-38 48Z" /><path d="M222 236h30l-4 22h-22Z" fill="#3a2b22" /></g>
      <rect x="206" y="256" width="214" height="10" rx="2" fill="#4a3527" /><rect x="206" y="266" width="214" height="54" fill="#1a1411" /><path d="M206 257h214" stroke="var(--shop)" strokeOpacity=".7" strokeWidth="1.5" />
      <path d="M314 266v54" stroke="#0c0a09" strokeWidth="2" />
      <g fill="#120f0e" stroke="#6a5142" strokeWidth="1"><rect x="372" y="222" width="15" height="34" rx="3" /><rect x="376" y="212" width="7" height="10" /><rect x="392" y="230" width="18" height="26" rx="3" /><rect x="354" y="234" width="12" height="22" rx="3" /></g>
      <g transform="translate(105 62) scale(.8)">
      <ellipse cx="300" cy="446" rx="96" ry="12" fill="#000" opacity=".55" />
      <rect x="291" y="386" width="18" height="46" fill="url(#scene-steel)" /><path d="M252 442c6-12 24-14 48-14s42 2 48 14Z" fill="url(#scene-steel)" />
      <path d="M252 232c2-16 14-22 46-22s44 6 46 22l8 104H244Z" fill="url(#scene-hide)" />
      <rect x="272" y="178" width="52" height="34" rx="13" fill="url(#scene-hide)" />
      <path d="M262 250h72M259 280h78M256 310h84" stroke="#0c0a09" strokeOpacity=".6" strokeWidth="2" />
      <path d="M232 344c0-10 6-14 16-14h102c10 0 16 4 16 14v26c0 12-8 18-20 18h-94c-12 0-20-6-20-18Z" fill="url(#scene-hide)" />
      <path d="M222 296c0-8 5-12 12-12s12 4 12 12v64h-24ZM350 296c0-8 5-12 12-12s12 4 12 12v64h-24Z" fill="#2d221c" /><path d="M223 294c1-7 5-9 11-9s10 2 11 9M351 294c1-7 5-9 11-9s10 2 11 9" fill="none" stroke="#b08a6e" strokeWidth="2" />
      </g>
    </svg>
  </div>
);

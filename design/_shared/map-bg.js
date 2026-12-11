/**
 * 大屏地图底图（模拟高德 dark 风格：陆地 / 水域 / 路网 / 路名）
 * 真实实现由 AMap 渲染，这里只用于静态视觉稿。
 * 用法：svg.innerHTML = mapBg() + 你自己的点位
 */
window.mapBg = function (W, H) {
  W = W || 552; H = H || 372;
  let out = `<defs>
    <linearGradient id="land" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stop-color="#10161C"/><stop offset="100%" stop-color="#0C1218"/>
    </linearGradient>
    <linearGradient id="water" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stop-color="#0E1B26"/><stop offset="100%" stop-color="#0A141C"/>
    </linearGradient>
  </defs>
  <rect width="${W}" height="${H}" fill="url(#land)"/>`;

  out += `<path d="M0 ${H} L0 214 Q 46 226 84 250 Q 128 282 176 300 Q 236 322 300 342 Q 360 360 404 ${H} Z" fill="url(#water)"/>
          <path d="M0 214 Q 46 226 84 250 Q 128 282 176 300 Q 236 322 300 342 Q 360 360 404 ${H}"
                fill="none" stroke="#1B2C38" stroke-width="1"/>`;

  out += `<g fill="#131A21" opacity=".8">
    <rect x="196" y="120" width="86" height="62" rx="2"/>
    <rect x="300" y="86" width="74" height="54" rx="2"/>
    <rect x="96" y="128" width="66" height="48" rx="2"/>
    <rect x="252" y="196" width="92" height="58" rx="2"/>
    <rect x="356" y="150" width="78" height="66" rx="2"/>
    <rect x="150" y="212" width="70" height="44" rx="2"/>
  </g>`;

  out += `<g fill="none" stroke="#2A343E" stroke-width="2.6" stroke-linecap="round">
    <path d="M-8 176 Q 120 168 232 182 T 560 164"/>
    <path d="M120 -8 Q 132 110 118 210 T 140 380"/>
    <path d="M-8 244 Q 150 238 268 252 T 560 238"/>
  </g>`;
  out += `<g fill="none" stroke="#1E262E" stroke-width="1.2">
    <path d="M-8 76 Q 180 70 320 84 T 560 72"/>
    <path d="M-8 308 Q 170 300 300 314 T 560 300"/>
    <path d="M236 -8 Q 246 120 234 240 T 250 380"/>
    <path d="M340 -8 Q 348 130 338 236 T 352 380"/>
    <path d="M452 -8 Q 458 140 448 250 T 460 380"/>
    <path d="M60 60 L 500 340"/>
  </g>`;
  out += `<g fill="none">
    <path d="M-8 330 Q 120 300 240 306 T 560 286" stroke="#38434E" stroke-width="2"/>
    <path d="M-8 330 Q 120 300 240 306 T 560 286" stroke="#5A6572" stroke-width="1" stroke-dasharray="5 7" stroke-opacity=".5"/>
  </g>`;

  out += `<g font-family="PingFang SC, sans-serif" font-size="9" fill="#4B5561" letter-spacing=".5">
    <text x="300" y="171" transform="rotate(-4 300 171)">深南大道</text>
    <text x="126" y="205" transform="rotate(88 126 205)">宝安大道</text>
    <text x="70" y="240" transform="rotate(-3 70 240)">沿江高速</text>
    <text x="392" y="182" transform="rotate(1 392 182)">龙岗大道</text>
    <text x="150" y="106">前海 · 新安</text>
  </g>
  <text x="128" y="318" font-family="PingFang SC, sans-serif" font-size="10" fill="#3C5A6B" letter-spacing="2" font-style="italic">深圳湾</text>
  <text x="24" y="30" font-family="JetBrains Mono, monospace" font-size="9" fill="#3C4753" letter-spacing="3">SHENZHEN · N22.55</text>
  <text x="24" y="44" font-family="JetBrains Mono, monospace" font-size="9" fill="#3C4753" letter-spacing="3">E113.88 · Z11</text>`;
  return out;
};

"use strict";

/**
 * 20 huy hiệu SVG parody (tự vẽ tối giản, không dùng logo bản quyền)
 * Đồng bộ phong cách viền mực đen đậm kiểu Late Rally của Ngoại hạng Em.
 */
window.NHECrests = (function () {
  const INK = "#1f0a16";

  const CLUBS = {
    "Arsenal":           { bg: "#d91e2b", fg: "#fff",    ac: "#f5c542", shape: "shield",  code: "ARS", icon: '<line x1="9" y1="22" x2="29" y2="14" stroke="#f5c542" stroke-width="5" stroke-linecap="round"/><circle cx="14" cy="24" r="4" fill="#fff" stroke="#1f0a16" stroke-width="1.5"/>' },
    "Aston Villa":       { bg: "#670e36", fg: "#95bfe5", ac: "#fee505", shape: "shield",  code: "AVL", icon: '<polygon points="20,9 22.8,15 29,15.6 24.3,19.8 25.8,26 20,22.6 14.2,26 15.7,19.8 11,15.6 17.2,15" fill="#fee505"/>' },
    "Bournemouth":       { bg: "#b5121b", fg: "#fff",    ac: "#111",    shape: "shield",  code: "BOU", icon: '<rect x="13" y="4" width="6" height="32" fill="#111" opacity=".75"/><rect x="23" y="4" width="6" height="32" fill="#111" opacity=".75"/>' },
    "Brentford":         { bg: "#fff",    fg: "#d20000", ac: "#f5c542", shape: "circle",  code: "BRE", icon: '<circle cx="20" cy="20" r="10" fill="#f5c542" stroke="#1f0a16" stroke-width="1.6"/><path d="M12 17H28M12 23H28" stroke="#1f0a16" stroke-width="2.5"/>' },
    "Brighton":          { bg: "#0057b8", fg: "#fff",    ac: "#ffd23f", shape: "circle",  code: "BHA", icon: '<path d="M9 21Q15 12 20 18Q25 12 31 21" fill="none" stroke="#fff" stroke-width="3.2" stroke-linecap="round"/>' },
    "Chelsea":           { bg: "#034694", fg: "#fff",    ac: "#ffd23f", shape: "circle",  code: "CHE", icon: '<path d="M11 23L13 13L17 18L20 11L23 18L27 13L29 23Z" fill="#ffd23f" stroke="#1f0a16" stroke-width="1.4" stroke-linejoin="round"/>' },
    "Coventry City":     { bg: "#4fc3f7", fg: "#0b2545", ac: "#fff",    shape: "shield",  code: "COV", icon: '<path d="M11 24Q20 11 29 24" fill="none" stroke="#0b2545" stroke-width="3"/><circle cx="20" cy="18" r="3" fill="#fff"/>' },
    "Crystal Palace":    { bg: "#1b458f", fg: "#fff",    ac: "#c4122e", shape: "shield",  code: "CRY", icon: '<rect x="19" y="4" width="16" height="32" fill="#c4122e"/><polygon points="20,9 29,19 20,27 11,19" fill="#fff" stroke="#1f0a16" stroke-width="1.6"/>' },
    "Everton":           { bg: "#003399", fg: "#fff",    ac: "#fff",    shape: "shield",  code: "EVE", icon: '<polygon points="20,9 27,18 25,27 15,27 13,18" fill="#fff" stroke="#1f0a16" stroke-width="1.5"/><rect x="18" y="21" width="4" height="6" fill="#003399"/>' },
    "Fulham":            { bg: "#fff",    fg: "#111",    ac: "#cc0000", shape: "shield",  code: "FUL", icon: '<rect x="20" y="4" width="16" height="32" fill="#111"/><text x="20" y="25" text-anchor="middle" font-size="14" font-weight="900" fill="#cc0000" font-family="Barlow Condensed,sans-serif">F</text>' },
    "Hull City":         { bg: "#f5a12d", fg: "#111",    ac: "#111",    shape: "shield",  code: "HUL", icon: '<path d="M8 13L18 19M9 20L19 25M22 13L32 19M21 21L31 26" stroke="#111" stroke-width="2.6" stroke-linecap="round"/>' },
    "Ipswich Town":      { bg: "#1f4e9e", fg: "#fff",    ac: "#f5c542", shape: "shield",  code: "IPS", icon: '<path d="M12 24A8 8 0 1 1 28 24" fill="none" stroke="#fff" stroke-width="3.2" stroke-linecap="round"/><circle cx="20" cy="14" r="2.8" fill="#f5c542"/>' },
    "Leeds United":      { bg: "#fff",    fg: "#1d428a", ac: "#ffcd00", shape: "shield",  code: "LEE", icon: '<circle cx="20" cy="18" r="8" fill="#ffcd00" stroke="#1d428a" stroke-width="2.2"/><circle cx="20" cy="18" r="3" fill="#fff"/>' },
    "Liverpool":         { bg: "#c8102e", fg: "#fff",    ac: "#00b2a9", shape: "shield",  code: "LIV", icon: '<path d="M20 9C15 15 14 21 20 26C26 21 25 15 20 9Z" fill="#ffd23f" stroke="#1f0a16" stroke-width="1.4"/>' },
    "Manchester City":   { bg: "#6cabdd", fg: "#1c2c5b", ac: "#ffd23f", shape: "circle",  code: "MCI", icon: '<path d="M10 21H30L26 27H14Z" fill="#ffd23f" stroke="#1f0a16" stroke-width="1.4"/><polygon points="20,9 26,19 14,19" fill="#fff" stroke="#1f0a16" stroke-width="1.2"/>' },
    "Manchester United": { bg: "#da291c", fg: "#fbe122", ac: "#111",    shape: "shield",  code: "MUN", icon: '<path d="M14 11L17 17L20 10L23 17L26 11" fill="none" stroke="#fbe122" stroke-width="2.8" stroke-linecap="round" stroke-linejoin="round"/><line x1="20" y1="13" x2="20" y2="27" stroke="#fbe122" stroke-width="2.8"/>' },
    "Newcastle":         { bg: "#fff",    fg: "#111",    ac: "#111",    shape: "shield",  code: "NEW", icon: '<rect x="11" y="4" width="5" height="32" fill="#111"/><rect x="20" y="4" width="5" height="32" fill="#111"/><rect x="29" y="4" width="5" height="32" fill="#111"/>' },
    "Nottingham Forest": { bg: "#dd0000", fg: "#fff",    ac: "#fff",    shape: "shield",  code: "NFO", icon: '<polygon points="20,8 28,20 23,20 26,26 14,26 17,20 12,20" fill="#fff" stroke="#1f0a16" stroke-width="1.4"/>' },
    "Sunderland":        { bg: "#eb172b", fg: "#fff",    ac: "#fff",    shape: "shield",  code: "SUN", icon: '<rect x="11" y="4" width="5" height="32" fill="#fff"/><rect x="21" y="4" width="5" height="32" fill="#fff"/>' },
    "Tottenham":         { bg: "#fff",    fg: "#132257", ac: "#132257", shape: "circle",  code: "TOT", icon: '<circle cx="20" cy="24" r="5" fill="#132257"/><path d="M20 19L22 10L26 13L22 15L21 19" fill="#132257"/>' },
  };

  function svg(teamName, size) {
    const s = size || 24;
    const c = CLUBS[teamName] || { bg: "#d61664", fg: "#fff", ac: "#fff", shape: "circle", code: String(teamName || "?").slice(0, 3).toUpperCase(), icon: "" };
    const id = "cp_" + c.code;
    const shapePath = c.shape === "shield"
      ? '<path d="M6 5H34V21C34 29 27 34 20 37C13 34 6 29 6 21Z"/>'
      : '<circle cx="20" cy="20" r="16"/>';
    const outline = c.shape === "shield"
      ? `<path d="M6 5H34V21C34 29 27 34 20 37C13 34 6 29 6 21Z" fill="none" stroke="${INK}" stroke-width="2.4" stroke-linejoin="round"/>`
      : `<circle cx="20" cy="20" r="16" fill="none" stroke="${INK}" stroke-width="2.4"/>`;

    return `<svg class="crest" width="${s}" height="${s}" viewBox="0 0 40 40" role="img" aria-label="${c.code}" style="vertical-align:middle;flex:none">
      <defs><clipPath id="${id}">${shapePath}</clipPath></defs>
      <g clip-path="url(#${id})">
        <rect width="40" height="40" fill="${c.bg}"/>
        ${c.icon}
      </g>
      ${outline}
    </svg>`;
  }

  return { CLUBS, svg };
})();

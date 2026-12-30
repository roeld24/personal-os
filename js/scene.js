// Illustrazione originale: città sotterranea tra tubi, ciminiere e nebbia chimica.
import { Raw } from './lib.js';
const win = (x, y, c, r, w = 7, hh = 11, g = 9) => Array.from({ length: c * r }, (_, i) => (i * 7 + x) % 5 > 1 ? `<path d="M${x + (i % c) * (w + g)} ${y + Math.floor(i / c) * (hh + g)}h${w}v${hh}h-${w}z"/>` : '').join('');
export const scene = new Raw(`<svg viewBox="0 0 1200 420" preserveAspectRatio="xMaxYMax slice" aria-hidden="true">
<defs><linearGradient id="sky" x2="0" y2="1"><stop stop-color="#14070A"/><stop offset=".6" stop-color="#5A1420"/><stop offset="1" stop-color="#B3202E"/></linearGradient><linearGradient id="vat" x2="0" y2="1"><stop stop-color="#F1E4D0"/><stop offset="1" stop-color="#B3202E"/></linearGradient><linearGradient id="fog" x2="0" y2="1"><stop stop-color="#F1E4D0" stop-opacity="0"/><stop offset="1" stop-color="#F1E4D0" stop-opacity=".2"/></linearGradient></defs>
<path fill="url(#sky)" d="M0 0h1200v420H0z"/><circle cx="905" cy="150" r="96" fill="#F1E4D0" opacity=".92"/><path d="M800 168h210v7H800zM816 190h180v9H816zM836 214h140v12H836z" fill="#7A1822"/>
<path fill="#3F121B" d="M560 420V250l40-26v-64h26v52l54 22v-94l36-22 36 22v120h40V120h16V70h10v50h16v150h60v-86l50-30 50 30v60h44V96l24-30 24 30v190h60V190h54v230z"/>
<path fill="#2A0B12" d="M640 420v-96h52v-70h30v-60h22v60h30v92h70v-60l36-26h52l36 26v34h56V170h20v-46h26v46h22v110h66v-30h62v170z"/>
<g fill="#F1E4D0" opacity=".75">${win(702, 270, 4, 4)}${win(1050, 190, 3, 8)}</g><g fill="#E0525C" opacity=".8">${win(880, 290, 5, 3)}${win(1140, 270, 3, 4)}</g>
<path fill="none" stroke="#120406" stroke-width="20" d="M600 350h170v-60h130v80h190v-70h130"/><path fill="none" stroke="#7A3540" stroke-width="4" d="M600 343h163v-60h144v80h176v-70h130"/>
<path fill="#120406" d="M752 318h36v22h-36zM882 278h36v22h-36zM1072 340h36v22h-36z"/>
<path fill="#0D0406" d="M960 420V300q0-26 46-26t46 26v120z"/><path fill="url(#vat)" d="M974 420v-78h64v78z"/><path fill="#FFF6E6" d="M982 350h6v62h-6z" opacity=".8"/><g fill="#FFF6E6"><circle cx="1006" cy="372" r="5"/><circle cx="1022" cy="394" r="4"/><circle cx="1014" cy="354" r="3"/></g>
<path fill="#0D0406" d="M520 420v-34h150v-40h16v40h180v-22h70v56zM1080 420v-46h44v-22h12v22h64v46z"/>
<g fill="none" stroke="#E0525C" stroke-width="6" stroke-linecap="round"><path d="M1100 60l34 36M1135 58l-36 40"/><path d="M1062 74l-14 16 4-20-18 6"/></g><path d="M700 96l10-22 12 18 12-18 10 22z" fill="none" stroke="#F1E4D0" stroke-width="5" stroke-linejoin="round"/>
<path fill="url(#fog)" d="M0 230h1200v190H0z"/></svg>`);

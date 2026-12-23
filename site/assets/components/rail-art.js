// 本地矢量插画。站点编号、线型和文字在窄屏上也能独立区分两条线路。
import { fare } from "../domain/rail.js";

const frame = (label, scene, height = 116) =>
  `<svg viewBox="0 0 360 ${height}" role="img" aria-label="${label}">${scene}</svg>`;

const sky = `<path fill="#99d4de" d="M0 0H360V96H0z"/>
  <circle cx="289" cy="32" r="23" fill="#ffe6a6"/>
  <path fill="#e8f5ed" d="M9 24q10-17 25-8q9-18 27-3q22-3 28 11zm191 10q5-9 17-9q10-16 26-2q11-3 20 11z"/>
  <path fill="#629f9b" d="M0 68L59 39L92 52L151 27L225 64L260 47L299 59L336 43L360 53V88H0Z"/>
  <path fill="#397980" d="M0 69L60 55L121 72L202 52L249 70L315 55L360 66V93H0Z"/>`;

export const terminal = frame("机场到达层，接驳车停在一号站台，右侧有步行通道", sky + `
  <path d="M124 33l24-9l-18-12l8-2l27 9l19-6q12-2 13 2t-17 10l-11 3l-14 21l-8 2l5-18l-30 6l-12-11l6-2Z" fill="#fff9ea"/>
  <path d="M0 79H360V116H0Z" fill="#597786"/>
  <path d="M0 110h360" stroke="#f6eaca" stroke-width="3" stroke-dasharray="24 14"/>
  <path d="M0 33H87V86H0" fill="#e5d8b5"/>
  <path d="M0 44h80v31H0" fill="#234856"/>
  <path d="M14 45v31m20-31v31m20-31v31m20-31v31" stroke="#85b4bd" stroke-width="4"/>
  <path d="M0 32h110l-6 8H0Z" fill="#194252"/>
  <path d="M199 43h139v26H199Z" fill="#173747"/>
  <path d="M207 69v21m123-21v21" stroke="#344955" stroke-width="5"/>
  <text x="268" y="61" text-anchor="middle" fill="#fff4d1" font-weight="bold" font-size="14">← 1 バス　 駅 →</text>
  <rect x="55" y="54" width="124" height="45" rx="8" fill="#fff5d7"/>
  <path d="M55 86h124v9H55z" fill="#d56137"/>
  <path d="M62 60h82v20H62zm88 0h25v20h-25z" fill="#1d414e"/>
  <path d="M79 60v20m22-20v20m22-20v20" stroke="#f7e9c2" stroke-width="3"/>
  <circle cx="78" cy="98" r="8" fill="#253844"/><circle cx="151" cy="98" r="8" fill="#253844"/>
  <path d="M78 98h.1m73 0h.1" stroke="#afc2ba" stroke-width="7" stroke-linecap="round"/>
  <path d="M237 94h55m-10-6l11 6l-11 6" fill="none" stroke="#ffe6a6" stroke-width="3"/>`);

export const plaza = frame("站前示意图。A 在车站前的时钟下，B 在小店门口", sky + `
  <path d="M0 70H360V116H0Z" fill="#ecdab2"/>
  <path d="M0 99h360" stroke="#a39672" stroke-width="2" stroke-dasharray="5 7"/>
  <path d="M17 33H177V82H17Z" fill="#fbefce"/>
  <path d="M8 36L40 16H155L185 36Z" fill="#19505a"/>
  <path d="M28 53h34v23H28zm49-1h42v30H77zm54 1h34v23h-34z" fill="#346876"/>
  <path d="M98 53v29M45 53v23m103-23v23" stroke="#e7d1b2" stroke-width="3"/>
  <path d="M234 34h108v48H234z" fill="#fdf2d4"/>
  <path d="M244 52h43v24h-43zm51 0h36v30h-36z" fill="#774f3c"/>
  <path d="M230 32h116l6 21H224Z" fill="#d35939"/>
  <path d="M243 32l-4 21m25-21l-2 21m23-21v21m21-21l2 21m19-21l4 21" stroke="#fff4d5" stroke-width="10"/>
  <g text-anchor="middle" font-size="14" font-weight="bold">
    <text x="97" y="30" fill="white">空港駅</text><text x="288" y="26" fill="#283f43">売店</text>
    <path d="M56 65v25" stroke="#233d43" stroke-width="4"/><circle cx="56" cy="56" r="12" fill="#fff" stroke="#213e45" stroke-width="3"/>
    <path d="M56 48v8l-6 3" fill="none" stroke="#394144" stroke-width="2"/>
    <circle cx="81" cy="96" r="14" fill="#175867"/><text x="81" y="101" fill="white">A</text>
    <circle cx="290" cy="96" r="14" fill="#a74126"/><text x="290" y="101" fill="white">B</text>
  </g>`);

export function network(position) {
  const [x,y] = [[44,60],[167,60],[308,122]][position];
  return frame("模拟线路。A 线从空港经中央到港。中央可换 B 线到青葉。", `
    <rect width="360" height="160" fill="#fbf4dd"/>
    <path d="M44 60H308" stroke="#147b80" stroke-width="10" fill="none"/>
    <path d="M167 60l62 62h79" stroke="#c8562c" stroke-width="10" fill="none"/>
    <g font-weight="bold" font-size="13" fill="#194653" text-anchor="middle">
      <rect x="91" y="47" width="26" height="26" fill="#147b80" rx="6"/><text x="104" y="65" fill="white">A</text>
      <rect x="241" y="109" width="26" height="26" fill="#b24d28" rx="6"/><text x="254" y="127" fill="white">B</text>
      <circle cx="${x}" cy="${y}" r="16" fill="#ffd66f" stroke="#bd791d" stroke-width="2"/>
      <path d="M44 60h.1M167 60h.1M308 60h.1M308 122h.1" stroke="#173e4a" stroke-linecap="round" stroke-width="19"/>
      <path d="M44 60h.1M167 60h.1M308 60h.1M308 122h.1" stroke="white" stroke-linecap="round" stroke-width="11"/>
      <text x="44" y="21">くうこう</text><text x="167" y="21">ちゅうおう</text><text x="308" y="21">みなと</text>
      <g font-size="16"><text x="44" y="40">空港</text><text x="167" y="40">中央</text><text x="308" y="40">港</text>
      <text x="308" y="101">青葉</text></g><text x="308" y="84">あおば</text>
      <text x="167" y="92">¥240</text><text x="308" y="152">¥${fare}</text>
    </g>
    <circle cx="31" cy="130" r="6" fill="#ffd66f" stroke="#bd791d" stroke-width="2"/>
    <text x="44" y="135" fill="#6e5632" font-size="13">当前位置</text>`,160);
}

export function room(unpacked) {
  return frame(unpacked ? "旅馆客房，旅行箱已放在行李架上" : "旅馆客房，行李架还空着", `
    <rect width="360" height="116" fill="#f1d4a0"/>
    <path d="M0 85h360v31H0" fill="#b37850"/>
    <rect x="83" y="9" width="196" height="70" fill="#f6b07c"/>
    <circle cx="212" cy="38" r="19" fill="#ffebac"/>
    <path d="M83 65l50-25l39 22l56-12l51 16v12H83Z" fill="#9f7670"/>
    <path d="M83 66h196v12H83Z" fill="#406f78"/>
    <path d="M83 9h196v70H83Zm67 0v70m65-70v70M83 43h196" stroke="#724937" stroke-width="5" fill="none"/>
    <path d="M64 0h55L96 52l11 37H64zm190 0h49v89h-38l10-37Z" fill="#356367"/>
    <path d="M0 71h115l59 31H0Z" fill="#fff6df"/><path d="M0 88h116l60 16v12H0Z" fill="#b44535"/>
    <rect x="13" y="63" width="61" height="19" rx="9" fill="#fffaed"/>
    <path d="M224 90h117m-109 0v20m101-20v20" stroke="#583c32" stroke-width="6"/>
    ${unpacked ? `<rect x="270" y="43" width="20" height="16" rx="4" fill="none" stroke="#263c44" stroke-width="5"/>
    <rect x="247" y="51" width="66" height="36" rx="6" fill="#d5822c" stroke="#723c22" stroke-width="2"/>
    <path d="M260 52v34m40-34v34" stroke="#743820" stroke-width="6"/><path d="M271 65h15v8h-15z" fill="#ffe5a3"/>` : ""}
    <path d="M0 0h360v6H0" fill="#674131"/>`);
}

// 澪的头像和六处沿途风景。只包含本地绘图常量，不拼接学习记录。
export function mioDrawing(mood = "hello") {
  const eyes = mood === "smile"
    ? '<path d="M32 51q5-8 11 0m14 0q5-8 11 0" fill="none" stroke="#382730" stroke-width="2.8" stroke-linecap="round"/>'
    : [37, 63].map(x => `<g transform="translate(${x} 49)">
        <ellipse rx="4" ry="6.5" fill="#4b3031"/><path d="M-5-4Q0-9 5-4" fill="none" stroke="#382730" stroke-width="2" stroke-linecap="round"/>
        <ellipse cy="3" rx="2.7" ry="2" fill="#aa6840"/><circle cx="-1" cy="-3" r="1.6" fill="white"/></g>`).join("");
  return `
    <path fill="#352936" d="M10 76Q15 66 14 43C10-7 88-11 86 42Q85 65 93 75Q63 89 46 82Q26 85 10 76"/>
    <path d="M7 104Q12 81 35 77H65Q88 79 94 104" fill="#2b5858"/>
    <path d="M30 77L12 98H32L43 85M68 77L87 99H68L56 85" fill="#55817a"/>
    <path d="M41 68H59V82H41" fill="#eaa483"/>
    <path fill="#ffe2c2" d="M22 38Q20 66 50 74Q79 67 78 37L65 17L38 19Z"/>
    <path d="M19 49Q12 14 37 9Q54 2 69 11Q89 21 80 53L73 45Q69 43 62 25Q61 35 65 39Q57 35 53 23Q45 36 24 42L24 57Z" fill="#412e36"/>
    <path d="M20 31Q27 10 50 11Q35 12 28 30L28 24M60 13Q75 17 80 33L73 27" fill="#785044"/>
    <path stroke="#ffc665" stroke-width="3" stroke-linecap="round" d="M70 26l8 8m-10-4 7 8"/>
    <path d="M32 41l8-2m19 0 8 2" stroke="#87553e" stroke-width="1.7" stroke-linecap="round"/>
    ${eyes}
    <g fill="#f3a18a" opacity=".75"><ellipse cx="31" cy="57" rx="6" ry="3"/><ellipse cx="69" cy="57" rx="6" ry="3"/></g>
    <path d="${mood === "think" ? "M47 64q3-2 6 0" : "M44 61q6 9 12 0Q50 63 44 61"}" fill="#b95448" stroke="#ad493c" stroke-width="1.4" stroke-linecap="round"/>
    <path d="M28 69Q47 80 73 68Q82 74 76 82L60 88L69 102H51L44 91Q18 86 28 69" fill="#b3332a"/>
    <path d="M27 70Q46 81 76 69L76 77Q54 90 24 78M55 88L62 100H54L46 90" fill="#ed5740"/>
    <path d="M35 74L31 81M42 76L39 83M66 73L70 80" stroke="#ffb27a" stroke-width="2"/>
  `;
}

export function portrait(mood = "hello") {
  return `<svg viewBox="0 0 100 100" aria-hidden="true">
    <circle cx="50" cy="50" r="50" fill="#ffdda2"/>${mioDrawing(mood)}</svg>`;
}

const row = (n, dx, body) => Array.from({ length: n }, (_, i) =>
  `<g transform="translate(${i * dx} 0)">${body}</g>`).join("");

function train(bus) {
  return `<g transform="translate(${bus ? 328 : 170} 0)">
    <rect x="30" y="72" width="90" height="10" rx="4" fill="#54595b"/>
    <rect x="0" y="78" width="260" height="65" rx="9" fill="#fff0cb"/>
    <path d="M0 118H260V133H0Z" fill="${bus ? "#e47745" : "#359a89"}"/>
    ${row(5, 42, '<rect x="6" y="86" rx="3" width="37" height="28" fill="#284858"/><path d="M17 86H33L15 114H8Z" fill="#45747c"/>')}
    <path d="M215 78H252Q263 79 262 116H215" fill="#243d49"/>
    <path d="M220 91H254L258 113H220" fill="#759996"/>
    <path d="M240 91H254L235 113H224" fill="#b1c6b9"/>
    <path d="M223 84H242" stroke="#ffc661" stroke-width="4"/>
    <path d="M218 126H227M248 126H257" stroke="#fffadd" stroke-width="6"/>
    <path d="M0 141H262" stroke="#213d49" stroke-width="5"/>
    ${row(2, 162, '<circle cx="45" cy="142" r="10" fill="#203441"/><circle cx="45" cy="142" r="4" fill="#7c8383"/>')}
  </g>`;
}

function buildings(school, cafe) {
  if (school) return `<g transform="translate(262 0)">
    <rect x="0" y="54" width="316" height="108" fill="#f1ce95"/>
    ${[62, 100, 138].map(y => `<g transform="translate(6 ${y})">${row(12, 26, '<path fill="#547883" d="M1 0h21v25H1z"/><path stroke="#ffeec4" d="M11 0v25M1 7h21"/>')}</g>`).join("")}
    <path stroke="#955b4c" stroke-width="6" d="M-5 50H320"/>
    <rect x="145" y="32" width="65" height="130" fill="#fff2ce"/>
    <circle cx="177" cy="60" r="20" fill="#fffcec" stroke="#78584b" stroke-width="4"/>
    <path stroke="#5c4944" stroke-width="3" d="M177 47V60L187 65"/>
    <path fill="#517577" d="M155 105h46v55h-46z"/>
    <path d="M141 99H215M140 30H216" stroke="#ad5643" stroke-width="9"/></g>`;
  return `<g transform="translate(184 0)">
    ${["#ac7560", "#e6af75", "#cb7d58", "#c28a6e"].map((color, i) => `<g transform="translate(${i * 105} ${i % 2 ? 5 : 16})">
      <rect y="42" width="106" height="118" fill="${color}"/>
      <path d="M-8 46L16 24H92L113 46" fill="#425359"/>
      ${row(3, 31, '<rect x="10" y="52" width="24" height="25" fill="#ffe7a0"/><path stroke="#986046" stroke-width="2" d="M22 52v25"/>')}
      <path fill="#334958" d="M8 94H99V147H8Z"/>
      <path fill="#ffd781" d="M13 105H48V136H13ZM59 105H94V136H59Z"/>
      <path d="M0 79H106L113 99H-6Z" fill="${i % 2 ? "#39796b" : "#b94e36"}"/>
      ${row(5, 21, '<path d="M6 79H16L15 99H4Z" fill="#ffe3b3"/>')}
    </g>`).join("")}
    <g transform="translate(213 70)">
      <rect x="2" y="-2" rx="3" width="94" height="26" fill="#472f29" stroke="#f3ba7d" stroke-width="2"/>
      <text x="49" y="16" font-family="serif" font-size="15" text-anchor="middle" fill="#ffe3a9">${cafe ? "喫茶　花" : "本　屋"}</text>
    </g></g>`;
}

// 固定右侧的地标，窄屏裁去左侧的远景。
export function panorama(art) {
  const night = art === "night";
  const twilight = night || art === "sunset";
  const rail = art === "rail";
  const tree = twilight ? "#243b45" : "#286059";
  return `<svg viewBox="0 0 600 160" aria-hidden="true" preserveAspectRatio="xMaxYMid slice">
    <circle cx="372" cy="45" r="${night ? 16 : 33}" fill="#fff1be"/>
    <g fill="#fff4d8" opacity=".8"><path d="M158 46q9-10 35-11q23-34 61-11q24-3 42 19Z"/><path d="M413 31q19-9 30-7q24-19 47 2l30 5Z"/></g>
    <path d="M0 100L102 60L136 68L246 19L336 80L402 59L470 80L554 39L600 58V160H0" fill="${twilight ? "#735b79" : "#67969a"}"/>
    <path d="M185 46L246 19L290 49L251 36L239 43L228 35" fill="#fff2d1" opacity=".84"/>
    <g fill="${twilight ? "#514564" : "#427877"}">${row(10, 65, '<path d="M0 115V71H14V58H34V87H42V67H62V120Z"/>')}</g>
    <path fill="none" stroke="#293d4c" stroke-width="1.7" d="M100 -30Q320 64 550 18L620 32M190 -40Q310 45 550 11L630 21"/>
    <path d="M546 160L550 0H554L555 160M528 10H573V14H528Z" fill="#344957"/>
    <path d="M0 143H600V160H0Z" fill="#354348"/>
    ${rail || night ? train(night) : buildings(art === "school", art === "cafe")}
    <g fill="${tree}">${[225,308,554,604].map((x,i) => `<g transform="translate(${x} ${i % 2 ? 21 : 0})">
      <rect x="-3" y="99" width="6" height="67"/>
      <circle cy="88" r="21"/><circle cx="-12" cy="103" r="17"/><circle cx="14" cy="98" r="19"/>
      <circle cx="-7" cy="82" r="14" fill="${twilight ? "#575462" : "#61905c"}"/></g>`).join("")}</g>
    <path d="M0 151Q156 124 306 155Q478 143 600 150V160H0" fill="#203d40"/>
  </svg>`;
}

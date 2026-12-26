// 柜台上统一视角的商品插画，透明底，适配浅色和深色主题。
const plate = '<ellipse cx="60" cy="52" rx="51" ry="21" fill="#fff9e6" stroke="#bdad90" stroke-width="2"/><ellipse cx="60" cy="51" rx="42" ry="15" fill="#e7dbc1"/>';
const leaf = '<path d="M60 20Q61 3 85 8Q78 23 60 20" fill="#4a874e"/><path d="M60 19L56 7" stroke="#68422e" stroke-width="4" stroke-linecap="round"/>';
function glass(fill, drink) {
  return `<path d="M36 11H84L79 66Q60 74 41 66Z" fill="#dff4f0" stroke="#7ba6a3" stroke-width="2"/>
    <path d="M39 24H81L77 64Q60 70 43 64Z" fill="${fill}"/>
    <ellipse cx="60" cy="24" rx="21" ry="4" fill="${drink}"/>
    <path d="M44 15L49 60" stroke="white" opacity=".74" stroke-width="4"/>
    <path d="M54 32l14 2-3 13-13-3Zm12 15 10-3-2 12-9 2Z" fill="white" opacity=".46"/>`;
}
function cup(color) {
  return plate + `<path d="M83 30Q109 22 99 43Q94 51 81 51" fill="none" stroke="#cfb58f" stroke-width="7"/>
    <path d="M25 26Q26 63 57 62Q88 62 89 26" fill="#fff4d8" stroke="#bd926c" stroke-width="2"/>
    <ellipse cx="57" cy="26" rx="32" ry="12" fill="#ffefcb" stroke="#b88b5d" stroke-width="2"/>
    <ellipse cx="57" cy="28" rx="27" ry="8" fill="${color}"/>
    <path d="M33 43Q60 58 82 43" fill="none" stroke="#4c9087" stroke-width="4"/>`;
}
const cake = `<path fill="#d18a43" d="M19 30H99V60L19 65Z"/><path d="M19 39L99 35V56L19 61Z" fill="#ffc774"/>
  <path d="M19 47L99 43V51L19 55Z" fill="#fff5de"/><path d="M34 46h10v7H34zm31-2h11v6H65Z" fill="#e46754"/>
  <path d="M19 30L79 11L99 26V38L19 43Z" fill="#fffaf1" stroke="#e8be95"/>
  <path d="M57 25Q53 6 67 6Q80 5 79 22Q65 32 57 25" fill="#d74336"/>
  <path d="M59 11l-6-4 10 1 5-7 2 6 9-1-5 6" fill="#437d4b"/>
  <path d="M62 17l2 2m6-4 2 2m-4 4 1 2" stroke="#ffd190" stroke-width="2"/>`;
function shirt(red) {
  const cloth = red ? "#b54738" : "#fffcf0";
  const shade = red ? "#872e2b" : "#cebc9f";
  return `<path d="M61 16V10c10-8-4-12-5-4M61 12L20 28H100Z" fill="none" stroke="#836241" stroke-width="2"/>
    <path d="M44 12L24 19L10 43L27 52L35 40V76H85V40L93 52L110 43L96 19L76 12Z" fill="${cloth}" stroke="${shade}" stroke-width="1.5"/>
    <path d="M45 12L60 26L75 12L69 7H51Z" fill="${shade}"/>
    <path d="M60 26L50 7L42 13L48 30L60 26L72 30L78 13L70 7Z" fill="${cloth}" stroke="${shade}" stroke-width="1.5"/>
    <path d="M60 26V76M67 35H80V45L73 49L67 45Z" stroke="${shade}" fill="none"/>
    <path d="M59 31v39" stroke="${red ? "#ffefc4" : "#966039"}" stroke-width="3" stroke-linecap="round" stroke-dasharray=".1 10"/>`;
}

const extras = {
  red: shirt(true), white: shirt(false),
  shoes: '<path d="M14 19q19 7 29-6l27 27q9 15-4 16H14Q6 41 14 19" fill="#a24635"/><path d="M9 49H72V57H9Z" fill="#e2c59f"/><path d="M47 39q18 8 29-7l28 26q10 15-2 16H44Q39 57 47 39" fill="#435c70"/><path d="M43 68H109V75H43Z" fill="#dec196"/><path d="M49 22l-9 8m17 0-9 8m33 5-9 8m18-1-9 8" stroke="#ffefd6" stroke-width="4"/>',
  box: '<path d="M12 25L51 8L108 21V60L70 75L12 60" fill="#bf8248"/><path d="M12 25L70 40L108 21L51 8Z" fill="#f7d799"/><path d="M70 40L108 21V60L70 75Z" fill="#986032"/><path d="M32 17L88 31V46" stroke="#e2af63" stroke-width="12" fill="none"/>',
  slip: '<path d="M34 6H86V74L77 69L69 74L60 69L51 74L43 69L34 74Z" stroke="#baa585" stroke-width="2" fill="#fff6df"/><path d="M44 18H76M44 28H61M65 28H76M44 36H61M65 36H76M44 49H76" stroke="#927457" stroke-width="3"/><circle cx="66" cy="55" r="10" fill="none" stroke="#c2543d" stroke-width="3"/>',
};

export function teaRoom(garden) {
  return `<svg viewBox="0 0 360 120" role="img" aria-label="${garden ? "庭院旁的榻榻米座位" : "窗边的榻榻米座位"}">
    <rect width="360" height="120" fill="#654437"/>
    <path d="M0 0H360V80H0Z" fill="#edcf99"/>
    <path d="M68 9H316V76H68Z" fill="${garden ? "#afd3bd" : "#ffe5ac"}"/>
    <circle cx="245" cy="33" r="19" fill="#fff6ca"/>
    <path d="M68 55Q109 15 156 47Q180 10 248 52Q293 21 316 43V76H68" fill="#94ac80"/>
    <path d="M68 61Q133 30 194 66Q240 43 316 52V78H68" fill="#547f67"/>
    <path d="M283 77L292 36L276 21M287 58L308 41" stroke="#66513d" stroke-width="5" fill="none"/>
    <g fill="${garden ? "#396b50" : "#cb7145"}"><circle cx="284" cy="19" r="17"/><circle cx="306" cy="30" r="16"/><circle cx="265" cy="32" r="13"/></g>
    <path d="M68 8H317V79H68ZM127 8V79M190 8V79M253 8V79M68 44H317" stroke="#76503b" stroke-width="4" fill="none"/>
    <path d="M0 4H360M0 80H360M20 0V80M344 0V80" stroke="#56382c" stroke-width="8"/>
    <path d="M0 84H360V120H0" fill="#e3c88d"/>
    <path d="M0 102H360M95 84L50 120M265 84L310 120M180 84V120" stroke="#ac8b56" stroke-width="2"/>
    <path d="M93 104H155L145 117H74ZM205 104H267L286 117H215Z" fill="#386163"/>
    <path d="M108 87H252L265 100H95Z" fill="#ad6337"/><path d="M95 102H265M113 103V111M247 103V111" stroke="#623e2c" stroke-width="5"/>
    <path d="M130 82h14l-2 10h-10zm86 0h14l-2 10h-10z" fill="#f9eac8"/>
    <path d="M43 5V28" stroke="#402d29" stroke-width="2"/><ellipse cx="43" cy="38" rx="14" ry="19" fill="#b6432e"/>
    <path d="M32 30h22M31 39h24M32 48h22" stroke="#ee9060" stroke-width="2"/>
  </svg>`;
}

const art = {
  ...extras,
  bread: plate + `<path d="M18 45Q9 29 39 18Q88-1 102 26Q114 49 69 59Q26 70 18 45" fill="#ba5f26"/>
    <path d="M18 41Q9 27 43 14Q85 0 101 22Q110 40 69 53Q29 64 18 41" fill="#ec9a42"/>
    <path d="M29 21Q41 17 52 45Q39 41 29 21M48 12Q62 10 72 37Q55 32 48 12M68 9Q81 5 91 30Q80 27 68 9" fill="#ffe0a1"/>`,
  cake: plate + cake,
  split: plate + '<g transform="translate(5 18) scale(.57)">' + cake + '</g><g transform="translate(58 18) scale(.57)">' + cake + '</g>',
  curry: plate + `<ellipse cx="47" cy="44" rx="33" ry="16" fill="#fefdf3"/><path d="M43 57Q45 34 70 34Q109 30 104 52Q95 69 43 57" fill="#a45323"/>
    <path d="M62 43l9-4 5 8-11 2M81 50l9-4 4 8-10 2" fill="#edab48"/><path d="M29 41l5-5m4 9 4-5m4-4 3-4" stroke="#b4bc7b" stroke-width="3"/>`,
  ramen: `<path d="M15 36Q19 73 60 72Q102 73 105 36" fill="#ba4b38"/><ellipse cx="60" cy="35" rx="45" ry="20" fill="#ffefcd"/>
    <ellipse cx="60" cy="37" rx="40" ry="16" fill="#ac5d25"/><path d="M24 38Q50 10 75 36T89 32M26 43Q49 23 72 43T91 38" stroke="#ffd887" stroke-width="4" fill="none"/>
    <circle cx="50" cy="30" r="13" fill="#fffbdb"/><circle cx="51" cy="32" r="7" fill="#f69f32"/><path d="M73 31L70 8H86L88 28" fill="#375346"/>
    <path d="M24 54Q60 69 96 54" fill="none" stroke="#fff0cc" stroke-width="3"/>`,
  fish: plate + '<path d="M31 41L14 24V58L31 46Q72 81 102 42Q70 5 31 41" fill="#609caa"/><path d="M45 33l8 20m6-24 7 24" stroke="#bce0da" stroke-width="5"/><circle cx="85" cy="39" r="4" fill="#263d48"/>',
  meat: plate + '<path d="M25 48Q10 27 54 22Q93 15 99 38Q106 61 77 56Q42 71 25 48" fill="#a85535" stroke="#efb68d" stroke-width="5"/><path d="M36 31L51 54M51 26L68 52M69 25L82 47" stroke="#693024" stroke-width="5"/>',
  apple: '<path d="M60 20Q91 7 91 37Q88 72 64 68Q60 65 51 68Q31 71 28 36Q29 9 60 20" fill="#d84a35"/>' + leaf + '<path d="M39 39Q36 28 47 27" fill="none" stroke="#ffafa0" stroke-width="5" stroke-linecap="round"/>',
  orange: '<ellipse cx="60" cy="44" rx="34" ry="27" fill="#f79328"/>' + leaf + '<path d="M40 35h2m5 7h3m-8 9h3m8-20h2" stroke="#ffda79" stroke-width="4"/>',
  water: glass("#b8e2e9", "#88c3d8"), juice: glass("#ffa437", "#ffcd52"),
  coffee: cup("#59301f"), tea: cup("#ad531e"), cold: glass("#98b74e", "#c2d36c"),
};

export const dishDrawing = key => art[key];

export function food(key) {
  return `<svg aria-hidden="true" viewBox="0 0 120 80"><ellipse cx="60" cy="68" rx="43" ry="6" fill="#582e19" opacity=".12"/>${dishDrawing(key)}</svg>`;
}

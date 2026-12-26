import { el } from "../core/dom.js";
import { pine, train } from "./north-art.js";
import { bridge } from "./outing-art.js";
import { camera } from "./summer-art.js";
import { mioDrawing } from "./mio-scene.js";
import { dishDrawing } from "./menu-art.js";

import { at, repeat, rect, disk, label, ink, cream, gold, tomato, teal, cloud, peaks, waves, birds, table, bell, suitcase, bus, tape, sprig } from "./picture-kit.js";

// 与前五站共用 480 × 180 的画幅。存档只负责选择图案，不把存档文字写入 SVG。
function hotel() {
  const key = (color, number) => `<ellipse cy="5" rx="63" ry="15" fill="#a4583b"/>
    ${rect(-57,-14,74,30,color,8)}${label(-24,7,19,cream,number)}
    ${disk(6,1,5,ink)}<path d="M6 1h14m19 0h28v9m-10-9v7" stroke="#ffda78" stroke-width="6" fill="none"/>
    <circle cx="29" cy="1" r="10" stroke="${gold}" stroke-width="6" fill="none"/>`;
  return `${rect(0,0,480,135,"#f4ce90")}
    ${rect(0,7,480,98,"#99d5de")}${peaks}
    ${rect(0,82,480,39,"#9eba6c")}
    ${at(38,108,1.2,pine)}${at(148,102,.68,pine)}${at(112,108,.96,pine)}
    <path d="M0 113Q6 70 42 93Q58 64 90 106T171 94V121H0Z" fill="${teal}"/>
    ${repeat(14,i=>disk(i*11,99+i*7%13,3,i%2?cream:gold))}
    ${repeat(3,i=>at(294+i*67,34+i%2*12,1,`${rect(0,0,65,65,i%2?"#f4c27d":"#cc7350")}
      <path d="M-4 6L9-9h46L70 6Z" fill="${ink}"/>${repeat(3,j=>rect(j*19+6,13,14,20,"#fff2b7"))}`))}
    ${rect(295,89,185,30,"#798694")}
    ${at(387,78,1,`<path d="M-40 8h11l10-14h34L30 8h10q6 0 6 8v6h-90v-9Z" fill="${gold}"/>
      <path d="M-21 7l7-10h11V7Zm23 0V-3h10l11 10Z" fill="${ink}"/>${disk(-25,22,8,ink)}${disk(27,22,8,ink)}`)}
    ${rect(0,0,480,10,"#754636")}${rect(176,0,128,120,"#774734")}${rect(183,0,114,118,"#aa5d3e")}
    ${repeat(6,i=>at(193+i%3*34,13+Math.floor(i/3)*38,1,`${rect(0,0,26,32,"#64392e",3)}
      ${disk(13,8,3,gold)}${rect(8,10,10,15,i%2?"#67b5a1":"#ef8966",2)}`))}
    ${rect(0,110,480,70,"#985033")}${rect(0,114,480,55,"#e6a563")}${rect(0,166,480,6,"#ffcc89")}
    ${at(105,137,1.08,key(teal,"201"),-7)}${at(365,136,1.08,key(tomato,"202"),7)}
    ${at(240,151,1.35,bell)}`;
}

function walkMap() {
  const route = "M98 90C137 159 191 104 231 101S271 43 336 67";
  return `${table}
    <path d="M18 18L154 6l132 14L454 6l12 151-173 18-143-14-138 15Z" fill="${cream}"/>
    <path d="M25 24L155 12l131 15L447 13l10 137-165 18-142-14-130 15Z" fill="#c7d999"/>
    <path d="M88 18C33 65 128 101 48 166l43-4C156 117 58 63 131 14Z" fill="#70b9c3"/>
    <path d="M326 60Q342 25 384 41Q414 21 443 66Q458 104 396 111T319 87Z" fill="#4d9eb2"/>
    ${at(326,70,1,waves(12,85,30))}
    <path d="M381 44v36m-26 0h51l-9 10h-33Z" stroke="${ink}" stroke-width="3" fill="${tomato}"/>
    <path d="M377 45V75H354Z" fill="${cream}"/><path d="M385 54v21h16Z" fill="${gold}"/>
    ${repeat(10,i=>at([34,52,136,155,181,44,154,171,310,329][i],[75,64,63,72,52,148,144,149,125,130][i],.36+i%3*.08,pine))}
    <path d="${route}" stroke="${cream}" stroke-width="12" fill="none"/>
    <path d="${route}" stroke="#b55635" stroke-width="3" stroke-dasharray="5 8" fill="none"/>
    <path d="M155 12l-5 142 142 14-6-141Z" fill="#986336" opacity=".12"/>
    ${at(94,91,.61,bridge)}
    ${rect(204,62,57,41,cream)}<path d="M195 66l14-20h47l14 20Z" fill="${tomato}"/>
    ${repeat(3,i=>rect(210+i*17,70,11,11,ink))}${rect(224,86,16,17,teal)}
    ${at(241,126,1,rect(-46,-16,92,24,ink,5)+label(0,2,16,cream,"ホテル"))}
    ${at(399,134,1.14,camera,9)}
    ${disk(50,32,25,ink)}${disk(50,32,21,cream)}
    <path d="M62 16L54 36l-8-7Z" fill="${tomato}"/><path d="M38 48l8-19 8 7Z" fill="${teal}"/>`;
}

function breakfast() {
  const lettuce = `<path d="M0 6Q-24-7-14-16Q-9-29 0-19Q14-33 17-13Q26-5 0 6Z" fill="currentColor"/>
    <path d="M0 5v-16m0 10 8-8M0 2l-9-10" fill="none" stroke="#eff4a8" stroke-width="2"/>`;
  return `${rect(0,0,480,95,"#9ed9df")}${disk(322,31,24,"#ffefb0")}
    <g color="${cream}">${at(32,31,.88,cloud)}${at(386,37,.62,cloud)}</g>
    ${at(0,1,1,peaks)}${at(0,100,.98,pine)}${at(476,98,1.3,pine)}
    ${rect(0,78,480,13,"#985c3b")}${rect(82,0,9,83,"#985c3b")}${rect(388,0,9,83,"#985c3b")}
    ${at(0,89,1,table)}
    <path d="M93 95h307l50 85H42Z" fill="${cream}"/>
    <path d="M125 95l-37 85m73-85-25 85m60-85-12 85m50-85v85m34-85 16 85m18-85 31 85m4-85 43 85m-8-85 53 85M77 119h336M56 154h379" stroke="#e26045" stroke-width="14" opacity=".38"/>
    ${at(-5,81,1.23,dishDrawing("bread"))}
    <ellipse cx="212" cy="158" rx="81" ry="12" fill="#ad684e"/>
    <ellipse cx="211" cy="104" rx="84" ry="28" fill="#fff6d7"/>
    ${repeat(13,i=>`<g color="${["#448742","#79ad42","#a2c544"][i%3]}">${at(146+i*11,105-i*11%21,1.16,lettuce,(i-6)*9)}</g>`)}
    ${at(215,83,1,`<ellipse rx="21" ry="16" fill="#fffce4"/>${disk(1,1,10,"#ffb52f")}`,-30)}
    ${[166,198,254,274].map((x,i)=>disk(x,95-i%2*10,12,tomato)+disk(x-3,91-i%2*10,3,"#ffbbb0")).join("")}
    <path d="M126 100q11 62 85 62t85-62q-86 30-170 0" fill="${teal}"/>
    <path d="M135 116q74 28 152 0" stroke="#8dcab0" stroke-width="6" fill="none"/>
    ${repeat(7,i=>disk(163+16*i,137+Math.sin(i*.52)*6,3,cream))}
    ${rect(354,42,75,96,"#eff7dc",3)}<path d="M354 42l14-24h47l14 24v96h-24V42Z" fill="#63a3bd"/>
    <path d="M354 42l14-24h47l-10 24Z" fill="#2a6786"/>${rect(368,11,47,8,cream)}
    ${label(379,74,18,ink,"牛乳")}${at(350,46,1,`<path d="M55 48L28 69l-24-9v32h51Z" fill="#7ab989"/>`)}
    <ellipse cx="323" cy="161" rx="38" ry="7" fill="#af694c"/>
    <path d="M291 72h64l-6 83q-26 12-52 0Z" fill="#b3e1de" stroke="#488093" stroke-width="2"/>
    <path d="M296 90h54l-5 62q-22 10-44 0Z" fill="${cream}"/>
    <ellipse cx="323" cy="90" rx="27" ry="6" fill="white"/>
    <path d="M301 78l5 65" stroke="white" stroke-width="4"/>`;
}

function directions() {
  return `${rect(0,0,480,180,"#94d4dc")}${disk(122,41,28,"#ffebac")}
    <g color="${cream}">${at(95,58,.8,cloud)}${at(290,46,1.1,cloud)}</g>
    ${at(143,27,.72,birds)}${peaks}
    ${rect(0,101,258,80,"#3e95ad")}${at(0,105,1,waves(34,206,69))}
    <path d="M0 130l39-24h44l29 23Z" fill="#665555"/>
    <path d="M37 109l9-63h29l8 63Z" fill="${cream}"/>
    <path d="M40 87l2-15h36l3 15ZM35 48h50v9H35Z" fill="${tomato}"/>
    ${rect(46,23,28,25,ink)}${rect(51,28,18,16,gold)}
    <path d="M39 24l21-16 22 16Z" fill="${tomato}"/>
    ${rect(56,91,9,18,ink)}
    ${at(138,129,1,`<path d="M-49 0h102L32 20h-63Z" fill="${ink}"/>
      <path d="M-32 0v-17h25v-18h29v18h12V0Z" fill="${cream}"/>
      ${rect(-3,-31,20,11,teal)}${rect(4,-48,6,13,tomato)}
      ${repeat(4,i=>disk(-22+15*i,-8,3,ink))}`)}
    <path d="M265 105Q346 73 480 96V180H242Z" fill="#a5c872"/>
    <path d="M398 118Q267 142 380 184H461Q333 145 409 118Z" fill="#f8d28d"/>
    ${at(323,111,1,pine)}${at(455,119,1.4,pine)}${at(480,110,.82,pine)}
    ${at(383,73,1,`<path d="M-37 0v47M37 0v47M-42 45h85" fill="none" stroke="#87513c" stroke-width="7"/>
      <path d="M-55 1L0-35 55 1Z" fill="${tomato}"/>${rect(-48,1,96,7,"#99402f")}${disk(0,-34,5,gold)}`)}
    ${repeat(11,i=>disk(396+i*9,148+i*13%29,8,i%2?gold:cream))}
    ${at(241,91,1,`${rect(-51,-82,102,166,ink,17)}${rect(-44,-74,88,149,"#146362",12)}
      ${rect(-15,-70,30,4,ink,2)}${disk(0,-22,34,"#ffda99")}${at(-31,-52,.62,mioDrawing("smile"))}
      ${disk(0,44,20,"#92ce86")}<path d="M-10 32l7 5-3 6 7 6 6-4 5 7q-6 9-19-4t-3-16Z" fill="white"/>`,6)}
    <path d="M179 40l-10-10m7 25-17-3M304 53l14-7m-12 21 13 1" stroke="${cream}" stroke-width="5" fill="none"/>`;
}

function lobby() {
  const leaf = `<path d="M-14 2Q0-15 16 0Q1 13-14 2" fill="currentColor"/>
    <path d="M-16 3L6 0" stroke="#99503d" stroke-width="1.6"/>`;
  return `${rect(0,0,480,180,"#a3c5d3")}${peaks}
    ${rect(0,112,480,70,"#dabb89")}${at(65,126,1.48,pine)}${at(408,115,1.15,pine)}
    ${rect(0,0,36,180,"#8d4637")}${rect(428,0,52,180,"#8d4637")}
    ${rect(138,0,12,156,"#79513e")}${rect(350,0,12,156,"#79513e")}
    ${rect(0,151,480,30,"#a56140")}${rect(0,147,480,6,"#f6cd93")}
    <path d="M28 0h154v27q-46 16-68 4T28 40ZM318 0h120v40q-24-22-57-9t-63-5Z" fill="${teal}"/>
    <path d="M35 76q68-30 115-6t48-1q4-16-11-10M-9 111q50-23 114-15t61-8m150-20q65-18 154 5" stroke="#fff8e1" stroke-width="3" fill="none"/>
    ${[68,118,163,376,457,109].map((x,i)=>`<g color="${[tomato,gold,"#db8637"][i%3]}">${at(x,54+i*37%81,1,leaf,i*47-36)}</g>`).join("")}
    ${at(390,168,1.14,suitcase)}
    <g transform="translate(242 81)">
      ${disk(29,-46,27,"#4a3034")}
      <ellipse rx="58" ry="61" fill="#4a3034"/>
      <path d="M-87 108q7-76 89-70 69 0 82 70" fill="${teal}"/>
      <path d="M-40 57l40 32 40-32 14 52h-107Z" fill="#185555"/>
      <path d="M-33 41Q0 65 31 42L0 86Z" fill="${cream}"/>
      <path d="M-23 46Q-1 82 63 110" stroke="#cc8244" stroke-width="12" fill="none"/>
      <path d="M-50 49l-4 20h12l8-18M47 49l3 20h-12l-6-18" fill="#3d9682"/>
      ${at(23,81,1,rect(-9,-6,18,12,ink,2)+rect(-6,-3,12,6,gold,1),33)}
      <g transform="rotate(-7)">
        <path d="M-45-7Q-22-8-6-40Q1-9 45-5V9Q42 47 0 50Q-43 48-45 9Z" fill="#ffcfaa"/>
        <path d="M-38-24q12-19 33-22m19 2q19 7 22 15" stroke="#754542" stroke-width="6" fill="none"/>
        <path d="M-32 5l12-6M18-1l12 6" stroke="#754542" stroke-width="3"/>
        ${[-23,22].map(x=>`${disk(x,15,5,"#49303a")}${disk(x-1,13,1.8,cream)}
          <ellipse cx="${x}" cy="25" rx="10" ry="4" fill="#f3987b"/>`).join("")}
        <path d="M-8 35q7-6 15 0" stroke="#ad5151" stroke-width="3" fill="none"/>
        <path d="M39-21Q18-29 29-44Q47-43 39-21Q44-45 62-32Q63-17 39-21Z" fill="#81ca97"/>
        ${disk(39,-21,6,gold)}
      </g>
      ${disk(0,94,4,gold)}
    </g>`;
}

const hospital = `${rect(-79,-74,158,75,"#f9d594")}${rect(-84,-80,168,9,teal)}
  ${repeat(12,i=>rect(-72+i%6*26,-62+Math.floor(i/6)*23,14,17,"#4d8291"))}
  ${rect(-26,-97,52,97,cream)}${rect(-29,-100,58,6,teal)}
  <path d="M0-86v28m-14-14h28" stroke="${teal}" stroke-width="9"/>
  ${rect(-20,-34,40,34,ink)}${rect(-17,-29,15,27,"#7eafb0")}${rect(2,-29,15,27,"#7eafb0")}
  ${rect(-32,-40,64,9,"#e87a4a")}`;

function busStop() {
  return `${rect(0,0,480,180,"#91aabc")}
    <path d="M0 0H480V29Q429 51 393 31Q354 49 327 29Q279 73 217 44Q172 71 118 38Q57 62 0 39Z" fill="#697f92"/>
    <path d="M0 0H480V9Q440 31 409 7Q380 26 347 14Q300 58 239 25Q173 52 149 19Q76 58 0 16Z" fill="#405871"/>
    <path d="M94 58q18-8 37 0t44-2m80-3q36 13 58-5" stroke="#d4e7de" stroke-width="3" fill="none"/>
    ${at(0,50,1,peaks)}${at(383,122,.82,hospital)}
    ${at(316,126,.78,pine)}${at(459,122,1.05,pine)}
    ${rect(0,121,480,59,"#5a7079")}${rect(0,121,480,5,"#ebcf9c")}
    <path d="M0 165h480" stroke="#f5dcae" stroke-width="5" stroke-dasharray="55 29"/>
    ${at(79,149,1.07,bus)}
    ${rect(0,150,93,30,"#c19f83")}${rect(43,39,9,126,ink)}${rect(25,161,45,10,ink,4)}
    ${disk(47,37,32,ink)}${disk(47,37,28,cream)}${rect(21,24,52,25,"#ba4534",6)}
    ${label(47,43,19,cream,"バス")}
    ${rect(25,78,44,56,cream,4)}${rect(25,78,44,12,teal,2)}
    ${repeat(5,i=>rect(30,95+i*7,34,3,i%2?"#dc8764":"#61838b"))}
    <path d="M340 180q18-33 60-20 10-23 39-12 20-29 57-7v48Z" fill="#244f4f"/>
    ${repeat(11,i=>disk(367+i*11,170-i*23%18,4,i%2?gold:"#f5a280"))}`;
}

function notice() {
  return `${rect(0,0,480,180,"#bb764d")}
    ${repeat(7,i=>rect(i*72,0,5,180,"#a46142"))}
    ${rect(9,7,462,166,"#804333",9)}${rect(13,10,454,156,"#efd29d",7)}
    ${at(129,91,1,`${rect(-85,-56,183,132,"#cc9b6d")}${rect(-89,-62,183,132,cream)}
      ${rect(-80,-53,165,98,"#94d4db")}${disk(-54,-31,13,"#fff5b2")}
      ${rect(-80,22,165,23,"#96bc6d")}${at(0,29,.73,hospital)}
      ${at(-62,39,.62,pine)}${at(66,39,.7,pine)}${at(0,-60,1,tape,-7)}
      ${label(1,64,16,ink,"病 院")}`,-7)}
    ${at(327,87,1,`${rect(-92,-64,195,143,"#cb9865")}
      <path d="M-96-69h195V47L75 73H-96Z" fill="#fff3ca"/>
      ${rect(-96,-69,195,38,teal)}${label(2,-43,20,cream,"診 療 日")}
      <path d="M0-31V57M-87 6H88" stroke="#d9ad70" stroke-width="2"/>
      ${label(-46,-5,21,tomato,"日曜日")}${label(47,-5,21,ink,"月曜日")}
      <circle cx="-46" cy="32" r="15" stroke="${teal}" stroke-width="5" fill="none"/>
      ${label(46,39,21,tomato,"休み")}
      <path d="M75 73V47h24Z" fill="#f1b973"/>
      ${disk(-70,-60,8,ink)}${disk(-72,-63,8,tomato)}${disk(-74,-66,3,cream)}`,4)}
    ${at(-1,202,1.02,sprig,10)}${at(428,204,1.1,sprig,12)}`;
}

function receptionist() {
  return `${rect(0,0,480,180,"#c0e2d8")}${rect(0,0,480,11,"#8fc2b2")}
    ${rect(16,23,139,101,"#eff4da",5)}${rect(24,31,123,87,"#8bc8d0")}
    <path d="M24 112V84l38-26 48 36 37-24v42Z" fill="#559788"/>
    <path d="M85 29v90M22 64h128" stroke="#f6ffe4" stroke-width="5"/>
    ${rect(312,21,151,47,"#f9f6db",7)}<path d="M341 31v27m-14-14h28" stroke="${teal}" stroke-width="9"/>
    ${label(403,53,24,ink,"受付")}
    ${at(234,75,1,`<path d="M-52-4Q-55-56 0-57Q48-59 50-6L56 42H-58Z" fill="#413039"/>
      <path d="M-82 84Q-75 34-2 33Q75 32 79 84Z" fill="#5099aa"/>
      ${rect(-11,24,22,25,"#ed9c72")}
      <path d="M-29 36L0 48 29 36 18 62 0 50-18 62Z" fill="${cream}"/>
      <path d="M-38-12Q-9-14 6-37Q16-18 37-13L36 7Q30 35 0 36Q-38 34-38 3Z" fill="#ffd4a6"/>
      ${disk(-17,0,4,ink)}${disk(16,0,4,ink)}
      <path d="M-24-9q6-4 12-1m20 0q7-4 13 1" stroke="#583e39" stroke-width="2" fill="none"/>
      <path d="M-8 15q8 5 16 0-7 18-16 0" fill="#ba493b"/>
      <path d="M-48-3q-2-59 46-59T46-2" stroke="${ink}" stroke-width="7" fill="none"/>
      ${[-49,46].map(x=>rect(x-9,-14,19,31,ink,8)+rect(x-5,-11,10,22,gold,5)).join("")}
      <path d="M-50 5Q-48 27-18 21" fill="none" stroke="${ink}" stroke-width="4"/>${rect(-24,16,12,9,ink,4)}
      ${rect(25,56,28,17,cream,2)}${rect(30,61,16,4,teal)}
    `)}
    ${rect(0,150,480,30,"#f4bf79")}${rect(0,170,480,10,"#c17d52")}
    ${at(107,111,1,`${rect(-11,26,22,23,ink)}${rect(-38,44,76,6,ink,3)}
      ${rect(-69,-45,138,84,ink,7)}${rect(-66,-42,132,75,"#446577",6)}
      ${disk(0,-5,15,"#83b8b7")}<path d="M0-15v20M-10-5h20" stroke="${cream}" stroke-width="6"/>`)}
    ${at(440,152,.82,sprig,-12)}${rect(414,127,56,35,cream,6)}${rect(409,121,66,12,"#e88358",5)}
    ${at(351,115,1,`${rect(-50,-31,100,61,"#feffec",18)}
      <path d="M-43-5l-28 2 31 13" fill="#feffec"/>
      ${[11,23,37,17,28,14,8].map((h,i)=>rect(-32+i*10,-h/2,5,h,teal,3)).join("")}`)}`;
}

function departure(visits) {
  const hour = visits.u068 === "nine" ? 8 : 7;
  return `${rect(0,0,480,150,"#f6d292")}${rect(0,0,169,148,"#8cbfca")}
    ${at(13,129,1.35,pine)}${at(81,108,.92,pine)}${at(-102,132,.96,bus)}
    ${rect(148,0,13,150,"#805342")}${rect(0,0,480,10,"#794c3a")}
    ${rect(178,27,283,110,"#ac693e",10)}${rect(175,21,283,110,ink,10)}
    ${label(316,49,18,cream,"病 院 行 き")}
    ${rect(189,61,98,53,"#172d3a",4)}${rect(342,61,100,53,"#172d3a",4)}
    ${label(237,98,32,"#d8dfd8",(hour+1)+":00")}${label(392,99,35,gold,hour+":50")}
    <path d="M196 105l82-36" stroke="#ea6448" stroke-width="5"/>
    <path d="M298 88h32l-11-11m11 11-11 11" fill="none" stroke="${gold}" stroke-width="6"/>
    ${rect(0,144,480,36,"#bb6742")}${rect(0,144,480,6,"#ed9856")}
    ${at(266,164,1,bell)}${at(92,177,1.32,suitcase,-8)}
    ${at(395,158,1,`${rect(-52,-13,104,28,cream,3)}
      ${repeat(3,i=>rect(-46,-7+i*6,60-i*9,3,"#9ab0ab"))}
      ${rect(23,-10,22,20,"#78ae9c",3)}`,-10)}`;
}

function album(visits) {
  const photo = (color, scene) => `${rect(-84,-51,176,117,"#d2ad7f",2)}${rect(-88,-55,176,117,"#fffdf1",2)}
    ${rect(-80,-47,160,87,color)}${scene}${at(0,-55,1,tape,4)}
    <path d="M-66 51h72m8 0h19m9 0h16" stroke="#b69777" stroke-width="3"/>`;
  const meal = at(-81,-25,.84,dishDrawing(visits.u061 === "meat" ? "meat" : "fish")) +
    at(12,-43,.6,dishDrawing(visits.u062 === "water" ? "water" : "tea"));
  const station = at(-79,-24,.68,cloud) + at(54,12,.55,pine) +
    rect(-80,3,160,37,"#70858c") + at(-70,24,.56,bus);
  return `${table}
    ${rect(24,14,432,161,teal,10)}
    <path d="M32 9q104-17 208 3 104-20 208-3v153q-104-15-208 6-104-21-208-6Z" fill="#ffebbf"/>
    <path d="M239 13v151" stroke="#cf905e" stroke-width="5"/>
    ${repeat(7,i=>rect(227,22+i*21,25,8,ink,4))}
    ${at(136,83,.98,photo("#e9a468",meal),-6)}
    <g color="${cream}">${at(346,84,.97,photo("#8dced4",station),5)}</g>
    ${at(435,145,1.14,camera,12)}${at(16,209,.9,sprig,-16)}`;
}

function station() {
  return `${rect(0,0,480,180,"#faa07e")}${disk(121,84,38,"#ffebaf")}
    <g color="#ffcf9d">${at(-20,64,1,cloud)}${at(127,73,.96,cloud)}</g>
    <path d="M0 96l54-23 40 23 93-45 110 52 122-46 61 40v41H0Z" fill="#886280"/>
    ${at(44,127,.86,pine)}${at(172,119,.62,pine)}
    ${rect(0,119,480,56,"#433f55")}${at(-45,141,1.19,train)}
    ${rect(0,142,480,38,"#b88374")}${rect(0,148,480,7,gold)}
    <path d="M0 166h480" stroke="#eac184" stroke-width="2" stroke-dasharray="16 6"/>
    ${rect(0,0,480,12,ink)}${rect(343,0,13,155,ink)}
    <path d="M297 8l52 39 59-39M34 9v22m81-22v22m284-22v22m60-22v22" fill="none" stroke="${ink}" stroke-width="5"/>
    ${rect(8,24,132,41,ink,5)}${label(74,53,26,cream,"← 北口")}
    ${rect(386,19,88,33,ink,5)}${label(430,42,17,cream,"東口 →")}
    ${at(173,42,.97,birds)}
    <path d="M299 189q-16-71 38-77 65-10 84 77" fill="#335c5d"/>
    <path d="M316 161Q280 154 264 109" stroke="#578982" stroke-width="32" fill="none"/>
    ${at(259,94,1,`${rect(-12,-11,26,29,"#ffdab2",10)}
      <path d="M-8 0v-18M0 0v-24M8 0v-21M15 0v-14M-7 10l-13-13" stroke="#ffdab2" stroke-width="6.8" fill="none"/>
      ${rect(-14,15,34,10,cream,3)}`,-18)}
    <path d="M229 101l-12-3m16-12-9-10m54-14 4-11m7 23 10-6" stroke="${cream}" stroke-width="4"/>
    ${at(277,26,1.51,mioDrawing("smile"))}
    ${at(440,171,.95,suitcase,8)}`;
}

const scenes = {
  u063: ["酒店柜台的两把钥匙，左窗外是庭院，右窗外有汽车", hotel],
  u064: ["散步地图上，酒店左边是红桥，右边是有帆船的湖", walkMap],
  u065: ["清晨的窗边餐桌，摆着蔬菜沙拉、面包和一杯牛奶", breakfast],
  u066: ["给澪打电话，左边是港口的灯塔和船，右边是公园的凉亭", directions],
  u067: ["风吹起落叶，咲在酒店门口停下脚步", lobby],
  u068: ["乌云下的公交站和远处的医院", busStop],
  u069: ["公告板上钉着医院照片和门诊表，周日开诊，周一休息", notice],
  u070: ["医院接线员戴着耳机，在前台接听电话", receptionist],
  u071: ["前台的发车牌提示医院方向的班车提前了", departure],
  u072: ["摊开的旅行相册，左页是午餐，右页是公交车", album],
  u073: ["夕阳下，澪在北口和东口的指示牌之间挥手送行", station],
};

export function detourArt(id, visits) {
  const [description, draw] = scenes[id];
  return el("div", { class: "aoba-front detour-art", role: "img", "aria-label": description,
    html: `<svg viewBox="0 0 480 180" aria-hidden="true" lang="ja" stroke-linecap="round" stroke-linejoin="round">
      ${draw(visits)}
    </svg>` });
}

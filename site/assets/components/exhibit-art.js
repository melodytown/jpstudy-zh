import { el } from "../core/dom.js";
import { camera, sakiDrawing } from "./summer-art.js";
import { bridge } from "./outing-art.js";
import { mioDrawing } from "./mio-scene.js";
import { pine } from "./north-art.js";
import { dishDrawing } from "./menu-art.js";
import { at, repeat, rect, disk, label, ink, cream, gold, tomato, teal, cloud, peaks, waves, birds, table, bell, bus, tape, sprig } from "./picture-kit.js";

const wood = "#925039", blue = "#65b0c0", plum = "#513348";
const wall = color => rect(0,0,480,180,color);
const path = (d, color, width) => `<path d="${d}" stroke="${color}" stroke-width="${width}" fill="none"/>`;
const pot = `${at(0,0,.92,sprig,-9)}<path d="M-24-5h48l-5 33h-38Z" fill="#c55339"/>
  ${rect(-28,-10,56,10,"#f38655",3)}${path("M-16 13h32",gold,4)}`;
const books = repeat(9,i=>`${rect(i*13,-i*7%17,12,49+i*7%17,[teal,tomato,gold,blue,plum][i%5],1)}
  ${rect(i*13+2,10-i*7%17,8,5,cream)}${rect(i*13+2,39,8,3,cream)}`);
const clock = `${disk(0,0,34,ink)}${disk(0,0,29,cream)}
  ${repeat(12,i=>at(0,0,1,rect(-1,-26,2,5,wood),30*i))}${path("M0-19V0h14",ink,4)}${disk(0,0,3,tomato)}`;
const envelope = color => `${rect(-43,-24,86,51,color,4)}
  <path d="M-42 23L-2-4l44 27" fill="#853b392b"/>
  <path d="M-43-22 0 8l43-30" fill="${cream}"/>${disk(0,6,7,tomato)}${disk(0,6,3,gold)}`;
export const teacher = `<path d="M-56 65Q-54 22 0 25Q53 22 56 65" fill="#436481"/>
  <path d="M-17 26L0 58 17 26" fill="${cream}"/>${disk(0,-5,38,ink)}
  ${disk(-31,6,8,"#eda077")}${disk(31,6,8,"#eda077")}${disk(0,0,32,"#ffd0a1")}
  <path d="M-33 1Q-41-44 3-44Q42-43 33-2L14-23Q5-10-33-11Z" fill="#494049"/>
  ${path("M-33-6l5-12M31-5l-4-11","#abb3ab",5)}
  ${[-14,14].map(x=>disk(x,3,11,ink)+disk(x,3,8,"#ffe1b8")+disk(x,4,3,ink)).join("")}
  ${path("M-4 2h8",ink,3)}${path("M-6 20q6 5 12 0","#af503b",3)}
  ${path("M-26 33L0 64l27-31",plum,4)}${at(0,55,.39,camera)}`;
const bunting = `${path("M-8 2Q240 68 488 2",plum,2)}
  ${repeat(16,i=>at(15+i*30,35-(i-7.5)**2*.52,.95,
    `<path d="M-11 0h22L0 23Z" fill="${[tomato,cream,teal,gold][i%4]}"/>`,14-i*2))}`;
const print = (motif, sky = "#90d7dc") => `${rect(-61,-43,122,94,"#703d3b44",2)}
  ${rect(-64,-46,122,94,cream,2)}${rect(-58,-40,110,69,sky)}
  ${disk(22,-22,11,"#ffedb9")}
  <path d="M-58 6l32-30L1 1 18-10 34 1l18-7v31H-58Z" fill="#587b86"/>
  ${rect(-58,6,110,23,blue)}${at(-57,10,.85,waves(11,97,18))}${motif}
  ${path("M-43 38h35m9 0h18","#cea66a",3)}`;
export const riverPrint = print(at(-3,15,.51,bridge));
const treePrint = print(at(-17,24,.77,pine)+at(8,20,.55,pine),"#f9aa74");
const bench = `${rect(-39,-31,78,20,wood,4)}${rect(-42,-9,84,9,"#c07141",3)}
  ${path("M-31 0v14M31 0v14",ink,6)}`;

function broadcast() {
  return `${wall("#e3ac71")}${rect(43,13,370,133,ink,23)}${rect(51,20,354,117,"#a9d9e3",17)}
    <g color="#fdf2da">${at(77,60,1,cloud)}${at(306,48,.68,cloud)}</g>
    ${at(52,21,.73,peaks)}${rect(53,110,351,26,blue)}${at(70,115,1,waves(16,301,20))}
    ${at(113,138,.83,pine)}${at(350,132,1,pine)}${rect(217,18,12,122,ink)}
    ${at(0,109,1,table)}${rect(0,105,480,12,wood)}
    ${repeat(2,i=>at(26+i*431,0,1,`${rect(-38,47,76,153,teal,15)}${rect(-31,47,62,43,cream,8)}${rect(-33,102,66,8,"#369a88",4)}`))}
    ${at(176,130,.92,riverPrint,-8)}
    ${at(292,90,1,`${path("M-29 5l-42-73",ink,4)}${disk(-71,-68,5,gold)}
      ${rect(-58,-24,133,91,plum,12)}${rect(-58,-30,133,89,"#e65e42",12)}
      ${disk(-15,15,34,cream)}${disk(-15,15,29,ink)}${disk(-15,15,19,"#49687c")}${disk(-15,15,8,ink)}
      ${rect(25,-15,39,23,ink,4)}${path("M30-3h28",gold,2)}${path("M46-11V4",cream,3)}
      ${disk(34,31,10,cream)}${disk(58,31,10,cream)}${path("M-53-41l-10-16m28 13-3-16m19 17 8-11",tomato,5)}`)}`;
}

function office() {
  return `${wall("#fae0ac")}${rect(10,9,133,134,wood)}${at(19,24,1,books)}${at(19,88,1,books)}
    ${rect(299,4,153,153,wood)}${rect(308,12,135,144,ink)}
    ${rect(316,19,76,120,"#94c8c9")}${at(354,87,1.04,teacher)}
    <path d="M383 22l53-7v139l-53-10Z" fill="#d78850"/>${disk(395,94,5,gold)}
    ${rect(164,18,114,43,teal,4)}${label(220,47,21,cream,"事務所")}
    ${rect(0,133,480,47,"#bb754b")}${rect(0,133,480,9,wood)}
    ${at(74,125,1.25,pot)}${at(218,117,.93,treePrint,7)}
    ${at(185,139,1.26,envelope("#edb454"),-9)}${at(411,147,.95,bell)}`;
}

function calendar() {
  return `${table}${at(235,90,1,`${rect(-145,-66,290,143,plum,9)}
    ${rect(-141,-73,282,142,cream,8)}${rect(-141,-73,282,33,teal,6)}
    ${repeat(8,i=>rect(-118+i*33,-80,8,20,ink,4))}${label(0,-48,16,cream,"明日の予定")}
    ${path("M-123 10h245","#d9bf90",2)}
    ${label(-73,-6,25,ink,"14:00")}${label(51,-7,19,teal,"先生・戻る")}
    ${label(-73,45,24,tomato,"14:30")}${label(52,44,19,ink,"訪問 ？")}
    <ellipse cx="-72" cy="35" rx="54" ry="24" fill="none" stroke="${tomato}" stroke-width="3"/>`,-4)}
    ${at(43,36,.97,clock,-10)}${at(427,21,.96,sprig,164)}
    ${at(406,120,1,`${rect(-8,-65,16,119,gold,4)}${rect(-8,-61,16,17,tomato)}
      <path d="M-8 53L0 74 8 53" fill="${cream}"/>${path("M-2 69l2 5 2-5",ink,3)}`,35)}`;
}

function handover() {
  return `${wall("#8cc3bd")}${rect(15,10,143,120,teal,6)}
    ${at(46,26,.83,books)}${rect(21,70,128,8,wood)}${at(43,87,.88,books)}
    ${at(148,65,1.39,teacher)}${at(407,116,1.27,pot)}
    ${rect(0,126,480,54,"#edb16f")}${rect(0,167,480,13,wood)}
    ${at(274,110,1,`<path d="M-87-28l24-47H66l26 47Z" fill="#a95d38"/>
      ${at(-17,-47,.67,treePrint,-9)}${at(31,-43,.67,riverPrint,13)}
      ${rect(-87,-31,179,81,"#d7894f",3)}${rect(-73,-13,148,49,"#f4ad5d")}
      ${rect(-46,-7,94,34,cream,3)}${label(1,18,20,ink,"写真")}
      <path d="M-87-31h179l-13 24h-150Z" fill="#ffcb7c"/>`)}
    ${at(100,138,1.19,camera,-6)}
    ${path("M474 109l-74 30",ink,35)}${path("M407 137l-48 5m18-2 2-15","#ffc497",17)}
    ${at(428,159,.53,books,4)}`;
}

function rain() {
  return `${wall("#859fad")}<g color="#58718a">${at(-30,51,2.8,cloud)}${at(260,40,2,cloud)}</g>
    ${peaks}${rect(0,105,480,75,"#3e859b")}${at(3,110,1,waves(38,451,68))}
    ${at(269,124,1.84,bridge)}${at(27,146,1.4,pine)}${at(74,126,1,pine)}${at(452,135,1.46,pine)}
    ${repeat(45,i=>path("M"+(i*79%486)+" "+(i*17%162)+"l-5 12","#d1e5e5",1.7))}
    <path d="M0 0h180L73 39H0Z" fill="${plum}"/>${rect(18,24,12,156,wood)}
    ${path("M129 155l-23 35m34-35 28 35",ink,7)}
    ${at(132,132,1.53,camera)}
    ${repeat(3,i=>at(346+i*36,143+i%2*19,1,`<ellipse rx="12" ry="3" fill="none" stroke="#bef1e4" stroke-width="2"/>`))}`;
}

function rooms() {
  const room = (x,w,title,count,color) => at(x,0,1,`${rect(0,8,w,157,wood,5)}${rect(7,15,w-14,142,"#ffdeb0")}
    ${rect(7,114,w-14,43,"#c57d58")}
    ${rect(w/2-48,20,96,27,color,4)}${label(w/2,40,18,cream,title)}
    ${repeat(count,i=>at(24+i*(w-24)/count,58,1,`${rect(0,0,58,48,cream)}
      ${rect(4,4,50,40,"#8fc9d4")}${path("M29 4v40M4 23h50",cream,3)}`))}
    ${repeat(count,i=>at(47+i*(w-24)/count,129,.8,bench))}`);
  return `${wall("#693e34")}${room(3,278,"会議室",3,teal)}${room(286,191,"教室",2,tomato)}
    ${at(155,147,1.02,`${rect(-77,-6,154,17,ink,3)}${rect(-67,5,9,32,ink)}${rect(58,5,9,32,ink)}`)}
    ${at(270,158,.92,pot)}${rect(4,165,472,15,"#ab6043")}`;
}

function packets() {
  return `${table}${rect(12,9,456,163,"#447e71",12)}
    ${repeat(10,i=>at(63+i%5*88,39+36*Math.floor(i/5),.54,i%3?riverPrint:treePrint,i%2?6:-5))}
    ${repeat(5,i=>at(62+i*88,138,.91,envelope(i%2?"#f0ad64":"#edce90"),i%2?4:-5))}
    ${at(451,39,.67,tape,53)}`;
}

function invitation() {
  return `${wall("#36536c")}${rect(24,12,134,118,ink)}${rect(32,20,118,103,"#556b95")}
    ${disk(68,51,20,"#ffe7a2")}${disk(78,43,20,"#556b95")}${at(98,126,.87,pine)}
    ${repeat(9,i=>disk(35+i*39%109,23+i*19%72,1.8,cream))}
    ${rect(0,123,480,57,wood)}${rect(0,131,480,6,"#d59260")}
    ${rect(117,17,235,124,ink,9)}${rect(126,26,217,106,"#ffedc5",4)}
    ${at(185,77,1,envelope("#dd9850"))}${label(280,63,18,ink,"金曜日")}${label(281,97,27,tomato,"15:00")}
    ${rect(237,108,86,15,teal,4)}${path("M256 116h44l-7-4",cream,2)}
    <path d="M117 140h235l32 25H89Z" fill="#93b9c0"/>${rect(89,163,295,6,ink,3)}
    ${repeat(15,i=>rect(130+i*14,146,11,6,ink,1))}
    ${at(400,52,1.12,clock)}${at(12,94,1.08,dishDrawing("coffee"))}${at(430,134,.73,pot)}`;
}

function setup() {
  const chair = `${path("M-21-22V15m42-37v37",ink,5)}${rect(-28,-39,56,29,"#d57842",7)}
    ${rect(-31,-6,62,12,wood,4)}${path("M-19-31h38",gold,3)}`;
  return `${wall("#f2c982")}${rect(0,120,480,60,"#c08258")}
    ${rect(25,10,332,105,wood,5)}${rect(32,16,318,92,"#235757",4)}
    ${label(185,75,36,cream,"ありがとう")}${path("M81 84q86 15 197-2",gold,3)}
    ${rect(21,108,340,9,wood)}${rect(45,103,21,6,cream)}${rect(71,103,21,6,tomato)}
    ${at(413,49,.96,clock)}${at(413,144,.68,pot)}
    ${repeat(4,i=>at(62+85*i,148+i%2*10,1,chair))}`;
}

function welcome(visits) {
  const chalk = visits.u082 === "board";
  return `${wall("#ffdcaa")}${rect(261,0,194,156,wood)}${rect(271,8,175,149,"#a0cfcb")}
    ${at(304,138,.98,pine)}${at(429,145,1.41,pine)}${rect(351,0,9,159,wood)}
    ${at(375,129,1.27,bench)}${rect(0,146,480,34,wood)}
    ${rect(12,17,126,84,wood,4)}${rect(18,23,114,72,teal)}
    ${chalk ? label(75,51,16,cream,"ありがとう") : at(75,44,.56,camera)}
    ${label(75,82,21,cream,"写真展")}
    ${at(145,9,1.68,sakiDrawing)}${rect(0,118,296,64,"#bd6849")}${rect(0,113,305,14,"#704038")}
    ${rect(88,133,133,38,cream,5)}${label(154,160,23,ink,"受付")}
    ${at(131,116,.88,bell)}${at(466,145,.89,pot)}`;
}

function gallery(visits) {
  const blossom = `${path("M-31 26v-36l-9-13m9 20 17-17",wood,5)}
    ${disk(-42,-14,14,"#f9a6a3")}${disk(-19,-18,13,"#ffbaba")}${disk(-32,-24,15,"#ffe0d2")}
    ${repeat(13,i=>disk(-54+i*31%51,9-i*11%28,2.3,"#ffdad5"))}`;
  const spring = print(at(-3,15,.51,bridge)+blossom,"#a6d8e0");
  const focus = visits.u078 === "tree" ? treePrint : riverPrint;
  return `${wall("#f6d59c")}${rect(0,0,480,12,wood)}
    ${repeat(3,i=>at(82+158*i,6,1,`<path d="M-13 18L-72 156H72L13 18Z" fill="#fff8cb" opacity=".54"/>
      ${rect(-15,0,30,18,ink,4)}${rect(-10,16,20,5,gold,2)}`))}
    ${at(80,93,.96,spring,-4)}${at(242,91,1.31,focus)}
    ${at(399,96,.98,`${rect(-62,-49,122,96,cream)}${rect(-55,-41,108,69,"#d5b583")}
      ${label(0,6,35,cream,"？")}${at(7,-45,.93,tape,4)}`,5)}
    ${rect(0,164,480,16,wood)}${at(303,158,.8,camera,-7)}
    ${at(109,174,1.5,bench)}${at(456,180,.85,sprig,8)}`;
}

const poster = `${rect(-43,-58,86,116,cream,2)}${label(0,-32,19,ink,"写真展")}
  ${rect(-35,-23,70,53,teal)}${at(0,3,.72,camera)}
  ${path("M-24 43h46l-7-6m7 6-7 6",tomato,4)}${at(0,-56,.7,tape,2)}`;

function entrance() {
  return `${wall("#dc9469")}
    ${repeat(7,i=>path("M0 "+i*28+"h480","#f4b087",3))}
    ${repeat(21,i=>path("M"+(i%3*90+i%2*43)+" "+Math.floor(i/3)*28+"v28","#f4b087",3))}
    ${rect(179,6,137,174,wood)}${rect(188,17,118,163,teal)}${rect(200,26,94,62,"#a5ded3")}
    ${path("M247 26v62m-47-28h94",cream,5)}${disk(283,114,7,gold)}
    ${rect(345,25,130,99,wood)}${rect(352,32,116,84,"#a3d8de")}
    ${disk(387,58,17,"#fff7c4")}${at(437,115,.86,pine)}
    ${path("M411 32v85m-59-47h116",cream,6)}
    ${rect(337,117,143,12,wood)}${at(105,91,1.2,poster,-4)}${at(385,156,.82,pot)}${at(18,184,.82,sprig)}`;
}

const crane = `<path d="M-58-25L-4-2 28-16 52-56 74-43 56-43 32 8 9 29-17 16Z" fill="${tomato}"/>
  <path d="M-9 9L-2-39 18-8 56-19 6 27Z" fill="#ffb265"/>
  <path d="M7 27L-53 12-3-5 35-1Z" fill="#f76b45"/><path d="M-54 12L-17 7 7 27Z" fill="#a83d38"/>`;

function workshop() {
  return `${table}
    ${at(120,89,1,`${rect(-75,-66,150,137,ink,3)}${rect(-70,-70,150,137,"#6bb4ad",3)}`,-8)}
    ${at(128,91,1,rect(-65,-61,145,126,"#ffe9a8"),8)}${at(121,104,1.16,crane,-5)}
    ${at(316,67,.93,riverPrint,12)}
    ${at(320,123,1,`${rect(-86,-46,172,92,cream)}
      ${rect(48,-36,26,30,teal)}${disk(60,-21,8,gold)}
      ${repeat(3,i=>rect(-60,i*14-6,84-i*10,4,"#d1ab79",2))}
      ${label(-33,-19,16,tomato,"青葉町")}`,-7)}
    ${repeat(3,i=>at(422+i*16,97-i*10,1,`${rect(-6,-64,12,120,[gold,teal,tomato][i],2)}
      <path d="M-6 56L0 75 6 56Z" fill="${cream}"/>${disk(0,72,2,ink)}${rect(-6,-53,12,5,cream)}`,i*5+6))}`;
}

function tea() {
  return `${wall("#ffd39a")}${disk(167,41,27,cream)}${at(208,45,1,birds)}
    <path d="M0 70l99-40 127 70 148-58 106 57v35H0Z" fill="#997184"/>
    ${rect(0,88,480,46,"#539aa4")}${at(1,95,1,waves(23,449,29))}${at(92,126,1.34,pine)}${at(325,118,.93,pine)}
    ${path("M36 0v132M273 0v132M436 0v132M0 115h480",wood,10)}
    <path d="M0 0h85Q83 65 38 92l27 68H0ZM480 0h-99q5 59 50 86l-14 53h63Z" fill="${teal}"/>
    ${at(0,124,1,table)}${at(88,72,1.34,dishDrawing("tea"))}${at(244,93,1.08,dishDrawing("cake"))}
    ${path("M154 85q13-16 0-23t0-23m20 48q14-15 1-25",cream,4)}
    ${at(405,136,1.21,pot)}${disk(402,43,14,tomato)}${disk(423,62,13,gold)}${disk(385,77,10,cream)}`;
}

function streets(visits) {
  const door = visits.u085 === "door";
  return `${wall("#b5d490")}
    ${repeat(6,i=>rect(28+i%3*109,11+Math.floor(i/3)*89,74,49,"#9abd75",8))}
    ${rect(0,63,480,34,cream)}${repeat(3,i=>rect(103+i*109,0,33,180,cream))}
    ${path("M0 80h356",ink,2)}${path("M28 80h310V49M229 80v50",tomato,5)}
    <path d="M217 124h24l-12 14ZM326 55h24l-12-14Z" fill="${tomato}"/>
    ${repeat(3,i=>at(120+i*109,80,1,disk(0,0,14,ink)+label(0,7,19,cream,i+1)))}
    ${at(55,48,.51,pine)}${at(158,49,.45,pine)}${at(276,54,.56,pine)}
    ${at(31,155,.6,bus)}
    ${rect(305,5,66,31,teal,4)}${label(338,28,21,cream,"側門")}
    ${rect(196,141,66,32,teal,4)}${label(229,165,21,cream,"正門")}
    ${rect(377,0,103,180,wood)}${rect(385,9,86,171,door?teal:"#dc9460")}
    ${at(428,86,.82,poster,door?-4:4)}${disk(452,149,6,gold)}
    ${disk(27,80,10,tomato)}${label(26,58,17,ink,"駅")}`;
}

function consoleDesk() {
  const speaker = `${rect(-43,-64,86,128,ink,9)}${disk(0,17,35,plum)}${disk(0,17,29,"#5d7082")}
    ${disk(0,17,16,ink)}${disk(0,17,6,gold)}${disk(0,-40,14,teal)}${disk(0,-40,7,cream)}`;
  return `${wall("#41375c")}
    <path d="M208 0H279L370 159H104Z" fill="#f7c568" opacity=".31"/>
    ${at(240,69,1.21,teacher)}${at(74,83,1,speaker)}${at(405,83,1,speaker)}
    ${repeat(3,i=>path("M"+(131+i*11)+" "+(62-i*6)+"q16 "+(18+i*6)+" 0 "+(36+i*12),gold,4))}
    ${rect(0,141,480,40,plum)}
    <path d="M116 116h248l52 64H64Z" fill="${ink}"/>
    ${repeat(5,i=>at(141+i*36,128,1,path("M0 0l-7 42","#75979e",4)+rect(-13,4+i*13%30,20,9,i%2?gold:tomato,2)))}
    ${disk(324,147,21,cream)}${disk(324,147,17,teal)}${path("M324 147l8-12",gold,4)}
    ${repeat(4,i=>disk(375+i*22,162,6,i===3?tomato:gold))}`;
}

export function finale(visits) {
  const backdrop = visits.u089 === "light" ? "#ffcf81" : "#efac73";
  return `${wall(backdrop)}${rect(0,0,480,105,"#77c2c5")}${peaks}
    ${rect(0,100,480,80,backdrop)}${path("M66 0v110M409 0v110M0 99h480",wood,9)}
    ${bunting}
    ${at(239,87,1.28,teacher)}${at(63,33,1.45,mioDrawing("smile"))}${at(285,38,1.99,sakiDrawing)}
    ${rect(120,139,244,41,cream,4)}${label(241,169,25,tomato,"ありがとう！")}
    ${at(43,152,.84,crane,-8)}${at(426,151,.98,camera,7)}
    ${path("M10 32V10h29m402 0h29v22M10 147v23h29m402 0h29v-23",cream,4)}`;
}

// 缩略图、课堂与公寓使用同一组构图，避免旅行记录与画面不符。
const scenes = {
  u074: ["返程列车上，收音机正在播报天气，窗外是群山和湖水", broadcast],
  u075: ["学校办公室门口，桌上放着刚收到的信封和照片，老师在里间", office],
  u076: ["摊开的预约手账写着老师两点返回，圈出了两点半的拜访时间", calendar],
  u077: ["戴眼镜的摄影老师递来一箱照片，桌上还有相机和书", handover],
  u078: ["屋檐下的相机对着细雨中的红桥和河边的树", rain],
  u079: ["左边的会议室有三扇窗，比右侧的教室宽敞", rooms],
  u080: ["绿色桌垫上排着十张小照片和五个空信封", packets],
  u081: ["夜晚的书桌，电脑上打开邀请邮件，截止时间是周五十五点", invitation],
  u082: ["教室黑板写着谢谢，前排椅子正在布置", setup],
  u083: ["咲在接待处迎客，右边有一张长椅", welcome],
  u084: ["聚光灯下挂着赏花照和风景照，还有一个空着的相框", gallery],
  u085: ["门边的墙上贴着摄影展海报，阳光从右边的窗户照进来", entrance],
  u086: ["手作桌上的纸鹤、明信片、照片与彩色铅笔", workshop],
  u087: ["窗边有热茶和蛋糕，窗外是夕阳下的河面", tea],
  u088: ["从车站向右走，第二个路口右转去正门，第三个路口左转去侧门", streets],
  u089: ["摄影老师在台上讲话，音箱前有调音台和灯光旋钮", consoleDesk],
  u090: ["澪、老师和咲在镜头前举起感谢牌合影", finale],
};

export function exhibitArt(id, visits) {
  const [description, draw] = scenes[id];
  return el("div", { class: "aoba-front exhibit-art", role: "img", "aria-label": description,
    html: `<svg viewBox="0 0 480 180" aria-hidden="true" lang="ja" stroke-linecap="round" stroke-linejoin="round">
      ${draw(visits)}
    </svg>` });
}

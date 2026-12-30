import { el } from "../core/dom.js";
import { mioDrawing } from "./mio-scene.js";
import { sakiDrawing } from "./summer-art.js";
import { at, disk, rect, repeat, label, ink, cream, gold, teal, tomato, table, tape, sprig } from "./picture-kit.js";

const plum = "#513448", wood = "#8d4c37", mint = "#a6ddc9", peach = "#ffd596", dusk = "#3b5978";
const line = (d, color, width = 3) => `<path d="${d}" stroke="${color}" stroke-width="${width}" fill="none"/>`;
const oval = (x,y,rx,ry,color) => `<ellipse cx="${x}" cy="${y}" rx="${rx}" ry="${ry}" fill="${color}"/>`;
const rain = n => repeat(n,i=>at((17+i*61)%490,i*19%166,1,line("M0 0l-5 12","#bde3e6",2)));
const paper = (w,h,color=cream) => rect(-w/2,5-h/2,w,h,wood,6)+rect(-w/2,-h/2,w,h,color,6);
const tag = (x,y,s) => at(x,y,1,rect(-64,-17,128,34,ink,17)+label(0,7,19,cream,s));
const bar = (x,y,n,color) => at(x,y,1,repeat(n,i=>{
  const h = 8 + (i*23 % 34);
  return rect(i*7,-h/2,4,h,color,2);
}));
const pencil = `${rect(-70,-6,120,12,gold,2)}${rect(-70,-4,120,4,peach)}
  <path d="M50-6L69 0 50 6Z" fill="${cream}"/>${line("M66 0h5",ink)}${rect(-69,-6,12,12,tomato,2)}${rect(-59,-6,5,12,plum)}`;
const leaf = `<path d="M-21 12Q-16-21 22-13Q19 20-21 12" fill="${teal}"/>${line("M-25 15L9-5",mint,3)}`;
const cup = `${oval(0,26,56,11,plum)}${oval(0,23,53,10,tomato)}
  <path d="M-40-17Q-38 26-17 26H17Q38 26 40-17" fill="${cream}"/>
  ${oval(0,-17,40,11,cream)}${oval(0,-15,35,8,"#98a751")}${at(0,8,.6,leaf)}
  ${line("M-9-32q-11-8 0-17t0-18M9-32q-11-8 0-17","#ffefcf",4)}`;
const door = `${rect(-54,-79,108,161,plum,4)}${rect(-47,-73,94,153,wood)}
  ${repeat(3,i=>rect(-40+28*i,-66,24,77,"#ffe5a8",2))}${rect(-41,-33,82,5,wood)}
  ${rect(-41,20,82,50,"#af643e",3)}${disk(33,14,7,gold)}${at(0,-26,.8,leaf)}`;
const windowPane = `${rect(0,0,480,180,"#678fa0")}${repeat(11,i=>disk(i*49,112+i*13%28,47,"#3c716e"))}
  ${rain(61)}${repeat(6,i=>rect(i*95,0,10,145,wood))}${rect(0,61,480,8,wood)}`;
const desk = rect(0,133,480,47,wood)+rect(0,133,480,7,peach);
const letter = color => `${paper(150,94,color)}${line("M-70 42L0-10 70 42",wood,2)}
  <path d="M-74-44L0 14 74-44" fill="${cream}"/>${line("M-73-42L0 14 73-42",wood,2)}
  ${disk(0,9,15,tomato)}${at(0,8,.48,leaf)}`;
const recorder = `${rect(-85,-45,170,98,plum,13)}${rect(-85,-49,170,96,tomato,13)}
  ${rect(-76,-41,152,50,ink,8)}${bar(-64,-15,19,mint)}
  ${disk(-58,28,12,cream)}${disk(-58,28,6,tomato)}${repeat(5,i=>rect(-32+i*18,19,13,16,cream,2))}`;
const stand = `${rect(-96,-61,192,132,wood)}${rect(-85,-53,170,105,plum)}
  ${at(0,7,.76,door)}${repeat(3,i=>rect(-97+65*i,-63,63,48,teal,5))}
  ${label(0,-30,24,cream,"木　の　葉")}${rect(-110,-72,220,12,ink,6)}`;

function shelter() {
  const umbrella = `${line("M0-32v100q0 18 15 12",ink,5)}
    <path d="M-92 10Q-80-39 0-42Q80-39 92 10Q70-4 48 10Q24-4 0 10Q-24-4-48 10Q-70-4-92 10" fill="${tomato}"/>
    ${line("M-48 7Q-46-28 0-42Q46-28 48 7",peach)}${disk(0,-43,4,ink)}`;
  return `${rect(0,0,480,180,"#5d8198")}${rect(0,134,480,46,ink)}${at(315,87,1.16,stand)}
    ${rain(78)}${oval(95,164,100,8,"#9cc5ca")}${at(33,55,1.42,sakiDrawing)}${at(125,49,1,umbrella,-4)}
    ${at(458,175,1.22,sprig,-15)}${line("M200 163h48m63 8h66m-3-13h31",mint,3)}`;
}
function recordings() {
  return `${windowPane}${desk}${at(64,129,.84,cup)}
    ${at(173,88,1,rect(-75,-68,150,136,dusk,9)+rainCard(23)+tag(0,42,"最初"),-5)}
    ${at(362,89,1,rect(-75,-68,150,136,mint,9)+at(0,-17,.55,door)+rainCard(5)+tag(0,42,"10 分後"),4)}
    ${at(279,145,.56,recorder,-4)}`;
}
function rainCard(n) {
  return repeat(n,i=>at(-53+(i*37)%109,-59+(i*47)%63,1,line("M0 0l-6 14",cream)));
}
function headphones() {
  return `${table}${at(218,100,1.02,recorder,6)}
    ${line("M36 96V83a65 65 0 0 1 130 0v13",ink,16)}${line("M40 79a61 61 0 0 1 122 0",mint,6)}
    ${[33,145].map(x=>at(x,114,1,rect(-13,-30,35,61,ink,12)+rect(-7,-27,23,54,teal,9),x<50?-12:12)).join("")}
    ${line("M34 144q8 33 74 19t80-13",ink,5)}
    ${at(381,89,1,paper(120,133)+at(-44,-57,1.21,sakiDrawing)+label(0,51,19,teal,"次は？")+at(0,-63,.9,tape,3),-9)}`;
}
function welcome() {
  return `${rect(0,0,480,180,peach)}${at(100,92,1.2,door)}
    ${line("M177 36l14-13M181 53l21-3M180 72l14 8",tomato,5)}
    ${at(302,55,1,rect(-94,-35,188,70,cream,22)+label(0,8,21,ink,"いらっしゃいませ"))}
    ${at(367,65,1.14,mioDrawing("smile"))}${rect(0,154,480,26,wood)}
    ${rect(179,113,179,33,ink,8)}${bar(189,130,23,teal)}${line("M227 107v45",tomato,5)}
    ${at(43,171,1.05,sprig,-8)}`;
}
function mail(v) {
  return `${windowPane}${at(374,83,1.15,door)}${desk}
    ${at(109,85,1,letter(v.u117==="warm"?gold:mint),-9)}${tag(109,148,"窓の近く")}
    ${at(370,85,1,letter(v.u117==="loud"?gold:peach),9)}${tag(370,148,"ドアの近く")}
    ${at(242,133,.85,cup)}`;
}
function map() {
  return `${table}${at(225,92,1,paper(400,142,mint)
    +line("M-196 41L-101-6 27 35 193-31M-70-69L-101-6-92 63",cream,15)
    +repeat(4,i=>rect(-174+i*32,-48,24,18,"#6ea896",3))
    +at(88,-8,.62,stand)+at(-85,0,1, disk(0,0,19,tomato)+disk(0,0,8,cream))
    +label(-16,-33,21,ink,"青葉町")+at(-155,-68,.9,tape,-12),-4)}
    ${at(62,140,.74,recorder,5)}${at(416,114,.85,pencil,-57)}${at(432,20,1,leaf,6)}`;
}
function edit() {
  return `${rect(0,0,480,180,dusk)}${at(19,24,1.84,sakiDrawing)}${desk}
    ${at(302,47,1,paper(267,55)+label(0,8,23,ink,"ぜひ来てください")+line("M-95 15l189-28",tomato,4),-4)}
    ${rect(173,95,267,58,ink,9)}${bar(190,124,33,mint)}${line("M292 90v68",gold,4)}
    ${at(137,129,.72,cup)}${at(415,155,.87,pencil,-15)}`;
}
function review() {
  return `${table}${at(241,94,1,paper(360,140)
    +repeat(5,i=>rect(-190,-46+i*24,25,7,ink,4))
    +label(0,-24,23,wood,"感動的でした。")+line("M-138-11h277M-138 40h277",peach,3)
    +label(0,24,22,ink,"「手が冷えたでしょう」"),-5)}
    ${at(71,94,1.13,cup)}${at(406,121,.92,pencil,-52)}${at(394,32,.9,leaf,12)}`;
}
function metaphor(v) {
  const loud = v.u117 === "loud";
  const watch = disk(0,0,47,tomato)+disk(0,0,40,cream)
    +repeat(12,i=>at(0,0,1,rect(-2,-36,4,6,wood),i*30))+line("M0-23V0l18 9",ink,5)+disk(0,0,5,ink);
  return `${rect(0,0,480,180,loud?dusk:teal)}${at(95,81,.84,door)}
    ${at(218,78,1,label(0,6,35,cream,"？"))}${disk(265,87,6,mint)}${disk(285,74,11,mint)}
    ${oval(366,73,78,62,mint)}${loud?at(367,74,1,watch):at(315,17,1.03,mioDrawing("smile"))}
    ${tag(95,154,"ドアの音")}${tag(366,154,loud?"朝の時計":"古い友達")}${at(212,143,.53,letter(peach),-8)}`;
}
function pause() {
  return `${windowPane}${at(9,12,1.48,mioDrawing("think"))}${desk}
    ${at(309,79,1,rect(-131,-57,262,118,ink,13)+label(0,-24,21,cream,"もう、あの音は…")
      +bar(-112,14,16,mint)+bar(17,14,14,"#617583")+line("M3-6v43",tomato,4))}
    ${disk(312,136,31,tomato)}${rect(299,123,9,26,cream,2)}${rect(316,123,9,26,cream,2)}
    ${at(105,145,.6,recorder,-4)}${at(413,138,.77,cup)}`;
}
function rumor() {
  return `${rect(0,0,480,180,plum)}${at(110,99,.87,stand)}${rain(40)}
    ${at(308,99,1,rect(-117,-91,234,188,ink,20)+rect(-108,-83,216,175,"#79acab",15)
      +rect(-35,-78,70,7,ink,4)+rect(-98,-56,170,49,cream,12)+label(-13,-24,21,ink,"店を閉める？")
      +rect(-69,4,170,50,peach,12)+label(15,36,19,plum,"に決まってる！")
      +repeat(3,i=>disk(-82+17*i,66,5,cream)),-5)}
    ${at(95,140,.63,letter(mint),-6)}`;
}
function question(v) {
  const group = v.u124 === "group";
  return `${table}${at(96,93,.87,letter(mint),-16)}${at(401,136,.88,cup)}
    ${at(229,90,1,paper(273,143)+at(0,-68,1,tape,7)+label(0,-24,22,teal,!v.u124?"メモ":group?"みんなへ":"お店の方へ")
      +line("M-101-11h202M-101 38h202",peach,3)+label(0,22,23,ink,group?"誰に聞いたの？":"「最後」とは？"),4)}
    ${at(308,154,1.09,pencil,-6)}${at(45,171,1.02,sprig,-12)}`;
}

const phone = (text, color) => `${rect(-69,-85,138,178,ink,16)}${rect(-61,-77,122,158,color,11)}
  ${rect(-21,-70,42,6,ink,3)}${rect(-49,-42,98,49,cream,12)}${label(0,-11,20,ink,text)}
  ${disk(0,43,23,teal)}${line("M-12 32q-1 20 24 22M-12 32l5 7M12 54l-6-6",cream,7)}`;
const tick = (x,y) => at(x,y,1,disk(0,0,16,teal)+line("M-8 0l6 7L9-7",cream,4));
const clock = `${disk(0,2,53,ink)}${disk(0,0,50,tomato)}${disk(0,0,44,cream)}
  ${repeat(12,i=>at(0,0,1,rect(-2,-39,4,i%3?5:9,ink),i*30))}
  ${line("M0 0L14 20",ink,6)}${line("M0 0L-28-16",tomato,4)}${disk(0,0,5,ink)}`;
const mic = `${rect(-32,48,64,9,ink,5)}${rect(-4,12,8,40,ink)}${line("M-28-14v10a28 28 0 0 0 56 0v-10",gold,5)}
  ${rect(-20,-48,40,62,ink,20)}${repeat(5,i=>rect(-14,-36+i*8,28,3,cream,2))}${disk(0,4,4,tomato)}`;
const cardText = (x,y,s) => at(x,y,1,rect(-80,-22,160,44,cream,10)+label(0,7,19,ink,s));
function draft(v) {
  return `${table}${at(114,91,.91,phone("下書き",mint),-9)}
    ${at(291,84,1,paper(160,121)+at(0,-55,.8,tape,11)+label(0,-14,20,wood,v.u124==="group"?"みんなへ":"お店の方へ")
      +line("M-56 6H51M-56 21H27",peach,5),6)}
    ${at(417,137,.84,cup)}${at(284,144,1.15,pencil,-9)}${at(27,151,.68,sprig,2)}`;
}
function halfway() {
  return `${rect(0,0,480,180,dusk)}${rect(20,14,440,154,ink,14)}
    ${bar(41,72,28,mint)}${bar(252,72,27,"#4c6575")}${line("M240 31v85",gold,4)}
    ${rect(46,109,389,6,"#668693",3)}${rect(46,109,193,6,gold,3)}${disk(240,112,9,tomato)}
    ${label(84,145,20,cream,"00:06")}${label(397,145,20,cream,"00:12")}
    ${at(240,74,1,disk(0,0,28,tomato)+rect(-11,-12,8,24,cream)+rect(4,-12,8,24,cream))}
    ${label(143,42,18,mint,"あの音は…")}${label(334,43,18,cream,"後半　？")}`;
}
function closingTime() {
  return `${windowPane}${at(372,87,1.04,stand)}${desk}${at(95,74,1.1,clock)}${tag(95,148,"16:50")}
    ${at(210,98,.83,phone("お店",peach),8)}${tag(375,146,"17:00 まで")}`;
}
function callback() {
  return `${rect(0,0,480,180,"#94cfc5")}${at(20,28,1.64,sakiDrawing)}
    ${at(384,86,1.05,door)}${desk}${at(216,87,.88,phone("着信",peach),-9)}
    ${line("M286 39l16-17M291 58l22-4M295 80l18 5",cream,5)}
    ${at(344,147,.57,recorder,4)}${at(448,164,.82,sprig)}`;
}
function memories() {
  return `${table}${at(142,86,1,paper(224,134)+at(0,0,.81,stand)+at(6,-65,1,tape,5),-8)}
    ${at(357,96,1.1,recorder,9)}${at(360,30,1,line("M-46 2q42-25 92 0l-4-14M46 2l-16 3",cream,4))}
    ${at(58,136,.85,cup)}${at(210,144,.84,cup)}`;
}
function station() {
  const train = rect(0,20,470,95,cream,14)+repeat(8,i=>rect(16+i*60,35,43,36,dusk,4))+rect(0,82,470,15,teal);
  return `${rect(0,0,480,180,"#82b9ca")}${at(-47,0,1,train)}${rect(0,113,480,67,ink)}
    ${line("M0 133h480",gold,6)}${at(321,81,1,rect(-9,-24,18,126,wood)+rect(-116,-55,232,61,ink,5)
    +label(0,-15,24,cream,"片道　2 時間"))}${at(87,98,.85,phone("電話",mint),-10)}
    ${at(410,124,.8,letter(peach),7)}`;
}
function storm() {
  return `${windowPane}${rain(86)}${at(55,11,1.47,mioDrawing("think"))}
    ${at(325,58,1,rect(-118,-35,236,70,cream,21)+label(0,8,22,ink,"いらっしゃいませ"))}
    ${line("M226 38l-17 40m50-45-20 57m71-62-25 65m91-66-21 62m64-54-15 48","#6aa5b8",8)}
    ${desk}${at(312,139,.7,recorder,4)}${at(423,142,.74,cup)}`;
}
function clips(v) {
  return `${rect(0,0,480,180,teal)}${at(108,88,1,paper(177,139,v.u132==="door"?gold:cream)
    +at(0,-12,.59,door)+tag(0,47,"3 秒だけ"),-3)}
    ${at(369,88,1,paper(177,139,v.u132==="welcome"?gold:cream)+at(0,-15,.8,mic)+tag(0,47,"ひと言"),3)}
    ${disk(239,86,23,tomato)}${label(239,94,23,cream,"か")}
    ${v.u132?tick(v.u132==="door"?178:441,32):""}`;
}
function thanks() {
  return `${table}${at(239,84,1,paper(239,122)+at(4,-62,1,tape,-5)+label(0,-10,26,teal,"こちらこそ")
    +label(0,23,19,wood,"ありがとう")+line("M-60 35q58 8 121-3",tomato),-6)}
    ${at(69,115,.95,cup)}${at(399,134,.76,letter(mint),9)}${at(418,100,.95,sprig,19)}
    ${at(226,154,1,pencil,4)}`;
}
function scripts() {
  return `${rect(0,0,480,180,dusk)}${at(65,99,.97,mic)}${at(360,50,1.22,mioDrawing("smile"))}
    ${cardText(199,46,"友達として")}${cardText(283,126,"担当として")}${line("M145 79v46h36l-8-9m8 9-8 9",gold,5)}
    ${at(330,42,.53,letter(mint),9)}${bar(11,22,12,mint)}`;
}
function secondShow() {
  return `${rect(0,0,480,180,"#f4bd76")}${disk(409,45,30,cream)}${at(233,95,1.08,stand)}
    ${at(9,28,1.61,sakiDrawing)}${at(344,34,1.23,mioDrawing("smile"))}
    ${desk}${at(161,119,.91,mic)}${at(345,135,.86,cup)}${at(68,140,.67,cup)}
    ${rect(168,5,139,34,tomato,8)}${label(237,29,21,cream,"ON AIR  02")}
    ${at(248,145,1,rect(-64,-19,128,38,cream,6)+label(0,8,22,teal,"営業中"))}
    ${at(462,167,.98,sprig,-6)}`;
}

const scenes = {
  u113: ["咲撑着红伞来到挂着木之叶暖帘的茶屋", shelter],
  u114: ["最初雨点密集，十分钟后小雨中露出茶屋木门", recordings],
  u115: ["桌上摆着耳机、录音机和咲的便签", headphones],
  u116: ["门打开的一刻，招呼声在三秒钟的录音中响起", welcome],
  u117: ["窗边与门边各放着一封常客的信", mail],
  u118: ["青叶町地图上标出了木之叶茶屋", map],
  u119: ["咲划掉邀请语，重新选取一段声音", edit],
  u120: ["杯旁的两行短评，下方写着原话", review],
  u121: ["门响和信中的比喻", metaphor],
  u122: ["澪把录音停在了半句话上", pause],
  u123: ["群聊里问号变成了惊叹号", rumor],
  u124: ["桌上摆着还没发出的采访便签", question],
  u125: ["未发出的草稿与提问便签", draft],
  u126: ["录音停在十二秒中的第六秒", halfway],
  u127: ["四点五十分，店主五点要出门", closingTime],
  u128: ["手指移向录音机时电话响起", callback],
  u129: ["两杯茶与一张旧照片，门响正在回放", memories],
  u130: ["车站旁写着单程两小时，手机上是电话", station],
  u131: ["雨点打在窗上，盖过了店员的招呼声", storm],
  u132: ["三秒门响与一句招呼，只能选一个", clips],
  u133: ["茶杯旁留着一张回谢卡", thanks],
  u134: ["私信和节目稿分别写给朋友和听众", scripts],
  u135: ["茶屋挂着营业中的牌子，第二期亮灯", secondShow],
};

export function teaArt(id, visits) {
  const [description, draw] = scenes[id];
  return el("div", { class: "aoba-front exhibit-art tea-art", role: "img", "aria-label": description,
    html: `<svg viewBox="0 0 480 180" aria-hidden="true" stroke-linecap="round" stroke-linejoin="round" lang="ja">${draw(visits)}</svg>` });
}

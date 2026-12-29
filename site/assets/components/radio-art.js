import { el } from "../core/dom.js";
import { camera, sakiDrawing } from "./summer-art.js";
import { mioDrawing } from "./mio-scene.js";
import { finale, riverPrint, teacher } from "./exhibit-art.js";
import { bridge } from "./outing-art.js";
import { at, disk, rect, repeat, label, ink, cream, gold, teal, tomato, peaks, table, tape, waves, birds, sprig } from "./picture-kit.js";

const plum = "#573746", wood = "#93543d", mint = "#afe1cb", peach = "#ffd491";
const line = (d, color, width = 3) => `<path d="${d}" stroke="${color}" stroke-width="${width}" fill="none"/>`;
const star = `<path d="M0-11Q1 0 9 0Q0 1 0 11Q-1 0-9 0Q0-1 0-11Z" fill="${cream}"/>`;
const pencil = `${rect(-66,-5,118,10,gold)}${rect(-66,-5,118,4,"#ffe59a")}
  <path d="M52-5L71 0 52 5Z" fill="${cream}"/>${line("M66 0h6",ink)}
  ${rect(-74,-5,11,10,tomato,2)}${rect(-65,-5,6,10,ink)}`;
const radioDial = `${line("M-46-26l-35-43",ink,4)}${disk(-81,-69,5,gold)}
  ${rect(-70,-37,140,91,plum,13)}${rect(-70,-42,140,89,tomato,13)}
  ${rect(-60,-31,120,67,cream,7)}${disk(-25,2,28,ink)}
  ${repeat(7,i=>line("M"+(-25-Math.sqrt(478-(i-3)**2*36))+" "+(i*6-16)+"h"+(2*Math.sqrt(478-(i-3)**2*36)),"#72919a",2))}
  ${rect(10,-22,41,19,ink,3)}${line("M15-12h31",gold,2)}${line("M35-19v13",tomato,3)}
  ${disk(20,16,10,teal)}${disk(43,16,10,ink)}${line("M20 16l4-6M43 16l-4-6",cream,2)}`;
const strips = (color, x, y) => at(x,y,1,repeat(3,i=>rect(0,i*10,70-i*13,4,color,2)));
const snapshot = visits => `${rect(-8,-8,496,213,cream,5)}${finale(visits)}${rect(190,189,100,5,"#d29462",2)}`;

function album(visits) {
  const standing = visits.u091 === "smile";
  const chair = `${line("M-19-18V23M19-18V23",ink,5)}${rect(-24,-35,48,26,tomato,5)}${rect(-27,-4,54,10,wood,3)}`;
  return `${table}${rect(25,12,430,168,plum,12)}${rect(32,18,416,162,"#3f666a",9)}
    ${repeat(7,i=>rect(15,i*24+26,33,8,gold,4))}
    ${at(70,32,.57,snapshot(visits),3)}${at(111,32,.95,tape,-13)}${at(303,43,.9,tape,19)}
    ${standing ? at(408,87,1.05,repeat(3,i=>at(-i*10,-i*13,1,chair))) : at(404,66,1,
      disk(0,0,23,gold)+repeat(10,i=>at(0,0,1,line("M0-31v-9",peach,4),36*i)))}
    ${at(421,140,.94,camera,-11)}${at(137,165,.78,pencil,-4)}${at(60,125,1,star)}`;
}

function chat() {
  return `${rect(0,0,480,180,"#344c68")}${disk(70,38,23,peach)}${disk(80,30,22,"#344c68")}
    ${repeat(8,i=>at(14+i*61,12+i*17%44,.45,star))}
    ${repeat(11,i=>at(46*i,70+i*11%43,1,rect(0,0,45,110,"#253853")+repeat(3,j=>rect(6+j*13,11,7,10,(i+j)%2?gold:teal))))}
    ${rect(0,137,480,45,wood)}${at(58,155,1.25,sprig,-18)}
    ${at(336,22,1.45,mioDrawing("think"))}
    ${at(191,87,1,rect(-94,-81,188,179,ink,18)+rect(-86,-73,172,166,"#85babc",12)
      +rect(-20,-68,40,6,ink,4)+at(-57,-48,.24,snapshot({})) + rect(-74,13,143,40,cream,13)
      + label(-3,40,19,ink,"ちょっと…")+repeat(3,i=>disk(26+17*i,70,4,cream)),-5)}
    ${at(367,166,.74,pencil,5)}`;
}

function keepsake() {
  return `${rect(0,0,480,180,peach)}${disk(329,48,36,cream)}${peaks}
    ${rect(0,98,480,82,"#63b3bb")}${at(0,102,1,waves(49,460,70))}
    ${at(327,108,1.52,bridge)}${at(263,27,.8,birds)}
    <path d="M0 110Q97 83 229 180H0Z" fill="#376859"/>
    ${at(4,12,1.92,sakiDrawing)}${at(86,132,1.08,camera,-8)}
    ${at(417,142,.81,riverPrint,11)}${at(423,105,.65,tape,9)}`;
}

function advice() {
  return `${rect(0,0,480,180,"#e7a26d")}${rect(12,0,170,130,wood)}${rect(21,0,152,117,"#8ed3cf")}
    ${disk(129,34,23,"#fff9cc")}${line("M75 0v120M17 60h160",wood,8)}
    <path d="M21 64h150l234 116H103Z" fill="#ffe7a4" opacity=".64"/>
    ${at(244,69,1.32,teacher)}${rect(0,139,480,41,wood)}${rect(0,139,480,7,peach)}
    ${at(89,124,1.3,camera,4)}${at(392,81,1,rect(-70,-60,140,120,cream,4)
      +at(0,-60,1,tape,-12)+label(0,-15,22,ink,"まず、")+label(0,18,22,ink,"光を見る")
      +line("M-46 33q35-6 91-2",tomato),6)}
    ${at(321,158,1,pencil,-7)}`;
}

function comments() {
  return `${rect(0,0,480,180,"#52877c")}${repeat(12,i=>at(i*43,9+i*49%159,.5,star))}
    ${at(106,93,1.46,riverPrint,-8)}${at(83,25,1,tape,6)}
    ${rect(231,14,219,61,cream,15)}${disk(260,44,19,gold)}${label(260,51,20,ink,"1")}
    ${label(358,51,23,ink,"わりに…")}${line("M233 85v37h19",mint,5)}
    ${rect(250,92,216,63,"#ffcfb6",15)}${disk(280,123,19,tomato)}${label(280,130,20,cream,"2")}
    ${label(376,131,23,plum,"くせに…")}${at(186,151,.92,pencil,-18)}`;
}

function voices(visits) {
  const friend = visits.u096 === "friend";
  return `${rect(0,0,480,180,ink)}${rect(15,13,450,100,"#345975",12)}
    ${rect(0,131,480,49,wood)}${rect(0,131,480,6,peach)}
    ${at(25,24,1.22,mioDrawing("smile"))}${at(353,28,1.7,sakiDrawing)}
    ${repeat(27,i=>{const h=6+(i*29%33);return rect(136+i*8,45-h/2,4,h,i%3?gold:cream,2)})}
    ${at(241,116,1.03,radioDial)}
    ${at(408,149,.8,friend?camera:riverPrint,9)}
    ${at(90,139,.55,rect(-78,-40,156,84,cream,3)+strips(teal,-51,-12),-10)}
    ${at(38,36,.9,star)}${at(444,29,1,star)}`;
}

const envelope = color => `${rect(-61,-35,122,74,wood,6)}${rect(-61,-39,122,74,color,6)}
  ${line("M-56 29L0-11 56 29",wood,2)}<path d="M-60-35L0 10 60-35Z" fill="${cream}"/>
  ${line("M-59-34L0 11 59-34",wood,2)}${disk(0,8,12,tomato)}${at(0,8,.7,star)}`;
const mic = `${rect(-33,48,66,9,ink,5)}${rect(-5,14,10,37,ink)}
  ${line("M-30-14v13a30 30 0 0 0 60 0v-13",gold,6)}${rect(-21,-48,42,67,ink,21)}
  ${rect(-18,-48,36,63,teal,18)}${repeat(5,i=>rect(-13,-37+i*8,26,3,cream,2))}${disk(0,6,4,tomato)}`;
const skyline = `${rect(0,0,480,180,"#36516e")}${disk(431,40,26,peach)}${disk(421,32,24,"#36516e")}
  ${repeat(11,i=>at(i*41+14,10+i*17%49,.52,star))}
  ${repeat(14,i=>at(i*36,65+(i*19)%40,1,rect(0,0,33,100,ink)+repeat(4,j=>rect(6+13*(j%2),8+16*Math.floor(j/2),7,9,(j+i)%3?teal:gold))))}`;
const clock = (hour, minute, rim) => `${disk(0,3,58,ink)}${disk(0,0,58,rim)}${disk(0,0,51,cream)}
  ${repeat(12,i=>at(0,0,1,rect(-2,-46,4,i%3?5:10,ink,1),30*i))}
  ${at(0,0,1,line("M0 0V-26",ink,7),hour*30+minute/2)}${at(0,0,1,line("M0 0V-37",tomato,4),minute*6)}${disk(0,0,5,ink)}`;
const desk = rect(0,135,480,45,wood)+rect(0,135,480,7,peach);
const signal = `${rect(-18,-10,36,38,peach,12)}${rect(-11,16,22,21,peach)}
  ${repeat(4,i=>rect(-18+i*9,[-23,-35,-40,-33][i],8,35,peach,4))}
  ${at(-13,15,1,rect(-6,-28,12,29,peach,6),-45)}${rect(-15,30,30,12,teal,3)}`;
const smile = `${disk(0,0,33,gold)}${line("M-20-5q6-11 12 0M8-5q6-11 12 0M-14 7q14 20 28 0",ink,4)}`;
const slip = (x,y,text) => at(x,y,1,rect(-64,-16,128,32,ink,16)+label(0,7,18,cream,text));

function noReply() {
  return `${rect(0,0,480,180,"#99d4c5")}${disk(382,77,93,"#fce2a2")}${at(305,16,1.59,mioDrawing("think"))}
    ${at(229,52,1,rect(-51,-30,102,60,cream,18)+label(0,12,36,plum,"？"),7)}
    ${at(87,100,1,rect(-60,-90,120,185,ink,16)+rect(-52,-81,104,165,"#578b93",12)
      +rect(-19,-77,38,6,ink,3)+at(0,-22,.65,envelope(gold))+repeat(3,i=>disk(i*18-18,35,5,cream)),-7)}
    ${desk}${at(199,139,.74,riverPrint,8)}${at(348,160,.94,pencil,-4)}${at(460,165,.91,sprig,8)}`;
}
function promise(v) {
  return `${table}${at(125,91,1.12,riverPrint,-16)}${at(46,36,.9,tape,18)}
    ${at(340,29,1.3,sprig,121)}${at(132,32,.47,snapshot(v),4)}
    ${at(242,115,1.46,envelope(peach),4)}${at(415,95,1.13,camera,12)}
    ${at(64,146,.85,pencil,20)}${slip(402,149,"約束")}`;
}
function chalk() {
  return `${rect(0,0,480,180,wood)}${rect(12,10,456,144,"#32635e")}
    ${label(318,66,24,cream,"みんなへ")}${label(318,109,27,cream,"まず、聞こう")}
    ${line("M222 122q112-5 191-1",gold)}${rect(362,149,46,6,cream,3)}${rect(277,135,61,18,tomato,4)}
    ${at(97,82,1.53,teacher)}${at(175,124,.86,envelope(peach),-12)}${at(212,44,.8,star)}`;
}
function rehearsal(early) {
  const curtain = `<path d="M0 0H112Q98 71 33 105L62 180H0Z" fill="${tomato}"/>
    ${line("M14 0v91M56 0Q54 53 21 94M12 121l16 59",plum,9)}${rect(-3,100,44,13,gold,5)}`;
  return `${rect(0,0,480,180,early?"#8bcfc5":plum)}
    ${early ? disk(420,28,38,cream)+at(36,28,1.2,birds)+peaks+rect(0,129,480,60,teal) :
      curtain+'<g transform="translate(480 0) scale(-1 1)">'+curtain+'</g>'+repeat(7,i=>at(86+i*50,10+i*7%19,.52,star))}
    ${at(135,81,.96,clock(9,0,gold))}${at(346,81,.96,clock(early?8:9,30,tomato))}
    ${slip(135,151,"約束  9:00")}${slip(346,151,early?"到着  8:30":"到着  9:30")}
    ${at(197,60,.88,mioDrawing("smile"))}
    ${rect(156,7,168,36,cream,18)}${label(240,32,20,ink,"今日は早いね")}`;
}
function platform() {
  return `${rect(0,0,480,180,mint)}${peaks}${at(258,20,1,birds)}
    ${rect(0,127,480,53,ink)}${rect(-12,43,412,96,cream,18)}${rect(0,102,400,16,tomato)}
    ${repeat(5,i=>rect(8+i*63,56,53,36,"#598593",5))}${rect(327,52,62,44,ink,8)}
    ${disk(344,119,7,gold)}${disk(376,119,7,gold)}${line("M0 156H480",gold,6)}
    ${at(340,30,1.45,mioDrawing("think"))}
    ${at(114,95,1,rect(-82,-70,164,157,ink,18)+rect(-73,-62,146,142,teal,13)
      +label(0,-19,22,cream,"先生")+disk(0,28,30,mint)
      +line("M-16 14q-3 25 29 30M-16 14l5 8M13 44l-7-7",ink,10),-6)}${at(225,75,1,star)}`;
}
function invitation() {
  return `${table}${at(347,98,1.44,envelope(mint),10)}${at(127,95,1.08,radioDial,-9)}
    ${at(291,75,1,rect(-91,-58,182,116,cream,3)+label(0,-22,22,tomato,"青葉町ラジオ")
      +strips(teal,-65,-6)+at(51,19,.51,mic)+at(0,-55,.96,tape,-17),6)}
    ${at(100,152,.89,pencil,-8)}${at(439,165,1.25,sprig,-3)}${at(210,30,1,star)}`;
}
function agreement() {
  return `${rect(0,0,480,180,teal)}${repeat(16,i=>rect(i*31,0,10,140,"#31605d"))}
    ${at(324,18,1.82,sakiDrawing)}${desk}${at(106,87,1.35,mic)}
    ${at(229,86,1,rect(-75,-68,150,136,cream,6)+at(0,-64,1.12,tape,-2)
      +repeat(2,i=>at(-46,50*i-21,1,rect(-12,-12,24,24,mint,4)+line("M-8 0l6 7L9-8",teal,4)
      +label(43,7,21,ink,i?"聞く":"説明"))),-6)}
    ${at(373,156,1,pencil,-6)}${at(42,41,1.16,star)}`;
}
function pause() {
  const slider = i => at(27+i*30,95,1,rect(-4,-47,8,102,ink,4)+rect(-11,-19+(i*17)%60,22,13,i%2?gold:cream,4));
  return `${rect(0,0,480,180,"#376178")}${rect(9,20,312,148,"#608894",12)}
    ${repeat(5,slider)}${repeat(13,i=>rect(169+i*10,36,6,13,i<9?mint:tomato,2))}
    ${disk(231,103,40,ink)}${disk(231,100,35,tomato)}<path d="M220 80L250 100 220 120Z" fill="${cream}"/>
    ${at(299,136,1.06,signal,-40)}
    ${at(399,87,1,rect(-58,-78,116,162,ink,16)+rect(-51,-71,102,148,mint,11)
      +at(-42,-64,.83,mioDrawing("think"))+rect(-42,23,84,40,cream,8)+label(0,50,21,plum,"待って"),8)}`;
}

function deadline() {
  return `${skyline}${at(34,16,1.31,mioDrawing("think"))}${desk}
    ${at(229,78,1.09,clock(8,50,tomato))}${slip(229,152,"20:50")}
    ${at(356,110,.77,envelope(peach),-9)}${at(416,150,.74,pencil,12)}${at(65,156,.58,radioDial,6)}`;
}
function inbox() {
  return `${rect(0,0,480,180,"#467a71")}${desk}${at(12,26,1.58,sakiDrawing)}
    ${[2,4,8].map((n,i)=>at(178+i*115,123,1,
      repeat(n,j=>at(0,-10*j,.68,envelope([mint,peach,gold][i]),(j%2?4:-3)))
      +at(0,34,.79,slip(0,0,["朝　2","昼　4","今　8"][i])))).join("")}
    ${line("M144 58L288 41 357 16M342 12l15 4-8 12",gold,4)}${at(420,16,.84,star)}`;
}
function twoSides() {
  const post = (color,face,text) => rect(-109,-61,218,122,color,9)+at(0,-58,1.1,tape,6)
    +face+label(0,46,20,ink,text);
  return `${table}${at(125,86,1,post(cream,at(-44,-13,.91,smile)+strips(teal,4,-24),"また聞きたい！"),-6)}
    ${at(353,88,1,post("#ffdfc3",at(-74,-47,.69,mioDrawing("think"))+strips(wood,4,-24),"恥ずかしい…"),5)}
    ${at(248,153,.84,pencil,-9)}`;
}
function interviews(v) {
  const selected = v.u108 || v.u096;
  const cards = [[smile,"笑い声","laugh"],[camera,"撮った人","friend"],[signal,"合図","signal"]];
  return `${rect(0,0,480,180,"#345975")}${repeat(12,i=>at(i*46,12+i*31%157,.59,star))}
    ${cards.map(([icon,topic,key],i)=>at(90+i*150,key===selected?84:96,1,
      rect(-63,-68,126,136,key===selected?gold:cream,7)+rect(-56,-61,112,122,cream,4)
      +at(0,-8,.92,icon)+label(0,49,20,ink,topic)+disk(-42,-47,15,tomato)
      +label(-42,-41,17,cream,i+1)+at(12,-65,.91,tape,6),i*5-5)).join("")}`;
}
function witness() {
  return `${rect(0,0,480,180,"#9dd6ce")}${rect(166,12,300,157,wood,8)}${rect(175,21,282,139,plum,4)}
    <path d="M264 21H369L445 160H193Z" fill="#edab5a"/>
    ${line("M287 127l-39-8-23-38M370 113l29-28 9-36","#436481",21)}
    ${disk(221,74,12,peach)}${disk(409,44,12,peach)}${at(311,80,1.18,teacher,-12)}${at(0,159,1,rect(0,0,480,21,wood))}
    ${line("M217 62l-11-18M232 52l-1-21M405 104l18 9M403 90l24-2",gold,4)}
    ${at(76,12,1,rect(-61,0,140,43,cream,21)+label(9,29,22,ink,"見たよ！"))}
    ${at(26,58,1.77,sakiDrawing)}${at(383,47,.92,star)}${at(225,125,.74,star)}`;
}
function journal() {
  return `${table}${at(242,90,1,rect(-195,-74,390,155,teal,8)+rect(-186,-69,372,140,cream,4)
    +line("M0-68V69",peach,5)+at(-90,1,1.12,riverPrint,-6)+at(-64,-46,.84,tape,11)
    +label(88,-22,21,ink,"写真も、")+line("M21-11h143M21 31h143","#dcaa78",2)
    +label(87,21,25,tomato,"＋ …")+repeat(7,i=>rect(-11,-58+i*19,22,7,wood,4)),3)}
    ${at(372,137,1.08,pencil,-22)}${at(27,139,1.24,sprig,-7)}`;
}
function onAir() {
  return `${skyline}${rect(158,8,164,50,ink,10)}${rect(164,13,152,38,tomato,7)}
    ${label(240,40,26,cream,"ON AIR")}${line("M141 19l-15-8M138 33h-21M339 19l15-8M342 33h21",gold,4)}
    ${at(16,22,1.34,mioDrawing("smile"))}${at(338,22,1.88,sakiDrawing)}
    ${desk}${at(240,111,1.08,mic)}${at(153,142,.62,radioDial)}
    ${at(339,143,.78,envelope(peach),-7)}${at(74,154,.66,pencil,8)}${at(312,84,1,star)}`;
}

const scenes = {
  u091: ["谢幕合影贴在松绿色相册里", album],
  u092: ["夜色里，澪看着手机上没有说完的消息", chat],
  u093: ["咲带着第一台相机，站在旧照片里的红桥旁", keepsake],
  u094: ["阳光穿过窗格，老师身边贴着观察光线的便签", advice],
  u095: ["红桥照片下，两条短评一前一后", comments],
  u096: ["澪和咲在红色收音机旁听一条语音", voices],
  u097: ["手机上还没有新回复，澪身旁浮起问号", noReply],
  u098: ["合影收进封好口的照片袋", promise],
  u099: ["老师在黑板上写下给大家的提醒", chalk],
  u100: ["短剧约好九点，搭档九点半才到", () => rehearsal(false)],
  u101: ["电车停在站台，手机接通老师的电话", platform],
  u102: ["收音机旁展开了一封青叶町电台的邀请函", invitation],
  u103: ["咲和话筒中间夹着说明用途与询问本人的清单", agreement],
  u104: ["手指还在播放键旁，澪打来电话", pause],
  u105: ["夜色里时钟指向二十点五十分，信封仍然封着", deadline],
  u106: ["早上两封，中午四封，现在八封，来信堆得越来越高", inbox],
  u107: ["两张留言卡，一位听众想再听，一位觉得难为情", twoSides],
  u108: ["三张采访卡分别画着笑脸、相机和举起的手", interviews],
  u109: ["约好九点，这次八点半已经见面", () => rehearsal(true)],
  u110: ["咲看见老师在聚光灯下起舞", witness],
  u111: ["留言簿贴着红桥的照片，短评还空着第二行", journal],
  u112: ["开播灯亮起，澪和咲坐在话筒两侧", onAir],
};

export function radioArt(id, visits) {
  const [description, draw] = scenes[id];
  return el("div", { class: "aoba-front exhibit-art radio-art", role: "img",
    "aria-label": description + (id === "u091" ? (visits.u091 === "smile" ? "，旁边叠着椅子" : "，旁边画着太阳") : ""),
    html: `<svg viewBox="0 0 480 180" aria-hidden="true" stroke-linecap="round" stroke-linejoin="round" lang="ja">${draw(visits)}</svg>` });
}

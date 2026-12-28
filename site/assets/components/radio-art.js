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

const scenes = {
  u091: ["谢幕合影贴在松绿色相册里", album],
  u092: ["夜色里，澪看着手机上没有说完的消息", chat],
  u093: ["咲带着第一台相机，站在旧照片里的红桥旁", keepsake],
  u094: ["阳光穿过窗格，老师身边贴着观察光线的便签", advice],
  u095: ["红桥照片下，两条短评一前一后", comments],
  u096: ["澪和咲在红色收音机旁听一条语音", voices],
};

export function radioArt(id, visits) {
  const [description, draw] = scenes[id];
  return el("div", { class: "aoba-front exhibit-art radio-art", role: "img",
    "aria-label": description + (id === "u091" ? (visits.u091 === "smile" ? "，旁边叠着椅子" : "，旁边画着太阳") : ""),
    html: `<svg viewBox="0 0 480 180" aria-hidden="true" stroke-linecap="round" stroke-linejoin="round" lang="ja">${draw(visits)}</svg>` });
}

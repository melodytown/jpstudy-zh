// 青叶町和北海道的 480 × 180 横幅共用的图形与配色。
export const at = (x, y, scale, drawing, angle = 0) =>
  `<g transform="translate(${x} ${y}) rotate(${angle}) scale(${scale})">${drawing}</g>`;
export const repeat = (n, draw) => Array.from({ length: n }, (_, i) => draw(i)).join("");
export const rect = (x, y, w, h, color, r = 0) =>
  `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="${color}"/>`;
export const disk = (x, y, r, color) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${color}"/>`;
export const label = (x, y, size, color, text) =>
  `<text x="${x}" y="${y}" fill="${color}" text-anchor="middle" font-size="${size}" font-weight="bold">${text}</text>`;
export const ink = "#253f52", cream = "#fff4d7", gold = "#ffc460", tomato = "#d8533d", teal = "#20756d";
export const cloud = `<path d="M0 0q4-18 27-16Q46-54 75-22Q102-27 113 0" fill="currentColor"/>`;
export const peaks = `<path d="M0 98L70 49l62 30 92-61 91 61 62-30 103 39v61H0Z" fill="#62889a"/>
  <path d="M171 53l53-35 54 36-35-11-10 6-13-11-14 9-9-4Z" fill="#fff4de"/>
  <path d="M0 73Q80 110 146 86T283 93Q340 57 480 74V154H0Z" fill="#528778"/>`;
export const waves = (n, width, height) => repeat(n, i =>
  `<path d="M${i*83%width} ${i*13%height}h${6+i%4*5}" stroke="#fff5c0" opacity=".7" stroke-width="2"/>`);
export const birds = `<path d="M0 0q8-2 12 5 3-7 13-6M32-11q6-2 9 4 4-5 10-4" fill="none" stroke="#3e6170" stroke-width="2.6"/>`;
export const table = `${rect(0,0,480,180,"#cb8356")}
  ${repeat(6,i=>`<path d="M0 ${i*37}h480" stroke="#a95942" stroke-width="3"/>
    <path d="M0 ${i*37+3}h480" stroke="#f1aa6e" stroke-width="3"/>`)}`;
export const bell = `<ellipse cy="1" rx="38" ry="7" fill="#874739"/>
  ${rect(-34,-7,68,10,ink,5)}
  <path d="M-28-8q0-28 28-28t28 28Z" fill="#cb722d"/><path d="M-28-8q0-28 28-28 14 2 17 28" fill="${gold}"/>
  <path d="M-19-18q2-7 9-9" fill="none" stroke="#fff2b4" stroke-width="5"/>
  ${rect(-3,-40,6,8,ink)}${rect(-10,-44,20,6,gold,3)}${rect(-31,-12,62,5,"#ffdd7e",2)}`;
export const suitcase = `<path d="M-13-60v-26h26v26" stroke="${ink}" stroke-width="5" fill="none"/>
  ${rect(-24,-9,9,14,ink,4)}${rect(15,-9,9,14,ink,4)}
  ${rect(-32,-65,64,65,"#af4936",9)}${rect(-32,-65,55,60,"#ef7945",9)}
  ${rect(-20,-65,6,64,ink)}${rect(7,-65,6,64,ink)}
  ${rect(-21,-38,8,7,gold)}${rect(6,-38,8,7,gold)}
  ${at(16,-56,1,rect(-7,0,14,22,cream,3)+disk(0,5,2,ink),-18)}`;


export const bus = `<ellipse cx="123" cy="0" rx="131" ry="7" fill="#394552" opacity=".5"/>
  ${rect(34,-86,105,10,"#a3b5bd",5)}${rect(0,-80,242,69,cream,10)}
  ${rect(0,-38,242,19,"#e1663d")}${rect(0,-32,242,4,gold)}
  ${repeat(5,i=>`${rect(7+30*i,-70,26,29,ink,3)}<path d="M${17+30*i}-70h10l-12 29h-8Z" fill="#477788"/>`)}
  ${rect(158,-71,31,58,ink,3)}${rect(162,-67,9,41,"#78a7af")}${rect(175,-67,9,41,"#78a7af")}
  ${rect(194,-77,48,42,ink,6)}${rect(203,-72,30,6,gold,2)}
  <path d="M198-61h40v22h-40Z" fill="#70b5bd"/><path d="M211-61h14l-13 22h-14Z" fill="#b8d9ce"/>
  ${rect(198,-31,12,7,cream,2)}${rect(227,-31,12,7,cream,2)}
  ${rect(211,-23,13,7,teal)}${[45,199].map(x=>disk(x,-12,15,ink)+disk(x,-12,7,"#a2b3b6")).join("")}`;

export const tape = `${rect(-26,-8,52,16,"#f4be52",1)}
  ${repeat(5,i=>`<path d="M${-25+i*10} 8l9-16" stroke="#ffdd8f" stroke-width="4"/>`)}`;
export const sprig = `<path d="M0 0q28-31 12-93" fill="none" stroke="#274e46" stroke-width="4"/>
  ${repeat(4,i=>at(11+i*2,-13-i*19,.92-i*.085,`<path d="M0 0q-38-3-32-32Q0-31 0 0" fill="${teal}"/>
    <path d="M0 0q9-31 36-24Q33-1 0 0" fill="#479963"/>`,i*4))}`;

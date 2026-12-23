// 所有图形只使用固定图元。场景与服装由手账选项决定。
const frame = (label, scene) => `<svg viewBox="0 0 360 142" role="img" aria-label="${label}">${scene}</svg>`;
const sky = `<rect width="360" height="142" fill="#a8dcd8"/>
  <circle cx="261" cy="38" r="22" fill="#ffe59a"/>
  <path d="M18 33q8-15 25-10q10-23 32-6q12-3 21 8q17-1 19 8Zm133 14q7-8 19-9q12-21 31-2q13 0 17 11Z" fill="#fff6de"/>`;

const shore = `<path d="M0 75L36 45L88 66L128 53L167 74L240 78L333 54L360 61V89H0" fill="#609693"/>
  <path d="M0 76H360V142H0Z" fill="#268993"/>
  <path d="M0 88q70-9 148 5t212-8v57H0" fill="#4bb7b7"/>
  <path d="M0 108q33 1 72 8t129 5q61-8 91-11t68 5v27H0" fill="#f6d394"/>
  <path d="M0 105q33 1 72 8t129 5q61-8 91-11t68 5M44 90h41m-15 4h21m75 8h51m-52-18h7m51 6h42" fill="none" stroke="#f8f6da" stroke-width="3"/>
  <path d="M279 83l21-18h33l27 15v10Z" fill="#345957"/>
  <path d="M303 66l4-37h13l5 37Z" fill="#ffefd3"/><path d="M305 43h17l1 10h-19zm-1-17h19v7h-19zm-4 0l14-11l13 11Z" fill="#c55435"/>
  <path d="M112 83h30l-6 7h-18Z" fill="#ae4228"/><path d="M128 54v26h-16Z" fill="#fff4cd"/>
  <path d="M75 45q7-4 13 4q4-8 13-6m62-20q7-5 11 3q6-6 13-4m-45 14q6-3 11 3q5-6 12-4" fill="none" stroke="#35545b" stroke-width="2"/>`;

const hills = `<path d="M0 73L72 26L115 65L160 38L200 76L250 54L312 24L360 68V142H0" fill="#638991"/>
  <path d="M44 46l28-20l25 23l-21-8l-9 8l-6-6zm240-8l28-14l22 20l-24-8l-10 6l-7-5z" fill="#fff5df"/>
  <path d="M0 86q52-46 151 3q141-45 209-12v65H0" fill="#537b5b"/>
  <path d="M0 109q85-32 171-6t189-11v50H0Z" fill="#9bb466"/>
  <path d="M192 87q-32 9 1 21q39 16-18 34h47q29-21-13-38q-33-10-17-17" fill="#e7bb78"/>
  <path d="M24 105l17-49l17 49zm21 3l20-69l20 69zm240 12l20-62l20 62zm27-4l16-42l16 42z" fill="#275950"/>
  <path d="M113 79h40v17h-40Z" fill="#ffe0ab"/><path d="M107 81l13-16h27l12 16Z" fill="#b7532d"/><path d="M130 84h9v12h-9z" fill="#643c2c"/>`;

const rain = `<path d="M0 0h360v142H0" fill="#95b7c1"/>
  <path d="M0 78Q67 0 150 60Q219 18 292 47L360 22V119H0" fill="#4e777c"/>
  <path d="M0 90h360v29H0" fill="#356467"/>
  <path d="M0 0h360v142H0Z M33 13v94h294V13Z" fill="#785039" fill-rule="evenodd"/>
  <path d="M122 0v114M253 0v114M0 66h360" stroke="#754934" stroke-width="7"/>
  <path d="M57 18l-9 20m27 9l-8 20m32 6l-8 24m65-80l-8 23m45 10l-11 32m49-59l-9 26m68 17l-10 27m24-62l-9 24m-89 19l-8 21m-27-53l-6 17" stroke="#e0f8ee" stroke-width="2" opacity=".8"/>
  <path d="M0 121h360v21H0" fill="#c1844e"/><ellipse cx="77" cy="126" rx="34" ry="6" fill="#e4bd7d"/>
  <path d="M59 101h37q0 24-9 24H68q-9 0-9-24M96 105q20-4 7 11h-9" fill="#fcf2d6"/>
  <path d="M70 95q-11-8-1-18m14 17q-6-10 0-14" stroke="#fff4d7" stroke-width="3" fill="none"/>`;

export function view(scene, shirt = undefined) {
  const image = scene === "hill" ? hills : scene === "rain" ? rain : shore;
  const label = scene === "hill" ? "山间小路" : scene === "rain" ? "画廊的雨窗" : "灯塔与海岸步道";
  const color = shirt === "red" ? "#b74e32" : shirt === "white" ? "#fffaf0" : "#284b71";
  const person = `<path d="M228 85q-18 4-24 36l12 4l6-15v32h55v-32l8 15l11-4q-11-33-24-36Z" fill="${color}" stroke="#513f36" stroke-width="1.5"/>
    <circle cx="250" cy="67" r="20" fill="#473734"/><path d="M229 68q-2-33 20-32q22-1 23 32" fill="#e9b965"/>
    <path d="M230 59h41v8h-41Z" fill="#a15735"/><ellipse cx="250" cy="68" rx="37" ry="6" fill="#ffdb90"/>
    <path d="M226 89l41 53" stroke="#674638" stroke-width="6"/>`;
  return frame(label + (shirt === undefined ? "" : " · 旅行合影"), sky + image + (shirt === undefined ? "" : person));
}

export const entrance = frame("海岸画展，两层展厅", `
  <path d="M0 0H360V142H0Z" fill="#edc888"/>
  <path d="M0 124H360V142H0Z" fill="#92654c"/>
  <path d="M0 0H360V12H0Z" fill="#6f4736"/>
  <path d="M83 11l-52 112h135L104 11zm181 0l-64 112h135L283 11Z" fill="#ffdb94"/>
  <path d="M74 9h41v10H74zm181 0h40v10h-40z" fill="#334f50"/>
  <path d="M12 38h157v70H12zm179 0h157v70H191Z" fill="#745140"/>
  <g transform="translate(17 44) scale(.405)">${sky}${shore}</g>
  <g transform="translate(196 44) scale(.405)">${sky}${hills}</g>
  <path d="M83 113h17v7H83zm176 0h17v7h-17Z" fill="#fff4d0"/>`);

export function gallery(hill) {
  return frame("木框里的" + (hill ? "山景画" : "海景画"), `
    <rect width="360" height="142" fill="#d8c49e"/>
    <path d="M121 24L180 5L240 24" stroke="#704934" stroke-width="2" fill="none"/>
    <rect x="45" y="16" width="270" height="114" fill="#79422c"/>
    <rect x="51" y="22" width="258" height="102" fill="#ffeed1"/>
    <g transform="translate(61 26) scale(.66)">${sky}${hill ? hills : shore}</g>
    <path d="M320 106h32v15h-32Z" fill="#fff5df"/><path d="M324 111h24m-24 5h16" stroke="#ac8d71" stroke-width="2"/>`);
}

export function checkout(found) {
  return frame(found ? "床下找到了随身包" : "左边是桌子，右边是床，下面都需要检查", `
    <path fill="#ffe5b3" d="M0 0h360v142H0Z"/><path d="M0 97h360v45H0Z" fill="#b57b53"/>
    <path d="M30 7h100v63H30Z" fill="#8fc5c6"/><path d="M28 8h104v60H28Zm52 0v61M29 40h102" stroke="#8c6040" stroke-width="5" fill="none"/>
    <ellipse cx="81" cy="114" rx="70" ry="10" fill="#8a5b40"/>
    <path d="M17 72h128v12H17Zm8 12h10v34H25zm102 0h10v34h-10zM208 45h136v73H208Z" fill="#654032"/>
    <path d="M177 90h164v27H177Z" fill="#493433"/><path d="M167 83h185v13H167zm0 11h10v28h-10zm171 0h11v28h-11Z" fill="#754535"/>
    <rect x="176" y="56" width="172" height="32" rx="9" fill="#fff4d6"/>
    <rect x="183" y="42" width="67" height="18" rx="7" fill="#fffdf3"/>
    <path d="M216 61h131v29H203Z" fill="#388489"/><path d="M218 65h127" stroke="#88c7b5" stroke-width="5"/>
    <path d="M49 54h21l-4 18H54Z" fill="#fdf0ca"/>
    ${found ? `<path d="M245 105q10-22 20 0" stroke="#efbe67" stroke-width="4" fill="none"/>
    <rect x="229" y="103" width="52" height="25" rx="6" fill="#d27a33" stroke="#603521" stroke-width="2"/>
    <path d="M245 114h20" stroke="#ffdd8c" stroke-width="4"/>` : ""}`);
}

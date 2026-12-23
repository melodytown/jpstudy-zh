import { coastStops } from "./coast.js";

// 第三天的固定剧情。站名与票价只用于模拟，手账只保存已确认的选择。
export const stops = {
  u032: { time: "10:20", title: "到达大厅", jp: "空港", choices: {
    walk: { label: "步行到机场站", line: "{空港|くうこう}に{着|つ}きました。バスに{乗|の}りませんでした。" },
    bus: { label: "搭乘接驳车", line: "{空港|くうこう}に{着|つ}きました。バスに{乗|の}りました。" },
  } },
  u033: { time: "10:40", title: "澪的来电", jp: "駅前", choices: {
    station: { label: "车站前的钟下", line: "{駅|えき}の{前|まえ}で{一人|ひとり}で{待|ま}っています。" },
    shop: { label: "小店门口", line: "{店|みせ}の{前|まえ}で{一人|ひとり}で{待|ま}っています。" },
  } },
  u034: { time: "11:05", title: "换乘去青叶", jp: "乗り換え", choices: {
    west: { label: "中央换乘 · 青叶西口", line: "{電車|でんしゃ}を{降|お}りてから、{西|にし}の{出口|でぐち}から{歩|ある}きます。" },
  } },
  u035: { time: "15:10", title: "旅馆入住", jp: "ホテル", choices: {
    rest: { label: "放好行李，先睡一会儿", line: "{荷物|にもつ}を{置|お}いた{後|あと}で、ちょっと{寝|ね}たいです。" },
    dinner: { label: "放好行李，出门吃饭", line: "{荷物|にもつ}を{置|お}いた{後|あと}で、{食事|しょくじ}に{行|い}きます。" },
  } },
};

export const fare = 420;
export const boarding = ["{電車|でんしゃ}に", "{乗|の}る", "{前|まえ}に、", "{切符|きっぷ}を", "{買|か}います。"];

const journeyStops = { ...stops, ...coastStops };
export function validJourney(entries) {
  return !!entries && typeof entries === "object" && !Array.isArray(entries)
    && Object.entries(entries).every(([id, choice]) => Object.hasOwn(journeyStops, id)
      && typeof choice === "string" && Object.hasOwn(journeyStops[id].choices, choice));
}

export function nextMorning(choice) {
  if (choice === "rest") return "昨晚睡得好吗？今天去海边走走吧。";
  if (choice === "dinner") return "昨晚那家店好吃吗？今天沿着海岸走，找找当地的味道吧。";
  return "";
}

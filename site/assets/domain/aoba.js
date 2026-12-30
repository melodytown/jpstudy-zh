import { exhibit } from "./exhibit.js";
import { tea, finalePlan } from "./tea.js";
import { radio } from "./radio.js";
import { detour } from "./detour.js";
import { north } from "./north.js";

// 青叶町只保存场景、片头选材与房间布置的选项，课文、地图和纪念品都由固定数据还原。
export const summer = {
  u048: { place: "河堤", jp: "川のそば", goal: "赶在雨前回去", choices: {
    hall: ["河堤速写", "{雨|あめ}が{降|ふ}らないあいだに{会議室|かいぎしつ}に{戻|もど}りましょう。", "趁还没下雨，回会议室吧。"],
    home: ["取伞便签", "{雨|あめ}が{降|ふ}らないあいだに{家|いえ}に{戻|もど}りましょう。", "趁还没下雨，回家吧。"],
  } },
  u049: { place: "会议室", jp: "会議室", goal: "寻找茶会伙伴", choices: {
    light: ["门边的灯", "{電気|でんき}がついています。{中|なか}に{人|ひと}がいるみたいです。", "灯亮着，里面好像有人。"],
    shoes: ["门口的鞋", "{靴|くつ}があります。{中|なか}に{人|ひと}がいるみたいです。", "门口有鞋，里面好像有人。"],
  } },
  u050: { place: "试饮台", jp: "飲み物", goal: "调一杯夏饮", choices: {
    tea: ["冰红茶配方", "{紅茶|こうちゃ}の{作|つく}り{方|かた}を{教|おし}えてください。", "请教我怎么泡红茶。"],
    coffee: ["冰咖啡配方", "コーヒーの{作|つく}り{方|かた}を{教|おし}えてください。", "请教我怎么做咖啡。"],
  } },
  u051: { place: "电话亭", jp: "電話", goal: "约好再打电话", choices: {
    evening: ["傍晚回电", "{夕方|ゆうがた}もう{一度|いちど}{電話|でんわ}することにします。", "我决定傍晚再打一次。"],
    tomorrow: ["明早回电", "{明日|あした}の{朝|あさ}もう{一度|いちど}{電話|でんわ}することにします。", "我决定明早再打一次。"],
  } },
  u052: { place: "学校礼堂", jp: "今夜の会", goal: "接下茶会分工", choices: {
    photo: ["摄影证", "{私|わたし}が{写真|しゃしん}を{撮|と}ることになりました。", "大家定好由我拍照。"],
    piano: ["演奏证", "{私|わたし}がピアノを{弾|ひ}くことになりました。", "大家定好由我弹钢琴。"],
  } },
  u053: { place: "青叶桥", jp: "夏の夜", goal: "邀请朋友同行", choices: {
    portrait: ["桥上的合影", "{橋|はし}の{上|うえ}でみんなで{写真|しゃしん}を{撮|と}ろうよ。", "我们一起在桥上合个影吧。"],
    duet: ["两人的琴凳", "いっしょにピアノを{弾|ひ}こうよ。", "我们一起弹钢琴吧。"],
  } },
};

export const summerIds = Object.keys(summer);

export const outing = {
  u054: { place: "公园门口", jp: "公園の門", goal: "和澪约好路线", choices: {
    bus: ["公交车票", "バスで{行|い}こうと{思|おも}います。", "我打算坐公交车去。"],
    train: ["电车票", "{電車|でんしゃ}で{行|い}こうと{思|おも}います。", "我打算坐电车去。"],
  } },
  u055: { place: "河边小路", jp: "川のそば", goal: "分清两句提醒", choices: {
    tree: ["树下的休息点", "{木|き}の{下|した}で{休|やす}みましょう。", "我们在树下休息吧。"],
    park: ["公园的休息点", "{公園|こうえん}で{休|やす}みましょう。", "我们去公园休息吧。"],
  } },
  u056: { place: "雨中观景窗", jp: "雨の日", goal: "隔窗拍一张照", choices: {
    bridge: ["雨中的红桥", "{雨|あめ}が{降|ふ}っても、{橋|はし}の{写真|しゃしん}を{撮|と}ります。", "即使下雨，我也要拍桥。"],
    mountain: ["云里的远山", "{雨|あめ}が{降|ふ}っても、{山|やま}の{写真|しゃしん}を{撮|と}ります。", "即使下雨，我也要拍山。"],
  } },
  u057: { place: "湖畔小店", jp: "湖の店", goal: "写一张明信片", choices: {
    mio: ["寄给澪的明信片", "{道|みち}を{教|おし}えてくれて、ありがとう。またいっしょに{行|い}こうね。", "谢谢你给我指路。下次再一起去吧。"],
    saki: ["寄给咲的明信片", "{飲|の}み{物|もの}を{作|つく}ってくれて、ありがとう。またいっしょに{行|い}こうね。", "谢谢你准备的饮料。下次再一起去吧。"],
  } },
};
export const outingIds = Object.keys(outing);

const street = {
  u042: { place: "礼物店", jp: "贈り物", goal: "给弟弟选礼物", choices: {
    watch: ["手表礼签", "{弟|おとうと}に{時計|とけい}をあげます。", "我要送弟弟一块手表。"],
    book: ["书本礼签", "{弟|おとうと}に{本|ほん}をあげます。", "我要送弟弟一本书。"],
  } },
  u043: { place: "我的公寓", jp: "引っ越し", goal: "搬进新家", choices: {
    father: ["爸爸帮忙搬家", "{父|ちち}に{車|くるま}を{出|だ}してもらいました。", "我请爸爸开了车。"],
    friend: ["朋友帮忙搬家", "{友達|ともだち}に{車|くるま}を{出|だ}してもらいました。", "我请朋友开了车。"],
  } },
  u044: { place: "面包店", jp: "麦の香", goal: "带伞出门", choices: {
    bread: ["带回面包", "パンを{買|か}ってきます。", "我会买面包回来。"],
    cake: ["带回蛋糕", "ケーキを{買|か}ってきます。", "我会买蛋糕回来。"],
  } },
  u045: { place: "旅行社", jp: "旅の準備", goal: "预订与补救", choices: {
    hotel: ["车站旁的酒店", "{駅|えき}の{近|ちか}くのホテルを{取|と}っておきました。", "我提前订好了车站附近的酒店。"],
    ticket: ["提前买好车票", "{切符|きっぷ}を{買|か}っておきました。", "我提前买好了票。"],
  } },
  u046: { place: "语言学校", jp: "私の町", goal: "修改作文", choices: {
    teacher: ["老师的批注", "{先生|せんせい}が{作文|さくぶん}を{読|よ}んでくださいました。", "老师帮我读了作文。"],
    student: ["修改后的作文", "{先生|せんせい}に{作文|さくぶん}を{読|よ}んでいただきました。", "我请老师读了作文。"],
  } },
  u047: { place: "青叶站", jp: "青葉駅", goal: "带澪回家", choices: {
    bakery: ["面包店路线", "パン{屋|や}の{前|まえ}を{通|とお}って、{家|いえ}に{帰|かえ}ります。", "经过面包店回家。"],
    school: ["学校路线", "{学校|がっこう}の{前|まえ}を{通|とお}って、{家|いえ}に{帰|かえ}ります。", "经过学校回家。"],
  } },
};

export const streetIds = Object.keys(street);
export const town = { ...street, ...summer, ...outing, ...north, ...detour, ...exhibit, ...radio, ...tea };

export const blocks = [["u042", "u043", "u046"], ["u045", "u044", "u047"]];
export const walks = { bakery: ["u047", "u044", "u043"], school: ["u047", "u046", "u043"] };
export const furnishings = {
  desk: { left: "书桌靠左", right: "书桌靠右" },
  curtains: { pine: "松绿", ochre: "杏黄", coral: "赤陶" },
  rug: { indigo: "靛蓝", clay: "砖红", bare: "木地板" },
};
export const defaults = { desk: "left", curtains: "pine", rug: "indigo" };
const object = value => value && typeof value === "object" && !Array.isArray(value);

export function validTown(state) {
  if (!object(state) || !object(state.visits) || !object(state.room)) return false;
  if (state.finale !== undefined || state.visits.u135 !== undefined) {
    const f = state.finale;
    if (!state.visits.u135 || !object(f) || Object.keys(f).length !== 3
      || !["warm", "loud", "both"].includes(f.listener) || !["door", "welcome", "sample"].includes(f.clip)
      || !["rain", "voice"].includes(f.detail)) return false;
  }
  if (state.episode !== undefined) {
    const e = state.episode;
    if (!state.visits.u112 || !object(e) || Object.keys(e).length !== 2 || !["laugh", "friend", "signal"].includes(e.topic)
      || !["wait", "own"].includes(e.source)) return false;
  }
  return Object.entries(state.visits).every(([id, key]) =>
    Object.hasOwn(town, id) && typeof key === "string" && Object.hasOwn(town[id].choices, key))
    && Object.entries(state.room).every(([name, key]) =>
      Object.hasOwn(furnishings, name) && typeof key === "string" && Object.hasOwn(furnishings[name], key));
}

export function episodePlan(visits) {
  return { topic: visits.u108 || visits.u096 || "laugh", source: visits.u105 || "own" };
}

export function changeTown(previous, visit, room) {
  const visits = visit ? { ...previous.visits, [visit.id]: visit.choice } : previous.visits;
  const next = { ...previous, visits, room: { ...previous.room, ...room } };
  // 只在重新录制片头时更新选材，重练采访或布置房间都保留上次播出的版本。
  if (visit?.id === "u112") next.episode = episodePlan(visits);
  if (visit?.id === "u135") next.finale = finalePlan(visits);
  if (!validTown(next)) throw Error("无效的青叶町记录");
  return next;
}

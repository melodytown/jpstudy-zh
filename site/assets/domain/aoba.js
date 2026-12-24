// 青叶町只保存场景选项与房间布置，课文、地图和纪念品都由固定数据还原。
export const town = {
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
  return Object.entries(state.visits).every(([id, key]) =>
    Object.hasOwn(town, id) && typeof key === "string" && Object.hasOwn(town[id].choices, key))
    && Object.entries(state.room).every(([name, key]) =>
      Object.hasOwn(furnishings, name) && typeof key === "string" && Object.hasOwn(furnishings[name], key));
}

export function changeTown(previous, visit, room) {
  const visits = visit ? { ...previous.visits, [visit.id]: visit.choice } : previous.visits;
  const next = { visits, room: { ...previous.room, ...room } };
  if (!validTown(next)) throw Error("无效的青叶町记录");
  return next;
}

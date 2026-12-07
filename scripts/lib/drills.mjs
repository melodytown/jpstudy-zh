// drills.mjs —— 练习题共用逻辑：听力四选一的干扰项生成
// 生成标准：
// 1) 最小对立体：与正确句同句式、字数尽量接近——单槽位替换，换入后必须语法通、措辞自然。
//    只在受控同类词表内换词，表外词一律不换（「父母→亲密」「大学生→上下学」式瞎换的根源）。
//    替换不得切进词内部（「欧美国家」里的「美国」、「暴风雨天气」里的「雨天」都是词内语素）。
// 2) 关系混淆：主体转移、核心信息不动——她是一个女教师 → 她的母亲是一个女教师。
// 3) 性别替换：性别信息整句一致翻面、职业等核心词不动，代词跟着翻——她是一个女教师 → 他是一个男教师。
// 补位：否定翻转（是→不是 / 有→没有；疑问句不否定），句式不变、字数 +1。
// 同义词严禁同组（互为选项 = 两个正确答案，比简单题更糟）。全程确定性：纯函数，同输入同输出。
// 繁体句在简体折叠文本上匹配，替换串再折回繁体（繁简字表见 ZH_S/ZH_T）。

const charLen = (s) => [...s].length;
const chars = (s) => [...String(s ?? "")];

/** 同义 key：去标点/空白，防止「她是日本人。」vs「她是日本人！」 互为选项（歧义题） */
export const meaningKey = (zh) => chars(zh).filter((c) => /[\p{L}\p{N}]/u.test(c)).join("");

// ---------- 繁简字表（等长对齐；覆盖词表用字 + 高频繁体字） ----------
const ZH_S = "们个国来时这还说读开问题号几岁钱体过应让请听见买卖写谁认为觉学师车铁书点东语无么样现从爱对会后发当头气电电话长门间关产实万与专吗将总边远报错战给练习题数尽须单换亲转动补没变义严组两简输妈爷儿妇区里处场误伤属称谓邻医护机员记厨务周韩广汉饮红绿乐饭条饺飞轮阴颜蓝黄笔杂志课画纸铅钢证锁灯盖归优计连终紧词别职业着观";
const ZH_T = "們個國來時這還說讀開問題號幾歲錢體過應讓請聽見買賣寫誰認為覺學師車鐵書點東語無麼樣現從愛對會後發當頭氣電電話長門間關產實萬與專嗎將總邊遠報錯戰給練習題數盡須單換親轉動補沒變義嚴組兩簡輸媽爺兒婦區裡處場誤傷屬稱謂鄰醫護機員記廚務週韓廣漢飲紅綠樂飯條餃飛輪陰顏藍黃筆雜誌課畫紙鉛鋼證鎖燈蓋歸優計連終緊詞別職業著觀";
const s2t = new Map(), t2s = new Map();
{
  const S = chars(ZH_S), T = chars(ZH_T);
  for (let i = 0; i < S.length; i++) { s2t.set(S[i], T[i]); t2s.set(T[i], S[i]); }
  t2s.set("麵", "面"); t2s.set("裏", "里"); t2s.set("姊", "姐");
  // 只折不回：繁体变体能命中词表，但替换串不反向折出异体字（「前麵」「姊姊」）
}
const fold = (s) => chars(s).map((c) => t2s.get(c) ?? c).join("");
const unfold = (s) => chars(s).map((c) => s2t.get(c) ?? c).join("");

// ---------- 性别替换对（每对同字数；整句一致翻面，代词跟着翻） ----------
const GENDER_PAIRS = [
  ["女孩子", "男孩子"],
  ["她们", "他们"], ["母亲", "父亲"], ["妈妈", "爸爸"], ["姐姐", "哥哥"], ["妹妹", "弟弟"],
  ["爷爷", "奶奶"], ["姥姥", "姥爷"], ["儿子", "女儿"], ["妻子", "丈夫"], ["老公", "老婆"],
  ["祖母", "祖父"], ["外婆", "外公"],
  ["女人", "男人"], ["女性", "男性"], ["女生", "男生"], ["女孩", "男孩"],
  ["女士", "男士"], ["女子", "男子"], ["皇后", "皇帝"],
  ["她", "他"], ["女", "男"], // 单字兜底：女教师→男教师（长词对先匹配）
];
// 单字翻面禁区：这些词里的「女/男」「他」是词内语素，不是性别信息
const NO_FLIP = ["其他", "其它", "男女", "女男", "处女", "儿女", "子女", "男儿", "女王", "公主", "妇女"];

// ---------- 同类词槽位替换表（同语义场、字数尽量一致；≥2 字，防替换误伤词内语素） ----------
const SLOTS = [
  // 亲属称谓（关系混淆：换人不换核心信息；同义词不同组/不互换，见 SYN）
  ["哥哥", "姐姐", "妹妹", "弟弟", "父亲", "母亲", "儿子", "女儿"],
  ["妈妈", "爸爸", "爷爷", "奶奶", "姥姥", "姥爷", "舅舅", "姑姑"],
  ["祖父", "祖母", "外公", "外婆", "孙子", "孙女", "丈夫", "妻子"],
  ["父母", "亲戚", "家人", "朋友", "同学", "邻居", "同事", "室友"],
  // 人称/人物
  ["我们", "你们", "他们", "她们", "大家", "别人", "自己"],
  ["男人", "女人", "男孩", "女孩", "年轻人", "老年人", "婴儿", "小孩"],
  // 身份/职业
  ["医生", "老师", "护士", "司机", "厨师", "警察", "记者", "演员"],
  ["教师", "教授", "讲师", "学生", "学者", "作家", "画家", "飞行员"],
  ["工人", "农民", "商人", "士兵", "律师", "法官", "会计", "秘书"],
  ["职员", "议员", "播音员", "救生员", "服务员", "售票员", "运动员", "技术员"],
  ["大学生", "高中生", "中学生", "小学生"],
  // 时间
  ["今天", "明天", "昨天", "后天", "前天"],
  ["今年", "明年", "去年", "前年", "后年"],
  ["早上", "上午", "中午", "下午", "晚上", "凌晨"],
  ["清晨", "黄昏", "午夜", "正午", "午后"],
  ["星期一", "星期二", "星期三", "星期四", "星期五", "星期六", "星期天"],
  ["一月", "二月", "三月", "四月", "五月", "六月", "七月", "八月", "九月", "十月", "十一月", "十二月"],
  ["上旬", "中旬", "下旬"],
  ["月初", "月中", "月底"],
  ["春天", "夏天", "秋天", "冬天"],
  ["几点", "几天", "几年", "几岁", "几次", "几人", "几月", "几号", "几周"],
  ["前年", "后年", "年初", "年底"],
  ["星期", "月份", "年份", "季度"],
  ["节日", "生日", "新年", "假期", "周末", "婚礼", "葬礼", "典礼"],
  ["暑假", "寒假", "春假", "年假", "病假", "事假", "婚假", "长假"],
  // 国家/城市
  ["日本", "中国", "美国", "法国", "英国", "德国", "韩国", "泰国", "印度"],
  ["加拿大", "俄罗斯", "西班牙", "葡萄牙", "墨西哥", "新加坡", "澳大利亚", "新西兰"],
  ["东京", "大阪", "京都", "横滨"],
  ["北京", "上海", "广州", "南京", "香港"],
  ["纽约", "伦敦", "巴黎", "柏林", "罗马", "悉尼", "莫斯科", "波士顿"],
  // 语言
  ["外语", "英语", "日语", "法语", "德语", "韩语", "俄语", "汉语"],
  // 天气/自然
  ["晴天", "雨天", "雪天", "阴天"],
  ["大雨", "小雨", "大雪", "小雪", "雷雨", "大雾", "台风", "冰雹"],
  ["天气", "气候", "湿度", "温度"],
  ["炎热", "寒冷", "凉快", "暖和", "潮湿", "干燥", "多风", "阴冷"],
  // 颜色
  ["红色", "蓝色", "绿色", "黄色", "黑色", "白色", "粉色", "紫色"],
  ["灰色", "褐色", "橙色", "金色", "银色", "彩色", "浅色", "深色"],
  // 方位/位置/转向
  ["左边", "右边", "前面", "后面", "里面", "外面", "上面", "下面"],
  ["方向", "道路", "街道", "路线"],
  ["以上", "以下", "左右", "中间", "对面", "旁边", "附近", "远处"],
  ["向右转", "向左转", "向前走", "向后转", "向上看", "向下看"],
  // 书籍/文具
  ["笔记本", "杂志", "课本", "词典", "小说", "漫画", "报纸"],
  ["铅笔", "钢笔", "橡皮", "尺子", "书包", "铅笔盒"],
  ["圆珠笔", "练习本", "作业本", "记事本", "日记本", "字帖"],
  ["散文", "日记", "作文"],
  // 家电/家具/房间
  ["电话", "电视", "电脑", "冰箱", "空调", "音响", "烤箱", "熨斗"],
  ["洗衣机", "电风扇", "微波炉", "电饭锅", "照相机", "吸尘器"],
  ["热水器", "吹风机", "收音机", "加湿器", "录音机", "洗碗机"],
  ["窗户", "桌子", "椅子", "床铺", "衣柜", "沙发", "房门", "地毯"],
  ["房间", "教室", "厨房", "卧室", "浴室", "厕所", "办公室", "书房"],
  ["房顶", "墙壁", "地板", "天花板", "阳台", "楼梯", "走廊", "车库"],
  // 衣物/饰品/日用
  ["衣服", "衬衫", "裤子", "袜子", "帽子", "手套", "围巾", "鞋子"],
  ["和服", "浴衣", "西装", "制服", "大衣", "毛衣", "裙子", "雨衣"],
  ["眼镜", "手表", "戒指", "项链", "耳环", "手镯", "腰带", "领带"],
  ["钥匙", "钱包", "雨伞", "牙刷", "毛巾", "肥皂", "牙膏", "剪刀"],
  ["塑料袋", "纸板箱", "环保袋", "垃圾袋", "购物袋", "保温瓶", "手提袋", "包装盒"],
  ["纸巾", "水桶", "扫帚", "拖把", "抹布", "牙签", "棉签", "衣架"],
  ["菜刀", "盘子", "杯子", "汤匙", "托盘", "罐头", "茶壶", "饭盒"],
  // 饮食
  ["牛奶", "咖啡", "果汁", "啤酒", "红茶", "绿茶", "奶茶", "可乐"],
  ["汽水", "酸奶", "豆浆", "米酒", "白酒", "黄酒"],
  ["早餐", "午餐", "晚餐"],
  ["米饭", "面包", "面条", "饺子", "包子", "蛋糕"],
  ["拉面", "寿司", "炒面", "炒饭", "便当", "粽子", "三明治", "汉堡包"],
  ["牛肉", "猪肉", "鸡肉", "鱼肉", "羊肉", "鸭肉", "肥肉", "瘦肉"],
  ["蔬菜", "水果", "苹果", "香蕉", "橘子", "葡萄", "西瓜", "草莓"],
  ["酱油", "食盐", "白糖", "蜂蜜", "果酱", "黄油", "奶油", "味精"],
  ["糖果", "饼干", "花生", "瓜子", "蜜饯", "果冻", "麻花"],
  ["巧克力", "冰淇淋", "口香糖", "爆米花", "棉花糖", "葡萄干"],
  // 身体/动物
  ["头发", "眼睛", "鼻子", "嘴巴", "耳朵", "手指", "指甲", "胳膊"],
  ["脖子", "肩膀", "胸口", "后背", "腰部", "大腿", "膝盖", "脚踝"],
  ["小狗", "小猫", "小鸟", "金鱼", "兔子", "小马", "大象", "猴子"],
  ["昆虫", "蝴蝶", "蜻蜓", "蜜蜂", "蚂蚁", "苍蝇", "蚊子", "甲虫"],
  // 交通
  ["公交车", "出租车", "自行车", "摩托车", "救护车", "消防车"],
  ["地铁", "火车", "飞机", "轮船", "电车"],
  // 动作（动宾整体替换，保证换入后搭配自然）
  ["开窗", "开门", "开灯", "开锁", "关窗", "关门", "关灯"],
  ["回家", "上学", "上班", "出门", "回国"],
  ["寄信", "寄包裹", "收信", "寄钱"],
];

// 同义词对：同组可共存，但互不为替换项（「我妈妈」→「我母亲」两个选项都对 = 题目失效）
const SYN = [["妈妈", "母亲"], ["爸爸", "父亲"], ["尺子", "直尺"], ["自己", "本人"]];
const synOf = (m) => SYN.filter((p) => p.includes(m)).flat();

// 表索引：长词先匹配（「我们」盖住「我」）；一词可属多组，替换项取各组并集
const slotCls = new Map();
const slotOrder = new Map();
let slotMaxLen = 1;
SLOTS.forEach((members, cls) => {
  for (const m of members) {
    if (charLen(m) < 2) continue;
    const list = slotCls.get(m) ?? [];
    if (!list.includes(cls)) list.push(cls);
    slotCls.set(m, list);
    if (!slotOrder.has(m)) slotOrder.set(m, slotOrder.size);
    slotMaxLen = Math.max(slotMaxLen, charLen(m));
  }
});
const slotVariants = (member) => {
  const out = new Set();
  for (const cls of slotCls.get(member) ?? []) for (const m of SLOTS[cls]) {
    if (m !== member && !synOf(member).includes(m)) out.add(m);
  }
  return [...out];
};

// ---------- 词义跨度（词库释义在句中的命中区间）：替换不得切进词内部 ----------
const GLOSS_SPLIT = /[；;，,、]/;
const stripParen = (g) => g.replace(/（[^）]*）/g, "").trim();
const glosses = (w) => String(w?.zh ?? "").split(GLOSS_SPLIT).map(stripParen).filter(Boolean);

/** 词在句中释义命中区间（最长命中优先，避免「学生」命中「大学生」内部） */
function glossSpans(text, heads) {
  const spans = [];
  for (const h of heads ?? []) {
    let best = null;
    for (const g of glosses(h)) {
      const at = text.indexOf(g);
      if (at >= 0 && (!best || g.length > best.len)) best = { at, len: g.length };
    }
    if (best) spans.push(best);
  }
  return spans;
}

/** 替换区间合规：与跨度完全重合或完全分离才可换（部分重合/词内语素 = 会换出「欧日本家」式垃圾） */
const spanOk = (spans, at, len) =>
  spans.every((s) => at + len <= s.at || s.at + s.len <= at || (s.at === at && s.len === len));
// 粘着后缀：替换点后面紧贴这些字时，原词是构词语素（「上班」+族、「咖啡」+壶），
// 换入后必不成词（「回家族」「牛奶壶」）——跨度防线够不着时的二道防线
const GLUE = /[族者员式化性品机器具部件馆傅壶]/;
const glueOk = (cs, at, len) => at + len >= cs.length || !GLUE.test(cs[at + len] ?? "");

/** 句中所有槽位命中（长词优先，命中原地跳过） */
function findSlots(zh, spans) {
  const cs = chars(zh);
  const hits = [];
  for (let i = 0; i < cs.length;) {
    let hit = null;
    for (let len = Math.min(slotMaxLen, cs.length - i); len >= 2 && !hit; len--) {
      const m = cs.slice(i, i + len).join("");
      if (slotCls.has(m) && spanOk(spans, i, len) && glueOk(cs, i, len)) hit = { at: i, len, member: m };
    }
    if (hit) { hits.push(hit); i += hit.len; } else i++;
  }
  return hits;
}

/** 同类词槽位替换：每槽位按「字数接近优先」产替换串，槽位间轮转，避免同槽位连发 */
function slotShifts(zh, spans) {
  const cs = chars(zh);
  const perSlot = findSlots(zh, spans).map(({ at, len, member }) =>
    slotVariants(member)
      .map((m, i) => ({ m, i, d: Math.abs(charLen(m) - len) }))
      .sort((a, b) => a.d - b.d || (slotOrder.get(a.m) ?? 0) - (slotOrder.get(b.m) ?? 0))
      .map(({ m }) => cs.slice(0, at).join("") + m + cs.slice(at + len).join("")),
  );
  const out = [];
  for (let i = 0; perSlot.some((p) => i < p.length); i++) {
    for (const p of perSlot) if (i < p.length) out.push(p[i]);
  }
  return out;
}

/** 性别替换：整句性别标记一致翻面（代词跟着翻），职业等核心词不动 */
function genderShift(zh, spans) {
  const cs = chars(zh);
  const protectedPos = new Set();
  for (const w of NO_FLIP) {
    const arr = chars(w);
    for (let i = 0; i + arr.length <= cs.length; i++) {
      if (arr.every((c, k) => cs[i + k] === c)) for (let k = 0; k < arr.length; k++) protectedPos.add(i + k);
    }
  }
  const out = chars(zh);
  let flipped = false;
  for (let i = 0; i < cs.length;) {
    let hit = null;
    for (const [a, b] of GENDER_PAIRS) {
      const aa = chars(a), bb = chars(b);
      if (i + aa.length <= cs.length && aa.every((c, k) => cs[i + k] === c)) { hit = [aa, bb]; break; }
      if (i + bb.length <= cs.length && bb.every((c, k) => cs[i + k] === c)) { hit = [bb, aa]; break; }
    }
    if (!hit) { i++; continue; }
    const [from, to] = hit;
    if (!spanOk(spans, i, from.length) || !glueOk(cs, i, from.length)) { i += from.length; continue; }
    // 单字「女/男」只在不构成禁翻词内语素时翻；「她↔他」是真性别信息，始终可翻
    if (from.length === 1 && from.some((_, k) => protectedPos.has(i + k))) { i += from.length; continue; }
    out.splice(i, from.length, ...to);
    flipped = true;
    i += from.length;
  }
  return flipped ? [out.join("")] : [];
}

// ---------- 关系混淆：主体转移（她 → 她的母亲），核心信息不动 ----------
const SUBJ = /^(她们|他们|我们|你们|她|他|我|你)/;
// 主语后紧跟这些字 = 代词只是定语/同位（我们老师、你们家、我妈妈、我行我素……），不适用主体转移
const NO_SUBJ_CHAR = /[家爸妈父母亲姐姐哥弟妹爷奶姥姥公婆儿子女子孩医护司工警演记厨老同朋邻太夫社班组部室店行]/;
const NO_SUBJ_WORD = /^(学生|学校|学问|学者)/;
const KIN_F = ["母亲", "姐姐", "妹妹", "女儿"];
const KIN_M = ["父亲", "哥哥", "弟弟", "儿子"];
const KIN_ANY = [...KIN_F, ...KIN_M, "朋友", "同学"];

function relationShifts(zh) {
  const m = SUBJ.exec(zh);
  if (!m) return [];
  const rest = zh.slice(m[0].length);
  // 代词后接「的」= 所有格（我的房子、你的血型），扩张出「我的母亲的房子」式叠的；不适用
  if (rest.startsWith("的") || NO_SUBJ_CHAR.test(rest[0] ?? "") || NO_SUBJ_WORD.test(rest)) return [];
  const female = /她|女|母亲|妈妈|姐姐|妹妹|女儿|奶奶|姥姥|妻子|老婆|夫人|太太|祖母|外婆|女人|女性|女孩|女生/.test(zh);
  const male = /(?<!其)他|男|父亲|爸爸|哥哥|弟弟|儿子|爷爷|姥爷|丈夫|老公|祖父|外公|男人|男性|男孩|男生/.test(zh);
  const kins = female && !male ? KIN_F : male && !female ? KIN_M : KIN_ANY;
  return kins.map((k) => m[0] + "的" + k + rest);
}

/** 否定翻转补位：是→不是 / 有→没有（疑问句不否定，繁体「沒有」不再误否定） */
function negationShift(zh) {
  const out = [];
  if (/[？?]|吗|嗎|呢|谁|誰|什么|什麼|哪/.test(zh)) return out;
  if (!/不是/.test(zh) && /是/.test(zh)) out.push(zh.replace(/(?<!不)是/, "不是"));
  const neg = /沒/.test(zh) ? "沒有" : "没有";
  if (!/(没|沒)有/.test(zh) && /(?<![没沒])有/.test(zh)) out.push(zh.replace(/(?<![没沒])有/, neg));
  return out;
}

/**
 * 生成式干扰项（按生成标准，最多 n 条，确定性）：
 * 关系混淆 → 性别替换 → 同类词槽位替换（三轴轮转露面）→ 否定翻转补位。
 * heads = 句子涉及的词（词库释义跨度用于替换边界保护）。
 */
export function generateDistractors(target, heads, n = 3) {
  const raw = String(target?.zh ?? "");
  const zh = fold(raw); // 匹配全在简体折叠文本上做，繁体句才不会漏命中
  const out = [];
  const seen = new Set([meaningKey(zh)]);
  const push = (s) => {
    const k = meaningKey(s);
    if (s && !seen.has(k)) { seen.add(k); out.push(s); }
  };
  const spans = glossSpans(zh, (heads ?? []).map((h) => ({ ...h, zh: fold(h.zh ?? "") })));
  const pools = [relationShifts(zh), genderShift(zh, spans), slotShifts(zh, spans)];
  for (let i = 0; out.length < n && pools.some((p) => i < p.length); i++) {
    for (const p of pools) if (i < p.length && out.length < n) push(p[i]);
  }
  for (const s of negationShift(zh)) if (out.length < n) push(s);
  const outZh = out.slice(0, n);
  return zh === raw ? outZh : outZh.map(unfold); // 原句是繁体，替换串折回繁体
}

// 商店街第一天。只存选项，价格、背包和手账都从同一份订单重算。
export const budget = 1600;
export const shops = {
  u021: ["08:25", "麦の香", "面包店", "bread cake", "パンとケーキはいくつですか。", "面包和蛋糕各要几个？"],
  u022: ["11:45", "ひなた", "午餐小馆", "curry ramen water juice", "何を食べたいですか。飲み物は？", "想吃什么？饮料呢？"],
  u023: ["11:50", "ひなた", "免费小菜", "fish meat", "魚と肉、どちらが好きですか。", "鱼和肉，你喜欢哪一种？"],
  u024: ["13:20", "青空市場", "水果摊", "apple orange", "どちらが安いですか。", "哪个更便宜？"],
  u025: ["14:40", "喫茶　花", "饮品柜台", "coffee tea cold", "コーヒーと紅茶とどちらが好きですか。", "咖啡和红茶更喜欢哪一种？"],
  u026: ["14:50", "喫茶　花", "窗边双人席", "cake", "半分ですか。", "切成两半吗？"],
};

export const menu = {
  bread: ["パン", "面包", 120], cake: ["ケーキ", "蛋糕", 260],
  curry: ["カレー", "咖喱", 500], ramen: ["ラーメン", "拉面", 600],
  water: ["水", "水", 0], juice: ["ジュース", "果汁", 120],
  fish: ["魚", "鱼", 0], meat: ["肉", "肉", 0],
  apple: ["りんご", "苹果", 100], orange: ["みかん", "橘子", 80],
  coffee: ["コーヒー", "咖啡", 300], tea: ["紅茶", "红茶", 250], cold: ["冷たいお茶", "冷茶", 180],
};
export const yen = n => "¥" + n.toLocaleString("en-US");
const name = key => String(menu[key][0]);
const price = key => Number(menu[key][2]);

// 复合选择顺序固定，避免把猜测的库存或任意金额写进备份。
export const options = {
  u021: ["bread", "cake"],
  u022: ["curry.water", "curry.juice", "ramen.water", "ramen.juice"],
  u023: ["fish", "meat"],
  u024: ["orange"],
  u025: ["tea.tea", "tea.coffee", "tea.cold", "coffee.tea", "coffee.coffee", "coffee.cold"],
  u026: ["split", "sample"],
};

export const pieces = ["半分に", "切って、", "皿に", "並べて", "ください。"];

// 一笔订单对应一句可重听的日语。干扰项改变实际得到的物品或请求。
export function order(id, choice) {
  if (!Object.hasOwn(options, id) || !options[id].includes(choice)) return null;
  const [a, b] = choice.split(".");
  switch (id) {
    case "u021": {
      const bread = a === "bread" ? 2 : 1, cake = 3 - bread;
      const line = n => "パンを" + (n === 2 ? "二つ" : "一つ") + "、ケーキを" + (n === 2 ? "一つ" : "二つ") + "ください。";
      return { cost: bread * price("bread") + cake * price("cake"), label: `面包 ×${bread} · 蛋糕 ×${cake}`,
        line: line(bread), wrong: line(cake), hint: "一つ是一个，二つ是两个。先看面包的数量。",
        reply: "はい、どうぞ。", result: "面包和蛋糕已装进背包。留一块蛋糕，下午和澪分着吃。" };
    }
    case "u022":
      return { cost: price(a) + price(b), label: menu[a][1] + " · " + menu[b][1],
        line: name(a) + "を食べたいです。" + name(b) + "が欲しいです。",
        wrong: name(a) + "を食べたいです。" + name(b === "water" ? "juice" : "water") + "が欲しいです。",
        hint: "「たい」说想做的事，「欲しい」前要放你想要的那杯饮料。",
        reply: name(a) + "と" + name(b) + "ですね。", result: "店员记下了午餐。套餐还送一份小菜，下一站选你喜欢的口味。" };
    case "u023": {
      const other = a === "fish" ? "meat" : "fish";
      const line = (yes, no) => name(yes) + "が好きです。" + name(no) + "はあまり食べません。";
      return { cost: 0, label: "小菜 · " + menu[a][1], line: line(a, other), wrong: line(other, a),
        hint: "喜欢的食材放在「が好き」前，不常吃的食材用「はあまり食べません」。",
        reply: "じゃ、" + name(a) + "ですね。", result: "小菜随午餐一起上桌。饭后去市场给澪带个水果吧。" };
    }
    case "u024":
      return { cost: price(a), label: "橘子 ×1",
        line: "りんごはみかんより高いです。みかんのほうが安いです。",
        wrong: "みかんはりんごより高いです。りんごのほうが安いです。",
        hint: "「より」前面是比较的基准。先说苹果比橘子贵，再强调橘子更便宜。",
        reply: "みかんを一つですね。", result: "省下了 20 日元。橘子已经装进背包，去「花」和澪会合吧。" };
    case "u025":
      return { cost: price(b), label: "下午茶 · " + menu[b][1],
        line: name(a) + "です。飲み物の中で" + name(b) + "が一番好きです。",
        wrong: name(a) + "です。飲み物の中で" + name(b === "cold" ? a : "cold") + "が一番好きです。",
        hint: "第一句只在咖啡和红茶之间选，第二句的「一番」才是整张菜单里的首选。",
        reply: name(b) + "ですね。", result: "只付了最后那一杯的钱。澪已经在靠窗的位置等你了。" };
    case "u026":
      return { cost: 0, label: a === "sample" ? "店内试吃 · 两半" : "分享蛋糕 · 两半",
        line: pieces.join(""), hint: "先说「半分に切って」，再说「皿に並べて」，最后加「ください」。",
        reply: "はい、どうぞ。", result: a === "sample" ? "店员把试吃蛋糕分成两半。这次没有使用背包里的物品。" : "店员切开一块蛋糕，摆在盘子上。你和澪各拿一半。" };
  }
}

export function ledger(orders) {
  const receipts = Object.keys(shops).filter(id => orders[id]).map(id => ({ id, ...order(id, orders[id]) }));
  const balance = budget - receipts.reduce((n, r) => n + r.cost, 0);
  const bread = !orders.u021 ? 0 : orders.u021 === "bread" ? 2 : 1;
  const cake = (bread ? 3 - bread : 0) - Number(orders.u026 === "split");
  const orange = Number(orders.u024 === "orange");
  return { receipts, balance, bag: { bread, cake, orange } };
}

export function validOrders(orders) {
  if (!orders || typeof orders !== "object" || Array.isArray(orders)) return false;
  if (!Object.entries(orders).every(([id, choice]) => order(id, choice))) return false;
  const { balance, bag } = ledger(orders);
  return balance >= 0 && bag.cake >= 0;
}

// 改单替换同一站的支出，不累加。乱序学习时保留其余站点的记录。
export function changeOrder(orders, id, choice) {
  if (!order(id, choice)) throw Error("请重新选择商品。");
  const next = { ...orders, [id]: choice };
  const { balance, bag } = ledger(next);
  if (balance < 0) throw Error("还差 " + yen(-balance) + "。换个选项，或在手账中修改之前的订单。");
  if (bag.cake < 0) throw Error("背包里还没有蛋糕，请先去面包店。");
  return next;
}

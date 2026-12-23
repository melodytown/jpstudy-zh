// 商店街两日行。只存选项，价格、背包和手账都从同一份订单重算。
export const budget = 1600;
const shirtPrice = 2200;
export const dayTwo = {
  u027: ["09:15", "茶房　木の葉", "榻榻米茶室", "", "いらっしゃいませ。", "欢迎光临。"],
  u028: ["09:25", "茶房　木の葉", "定制饮品", "coffee tea", "砂糖と牛乳はどうしますか。", "糖和牛奶怎么加？"],
  u029: ["11:20", "糸と色", "试衣间", "red white", "シャツはどうでしたか。", "衬衫试得怎么样？"],
  u030: ["13:10", "糸と色", "退换柜台", "", "買った物を持って来てください。箱は要りません。", "请带上购买的商品。盒子不用带。"],
  u031: ["16:40", "澪への手紙", "茶屋短评", "", "あの店はどうですか。うるさいですか。", "那家店怎么样？吵吗？"],
};
export const dailyBudget = day => day === 2 ? 3000 : budget;
export const dayOf = id => Object.hasOwn(dayTwo, id) ? 2 : 1;

export const shops = {
  u021: ["08:25", "麦の香", "面包店", "bread cake", "パンとケーキはいくつですか。", "面包和蛋糕各要几个？"],
  u022: ["11:45", "ひなた", "午餐小馆", "curry ramen water juice", "何を食べたいですか。飲み物は？", "想吃什么？饮料呢？"],
  u023: ["11:50", "ひなた", "免费小菜", "fish meat", "魚と肉、どちらが好きですか。", "鱼和肉，你喜欢哪一种？"],
  u024: ["13:20", "青空市場", "水果摊", "apple orange", "どちらが安いですか。", "哪个更便宜？"],
  u025: ["14:40", "喫茶　花", "饮品柜台", "coffee tea cold", "コーヒーと紅茶とどちらが好きですか。", "咖啡和红茶更喜欢哪一种？"],
  u026: ["14:50", "喫茶　花", "窗边双人席", "cake", "半分ですか。", "切成两半吗？"],
  ...dayTwo,
};

export const menu = {
  red: ["赤いシャツ", "红衬衫", shirtPrice], white: ["白いシャツ", "白衬衫", shirtPrice],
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
  u027: ["window", "garden"], u028: ["coffee", "tea"], u029: ["red", "white"],
  u030: ["refund", "swap", "demo"], u031: ["window", "garden"],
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
    case "u027":
      return { cost: 0, label: a === "window" ? "脱鞋入座 · 窗边" : "脱鞋入座 · 庭院旁",
        line: "ここに座ってもいいですか。", wrong: "ここに座ってはいけません。",
        hint: "「てもいいですか」是询问许可，「てはいけません」是说不允许。",
        reply: "はい、どうぞ。", result: "鞋子放好了。翻开桌上的饮品单，试着向店员提两个要求。" };
    case "u028":
      return { cost: price(a), label: menu[a][1] + " · 不加糖和奶",
        line: "砂糖も牛乳も入れないでください。", wrong: "砂糖も牛乳も入れてください。",
        hint: "「入れて」是请加进去，想请店员别放，要说「入れないで」。",
        reply: "はい、砂糖も牛乳も入れません。", result: "杯子送到了。离开前再看看四周，澪下午会问起这里。" };
    case "u029": {
      const other = a === "red" ? "白い" : "赤い";
      return { cost: shirtPrice, label: menu[a][1] + " · M",
        line: other + "シャツは大きかったです。これにします。",
        wrong: name(a) + "は大きかったです。あのシャツにします。",
        hint: "先用「大きかった」说刚才那件大了，再用「これ」指眼前的这一件。",
        reply: name(a) + "ですね。", result: "小票已收进手账。回去后再试一次，记得看看袖长。" };
    }
    case "u030":
      return { cost: a === "refund" ? -shirtPrice : 0,
        label: a === "demo" ? "模拟换货 · 样衣" : a === "refund" ? "退回衬衫 · 原价退款" : "同色换码 · M → S",
        line: "シャツは持って行かなければなりません。箱は持って行かなくてもいいです。",
        wrong: "箱は持って行かなければなりません。シャツは持って行かなくてもいいです。",
        hint: "「なければなりません」才是必须。盒子可以带，但不强制。",
        reply: "はい、箱は要りません。", result: a === "demo" ? "已用样衣练习换码。没有真实订单，不改变余额和背包。" :
          a === "refund" ? "店员收回了衬衫，货款已退回今天的钱包。" : "同色小一码的衬衫已装进背包，不收差价。" };
    case "u031": {
      const window = a === "window";
      return { cost: 0, label: window ? "给澪的明信片 · 窗边" : "给澪的明信片 · 庭院",
        line: (window ? "明るくて、きれいです。" : "静かで、広いです。") + "全然うるさくないです。",
        hint: "明るい变成明るくて，静か用で连接。全然搭配否定。",
        reply: "ありがとう！一緒に行きましょう。", result: "澪约你下次一起去。下一站到机场，别忘了向接站人报个平安。" };
    }
  }
}

export function ledger(orders, day = 1) {
  const receipts = Object.keys(shops).filter(id => dayOf(id) === day && orders[id]).map(id => ({ id, ...order(id, orders[id]) }));
  const balance = dailyBudget(day) - receipts.reduce((n, r) => n + r.cost, 0);
  const bread = !orders.u021 ? 0 : orders.u021 === "bread" ? 2 : 1;
  const cake = (bread ? 3 - bread : 0) - Number(orders.u026 === "split");
  const orange = Number(orders.u024 === "orange");
  const bag = { bread, cake, orange };
  if (orders.u029 && orders.u030 !== "refund") bag[orders.u029] = 1;
  return { receipts, balance, bag };
}

function validReturn(orders) {
  if (!orders.u030) return true;
  return orders.u029 ? orders.u030 !== "demo" : orders.u030 === "demo";
}

export function validOrders(orders) {
  if (!orders || typeof orders !== "object" || Array.isArray(orders)) return false;
  if (!Object.entries(orders).every(([id, choice]) => order(id, choice))) return false;
  const { balance, bag } = ledger(orders);
  if (!validReturn(orders)) return false;
  return balance >= 0 && bag.cake >= 0 && ledger(orders, 2).balance >= 0;
}

// 改单替换同一站的支出，不累加。乱序学习时保留其余站点的记录。
export function previewOrder(orders, id, choice) {
  if (!order(id, choice)) throw Error("请重新选择商品。");
  const next = { ...orders, [id]: choice };
  // 原小票失效时撤销对应退换，余额和库存随新单重算。
  if (id === "u029" && orders.u029 !== choice) delete next.u030;
  if (!validReturn(next)) throw Error("小票已变化，请重新进入退换柜台。");
  return next;
}

export function changeOrder(orders, id, choice) {
  const next = previewOrder(orders, id, choice);
  const { balance, bag } = ledger(next, dayOf(id));
  if (balance < 0) throw Error("还差 " + yen(-balance) + "。换个选项，或在手账中修改之前的订单。");
  if (bag.cake < 0) throw Error("背包里还没有蛋糕，请先去面包店。");
  return next;
}

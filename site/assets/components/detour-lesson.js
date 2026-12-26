import { el } from "../core/dom.js";
import { detour, entry } from "../domain/detour.js";
import { cities, exits } from "../domain/north.js";
import { ja, note, pair, cue, listening } from "./travel-ui.js";
import { saki } from "./summer-lesson.js";
import { food } from "./menu-art.js";

// 前一站只改变眼前的线索。重选、中途离开都不会提前写入到访记录。
export function detourLesson(id, visits, controls) {
  const { show, ask, button, retry, confirm } = controls;
  const place = detour[id];
  const say = key => place.choices[key][1];
  const city = cities[visits.u058] || "北海道";
  const reset = () => button("重新选择", begin);
  const board = (...rows) => el("div", { class: "detour-board", lang: "ja" }, rows.map(row => ja(row)));
  const choose = (a, b, next) => pair(...Object.keys(place.choices).map((key, i) =>
    button(i ? b : a, () => next(key))));
  const answer = (right, wrong, why, next, flip = false) =>
    ask(flip ? [wrong, right] : [right, wrong], right, why, next);
  const finish = (key, other, why) => answer(say(key), say(other), why, () => confirm(key),
    Object.keys(place.choices)[1] === key);

  function room() {
    const pick = key => {
      const garden = key === "garden";
      const card = garden ? board("{庭側|にわがわ}　広い・静か", "△　少し古い")
        : board("{通|とお}り{側|がわ}　明るい・安い", "△　少しうるさい");
      const drawback = () => show(card, listening("でも、{何|なに}か{気|き}になることはありますか。", "不过，有什么在意的地方吗？", "咲的追问"),
        note("告诉咲这间房的小缺点，再表示你不介意。"),
        answer("{少|すこ}し" + (garden ? "{古|ふる}い" : "うるさい") + "けど、{大丈夫|だいじょうぶ}です。",
          "{少|すこ}し" + (garden ? "うるさい" : "{古|ふる}い") + "けど、{大丈夫|だいじょうぶ}です。",
          "看三角标记。庭院房有点旧，临街房有点吵。", () => confirm(key), garden), reset());
      show(card, note("用「し」把自己选中这间房的两个理由说给咲听。"),
        answer(say(key), say(garden ? "street" : "garden"), "「静か」是安静，「安い」是便宜。再核对房卡。", drawback, !garden), reset());
    };
    show(note(city + "的午饭结束了。酒店还有两间空房，选一间看看房卡。"),
      choose("庭院房", "临街房", pick));
  }

  function map() {
    const pick = key => {
      const bridge = key === "bridge";
      const prepare = () => show(board("ホテルの{地図|ちず}　持ち出し不可"), note("地图不能带走。把它拍下来，为的是在路上也能看。"),
        answer("{途中|とちゅう}でも{地図|ちず}が{見|み}られるように、{写真|しゃしん}を{撮|と}ります。",
          "{途中|とちゅう}で{地図|ちず}を{買|か}うために、{写真|しゃしん}を{撮|と}ります。",
          "想达到的是「見られる」（能看），用「ように」。「買う」是买。", () => confirm(key), bridge), reset());
      show(listening(bridge ? "どうして{橋|はし}まで{行|い}くんですか。" : "どうして{湖|みずうみ}へ{行|い}くんですか。",
        bridge ? "为什么去桥上？" : "为什么去湖边？", "澪的问题"), note("向澪说明刚才选的散步目的。"),
        answer(say(key), say(bridge ? "lake" : "bridge"), "听地点。桥读「はし」，湖读「みずうみ」。", prepare, !bridge), reset());
    };
    show(board("{橋|はし}　←　ホテル　→　{湖|みずうみ}"), note((entry(visits, "u063") || "客房") + "的钥匙拿到了。趁天还亮，去哪儿散步？"),
      choose("去桥上拍河景", "去湖边看风景", pick));
  }

  function breakfast() {
    const pick = key => {
      const salad = key === "salad";
      const change = () => show(saki("{前|まえ}はあまり{好|す}きじゃなかったですよね。", "你以前不太喜欢吧？"),
        note("告诉咲现在已经能接受了。"),
        answer(say(key), say(key).replace("ようになりました", "ようになりたいです"),
          "「なりたい」是想变成那样。说已经有了变化，用「なりました」。", () => confirm(key), !salad), reset());
      const habit = salad ? "{毎朝|まいあさ}{野菜|やさい}を{食|た}べる" : "{毎朝|まいあさ}ミルクを{飲|の}む";
      show(listening("{毎朝|まいあさ}、どんなことをするようにしていますか。", "每天早上你都会刻意坚持做什么？", "咲的问题"),
        note("用刚选的早餐，回答自己有意识坚持的习惯。"),
        answer(habit + "ようにしています。", habit + "ところです。",
          "「ところです」说眼下正要做。每天有意识地坚持用「ようにしています」。", change, salad), reset());
    };
    show(board("日曜日　／　{朝|あさ}ご{飯|はん}"), note("昨晚聊到" + (entry(visits, "u064") || "散步的见闻") + "，今天咲想听听你的早餐习惯。"),
      choose("一盘沙拉", "一杯凉牛奶", pick));
  }

  function directions() {
    const pick = key => {
      const port = key === "port";
      const request = () => show(listening("ホテルを{出|で}て、{右|みぎ}に{曲|ま}がって、{橋|はし}を{渡|わた}ってください。", "出酒店右拐，再过桥。", "澪指路"),
        note("电话里没跟上，请澪说慢一点。"),
        answer("もう{少|すこ}しゆっくり{話|はな}してほしいんですが。", "もう{少|すこ}しゆっくり{話|はな}したいです。",
          "「話したい」是自己想说。请对方说用「話してほしい」。", () => confirm(key), port), reset());
      show(saki(port ? "{港|みなと}へ{行|い}きたいです。" : "{公園|こうえん}へ{行|い}きたいです。", port ? "我想去港口。" : "我想去公园。"),
        note("告诉电话那头的澪，想去的是你的朋友。"),
        answer(say(key), say(key).replace("{友達|ともだち}", "{私|わたし}").replace("きたがっています", "きたいです"),
          "「私は〜たい」说自己的愿望。这里用「友達は〜たがっています」。", request, !port), reset());
    };
    show(note("吃完早餐，咲在地图上圈了两个地方。先帮她问哪条路？"),
      choose(ja("{港|みなと}"), ja("{公園|こうえん}"), pick));
  }

  function observe() {
    const pick = key => {
      const cold = key === "cold";
      const [fact, guess] = say(key).split("。");
      const reason = () => show(board(cold ? "{風|かぜ}が{強|つよ}い" : "{足|あし}を{見|み}ています"),
        note("咲还没解释原因。向澪说出你的猜测，留一点余地。"),
        answer(guess + "。", guess.replace("かもしれません", "です") + "。",
          "线索还不足以断定原因。「かもしれません」表示也许。", () => confirm(key), !cold), reset());
      show(cue("どうしましたか。", "怎么了？"), note(cold ? "咲缩着双手直打哆嗦。先描述她的反应。" : "咲捂着脚直皱眉。先描述她的反应。"),
        answer(fact + "。", (cold ? "{私|わたし}は{寒|さむ}い" : "{私|わたし}は{足|あし}が{痛|いた}い") + "です。",
          "「私は」说你自己的感受。观察到咲的表现，用「がっています」。", reason, cold), reset());
    };
    show(board("ホテル　／　{玄関|げんかん}"), note("正要出门，咲停下脚步。先别忙着查" + (entry(visits, "u066") || "路线") + "，看看她怎么了。"),
      choose("她在打哆嗦", "她捂着脚", pick));
  }

  function timetable() {
    const pick = key => {
      const early = key === "eight";
      const card = board("病院行き　／　" + (early ? "8:00 発 → 8:30 着" : "9:00 発 → 9:30 着"));
      const arrival = () => show(card, listening("{病院|びょういん}には{何時|なんじ}に{着|つ}きますか。", "几点到医院？", "澪的问题"),
        note("澪准备来接你们。点出她要的时间。"),
        pair(button(early ? "8:00" : "9:00", () => retry("「着きますか」问到达时间，对照站牌的「着」。")),
          button(early ? "8:30" : "9:30", () => confirm(key))), reset());
      show(card, note("根据原时刻表，告诉咲这班车应该几点开。"),
        answer(say(key), say(early ? "nine" : "eight"), "「発」是发车。八点读「はちじ」，九点读「くじ」。", arrival, !early), reset());
    };
    const schedule = () => show(board("病院行き　／　8:00　・　9:00"), note("选个班次，替咲查好时间。"),
      choose("八点班", "九点班", pick));
    show(board("{空|そら}が{暗|くら}い　／　{黒|くろ}い{雲|くも}"), saki("{病院|びょういん}へ{行|い}きたいです。", "我想去医院。"),
      note((entry(visits, "u067") || "咲不太舒服") + "，你们决定坐车。看天色说说接下来可能的天气。"),
      answer("{雨|あめ}が{降|ふ}るでしょう。", "もう{雨|あめ}がやみました。", "天色暗了，用「でしょう」推测要下雨。「やみました」是已经停了。", schedule));
  }

  function hours() {
    const pick = key => {
      const open = key === "open";
      const call = () => show(listening(open ? "{今日|きょう}は{午前中|ごぜんちゅう}だけ{開|あ}いています。" : "{先生|せんせい}は{午前中|ごぜんちゅう}だけいます。",
        open ? "今天只开上午。" : "医生只在上午出诊。", "医院答复"), note("把听到的时间圈在门诊表上。"),
        pair(button("仅上午", () => confirm(key)), button("一整天", () => retry("「午前中」是上午，「だけ」表示只限这段时间。"))), reset());
      show(board("{去年|きょねん}の{案内|あんない}"), note(open ? "这是旧表。提议打电话确认今天开不开门。" : "这是旧表。提议打电话确认医生在不在。"),
        answer(say(key), say(open ? "doctor" : "open"), "「開いている」问开门，「先生がいる」问医生在不在。", call, open), reset());
    };
    const phone = () => show(saki("でも、これは{去年|きょねん}のですよ。", "可这是去年的呀。"), note("打电话核实哪一项？"),
      choose("开门情况", "医生出诊", pick));
    show(board("日曜日　○　／　月曜日　休み"), note("今天周日。有人说医院今天休息，你根据这张表提出疑问。"),
      answer("{今日|きょう}は{休|やす}みのはずがありません。", "{今日|きょう}は{休|やす}みのはずです。",
        "表上写的是周一休息。认为今天不可能休息，用「はずがありません」。", phone, true));
  }

  function reception() {
    const pick = key => {
      const first = key === "first";
      const verify = () => show(listening(first ? "{今日|きょう}は{一階|いっかい}です。{入|い}り{口|ぐち}の{右側|みぎがわ}です。"
        : "{今日|きょう}は{二階|にかい}です。{階段|かいだん}の{左側|ひだりがわ}です。", first ? "今天在一楼入口右边。" : "今天在二楼楼梯左边。", "接线员更正"),
        note("用接线员刚说的地点更新便签，复述一遍。"),
        finish(key, first ? "second" : "first", "一楼是「いっかい」，二楼是「にかい」。以电话里的更正为准。"), reset());
      const floor = first ? "{二階|にかい}" : "{一階|いっかい}";
      show(board("メモ　／　" + floor + "？"), note("先说出自己记得的楼层，表明这是个人印象。"),
        answer(floor + "だと{思|おも}います。", floor + "と{思|おも}います。", "楼层是名词，引用普通体判断句时要保留「だ」。", verify, first), reset());
    };
    const memo = () => show(cue("{午前九時|ごぜんくじ}からです。{場所|ばしょ}は{分|わ}かりますか。", "上午九点开始。您知道地点吗？", "医院接线员"),
      note("两张旧便签写的楼层不同，拿一张请接线员核对。"), choose("旧便签 · 二楼", "旧便签 · 一楼", pick));
    show(board("病院　／　" + (entry(visits, "u069") ? "午前中だけ" : "電話")), note("接通医院的电话，礼貌地询问几点开始。"),
      answer("{何時|なんじ}に{始|はじ}まるか{教|おし}えてください。", "{何時|なんじ}に{始|はじ}まるかどうか{教|おし}えてください。",
        "已经用「何時」问具体时间，接「か」就够了。", memo, true));
  }

  function departure() {
    const later = visits.u068 === "nine";
    const hour = later ? 8 : 7;
    const time = (later ? "{八時|はちじ}" : "{七時|しちじ}") + "{五十分|ごじゅっぷん}";
    const pick = key => {
      const ten = key === "ten";
      const clock = board("今　" + hour + (ten ? ":40" : ":45") + "　／　発　" + hour + ":50");
      const remaining = () => show(clock, saki("あと{何分|なんぷん}ですか。", "还剩几分钟？"),
        finish(key, ten ? "five" : "ten", "用发车时刻减去现在的时间。「しか」后接否定，表示只剩这么久。"), reset());
      show(clock, note("向咲转告酒店工作人员刚才说的话，点明消息来源。"),
        answer("ホテルの{人|ひと}が" + time + "に{出|で}ると{言|い}っていました。", time + "に{出|で}ると{思|おも}います。",
          "「と思います」说个人判断。转述工作人员的话用「と言っていました」。", remaining, ten), reset());
    };
    show(board("病院行き　／　" + (hour + 1) + ":00 → " + hour + ":50"),
      listening("{今日|きょう}は" + time + "に{出|で}ます。", "今天" + hour + "点五十分发车。", "前台通知"),
      note("班车提前了。选一个看到通知的时刻，再告诉咲还剩多久。"),
      choose(hour + ":40", hour + ":45", pick));
  }

  function album() {
    const pick = key => {
      const meal = key === "food";
      const photo = meal ? el("div", { class: "north-table" },
        [visits.u061 || "fish", visits.u062 || "tea"].map(k => el("span", { class: "food-art", html: food(k) })))
        : board("駅前　／　バス　・　バス　・　バス");
      show(photo, note("告诉澪这页翻来翻去几乎都是同一类照片。"),
        answer(say(key), say(key).replace("ばかり{撮|と}りました", "を{撮|と}ったばかりです"),
          "「写真ばかり」强调照片种类单一。「撮ったばかり」说刚拍完。", () => confirm(key), meal), reset());
    };
    const photos = () => show(cue("どんな{写真|しゃしん}を{撮|と}りましたか。", "拍了些什么照片？"),
      note("咲已经好多了。选一页相册发给澪。"), choose("食堂那页", "车站那页", pick));
    show(board("ホテル　／　ただいま"), listening("もうホテルに{戻|もど}りましたか。", "已经回酒店了吗？", "澪的电话"),
      note((visits.u070 ? "你们在医院" + entry(visits, "u070") + "找到了接诊处。" : "") + "刚回酒店，先报个平安。"),
      answer("{病院|びょういん}から{帰|かえ}ってきたばかりです。", "これから{病院|びょういん}へ{行|い}きます。",
        "「これから」表示接下来。「帰ってきたばかり」才是刚回来。", photos));
  }

  function farewell() {
    const pick = key => {
      const north = key === "north";
      const atStation = () => show(board(north ? "←　北口　／　大きい字" : "小さい字　／　東口　→"),
        cue("{駅|えき}に{着|つ}きましたか。", "到车站了吗？"), note("刚到站，该怎么回答？"),
        answer("{今|いま}、{着|つ}いたところです。", "{今|いま}、{駅|えき}を{出|で}るところです。", "刚完成用「た形＋ところ」。", () =>
          show(board(north ? "北口　大きい字" : "東口　小さい字"), note("告诉澪，这块牌子的字好不好读。"),
            answer(say(key), say(key).replace(north ? "やすい" : "にくい", north ? "にくい" : "やすい"),
              "「読みやすい」是好读，「読みにくい」是难读。", () => confirm(key), north), reset()), !north), reset());
      const crossing = () => show(board("ホテル　→　【橋】　→　駅"), note("电话又响了，你正走在桥上。"),
        answer("{橋|はし}を{渡|わた}っているところです。", "{橋|はし}を{渡|わた}ったところです。", "还在桥上，用「ているところ」。", atStation), reset());
      show(listening("もうホテルを{出|で}ましたか。", "已经出酒店了吗？", "澪来电"), note("行李刚拿好，你正要出门。"),
        answer("{今|いま}、{出|で}るところです。", "{今|いま}、{出|で}たところです。", "正要做用辞书形。「出た」表示已经出来。", crossing, true), reset());
    };
    show(note((visits.u059 ? "来时约在" + exits[visits.u059] + "。": "") + "澪来送行，今天约在哪个出口？"),
      choose("北口 · 大字牌", "东口 · 小字牌", pick));
  }

  const begin = { u063: room, u064: map, u065: breakfast, u066: directions, u067: observe, u068: timetable,
    u069: hours, u070: reception, u071: departure, u072: album, u073: farewell }[id];
  return begin;
}

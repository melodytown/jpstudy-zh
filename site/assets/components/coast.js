import { el } from "../core/dom.js";
import { coastIds, coastStops, photoScene, shirtInPhoto } from "../domain/coast.js";
import { nextMorning } from "../domain/rail.js";
import { readJourney } from "../storage/rail.js";
import { readTrip } from "../storage/market.js";
import { ja, picture, note, pair, voice, face, cue, listening, journeyControls } from "./travel-ui.js";
import { view, gallery, checkout, entrance } from "./coast-art.js";
import { tripAlbum, souvenir } from "./trip-album.js";

export async function coastScene(id, signal) {
  let entries;
  try { entries = await readJourney(); }
  catch { return el("p", { class: "intro" }, "暂时无法打开旅记，仍可继续学习下方课程。"); }
  const market = await readTrip().catch(() => null);
  if (signal?.aborted) return null;
  const orders = market?.orders ?? {};
  const stop = coastStops[id];
  const card = el("section", { class: "rail coast", "aria-label": "第 " + stop.day + " 天 · " + stop.title });
  const area = el("div", { class: "rail-area" });
  const status = el("div", { class: "shop-status", role: "status" });
  const { button, primary, retry, show, ask, confirm } = journeyControls(id, signal, area, status, saved => {
    entries = saved;
    const updated = tripAlbum(entries, orders, id);
    book.replaceWith(updated);
    book = updated;
    receipt();
  });
  let book = tripAlbum(entries, orders, id);
  const line = choice => stop.choices[choice].line;

  function beach() {
    const question = "{日本|にほん}の{海|うみ}に{行|い}ったことがありますか。";
    const remember = () => show(picture(view("sea")),
      listening("はい、{旅行|りょこう}で{行|い}きました。{泳|およ}いだり、{散歩|さんぽ}したりしました。", "去过。旅行时游了泳，还散了步。", "澪的回忆"),
      note("给澪的海边回忆配个标题。"),
      pair(button("游泳与散步", choose), button("散步与看鸟", () => retry("「泳いだり」来自「泳ぐ」，留意澪提到的第一个动作。"))));
    const choose = () => show(picture(view("sea")), note("换你记录今天。沿海岸散步之外，还想做什么？"),
      pair(button("下海游泳", () => describe("swim")), button("看海鸟", () => describe("birds"))));
    const describe = choice => show(note("离开海滩前给澪留言。用两次「たり」说说你今天做的两件事。"),
      note(stop.choices[choice].label), ask([line("birds"), line("swim")], line(choice),
        "「泳いだり」是游泳，「鳥を見たり」是看鸟。选与你的行程相符的那句。", () => confirm(choice)),
      button("重选活动", choose));
    show(picture(view("sea")), note("海风吹过灯塔。先问澪，她以前有没有去过日本的海边。"),
      ask(["{日本|にほん}の{海|うみ}に{行|い}きたいですか。", question], question,
        "「行きたい」问想不想去，问去过没有用「行ったことがありますか」。", remember));
  }

  function exhibit() {
    const visit = hill => {
      const choice = hill ? "hills" : "sea";
      const goal = line(choice).split("。")[0] + "。";
      const steps = ["ラジオを", "{聞|き}きながら", "{歩|ある}きます。"];
      const used = [];
      const walk = () => {
        const put = i => {
          if (i !== used.length) { retry("「ラジオを」后接听广播的动作。「ながら」放在同时进行的两个动作之间。"); return; }
          used.push(steps[i]);
          walk();
        };
        const chips = [1, 2, 0].map(i => {
          const chip = button(ja(steps[i]), () => put(i), "shop-chip");
          chip.disabled = i < used.length;
          return chip;
        });
        show(picture(gallery(hill)), voice(goal), note("展馆就在步道尽头。把“一边听广播一边走”按顺序说出来。"),
          el("div", { class: "shop-line", "aria-live": "polite" }, used.length ? ja(used.join("")) : "从听的内容开始"),
          used.length < steps.length ? el("div", { class: "shop-chips" }, chips) : primary("走进画展", () => confirm(choice)));
      };
      show(picture(gallery(hill)), cue("どこへ{行|い}きますか。", "要去哪里？"),
        ask([line("sea").split("。")[0] + "。", line("hills").split("。")[0] + "。"], goal,
          "「海の絵」是海景画，「山の絵」是山景画。用「見に行きます」说目的。", walk), button("换个展厅", exhibit));
    };
    show(picture(entrance),
      note(entries.u036 === "birds" ? "远处的海鸟飞过灯塔，耳机里响起了画展介绍。" : "海岸步道旁有两个展厅。听听广播，选一幅想去看的画。"),
      listening("{海|うみ}の{絵|え}は{一階|いっかい}、{山|やま}の{絵|え}は{二階|にかい}です。", "海景画在一楼，山景画在二楼。", "展览广播"),
      pair(button("1F · 一楼", () => visit(false)), button("2F · 二楼", () => visit(true))));
  }

  function weather() {
    const plan = () => show(el("div", { class: "weather-strip" },
      el("div", {}, "☀　午前", note("09:00　山间步道")), el("div", {}, "☂　午後", note("14:00　室内画廊"))),
      note("听完预报，有两个安排。选一个，明天相册里会留下这次出行的照片。"),
      pair(button("上午去山里", pack), button("下午去画廊", indoor)));
    const pack = () => show(picture(view("hill")), note("山里会变冷。出发前，把合适的衣服放进背包。"),
      pair(button(ja("{上着|うわぎ}"), () => report("hill")), button(ja("シャツだけ"), () => retry("「だけ」表示只带这一件。天气会变冷，记得带上外套。"))));
    const indoor = () => show(picture(view("rain")), note("雨点落在画廊的窗户上。告诉澪你为什么把行程换到了室内。"),
      primary("说说下午的预报", () => report("rain")), button("重新安排", plan));
    const report = route => {
      const correct = line(route);
      const wrong = route === "hill" ? correct.replace("くなります", "いなります") : correct.replace("{雨|あめ}", "{晴|は}れ");
      show(picture(view(route)), note(route === "hill" ? "说出气温的变化，再提醒自己带上外套。" : "先说下午可能下雨，再说去看画。"),
        ask(route === "hill" ? [wrong, correct] : [correct, wrong], correct,
          route === "hill" ? "「寒い」去掉「い」，接「くなります」。" : "预报说下午有雨。「晴れ」是晴天。", () => confirm(route)), button("重新安排", plan));
    };
    show(picture(view("hill")), note("今天想看山景。先听早间预报，找出下雨前的时段。"),
      listening("{午前|ごぜん}は{晴|は}れでしょう。{午後|ごご}は{雨|あめ}でしょう。{山|やま}は{寒|さむ}くなります。", "上午预计晴天，下午可能下雨。山里会变冷。", "天气预报"),
      pair(button(ja("{午前|ごぜん}"), plan), button(ja("{午後|ごご}"), () => retry("「午後は雨でしょう」表示下午可能下雨。再听听上午的预报。"))));
  }

  function photo() {
    const scene = photoScene(entries);
    const shirt = shirtInPhoto(orders);
    const image = () => picture(view(scene, shirt));
    const who = key => {
      const person = key === "sister" ? "{姉|あね}" : "{兄|あに}";
      const first = person + "が{見|み}せます。";
      const reason = person + "は{写真|しゃしん}が{上手|じょうず}ですから。";
      const why = () => show(image(), voice(first), cue("どうしてですか。", "为什么呢？"),
        ask([person + "は{写真|しゃしん}が{下手|へた}ですから。", reason], reason,
          "你选的人擅长摄影。「下手」表示不擅长，用「上手」并在理由后加「から」。", () => confirm(key)), button("换人", photo));
      show(image(), note("请" + (key === "sister" ? "姐姐" : "哥哥") + "来展示照片。"), cue("{誰|だれ}が{写真|しゃしん}を{見|み}せますか。", "谁来展示照片？"),
        ask(["{姉|あね}が{見|み}せます。", "{兄|あに}が{見|み}せます。"], first,
          "对别人说起自己的姐姐用「姉」，哥哥用「兄」。", why), button("换人", photo));
    };
    show(image(), note(entries.u038 ? (scene === "rain" ? "昨天在画廊避雨的照片洗好了。" : "昨天在山间小路拍的照片洗好了。") : "用这张风景照练习向澪介绍家人。"),
      shirt ? note("照片里穿的是你在「糸と色」买的" + (shirt === "red" ? "红" : "白") + "衬衫。") : null,
      note("姐姐和哥哥都擅长摄影。选一位给澪展示照片，再解释原因。"),
      pair(button("请姐姐", () => who("sister")), button("请哥哥", () => who("brother"))));
  }

  function checklist() {
    const report = pending => {
      const paid = pending === "call";
      const checked = (done, label) => el("div", { class: done ? "done" : "" }, (done ? "✓ " : "○ ") + label);
      show(el("div", { class: "trip-list" }, checked(paid, "买返程票"), checked(!paid, "给家人打电话")),
        cue("もう{準備|じゅんび}はできましたか。", "准备好了吗？"),
        note("按清单回答。先说已经做了什么，再说哪项还没做。"),
        ask([line("call"), line("ticket")], line(pending),
          "打勾的事用「もう」加过去式。空圈表示还没办，用「まだ〜ていません」。", () => confirm(pending)),
        button("重新安排", checklist));
    };
    show(el("div", { class: "rail-ticket" }, el("div", {}, el("small", {}, "明日　10:20"), el("b", {}, "青葉　→　空港")), "帰り"),
      note("明早返程。你刚查好班次，打算先完成哪件事？选好后，向澪报告两项进度。"),
      pair(button("先买返程票", () => report("call")), button("先给家人打电话", () => report("ticket"))));
  }

  function search() {
    const table = "テーブルの{下|した}に{何|なに}かありますか。";
    const bed = "ベッドの{下|した}に{何|なに}かありますか。";
    const empty = "{何|なに}もありません。";
    const bag = "{私|わたし}のかばんがあります。";
    const checked = new Set();
    const inspect = where => {
      const underBed = where === "bed";
      const question = underBed ? bed : table;
      const look = () => show(picture(checkout(underBed)), voice(question),
        note(underBed ? "床底露出一只熟悉的包。告诉澪你看到了什么。" : "桌子底下空空的。回答澪这里有没有东西。"),
        ask([empty, bag], underBed ? bag : empty,
          underBed ? "包就在眼前，用「あります」说找到了什么。" : "什么也没有，用「何も」搭配否定「ありません」。",
          () => { checked.add(where); if (checked.size === 2) confirm("bag"); else choose(); }));
      show(picture(checkout(false)), note("用日语问一问，" + (underBed ? "床底" : "桌子下面") + "有没有东西？"),
        ask([table, bed], question, "「テーブル」是桌子，「ベッド」是床。「何か」用来问有没有东西。", look));
    };
    const choose = () => {
      const spot = (key, name) => {
        const btn = button(checked.has(key) ? "✓ " + name : name, () => inspect(key));
        btn.disabled = checked.has(key);
        return btn;
      };
      show(picture(checkout(checked.has("bed"))),
        note(checked.has("table") ? "桌下查过了，再看看床底。" : checked.has("bed") ? "包找到了，再确认桌下没有遗漏。" :
          "退房前少了一只随身包。选一处检查，再用日语报告结果。两处都要看。"),
        pair(spot("table", "检查桌下"), spot("bed", "检查床底")));
    };
    if (!entries.u040) { choose(); return; }
    const needCall = entries.u040 === "call";
    show(note("先办完昨晚清单上的最后一件事，再退房。"),
      voice(coastStops.u040.choices[entries.u040].line),
      pair(button("买好返程票", () => needCall ? retry("车票已经买好了。听听「まだ」后面说的事。") : choose()),
        button("给家人打电话", () => needCall ? choose() : retry("电话已经打过了。「まだ買っていません」说的是票。"))));
  }

  const begin = { u036: beach, u037: exhibit, u038: weather, u039: photo, u040: checklist, u041: search }[id];
  function receipt() {
    const choice = entries[id];
    const item = stop.choices[choice];
    const art = souvenir(id, choice, entries, orders);
    const record = el("div", { class: "rail-record" }, el("b", {}, "已记入旅记 · " + item.label), voice(item.line),
      el("details", { class: "small" }, el("summary", {}, "看译文"), item.zh));
    const again = button("再练一次", begin);
    if (id === "u041") {
      const shirt = shirtInPhoto(orders);
      const memories = [entries.u034 && "青叶车票", orders.u031 && "茶屋明信片",
        shirt && (shirt === "red" ? "红衬衫" : "白衬衫"), entries.u039 && "旅行照"].filter(Boolean);
      show(picture(art), record, memories.length ? note("包里还收着" + memories.join("、") + "。") : null,
        cue("{今度|こんど}は、{私|わたし}を{案内|あんない}してください。", "下次，换你带我逛吧。"),
        primary("翻开我的七日旅记", () => { book.open = true; book.scrollIntoView({ block: "start" }); }),
        pair(again, el("a", { class: "btn", href: "#/challenge/c04" }, "挑战「旅」印 →")));
      return;
    }
    const next = coastIds[coastIds.indexOf(id) + 1];
    const reply = {
      u036: ["どんな{絵|え}がありますか。", "画展里会有什么画呢？"],
      u037: ["{明日|あした}の{天気|てんき}はどうかな。", "明天天气怎么样呢？"],
      u038: ["{写真|しゃしん}を{見|み}せてください。", "给我看看照片吧。"],
      u039: ["いい{写真|しゃしん}ですね。", "这张照片真好看。"],
      u040: ["{明日|あした}、{忘|わす}れないでね。", "明天别忘了哦。"],
    }[id];
    show(art ? picture(art) : null, record, cue(reply[0], reply[1]), pair(again,
      el("a", { class: "btn", href: "#/unit/" + next }, coastStops[next].title + " →")));
  }

  const morning = id === "u036" && nextMorning(entries.u035);
  if (morning) card.append(el("aside", { class: "rail-morning shop-letter" }, face(),
    el("div", {}, el("b", {}, "第四天 · 澪的早安消息"), note(morning))));
  card.append(el("div", { class: "rail-head" },
    el("div", {}, el("small", {}, "第 " + stop.day + " 天　" + stop.time + "　/　" + stop.jp), el("h3", {}, stop.title)),
    el("div", { class: "rail-track", "aria-hidden": "true" }, [4, 5, 6, 7].map(day =>
      el("i", { class: day === stop.day ? "here" : "" })))),
    el("div", { class: "rail-body" }, area, status), book);
  if (!market) book.append(note("商店街手账暂时无法打开，前两天的记录未载入。"));
  if (entries[id]) receipt();
  else begin();
  return card;
}

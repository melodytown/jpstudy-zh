import { el } from "../core/dom.js";
import { outing } from "../domain/aoba.js";
import { ja, note, pair, cue, listening } from "./travel-ui.js";
import { saki } from "./summer-lesson.js";
import { outingArt, postcard } from "./outing-art.js";

const tag = text => el("b", { class: "summer-tag" }, text);
const board = (jp, stop = false) => el("div", { class: "outing-sign" + (stop ? " stop" : ""), lang: "ja" }, jp);

export function outingLesson(id, visits, controls) {
  const { button, primary, ask, show, retry, confirm } = controls;
  const line = key => outing[id].choices[key][1];
  const choose = (good, bad, why, next, reverse = false) =>
    ask(reverse ? [bad, good] : [good, bad], good, why, next);
  const change = () => button("重新选择", begin);
  const art = () => outingArt(id);

  function depart() {
    const plan = key => {
      const route = () => show(art(), tag(key === "train" ? "青叶站 → 电车 → 公园" : "青叶站 → 公交车 → 公园"),
        note("你还没出发。告诉澪，打算提前查好下车后去公园的路线。"),
        choose("{道|みち}を{調|しら}べておこうと{思|おも}います。", "{道|みち}を{調|しら}べておきました。",
          "「おきました」表示已经查好。准备去做，用「おこうと思います」。", stop), change());
      const stop = () => show(art(), board("止まれ", true),
        note("第二天，下车后走到公园门前的路口。读路牌，选出此刻的动作。"),
        pair(button("继续往前走", () => retry("「止まれ」是「止まる」的命令形，先停下。")),
          button("立刻停下", wait)));
      const wait = () => show(art(), cue("{門|もん}の{前|まえ}にいますよ。", "我在大门前。"),
        note("你已经停下了。想请澪稍等，换成对朋友的礼貌请求。"),
        choose("ちょっと{待|ま}ってください。", "{待|ま}て！", "「待て」语气很强。平常请人稍等用「待ってください」。", () => confirm(key)), change());
      show(art(), note("给澪回消息，说出自己明天的打算。"),
        choose(line(key), line(key).replace("{行|い}こうと{思|おも}います", "{行|い}きました"),
          "「行きました」是在说过去。「行こうと思います」才是在说计划。", route, true), change());
    };
    const last = visits.u053 === "duet" ? "上次合奏结束时，" : visits.u053 === "portrait" ? "上次拍完合影时，" : "暑假快结束了，";
    show(art(), note(last + "澪约你和咲去湖边。选好明天的交通方式。"),
      cue("{公園|こうえん}の{門|もん}の{前|まえ}で{会|あ}いましょう。", "在公园门口会合吧。"),
      pair(button(ja("バス · 公交车"), () => plan("bus")), button(ja("{電車|でんしゃ} · 电车"), () => plan("train"))));
  }

  function signs() {
    const rest = key => show(art(), note("邀请咲一起去" + (key === "tree" ? "树下" : "公园") + "休息，别用长辈对孩子的语气。"),
      choose(line(key), line(key).replace("みましょう", "みなさい"), "「休みなさい」是给对方下指示。一起休息用「休みましょう」。", () => confirm(key), key === "park"), change());
    const spot = () => show(art(), saki("どこで{休|やす}みましょうか。", "我们去哪儿休息呢？"),
      pair(button("树下", () => rest("tree")), button("公园", () => rest("park"))));
    const family = () => show(art(), listening("{早|はや}く{戻|もど}りなさい。", "快回来。", "路旁家长的话"),
      note("孩子该怎么做？"), pair(button("赶快回来", spot),
        button("不要回来", () => retry("「戻りなさい」要求回来。强烈禁止回来才说「戻るな」。"))));
    const tell = () => show(board("ここで泳ぐな"), note("咲还没看见牌子。请她别在这里游泳。"),
      choose("ここでは{泳|およ}がないでください。", "ここで{泳|およ}ぎなさい。",
        "「泳ぎなさい」让对方去游。请求别做用「ないでください」。", family, true));
    const ticket = visits.u054 === "train" ? "收好电车票" : visits.u054 ? "收好公交车票" : "在公园门口会合";
    show(art(), tag(ticket + " · 沿河往湖边走"), board("ここで泳ぐな"),
      note("河边的牌子禁止哪件事？"),
      pair(button("在这里游泳", tell), button("在这里拍照", () => retry("「泳ぐ」是游泳，后面的「な」表示禁止。"))));
  }

  function photo() {
    const shoot = key => show(outingArt("u056", key), tag(key === "bridge" ? "取景 · 雨中的红桥" : "取景 · 云里的远山"),
      note("按下快门前，告诉澪即使下雨你也要拍眼前的景色。"),
      choose(line(key), line(key).replace("{降|ふ}っても", "{降|ふ}らなかったら"),
        "「降らなかったら」是如果没下雨。就算下雨也拍，用「降っても」。",
        () => show(outingArt("u056", key), note("这一张会印在明信片上。"),
          pair(primary("按下快门", () => confirm(key)), button("换个角度", frame))), key === "bridge"));
    const frame = () => show(art(), cue("{店|みせ}の{中|なか}から{写真|しゃしん}を{撮|と}りましょう。", "从店里拍照吧。"),
      note("窗边能看见两处风景，选一个作为明信片的画面。"),
      pair(button(ja("{橋|はし} · 红桥"), () => shoot("bridge")), button(ja("{山|やま} · 远山"), () => shoot("mountain"))));
    const rain = () => show(art(), tag("风大了 · 进店避雨"),
      note("明明特地带了相机，雨却越下越大。哪一句说出了遗憾？"),
      choose("カメラを{持|も}ってきたのに、{雨|あめ}が{強|つよ}くなりました。", "カメラを{持|も}ってきたので、{写真|しゃしん}を{撮|と}りました。",
        "「ので」说明原因。现实与预期不同，用「のに」。", frame));
    const where = visits.u055 === "tree" ? "树下" : visits.u055 ? "公园" : "河边";
    show(outingArt("u056", "clouds"), note("从" + where + "走到湖边，天色变了。听听澪在确认什么。"),
      listening("{雲|くも}が{増|ふ}えてきましたね。{雨|あめ}でも{写真|しゃしん}を{撮|と}りますか。", "云越来越多了。下雨也拍照吗？", "澪的问题"),
      pair(button("相机带了吗", () => retry("「雨でも」是就算下雨。澪问的是计划有没有变。")), button("下雨还拍吗", rain)));
  }

  function mail() {
    const view = visits.u056 || "bridge";
    const front = () => outingArt("u057", view);
    const write = key => {
      const mio = key === "mio";
      const prep = visits.u050 === "coffee" ? "冰咖啡" : visits.u050 === "tea" ? "冰红茶" : "饮料";
      const seal = () => show(postcard({ ...visits, u057: key }), note("翻面核对给" + (mio ? "澪" : "咲") + "的留言。寄出后，公寓里会留一份。"),
        pair(primary("贴邮票并寄出", () => confirm(key)), button("换收件人", recipient)));
      show(front(), tag(mio ? "澪さんへ" : "さきさんへ"),
        note(mio ? "澪在门口给你指了路。选一句合适的感谢语。" : "咲给大家做了" + prep + "。选一句合适的感谢语。"),
        choose(line(key), line(mio ? "saki" : "mio"), mio ? "指路是「道を教える」。" : "给大家做饮料是「飲み物を作る」。", seal, !mio),
        button("换收件人", recipient));
    };
    const recipient = () => show(front(), note("这张明信片想寄给谁？"), pair(button("寄给澪", () => write("mio")), button("寄给咲", () => write("saki"))));
    const why = () => show(front(), cue("どの{席|せき}がいいですか。", "您喜欢哪个座位？", "店员"),
      note("你想坐在窗边，因为能看见湖。向店员说明理由。"),
      choose("{湖|みずうみ}が{見|み}えるので、この{席|せき}にします。", "{湖|みずうみ}が{見|み}えるのに、この{席|せき}にします。",
        "能看见湖是选择这里的原因，接「ので」。", recipient));
    const use = () => show(front(), note("换个场景。你想夸这台相机用来拍山很方便。"),
      choose("このカメラは{山|やま}の{写真|しゃしん}を{撮|と}るのに{便利|べんり}です。", "{山|やま}の{写真|しゃしん}を{撮|と}ったのに、よく{見|み}えません。",
        "「撮るのに便利です」说明用途。「撮ったのに」是明明拍了却没看清。", why, true));
    show(front(), tag(!visits.u056 ? "店里的红桥明信片" : view === "bridge" ? "你拍下的红桥" : "你拍下的远山"),
      note("店员说的「のに」和「明明带了相机却……」意思一样吗？"),
      cue("このテーブルは{葉書|はがき}を{書|か}くのに{便利|べんり}です。", "这张桌子用来写明信片很方便。", "店员"),
      pair(button("在说桌子的用途", use), button("在抱怨结果", () => retry("看后面的「便利です」。这里评价的是写明信片是否方便。"))));
  }

  const begin = { u054: depart, u055: signs, u056: photo, u057: mail }[id];
  return begin;
}

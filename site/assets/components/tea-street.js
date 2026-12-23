import { el } from "../core/dom.js";
import { menu, order, shops, yen } from "../domain/market.js";
import { teaRoom } from "./menu-art.js";

export const viewOf = seat => el("div", { class: "tea-room", html: teaRoom(seat === "garden") });

// 第二天的临时选择只保留在当前场景，完成最后一句才写入手账。
export function renderStreet({ id, orders, area, status, control, primary, back, hint, prompt,
  ja, picture, product, confirmLine, commit }) {
  const [, , , , question, translation] = shops[id];
  const ask = () => prompt(question, translation);
  const grid = (...children) => el("div", { class: "shop-grid" }, children);
  const note = text => el("div", { class: "small" }, text);
  function show(...children) {
    status.textContent = "";
    area.replaceChildren(...children.filter(child => child != null));
  }
  const retry = reason => { status.textContent = reason; };
  const answers = (items, correct, reason, next) => items.map(line => control(ja(line),
    () => line === correct ? next() : retry(reason), "shop-answer"));
  function toggle(label, active, action, icon = null) {
    const button = control([icon, label], () => {
      status.textContent = "";
      active = !active;
      button.setAttribute("aria-pressed", String(active));
      action(active);
    }, "shop-item");
    button.setAttribute("aria-pressed", String(active));
    return button;
  }
  function seats(select) {
    return grid(control("坐在窗边", () => select("window")), control("坐在庭院旁", () => select("garden")));
  }

  if (id === "u027") {
    const rule = () => show(el("div", { class: "shop-plate" }, picture("shoes"),
      prompt("靴で入ってはいけません。", "不能穿鞋进去。")),
      grid(control("穿鞋进去", () => retry("听句尾的「いけません」。店员指了指门边的鞋柜。")),
        control("脱鞋放进鞋柜", () => show(viewOf("window"), note("两张桌子都空着。挑个位置，再问问能不能坐。"),
          seats(confirmLine), back()))), back());
    show(viewOf("window"), ask(), note("在门口停一下。怎么问能不能穿鞋进去？"),
      ...answers(["靴で入ってはいけません。", "靴で入ってもいいですか。"], "靴で入ってもいいですか。",
        "这句是在规定别人不能穿鞋。试试用疑问句询问许可。", rule), hint(order(id, "window").hint));
  }

  if (id === "u028") {
    const mix = drink => {
      let sugar = true, milk = true;
      const label = note("");
      const update = () => { label.textContent = menu[drink][1] + " · " + (sugar ? "加糖" : "无糖") + " · " + (milk ? "加奶" : "无奶"); };
      update();
      show(ask(), label, grid(toggle(ja("砂糖"), sugar, on => { sugar = on; update(); }),
        toggle(ja("牛乳"), milk, on => { milk = on; update(); })),
      primary("告诉店员 →", () => {
        if (sugar || milk) retry((sugar && milk ? "糖和牛奶" : sugar ? "糖" : "牛奶") + "还在配方里。点亮的配料会放进杯子。");
        else confirmLine(drink);
      }), hint("想喝原味，就点一下两种配料，去掉勾选。"), back());
    };
    show(ask(), grid(...["coffee", "tea"].map(k => product(k, false, () => mix(k)))));
  }

  if (id === "u029") {
    const tryOn = first => {
      const next = first === "red" ? "white" : "red";
      show(ask(), grid(product(first, false, null, "刚试过 · L 码太大"),
        product(next, false, () => confirmLine(next), "试这件 · M 码")),
      note("选右边那件，再告诉店员刚才试的哪一件太大了。"), back());
    };
    show(note("先试一件 L 码的衬衫。"), grid(...["red", "white"].map(k => product(k, false, () => tryOn(k)))),
      orders.u030 && orders.u029 ? note("改买另一种颜色会撤销原来的退换记录，按新小票重新结算。") : null);
  }

  if (id === "u030") {
    const shirt = orders.u029;
    const packingHint = order(id, shirt ? "swap" : "demo").hint;
    if (!shirt) {
      show(ask(), el("div", { class: "shop-plate" }, picture("red"), note("没有购衣小票，先借店里的样衣练习。")),
        primary("用样衣练习换码", () => confirmLine("demo")), el("a", { href: "#/unit/u029" }, "先去试衣间 →"));
      return;
    }
    let packed = false;
    const contents = note("随身清单 · 小票");
    let box = false;
    const update = () => {
      contents.textContent = "随身清单 · 小票" + (packed ? "、衬衫" : "") + (box ? "、盒子" : "");
    };
    const request = choice => packed ? confirmLine(choice) : retry("小票已经带好了。听听「買った物」指的是什么？");
    show(ask(), el("div", { class: "shop-plate slip" }, picture("slip"),
      note("已带小票 · " + menu[shirt][1] + " M　" + yen(menu[shirt][2]))),
    grid(toggle(ja(menu[shirt][0]), false, on => { packed = on; update(); }, picture(shirt)),
      toggle(ja("箱"), false, on => { box = on; update(); }, picture("box"))), contents,
    grid(control("换小一码", () => request("swap")), control("退货退款", () => request("refund"))), hint(packingHint));
  }

  if (id === "u031") {
    const write = seat => {
      const garden = seat === "garden";
      const opening = garden ? "静かで、" : "明るくて、";
      const ending = garden ? "広いです。" : "きれいです。";
      const finish = () => show(viewOf(seat), ask(), ja(opening + ending + "全然＿＿。"),
        ...answers(["うるさくないです。", "うるさいです。"], "うるさくないです。",
          "澪怕吵。要说一点也不吵，这里用「全然」搭配否定。", () => commit(seat)),
        note("选好最后一句，明信片就会收进本地手账。"), back());
      show(viewOf(seat), ask(), note(garden ? "庭院旁很安静，也很宽敞。" : "窗边很明亮，也很漂亮。"),
        ja("＿＿" + ending), ...answers(garden ? ["静かくて、", opening] : [opening, "明るいで、"], opening,
          garden ? "「静か」是な形容词，用「で」接下一个特点。" : "「明るい」去掉词尾「い」，再接「くて」。", finish),
        hint(order(id, seat).hint));
    };
    if (orders.u027) write(orders.u027);
    else show(viewOf("window"), note("还没去过茶屋？先选一个座位，想象你看到的景色。"), seats(write));
  }
}

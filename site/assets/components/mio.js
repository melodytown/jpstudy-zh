import { el } from "../core/dom.js";
import { journey, pageFor } from "../domain/first-act.js";
import { readNotes, saveNote } from "../storage/journal.js";
import { playText } from "../services/audio.js";
import { furiganaToRuby } from "./ruby.js";
import { panorama, portrait } from "./mio-scene.js";

const ids = Object.keys(journey);
const japanese = line => el("span", { class: "jp", lang: "ja", html: furiganaToRuby(line.ja) });
const plain = line => line.ja.replace(/\{([^|]+)\|[^}]+\}/g, "$1");
const play = (line, role = "default") => playText(plain(line), { role });

function reaction(answer) {
  const line = answer.reaction;
  return el("div", { class: "mio-reaction" },
    el("b", {}, "澪　"),
    el("button", { class: "mio-voice", title: "听澪的回信", onclick: () => play(line, "mio") }, "▶ ", japanese(line)),
    el("span", { class: "mio-zh" }, line.zh),
    el("div", { class: "small" }, answer.feedback));
}

function lines(notes) {
  return ids.map(id => ({ id, ...pageFor(id, notes) })).filter(p => p.answer && !p.answer.retry);
}

function journal(pages, current) {
  const box = el("dialog", { class: "travel-book", "aria-label": "旅途手账" });
  const close = () => box.close();
  const list = el("div", { class: "travel-list" });
  const next = ids.find(id => !pages.some(p => p.id === id));
  box.append(el("div", { class: "row" },
    el("h2", {}, "旅途手账"), el("span", { class: "spacer" }),
    el("button", { class: "ghost small", onclick: close }, "关闭")),
    el("div", { class: "small dim" }, pages.length
      ? "当前路线 · " + pages.length + " / " + ids.length + "　点日文重听对话。"
      : "试着回一句日语。澪会记住你的选择，你们的对话也会留在这里。"),
    list);
  for (const p of pages) {
    list.append(el("article", {},
      el("a", { href: "#/unit/" + p.id, onclick: close }, p.id.slice(1) + "　" + p.place + " ↗"),
      el("button", { class: "mio-voice", title: "听澪说", onclick: () => play(p, "mio") }, "澪　▶ ", japanese(p)),
      el("button", { class: "ghost", onclick: () => play(p.answer, "default") }, "我　▶ ", japanese(p.answer)),
      reaction(p.answer)));
  }
  if (next && next !== current) {
    box.append(el("a", { class: "btn", href: "#/unit/" + next, onclick: close },
      "补一封回信 · " + journey[next].place + " →"));
  } else if (!next) {
    box.append(el("a", { class: "btn", href: "#/challenge/c02", onclick: close }, "21 封回信已集齐 · 去篇末挑战 →"));
  }
  return box;
}

export async function mioScene(id, signal) {
  if (!Object.hasOwn(journey, id)) return null;
  let notes;
  try { notes = await readNotes(); } catch { notes = {}; }
  if (signal?.aborted) return null;
  const p = pageFor(id, notes);
  const card = el("section", { class: "mio", "aria-label": "和澪同行" });
  const openBook = el("button", { class: "mio-book", "aria-haspopup": "dialog", onclick() {
    const book = journal(lines(notes), id);
    card.append(book);
    book.addEventListener("close", () => book.remove(), { once: true });
    book.showModal();
  } });
  const face = el("span", { class: "mio-face", "aria-hidden": "true" });
  const translation = el("button", { class: "ghost small", "aria-pressed": "false", onclick() {
    const show = card.classList.toggle("translated");
    translation.setAttribute("aria-pressed", String(show));
    translation.textContent = show ? "收起译文" : "看译文";
  } }, "看译文");
  const buttons = el("div", { class: "mio-replies", role: "group", "aria-label": "选择日语回复" });
  const feedback = el("div", { class: "mio-feedback", role: "status" });
  const prev = p.from && pageFor(p.from, notes);
  const note = prev?.answer && !prev.answer.retry
    ? el("a", { class: "mio-origin", href: "#/unit/" + p.from }, "上次的回复 · " + p.from.slice(1) + " · ", japanese(prev.answer), " ↗")
    : null;
  card.append(el("div", { class: "mio-banner " + p.art },
    el("div", { class: "mio-art", html: panorama(p.art) }),
    el("div", { class: "mio-place" }, el("small", {}, p.time), el("strong", {}, p.place))),
    el("div", { class: "mio-body" },
      el("div", { class: "mio-meta" }, face, el("b", {}, "澪"), el("small", {}, "みお"),
        el("span", { class: "mio-fork" }, "由你决定"), el("div", { class: "spacer" }), openBook),
      note, el("div", { class: "mio-lead" }, p.lead),
      el("div", { class: "mio-ask" },
        el("button", { class: "mio-voice", title: "听澪说", onclick: () => play(p, "mio") }, "▶ ", japanese(p)), translation),
      el("span", { class: "mio-zh" }, p.zh), buttons, feedback));

  function draw(answer, retry = false) {
    openBook.textContent = "旅途手账　" + lines(notes).length + " / " + ids.length;
    face.innerHTML = portrait(retry ? "think" : answer ? "smile" : "hello");
    card.classList.toggle("mio-choice", !answer && p.replies.every(r => !r.retry));
    buttons.replaceChildren();
    feedback.replaceChildren();
    if (answer) {
      const change = el("button", { class: "ghost small", onclick: () => {
        draw(null);
        buttons.querySelector("button").focus({ preventScroll: true });
      } }, "重选");
      buttons.append(el("button", { class: "mio-sent", onclick: () => play(answer) },
        "我　▶ ", japanese(answer), el("span", { class: "mio-zh" }, answer.zh)), change);
      feedback.append(reaction(answer));
      if (id === "u020") {
        const first = pageFor("u000", notes).answer;
        feedback.append(el("div", { class: "mio-ending" }, first
          ? "还记得吗？你在站台只回了我一个词「" + first.ja + "」。现在，换我向你问路了。"
          : "夜色里，站台又亮起了灯。下一趟车，就由你来带路吧。"));
      }
      return;
    }
    for (const [i, reply] of p.replies.entries()) {
      const btn = el("button", { class: plain(reply).length > 8 ? "mio-option long" : "mio-option", onclick: async () => {
        if (reply.retry) {
          draw(null, true);
          feedback.append(el("b", {}, "澪　"), reply.feedback);
          buttons.children[i].classList.add("reconsider");
          buttons.children[i].focus({ preventScroll: true });
          return;
        }
        const controls = buttons.querySelectorAll("button");
        controls.forEach(b => b.disabled = true);
        try {
          notes = await saveNote(p.key, i);
        } catch {
          controls.forEach(b => b.disabled = false);
          feedback.textContent = "手账没能保存，请再试一次。";
          return;
        }
        if (signal?.aborted) return;
        draw(reply);
        buttons.querySelector("button").focus({ preventScroll: true });
      } }, japanese(reply), el("span", { class: "mio-zh" }, reply.zh));
      buttons.append(btn);
    }
  }
  draw(p.answer?.retry ? null : p.answer);
  return card;
}

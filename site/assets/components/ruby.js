import { el } from "../core/dom.js";

/** ruby: [[base, reading|null], ...] → DocumentFragment */
export function rubyFrag(ruby) {
  const frag = document.createDocumentFragment();
  for (const pair of ruby ?? []) {
    const [base, reading] = pair;
    if (!base) continue;
    if (reading) {
      const rt = el("rt", {}, reading);
      frag.append(el("ruby", {}, base, rt));
    } else {
      frag.append(document.createTextNode(base));
    }
  }
  return frag;
}

export function rubySpan(ruby, cls = "ja") {
  const span = el("span", { class: cls });
  span.append(rubyFrag(ruby));
  return span;
}

// OpenJLPT 的注音格式：{漢字|かんじ} → ruby HTML
export function furiganaToRuby(s) {
  const esc = (x) => x.replace(/&/g, "\u0026amp;").replace(/</g, "\u0026lt;");
  return esc(s).replace(/\{([^|{}]+)\|([^}]+)\}/g, "<ruby>$1<rt>$2</rt></ruby>");
}

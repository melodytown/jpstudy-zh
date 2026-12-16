import { fsrs, generatorParameters, Rating, createEmptyCard } from "../../../vendor/ts-fsrs.js";
export { createEmptyCard };
const scheduler = fsrs(generatorParameters({ enable_fuzz: true, enable_short_term: true }));

export { Rating };

export const RATING_LABEL = {
  [Rating.Again]: "完全忘了",
  [Rating.Hard]: "勉强想起",
  [Rating.Good]: "想起来了",
  [Rating.Easy]: "太简单",
};

/** @param {ReturnType<typeof createEmptyCard>} card @param {import("../../../vendor/ts-fsrs.js").Grade} rating @param {Date} now */
export function schedule(card, rating, now) {
  return scheduler.next(card, now, rating);
}

/** 预览四个评分各自的下次间隔，用于按钮上显示 */
export function preview(card) {
  try {
    const now = new Date();
    const log = scheduler.repeat(card, now);
    const out = {};
    for (const r of [Rating.Again, Rating.Hard, Rating.Good, Rating.Easy]) {
      const c = log[r]?.card;
      if (!c) continue;
      const days = (new Date(c.due).getTime() - now.getTime()) / 86400000;
      out[r] = days < 1 ? `${Math.max(1, Math.round(days * 1440))} 分钟后` : `${Math.round(days)} 天后`;
    }
    return out;
  } catch {
    return null;
  }
}

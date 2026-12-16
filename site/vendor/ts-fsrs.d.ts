// 本站使用的 ts-fsrs 接口。导入 v1 文件后，日期也可能为 ISO 字符串。
export interface Card {
  due: Date | string;
  last_review?: Date | string;
  state: 0 | 1 | 2 | 3;
  stability: number;
  difficulty: number;
  scheduled_days: number;
  reps: number;
  lapses: number;
  learning_steps: number;
}

export const Rating: { Again: 1; Hard: 2; Good: 3; Easy: 4 };
export type Grade = typeof Rating[keyof typeof Rating];
type Scheduled = { card: Card; log: object };
export function createEmptyCard(now?: Date): Card;
export function generatorParameters(options: { enable_fuzz: boolean; enable_short_term: boolean }): object;
export function fsrs(params: object): {
  next(card: Card, now: Date, rating: Grade): Scheduled;
  repeat(card: Card, now: Date): Record<Grade, Scheduled>;
};

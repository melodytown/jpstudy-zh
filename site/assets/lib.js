// 兼容旧的模块路径。新代码从对应模块直接导入。
export * from "./core/dom.js";
export * from "./core/resources.js";
export * from "./core/runtime.js";
export { dayStr as today } from "./core/date.js";
export * from "./components/ruby.js";
export * from "./components/audio-button.js";
export * from "./services/audio.js";
export * from "./services/tts.js";
export * from "./storage/database.js";

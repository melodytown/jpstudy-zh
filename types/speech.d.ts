// 补充当前 TypeScript DOM 库未声明的可选语音识别接口。
interface JapaneseSpeechRecognizer {
  lang: string;
  maxAlternatives: number;
  onresult: ((event: { results: SpeechRecognitionResultList }) => void) | null;
  onerror: (() => void) | null;
  onend: (() => void) | null;
  start(): void;
  abort(): void;
}

interface Window {
  SpeechRecognition?: new () => JapaneseSpeechRecognizer;
  webkitSpeechRecognition?: new () => JapaneseSpeechRecognizer;
}

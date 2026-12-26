#!/usr/bin/env python3
"""Synthesize missing Japanese audio for jpstudy using local Kokoro-82M (CPU, 0 VRAM).

Usage (using the kokoro-tts plugin venv):
  python scripts/synthesize-kokoro.py --scope kana,u000
  python scripts/synthesize-kokoro.py --scope act1
  python scripts/synthesize-kokoro.py --scope kana,u000,act1 --force

Scopes:
  - kana : 104 五十音 kana (carrier-sliced single-mora IPA synthesis)
  - u000 : 第 000 课 (station signs, Mio u000, c01 phrases p1/p6)
  - act1 : 第 001–020 课 (N5 第一幕 c01–c02 units, Mio u001–u020, p2 phrases, c01–c02 challenges, listening)
"""

from __future__ import annotations

import argparse
import hashlib
import json
import re
import shutil
import subprocess
import sys
import tempfile
import time
import types
import warnings
from pathlib import Path
from typing import Any

warnings.filterwarnings("ignore")

ROOT = Path(__file__).resolve().parent.parent
SITE_DIR = ROOT / "site"
DATA_DIR = SITE_DIR / "data"
MEDIA_DIR = SITE_DIR / "media"
TTS_AUDIO_JSON = DATA_DIR / "tts-audio.json"
MANIFEST_JSON = MEDIA_DIR / "manifest.json"

REPO_ID = "hexgrad/Kokoro-82M"
SAMPLE_RATE = 24000
DEFAULT_VOICE = "jf_alpha"
MIO_VOICE = "jf_nezumi"
MALE_VOICE = "jm_kumo"

ROLE_VOICES: dict[str, str] = {
    "default": DEFAULT_VOICE,
    "mio": MIO_VOICE,
    "male": MALE_VOICE,
}

SPEAKER_TO_ROLE: dict[str, str] = {
    "你": "default",
    "澪": "mio",
    "站员": "male",
    "职员": "male",
    "店员": "male",
    "司机": "male",
    "摊主": "male",
    "同伴": "male",
    "医生": "male",
    "房东": "male",
}

# Exact Kokoro Japanese IPA phonemes for all 104 kana.
# Tuned for isolated single-mora articulation with carrier-sliced synthesis.
KANA_PHONEMES: dict[str, str] = {
    # 清音 (46)
    "あ": "a", "い": "i", "う": "ɯ", "え": "e", "お": "o",
    "か": "ka", "き": "kʲi", "く": "kɯ", "け": "ke", "こ": "ko",
    "さ": "sa", "し": "ɕi", "す": "sɯ", "せ": "se", "そ": "so",
    "た": "ta", "ち": "ʨi", "つ": "ʦɯ", "て": "te", "と": "to",
    "な": "na", "に": "ɲi", "ぬ": "nɯ", "ね": "ne", "の": "no",
    "は": "ha", "ひ": "çi", "ふ": "ɸɯ", "へ": "he", "ほ": "ho",
    "ま": "ma", "み": "mʲi", "む": "mɯ", "め": "me", "も": "mo",
    "や": "ja", "ゆ": "jɯ", "よ": "jo",
    "ら": "ɾa", "り": "ɾʲi", "る": "ɾɯ", "れ": "ɾe", "ろ": "ɾo",
    "わ": "wa", "を": "o", "ん": "ɴ",
    # 濁音 (20)
    "が": "ɡa", "ぎ": "ɡʲi", "ぐ": "ɡɯ", "げ": "ɡe", "ご": "ɡo",
    "ざ": "ʣa", "じ": "ʥi", "ず": "ʣɯ", "ぜ": "ʣe", "ぞ": "ʣo",
    "だ": "da", "ぢ": "ʥi", "づ": "ʣɯ", "で": "de", "ど": "do",
    "ば": "ba", "び": "bʲi", "ぶ": "bɯ", "べ": "be", "ぼ": "bo",
    # 半濁音 (5)
    "ぱ": "pa", "ぴ": "pʲi", "ぷ": "pɯ", "ぺ": "pe", "ぽ": "po",
    # 拗音 (33)
    "きゃ": "kʲa", "きゅ": "kʲɯ", "きょ": "kʲo",
    "しゃ": "ɕa", "しゅ": "ɕɯ", "しょ": "ɕo",
    "ちゃ": "ʨa", "ちゅ": "ʨɯ", "ちょ": "ʨo",
    "にゃ": "ɲa", "にゅ": "ɲɯ", "にょ": "ɲo",
    "ひゃ": "hʲa", "ひゅ": "hʲɯ", "ひょ": "hʲo",
    "みゃ": "mʲa", "みゅ": "mʲɯ", "みょ": "mʲo",
    "りゃ": "ɾʲa", "りゅ": "ɾʲɯ", "りょ": "ɾʲo",
    "ぎゃ": "ɡʲa", "ぎゅ": "ɡʲɯ", "ぎょ": "ɡʲo",
    "じゃ": "ʥa", "じゅ": "ʥɯ", "じょ": "ʥo",
    "びゃ": "bʲa", "びゅ": "bʲɯ", "びょ": "bʲo",
    "ぴゃ": "pʲa", "ぴゅ": "pʲɯ", "ぴょ": "pʲo",
}

# Japanese flap /ɾ/ articulates much more cleanly after a brief phrase boundary than at raw BOS.
MID_CARRIER_KANA = {"ら", "り", "る", "れ", "ろ", "りゃ", "りゅ", "りょ"}

# Exact per-sentence reading overrides where Cutlet's G2P differs from textbook Japanese.
SPEAK_OVERRIDES: dict[str, str] = {
    "一、二、三、四、五、六、七、八、九、十。": "いち、に、さん、よん、ご、ろく、なな、はち、きゅう、じゅう。",
    "一、二、三、四、五。": "いち、に、さん、よん、ご。",
    "一行おきに書け。": "いちぎょうおきにかけ。",
    "体中がいたんでいた。": "からだじゅうがいたんでいた。",
    "彼女には男の子１人と女の子が２人いる。": "かのじょにはおとこのこひとりと、おんなのこがふたりいる。",
    "彼女は机の下で財布を見つけた。": "かのじょはつくえのしたでさいふをみつけた。",
    "あと一日だ。": "あといちにちだ。",
    "７月１日から仕事を始めます。": "しちがつついたちから仕事を始めます。",
    "ボールは丸い。": "ボールはまるい。",
    "このカレーは辛すぎる。": "このカレーはからすぎる。",
    "だから何？": "だからなに？",
    "___までの切符をください。": "、までの切符をください。",
    "___駅にはどの線で行けますか？": "、駅にはどの線で行けますか？",
    "___へはどう行けばいいですか？": "、へはどう行けばいいですか？",
}

# Reusable Japanese kanji/counter reading fixes for Cutlet (unidic-lite) G2P.
# Ordered from more specific compounds to general words.
JAPANESE_READING_RULES: list[tuple[str, str]] = [
    # Weekdays & 誕生日: Cutlet misreads 曜日/誕生日 as 〜ひ / にち instead of 〜び
    ("月曜日", "げつようび"),
    ("火曜日", "かようび"),
    ("水曜日", "すいようび"),
    ("木曜日", "もくようび"),
    ("金曜日", "きんようび"),
    ("土曜日", "どようび"),
    ("日曜日", "にちようび"),
    ("何曜日", "なんようび"),
    ("誕生日", "たんじょうび"),
    # Standard N5/textbook readings where Cutlet picks literary or wrong variants
    ("お母さん", "おかあさん"),
    ("外国人", "がいこくじん"),
    ("日本人", "にほんじん"),
    ("日本語", "にほんご"),
    ("日本", "にほん"),
    ("私", "わたし"),
    ("明日", "あした"),
    ("九時半", "くじはん"),
    ("九時", "くじ"),
    ("何時", "なんじ"),
    ("１２時", "じゅうにじ"),
    ("２時", "にじ"),
    ("四日", "よっか"),
    ("一階", "いっかい"),
    ("三階", "さんがい"),
    ("二十分", "にじゅっぷん"),
    ("一箱", "ひとはこ"),
    # Cutlet misreads 箱 as ばこ in standalone or particle-followed positions
    ("箱", "はこ"),
    # 何 + が/を/に/か/も: textbook readings
    ("何か", "なにか"),
    ("何も", "なにも"),
    ("何が", "なにが"),
    ("何を", "なにを"),
    ("何に", "なにに"),
]


def normalize_japanese_for_kokoro(text: str) -> str:
    text = text.strip()
    if text in SPEAK_OVERRIDES:
        return SPEAK_OVERRIDES[text]
    if text == "箱":
        return "はこ"
    out = text.replace("___", "、")
    for src, dst in JAPANESE_READING_RULES:
        if src in out:
            out = out.replace(src, dst)
    return out


def find_ffmpeg() -> str:
    exe = shutil.which("ffmpeg")
    if exe:
        return exe
    winget = Path.home() / "AppData/Local/Microsoft/WinGet/Links/ffmpeg.exe"
    if winget.exists():
        return str(winget)
    raise RuntimeError("ffmpeg not found on PATH.")


def short_hash(key: str) -> str:
    return hashlib.sha1(key.encode("utf-8")).hexdigest()[:10]


def load_pipeline():
    if "pyopenjtalk" not in sys.modules:
        sys.modules["pyopenjtalk"] = types.ModuleType("pyopenjtalk")
    from kokoro import KPipeline

    return KPipeline(lang_code="j", repo_id=REPO_ID, device="cpu")


def trim_and_normalize(audio, pad_start_ms: int = 35, pad_end_ms: int = 75, target_peak: float = 0.88):
    import numpy as np

    arr = np.asarray(audio, dtype=np.float32)
    if arr.size == 0:
        return arr
    peak = float(np.max(np.abs(arr)))
    if peak < 1e-4:
        return arr
    thresh = max(peak * 0.015, 0.004)
    idx = np.where(np.abs(arr) > thresh)[0]
    if idx.size > 0:
        pad_s = int(SAMPLE_RATE * pad_start_ms / 1000)
        pad_e = int(SAMPLE_RATE * pad_end_ms / 1000)
        start = max(0, int(idx[0]) - pad_s)
        end = min(arr.size, int(idx[-1]) + pad_e)
        arr = arr[start:end]
    peak = float(np.max(np.abs(arr)))
    if peak > 1e-4:
        arr = arr * (target_peak / peak)
    fade = min(int(SAMPLE_RATE * 0.005), arr.size // 4)
    if fade > 1:
        arr = arr.copy()
        arr[:fade] *= np.linspace(0.0, 1.0, fade, dtype=np.float32)
        arr[-fade:] *= np.linspace(1.0, 0.0, fade, dtype=np.float32)
    return arr


def _find_min_rms_index(wav, lo: int, hi: int, win: int = 240) -> int:
    import numpy as np

    lo = max(0, min(lo, len(wav) - 1))
    hi = max(lo + 1, min(hi, len(wav)))
    seg = wav[lo:hi]
    if len(seg) <= win:
        return (lo + hi) // 2
    sq = seg * seg
    cs = np.cumsum(np.insert(sq, 0, 0.0))
    rms = (cs[win:] - cs[:-win]) / win
    return lo + int(np.argmin(rms)) + win // 2


def synth_kana_carrier(pipe, phonemes: str, *, mid_carrier: bool = False, voice: str = DEFAULT_VOICE, speed: float = 0.95):
    """Synthesize a crisp single kana inside a multi-sentence carrier and slice at exact silence valleys."""
    import numpy as np

    prefix = "ʦɨɡʲi βa. " if mid_carrier else ""
    suffix = ". ʦɨɡʲi."
    seq = prefix + phonemes + suffix
    r = next(pipe.generate_from_tokens(seq, voice=voice, speed=speed))
    if r.audio is None:
        raise RuntimeError(f"Kokoro returned empty audio for kana {phonemes!r}")
    wav = np.asarray(r.audio, dtype=np.float32)
    dur = r.output.pred_dur.cpu().numpy()
    spu = len(wav) / float(dur.sum())

    pre_toks = [c for c in prefix if c in pipe.model.vocab]
    ph_toks = [c for c in phonemes if c in pipe.model.vocab]
    i0 = 1 + len(pre_toks)
    i1 = i0 + len(ph_toks)

    if prefix:
        cut_start = _find_min_rms_index(wav, int(dur[:max(1, i0 - 3)].sum() * spu), int(dur[:i0].sum() * spu))
    else:
        cut_start = 0
    cut_end = _find_min_rms_index(wav, int(dur[:i1].sum() * spu), int(dur[:min(len(dur) - 1, i1 + 4)].sum() * spu))

    clip = wav[cut_start:cut_end]
    peak = float(np.max(np.abs(clip))) if clip.size else 0.0
    if peak > 1e-4:
        thresh = max(peak * 0.015, 0.004)
        idx = np.where(np.abs(clip) > thresh)[0]
        if idx.size > 0:
            s = max(0, int(idx[0]) - int(SAMPLE_RATE * 0.020))
            e = min(clip.size, int(idx[-1]) + int(SAMPLE_RATE * 0.045))
            clip = clip[s:e]
        peak = float(np.max(np.abs(clip)))
        if peak > 1e-4:
            clip = clip * (0.88 / peak)
        fade_in = min(int(SAMPLE_RATE * 0.005), clip.size // 6)
        fade_out = min(int(SAMPLE_RATE * 0.025), clip.size // 4)
        clip = clip.copy()
        if fade_in > 1:
            clip[:fade_in] *= np.linspace(0.0, 1.0, fade_in, dtype=np.float32)
        if fade_out > 1:
            clip[-fade_out:] *= np.linspace(1.0, 0.0, fade_out, dtype=np.float32)
    return clip


def synth_audio(pipe, *, text: str | None = None, phonemes: str | None = None, mid_carrier: bool = False, voice: str = DEFAULT_VOICE, speed: float = 0.95):
    import numpy as np

    if phonemes is not None:
        return synth_kana_carrier(pipe, phonemes, mid_carrier=mid_carrier, voice=voice, speed=speed)
    assert text is not None
    chunks = [audio for _, _, audio in pipe(text, voice=voice, speed=speed) if audio is not None]
    if not chunks:
        raise RuntimeError(f"Kokoro returned empty audio for {text!r}")
    merged = np.concatenate([np.asarray(c, dtype=np.float32) for c in chunks])
    return trim_and_normalize(merged)


def write_mp3(audio, mp3_path: Path, ffmpeg_bin: str) -> int:
    import soundfile as sf

    mp3_path.parent.mkdir(parents=True, exist_ok=True)
    with tempfile.NamedTemporaryFile(suffix=".wav", delete=False) as tmp:
        tmp_wav = Path(tmp.name)
    try:
        sf.write(str(tmp_wav), audio, SAMPLE_RATE, subtype="PCM_16")
        cmd = [
            ffmpeg_bin, "-y", "-loglevel", "error",
            "-i", str(tmp_wav),
            "-ar", str(SAMPLE_RATE),
            "-ac", "1",
            "-b:a", "64k",
            "-codec:a", "libmp3lame",
            str(mp3_path),
        ]
        subprocess.run(cmd, check=True)
    finally:
        if tmp_wav.exists():
            tmp_wav.unlink()
    size = mp3_path.stat().st_size
    if size < 500:
        raise RuntimeError(f"Generated MP3 suspiciously small ({size} bytes): {mp3_path}")
    return size


def load_tts_registry() -> dict[str, Any]:
    if TTS_AUDIO_JSON.exists():
        data = json.loads(TTS_AUDIO_JSON.read_text(encoding="utf-8"))
        data.setdefault("items", {})
        data.setdefault("roles", {})
        return data
    return {
        "version": 1,
        "engine": "kokoro-82m",
        "defaultVoice": DEFAULT_VOICE,
        "voices": dict(ROLE_VOICES),
        "items": {},
        "roles": {},
    }


def load_first_act_mio_lines(unit_ids: list[str]) -> list[tuple[str, str]]:
    """Extract (plain_ja, role) lines from site/assets/domain/first-act.js via Node."""
    ids_json = json.dumps(unit_ids)
    js = (
        'import { journey } from "./site/assets/domain/first-act.js";'
        f"const ids = {ids_json};"
        'const strip = s => s.replace(/\\{([^|]+)\\|[^}]+\\}/g, "$1");'
        "const out = [];"
        "for (const id of ids) {"
        "  const stop = journey[id]; if (!stop) continue;"
        "  for (const sc of [stop.first, stop.other].filter(Boolean)) {"
        '    out.push([strip(sc.ja), "mio"]);'
        "    for (const r of sc.replies) {"
        "      if (r.retry) continue;"
        '      out.push([strip(r.ja), "default"]);'
        '      out.push([strip(r.reaction.ja), "mio"]);'
        "    }"
        "  }"
        "}"
        "console.log(JSON.stringify(out));"
    )
    proc = subprocess.run(["node", "--input-type=module", "-e", js], cwd=str(ROOT), capture_output=True, text=True, encoding="utf-8", check=True)
    return [(ja, role) for ja, role in json.loads(proc.stdout)]


def load_act2_scene_lines() -> list[tuple[str, str]]:
    """Extract all (plain_ja, role) lines from market.js, rail.js, coast.js, and trip-album.js."""
    js = (
        'import * as m from "./site/assets/domain/market.js";'
        'import * as r from "./site/assets/domain/rail.js";'
        'import * as c from "./site/assets/domain/coast.js";'
        'const strip = s => s.replace(/\\{([^|]+)\\|[^}]+\\}/g, "$1");'
        "const out = [];"
        'const mioShops = new Set(["u025", "u031"]);'
        "for (const [id, row] of Object.entries(m.shops)) {"
        '  out.push([row[4], mioShops.has(id) ? "mio" : "male"]);'
        "}"
        'out.push(["おはよう！今日は一人で大丈夫？", "mio"]);'
        'out.push(["飲み物の中で何が一番好きですか。", "mio"]);'
        'out.push(["靴で入ってはいけません。", "male"]);'
        'out.push(["今日はありがとう！", "mio"]);'
        "for (const [id, opts] of Object.entries(m.options)) {"
        "  for (const ch of opts) {"
        "    const o = m.order(id, ch);"
        '    out.push([o.line, "default"]);'
        '    out.push([o.reply, mioShops.has(id) ? "mio" : "male"]);'
        "  }"
        "}"
        "for (const stop of Object.values({ ...r.stops, ...c.coastStops })) {"
        "  for (const ch of Object.values(stop.choices)) {"
        '    out.push([strip(ch.line), "default"]);'
        "  }"
        "}"
        "console.log(JSON.stringify(out));"
    )
    proc = subprocess.run(["node", "--input-type=module", "-e", js], cwd=str(ROOT), capture_output=True, text=True, encoding="utf-8", check=True)
    lines = [(ja, role) for ja, role in json.loads(proc.stdout)]
    extra = [
        ("もう空港に着きましたか。", "mio"),
        ("バスに乗りましたか。", "mio"),
        ("もしもし、今どこですか。", "mio"),
        ("駅の前で待っています。", "default"),
        ("店の前で待っています。", "default"),
        ("一人ですか。", "mio"),
        ("まもなく中央です。青葉へは、ここで乗り換えてください。", "default"),
        ("ホテルは西の出口です。", "male"),
        ("電車を降りてから、西の出口から歩いてください。", "default"),
        ("もうホテルに着いた？", "mio"),
        ("荷物を置いた後で、食事に行きますか。", "mio"),
        ("あとで電話するね。", "mio"),
        ("次は電車だね。", "mio"),
        ("ホテルはもうすぐだね。", "mio"),
        ("ゆっくり休んでね。", "mio"),
        ("いってらっしゃい！", "mio"),
        ("はい、旅行で行きました。泳いだり、散歩したりしました。", "mio"),
        ("海の絵は一階、山の絵は二階です。", "default"),
        ("どこへ行きますか。", "mio"),
        ("海の絵を見に行きます。", "default"),
        ("山の絵を見に行きます。", "default"),
        ("午前は晴れでしょう。午後は雨でしょう。山は寒くなります。", "default"),
        ("誰が写真を見せますか。", "mio"),
        ("姉が見せます。", "default"),
        ("兄が見せます。", "default"),
        ("どうしてですか。", "mio"),
        ("もう準備はできましたか。", "mio"),
        ("テーブルの下に何かありますか。", "default"),
        ("ベッドの下に何かありますか。", "default"),
        ("どんな絵がありますか。", "mio"),
        ("明日の天気はどうかな。", "mio"),
        ("写真を見せてください。", "mio"),
        ("いい写真ですね。", "mio"),
        ("明日、忘れないでね。", "mio"),
        ("今度は、私を案内してください。", "mio"),
        ("ケーキを半分に切ってもらいました。", "default"),
        ("冷たいお茶を飲みました。", "default"),
        ("紅茶を飲みました。", "default"),
        ("コーヒーを飲みました。", "default"),
        ("パンとケーキを買いました。", "default"),
        ("お店は静かで、広かったです。", "default"),
        ("お店は明るくて、きれいでした。", "default"),
        ("赤いシャツを買いました。", "default"),
        ("白いシャツを買いました。", "default"),
        ("ホテルに着いた後で、ちょっと寝ました。", "default"),
        ("荷物を置いた後で、食事に行きました。", "default"),
        ("中央で電車を乗り換えました。", "default"),
        ("海の絵を見に行きました。", "default"),
        ("山の絵を見に行きました。", "default"),
        ("上着を持って、山に行きました。", "default"),
        ("雨が降りました。絵を見に行きました。", "default"),
        ("姉が写真を見せました。", "default"),
        ("兄が写真を見せました。", "default"),
        ("かばんはベッドの下にありました。", "default"),
    ]
    lines.extend(extra)
    return lines


def _is_kokoro_file(name: str | None) -> bool:
    return bool(name and name.startswith("kokoro-"))


def build_tasks(scopes: set[str], registry: dict[str, Any]) -> list[dict[str, Any]]:
    tasks: list[dict[str, Any]] = []
    seen: dict[tuple[str, str], dict[str, Any]] = {}  # (role, filename) -> task

    def add_task(task: dict[str, Any]) -> None:
        key = (task["role"], task["filename"])
        if key in seen:
            existing = seen[key]
            for k in task["keys"]:
                if k not in existing["keys"]:
                    existing["keys"].append(k)
            return
        seen[key] = task
        tasks.append(task)

    def make_text_task(scope_tag: str, text: str, *, role: str = "default", aliases: list[str] | None = None, label: str = "") -> None:
        text = text.strip()
        if not text:
            return
        voice = ROLE_VOICES.get(role, DEFAULT_VOICE)
        speed = 1.0 if role == "mio" else 0.95
        # Reuse existing registry filename if already registered under same role
        existing = registry["items"].get(text) if role == "default" else registry["roles"].get(role, {}).get(text)
        if existing:
            filename = existing
        else:
            prefix = f"kokoro-{scope_tag}" if role == "default" else f"kokoro-{scope_tag}-{role}"
            filename = f"{prefix}-{short_hash(f'{voice}|{text}')}.mp3"
        keys = [text]
        for a in aliases or []:
            a = a.strip()
            if a and a not in keys:
                keys.append(a)
        add_task({
            "kind": scope_tag,
            "filename": filename,
            "text": normalize_japanese_for_kokoro(text),
            "voice": voice,
            "speed": speed,
            "role": role,
            "keys": keys,
            "label": label or f"{scope_tag}:{text}",
        })

    if "kana" in scopes:
        kana_list = json.loads((DATA_DIR / "kana.json").read_text(encoding="utf-8"))
        for idx, k in enumerate(kana_list, 1):
            hira = k["hira"]
            kata = k["kata"]
            roma = k["roma"]
            if hira not in KANA_PHONEMES:
                raise KeyError(f"Missing phoneme mapping for kana {hira!r}")
            filename = f"kokoro-kana-{idx:03d}-{roma}.mp3"
            add_task({
                "kind": "kana",
                "filename": filename,
                "phonemes": KANA_PHONEMES[hira],
                "mid_carrier": hira in MID_CARRIER_KANA,
                "voice": DEFAULT_VOICE,
                "speed": 0.95,
                "role": "default",
                "keys": [hira, kata],
                "label": f"{hira}/{kata} ({roma})",
            })

    if "u000" in scopes:
        u000 = json.loads((DATA_DIR / "units/u000.json").read_text(encoding="utf-8"))
        for _arrow, word, kana_reading, _zh in u000.get("signs", []):
            make_text_task("u000", word, role="default", aliases=[kana_reading], label=f"u000-sign:{word}")
        for line, role in load_first_act_mio_lines(["u000"]):
            make_text_task("u000", line, role=role, label=f"u000-mio:{line}")
        phrases_data = json.loads((DATA_DIR / "phrases.json").read_text(encoding="utf-8"))
        for cat in phrases_data.get("phraseCats", []):
            if cat["id"] not in ("p1", "p6"):
                continue
            for item in cat.get("items", []):
                make_text_task("phrase", item["ja"], role="default", label=f"{cat['id']}:{item['ja']}")

    def add_unit_range_tasks(scope_tag: str, unit_ids: list[str], phrase_cat_ids: list[str], challenge_ids: list[str]) -> None:
        for uid in unit_ids:
            u = json.loads((DATA_DIR / f"units/{uid}.json").read_text(encoding="utf-8"))
            speakers = (u.get("lesson") or {}).get("roles")
            turns = (u.get("lesson") or {}).get("turns", 0)
            dialogue_roles: dict[str, str] = {}

            for idx, s in enumerate(u.get("sentences", [])):
                if s.get("audio") and not _is_kokoro_file(s.get("audio")):
                    continue
                role = "default"
                if idx < turns and speakers:
                    sp = speakers[idx % 2]
                    role = SPEAKER_TO_ROLE.get(sp, "default")
                    dialogue_roles[s["ja"]] = role
                make_text_task(scope_tag, s["ja"], role=role, label=f"{uid}:sent:{s['ja'][:18]}")

            for w in u.get("words", []):
                if not w.get("audio") or _is_kokoro_file(w.get("audio")):
                    make_text_task(scope_tag, w["w"], role="default", aliases=[w.get("r", "")], label=f"{uid}:word:{w['w']}")
                for ex in w.get("ex", []):
                    if ex.get("audio") and not _is_kokoro_file(ex.get("audio")):
                        continue
                    role = dialogue_roles.get(ex["ja"], "default")
                    make_text_task(scope_tag, ex["ja"], role=role, label=f"{uid}:ex:{ex['ja'][:18]}")

            lesson = u.get("lesson") or {}
            for sign in lesson.get("signs", []):
                _arrow, word, kana_reading = sign[0], sign[1], sign[2]
                make_text_task(scope_tag, word, role="default", aliases=[kana_reading], label=f"{uid}:sign:{word}")
            if lesson.get("model"):
                make_text_task(scope_tag, lesson["model"], role="default", label=f"{uid}:model")
            for ans in (lesson.get("swap") or {}).get("answers", []):
                make_text_task(scope_tag, ans, role="default", label=f"{uid}:swap")

            for d in u.get("drills", []):
                dtype = d.get("type")
                if dtype in ("listen", "speak"):
                    if d.get("audio") and not _is_kokoro_file(d.get("audio")):
                        continue
                    role = dialogue_roles.get(d["text"], "default")
                    make_text_task(scope_tag, d["text"], role=role, label=f"{uid}:drill:{d['text'][:18]}")
                elif dtype == "zh2ja" and d.get("place"):
                    make_text_task(scope_tag, d["ja"], role="default", label=f"{uid}:zh2ja")

        if phrase_cat_ids:
            phrases_data = json.loads((DATA_DIR / "phrases.json").read_text(encoding="utf-8"))
            for cat in phrases_data.get("phraseCats", []):
                if cat["id"] not in phrase_cat_ids:
                    continue
                for item in cat.get("items", []):
                    make_text_task("phrase", item["ja"], role="default", label=f"{cat['id']}:{item['ja']}")

        if challenge_ids:
            challenges = json.loads((DATA_DIR / "challenges.json").read_text(encoding="utf-8"))
            for ch in challenges:
                if ch.get("chapterId") not in challenge_ids:
                    continue
                for rd in (ch, ch.get("alternate")):
                    if not rd:
                        continue
                    for d in rd.get("drills", []):
                        dtype = d.get("type")
                        if dtype in ("listen", "speak"):
                            make_text_task(scope_tag, d["text"], role="default", label=f"ch:{ch['chapterId']}:{dtype}")
                        elif dtype == "zh2ja":
                            make_text_task(scope_tag, d["ja"], role="default", label=f"ch:{ch['chapterId']}:zh2ja")

    if "act1" in scopes:
        act1_ids = [f"u{n:03d}" for n in range(1, 21)]
        add_unit_range_tasks("act1", act1_ids, ["p2"], ["c01", "c02"])
        for line, role in load_first_act_mio_lines(act1_ids):
            make_text_task("act1", line, role=role, label=f"mio:{role}:{line[:18]}")

    if "act2" in scopes:
        act2_ids = [f"u{n:03d}" for n in range(21, 42)]
        add_unit_range_tasks("act2", act2_ids, ["p3", "p4", "p5"], ["c03", "c04"])
        for line, role in load_act2_scene_lines():
            make_text_task("act2", line, role=role, label=f"act2-scene:{role}:{line[:18]}")

    return tasks


def _lookup_audio(registry: dict[str, Any], text: str, role: str = "default") -> str | None:
    key = text.strip()
    if role != "default":
        hit = registry.get("roles", {}).get(role, {}).get(key)
        if hit:
            return hit
    return registry.get("items", {}).get(key)


def link_site_data(registry: dict[str, Any], scopes: set[str]) -> dict[str, int]:
    linked: dict[str, int] = {}

    if "kana" in scopes:
        kana_path = DATA_DIR / "kana.json"
        kana_list = json.loads(kana_path.read_text(encoding="utf-8"))
        count = 0
        for k in kana_list:
            f = _lookup_audio(registry, k["hira"])
            if f:
                k["audio"] = f
                count += 1
        kana_path.write_text(json.dumps(kana_list, ensure_ascii=False, separators=(",", ":")), encoding="utf-8")
        linked["kana"] = count

    if "u000" in scopes:
        u000_path = DATA_DIR / "units/u000.json"
        u000 = json.loads(u000_path.read_text(encoding="utf-8"))
        drill_count = 0
        for d in u000.get("drills", []):
            if d.get("type") in ("listen", "speak"):
                f = _lookup_audio(registry, d["text"])
                if f:
                    d["audio"] = f
                    drill_count += 1
        u000_path.write_text(json.dumps(u000, ensure_ascii=False, separators=(",", ":")), encoding="utf-8")
        linked["u000_drills"] = drill_count

    if "u000" in scopes or "act1" in scopes or "act2" in scopes:
        phrases_path = DATA_DIR / "phrases.json"
        phrases_data = json.loads(phrases_path.read_text(encoding="utf-8"))
        p_count = 0
        for cat in phrases_data.get("phraseCats", []):
            for it in cat.get("items", []):
                f = _lookup_audio(registry, it["ja"])
                if f:
                    it["audio"] = f
                    p_count += 1
        phrases_path.write_text(json.dumps(phrases_data, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
        linked["phrases"] = p_count

    def link_unit_range(label_prefix: str, unit_ids: list[str], challenge_ids: list[str]) -> None:
        sent_linked = 0
        ex_linked = 0
        drill_linked = 0
        unit_sentence_audio: dict[tuple[str, str], str] = {}

        for uid in unit_ids:
            upath = DATA_DIR / f"units/{uid}.json"
            u = json.loads(upath.read_text(encoding="utf-8"))
            speakers = (u.get("lesson") or {}).get("roles")
            turns = (u.get("lesson") or {}).get("turns", 0)
            dialogue_audio: dict[str, str] = {}

            for idx, s in enumerate(u.get("sentences", [])):
                if s.get("audio") and not _is_kokoro_file(s.get("audio")):
                    unit_sentence_audio[(uid, s["ja"])] = s["audio"]
                    continue
                role = SPEAKER_TO_ROLE.get(speakers[idx % 2], "default") if (idx < turns and speakers) else "default"
                f = _lookup_audio(registry, s["ja"], role)
                if f:
                    s["audio"] = f
                    sent_linked += 1
                    unit_sentence_audio[(uid, s["ja"])] = f
                    if idx < turns:
                        dialogue_audio[s["ja"]] = f

            for w in u.get("words", []):
                if not w.get("audio") or _is_kokoro_file(w.get("audio")):
                    f = _lookup_audio(registry, w["w"])
                    if f:
                        w["audio"] = f
                for ex in w.get("ex", []):
                    if ex.get("audio") and not _is_kokoro_file(ex.get("audio")):
                        continue
                    f = dialogue_audio.get(ex["ja"]) or _lookup_audio(registry, ex["ja"])
                    if f:
                        ex["audio"] = f
                        ex_linked += 1

            for d in u.get("drills", []):
                dtype = d.get("type")
                if dtype in ("listen", "speak"):
                    if d.get("audio") and not _is_kokoro_file(d.get("audio")):
                        continue
                    f = dialogue_audio.get(d["text"]) or _lookup_audio(registry, d["text"])
                    if f:
                        d["audio"] = f
                        drill_linked += 1
                elif dtype == "zh2ja" and d.get("place"):
                    f = _lookup_audio(registry, d["ja"])
                    if f:
                        d["audio"] = f
                        drill_linked += 1

            upath.write_text(json.dumps(u, ensure_ascii=False, separators=(",", ":")), encoding="utf-8")

        linked[f"{label_prefix}_sentences"] = sent_linked
        linked[f"{label_prefix}_word_ex"] = ex_linked
        linked[f"{label_prefix}_drills"] = drill_linked

        if challenge_ids:
            ch_path = DATA_DIR / "challenges.json"
            challenges = json.loads(ch_path.read_text(encoding="utf-8"))
            ch_linked = 0
            for ch in challenges:
                if ch.get("chapterId") not in challenge_ids:
                    continue
                for rd in (ch, ch.get("alternate")):
                    if not rd:
                        continue
                    for d in rd.get("drills", []):
                        dtype = d.get("type")
                        if dtype in ("listen", "speak"):
                            f = _lookup_audio(registry, d["text"])
                            if f:
                                d["audio"] = f
                                ch_linked += 1
                        elif dtype == "zh2ja":
                            f = _lookup_audio(registry, d["ja"])
                            if f:
                                d["audio"] = f
                                ch_linked += 1
            ch_path.write_text(json.dumps(challenges, ensure_ascii=False, separators=(",", ":")), encoding="utf-8")
            linked[f"{label_prefix}_challenges"] = ch_linked

        lst_path = DATA_DIR / "listening.json"
        listening = json.loads(lst_path.read_text(encoding="utf-8"))
        lst_linked = 0
        id_set = set(unit_ids)
        for it in listening:
            if it.get("unitId") not in id_set:
                continue
            if it.get("audio") and not _is_kokoro_file(it.get("audio")):
                continue
            f = unit_sentence_audio.get((it["unitId"], it["text"])) or _lookup_audio(registry, it["text"])
            if f:
                it["audio"] = f
                lst_linked += 1
        lst_path.write_text(json.dumps(listening, ensure_ascii=False, separators=(",", ":")), encoding="utf-8")
        linked[f"{label_prefix}_listening"] = lst_linked

    if "act1" in scopes:
        link_unit_range("act1", [f"u{n:03d}" for n in range(1, 21)], ["c01", "c02"])
    if "act2" in scopes:
        link_unit_range("act2", [f"u{n:03d}" for n in range(21, 42)], ["c03", "c04"])

    return linked


def main() -> None:
    parser = argparse.ArgumentParser(description="Synthesize Japanese audio via Kokoro-82M.")
    parser.add_argument("--scope", default="kana,u000", help="Comma-separated scopes: kana, u000, act1")
    parser.add_argument("--force", action="store_true", help="Regenerate existing MP3 files")
    args = parser.parse_args()

    scopes = {s.strip() for s in args.scope.split(",") if s.strip()}
    ffmpeg_bin = find_ffmpeg()
    registry = load_tts_registry()
    tasks = build_tasks(scopes, registry)
    manifest = json.loads(MANIFEST_JSON.read_text(encoding="utf-8")) if MANIFEST_JSON.exists() else {}

    t0 = time.perf_counter()
    pipe = None
    generated = 0
    skipped = 0
    total_bytes = 0
    total_duration = 0.0

    for i, task in enumerate(tasks, 1):
        filename = task["filename"]
        mp3_path = MEDIA_DIR / filename

        if mp3_path.exists() and not args.force:
            size = mp3_path.stat().st_size
            skipped += 1
        else:
            if pipe is None:
                pipe = load_pipeline()
            audio = synth_audio(
                pipe,
                text=task.get("text"),
                phonemes=task.get("phonemes"),
                mid_carrier=bool(task.get("mid_carrier", False)),
                voice=task["voice"],
                speed=task["speed"],
            )
            dur = len(audio) / float(SAMPLE_RATE)
            if dur < 0.10 or dur > 15.0:
                print(f"[WARN] Unusual duration {dur:.2f}s for {task['label']}", file=sys.stderr)
            size = write_mp3(audio, mp3_path, ffmpeg_bin)
            generated += 1
            total_duration += dur
            if generated % 25 == 0 or generated == 1:
                print(f"[{i}/{len(tasks)}] generated {filename} ({size/1024:.1f} KB, {dur:.2f}s) - {task['label']}")

        total_bytes += size
        manifest[filename] = size

        role = task["role"]
        if role == "default":
            for k in task["keys"]:
                registry["items"][k] = filename
        else:
            role_map = registry["roles"].setdefault(role, {})
            for k in task["keys"]:
                role_map[k] = filename

    manifest_sorted = {k: manifest[k] for k in sorted(manifest)}
    MANIFEST_JSON.write_text(json.dumps(manifest_sorted, ensure_ascii=False, separators=(",", ":")), encoding="utf-8")

    registry["items"] = {k: registry["items"][k] for k in sorted(registry["items"])}
    for r in list(registry["roles"]):
        registry["roles"][r] = {k: registry["roles"][r][k] for k in sorted(registry["roles"][r])}
    TTS_AUDIO_JSON.write_text(json.dumps(registry, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")

    linked = link_site_data(registry, scopes)
    elapsed = time.perf_counter() - t0

    report = {
        "scopes": sorted(scopes),
        "tasks": len(tasks),
        "generated": generated,
        "skipped": skipped,
        "totalKB": round(total_bytes / 1024, 1),
        "avgKB": round(total_bytes / 1024 / max(len(tasks), 1), 1),
        "audioDurationSec": round(total_duration, 1),
        "elapsedSec": round(elapsed, 1),
        "linked": linked,
    }
    print(json.dumps(report, ensure_ascii=False, indent=2))


if __name__ == "__main__":
    main()

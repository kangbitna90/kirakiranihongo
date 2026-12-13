#!/usr/bin/env python3
"""새 일본어 예문 mp3 한 개를 기존 audio/ 파일과 같은 규격으로 만든다.

기존 음성을 만들 때 쓴 방법(edge-tts + ffmpeg) 그대로입니다.
  edge-tts ja-JP-NanamiNeural 로 원본 mp3
    -> silencedetect(-45dB, 0.15초) 로 발화 시작/끝을 찾고
    -> 앞 0.10초·뒤 0.25초만 남겨 24kHz 모노 32kbps mp3 로 다시 인코딩

파일 경로는 앱의 ttsHash()와 같은 규칙입니다.
  audio/<해시 앞 2글자>/<해시>.mp3
  해시 = FNV-1a 64bit(UTF-8 원문·가나) -> base36

준비: pip install edge-tts / ffmpeg
쓰기: python tools/make_audio.py "取引先の担当者を上司に紹介し、名刺を交換した。"

이 스크립트는 edge-tts 실행을 위해 asyncio 를 씁니다.
"""
import asyncio
import os
import re
import subprocess
import sys

VOICE = "ja-JP-NanamiNeural"
LEAD, TAIL, NOISE = 0.10, 0.25, "-45dB"


def tts_hash(text):
    n = 0xCBF29CE484222325
    for b in text.encode("utf-8"):
        n = ((n ^ b) * 0x100000001B3) & 0xFFFFFFFFFFFFFFFF
    if n == 0:
        n = 1
    digits = "0123456789abcdefghijklmnopqrstuvwxyz"
    out = ""
    while n:
        n, r = divmod(n, 36)
        out = digits[r] + out
    return out


def analyse(src):
    """(전체 길이, 발화 시작, 발화 끝) 초"""
    r = subprocess.run(["ffmpeg", "-i", src, "-af", "silencedetect=noise=%s:d=0.15" % NOISE,
                        "-f", "null", "-"], capture_output=True, text=True)
    err = r.stderr
    m = re.search(r"Duration: (\d+):(\d+):([\d.]+)", err)
    if not m:
        return None, 0.0, 0.0
    dur = int(m.group(1)) * 3600 + int(m.group(2)) * 60 + float(m.group(3))
    starts = [float(x) for x in re.findall(r"silence_start: ([\d.]+)", err)]
    ends = [float(x) for x in re.findall(r"silence_end: ([\d.]+)", err)]
    speech_start = ends[0] if (starts and starts[0] < 0.01 and ends) else 0.0
    speech_end = dur
    if starts and (len(ends) < len(starts) or ends[-1] >= dur - 0.06):
        speech_end = starts[-1]
    return dur, speech_start, speech_end


def synth(text, dst):
    import edge_tts
    asyncio.run(edge_tts.Communicate(text, VOICE).save(dst))


def encode(src, dst, start, end):
    os.makedirs(os.path.dirname(dst), exist_ok=True)
    tmp = dst + ".part"
    args = ["ffmpeg", "-y", "-loglevel", "error", "-ss", "%.3f" % start, "-to", "%.3f" % end,
            "-i", src, "-ac", "1", "-ar", "24000", "-codec:a", "libmp3lame", "-b:a", "32k",
            "-write_xing", "0", "-id3v2_version", "0", "-map_metadata", "-1", "-f", "mp3", tmp]
    r = subprocess.run(args, capture_output=True, text=True)
    if r.returncode != 0 or os.path.getsize(tmp) < 1000:
        if os.path.exists(tmp):
            os.unlink(tmp)
        raise SystemExit("encode failed: " + r.stderr[-300:])
    os.replace(tmp, dst)


def main():
    if len(sys.argv) < 2:
        raise SystemExit('usage: python tools/make_audio.py "일본어 예문"')
    text = sys.argv[1]
    h = tts_hash(text)
    dst = sys.argv[2] if len(sys.argv) > 2 else "audio/%s/%s.mp3" % (h[:2], h)
    src = dst + ".raw.mp3"
    synth(text, src)
    dur, ss, se = analyse(src)
    if not dur:
        raise SystemExit("could not read the raw mp3")
    a0, a1 = max(0.0, ss - LEAD), min(dur, se + TAIL)
    if a1 - a0 < 0.35:  # 너무 짧게 잘렸으면 원본 그대로
        a0, a1 = 0.0, dur
    encode(src, dst, a0, a1)
    os.remove(src)
    print("%s  hash=%s  %.3fs (speech %.3f~%.3f)  %d bytes"
          % (dst, h, a1 - a0, ss, se, os.path.getsize(dst)))


if __name__ == "__main__":
    main()

"""data/vocab/n{1..5}.js 전수 검사.

행 = [표기, 읽기, 뜻, 들어간 상용한자, 예문 조각, 예문 번역, 급수 출처]
  · 칸이 7개인가, 꼭 있어야 하는 칸이 비어 있지 않은가
  · 한국어 뜻과 예문 번역에 영어 알파벳이 남아 있지 않은가
  · 예문 조각이 [[표기, 읽기], ...] 모양이고, 한자가 든 조각에는 히라가나 읽기가 있는가
  · 같은 표기|읽기가 두 번 나오지 않는가 (급수 사이 포함)
  · 들어간 상용한자 칸이 표기와 data/index.js 의 상용한자에 맞는가
  · data/vocab/count.js 의 수와 파일의 행 수가 맞는가, 급수별 최소 기준을 넘는가

실행: python tools/check_vocab.py
"""
import glob, json, os, re, sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
# 급수별 기준. 2026-12-13 에 N3 2,126→2,100(덜 핵심적인 보강 단어 26개 정리), N2 2,074→2,100(새 단어 26개)으로
# 맞췄다. 2026-12-17 에 N2·N4 에 겹쳐 있던 沿い(ぞい)를 N2 에만 두기로 하고(사용자 결정), N4 에는 같은 N4
# 〜方 계열의 作り方(つくりかた)을 새로 넣어 900개를 그대로 맞췄다.
TARGET = {5: 800, 4: 900, 3: 2100, 2: 2100, 1: 3100}
# 일부러 두 급수(N4·N2)에 함께 둔 단어 (2026-12-13 결정, app.js VDUP 와 개수를 맞출 것)
DUP_OK = {'紹介|しょうかい', '招待|しょうたい'}
KANJI = re.compile(r'[\u4e00-\u9fff]')
KANA = re.compile(r'^[\u3041-\u309f\u30a1-\u30fa\u30fc\u309d\u309e]*$')
LATIN = re.compile(r'[A-Za-z]')
LOAN = ('TV',)  # 한국어에서 그대로 쓰는 말 (텔레비전)


def latin(s):
    for w in LOAN:
        s = s.replace(w, '')
    return LATIN.search(s)
errs, warn = [], []


def load(path, n):
    s = open(path, encoding='utf-8').read().strip()
    head = f'VB({n},'
    if not s.startswith(head) or not s.endswith(');'):
        errs.append(f'{path}: VB({n},…) 모양이 아닙니다')
        return []
    return json.loads(s[len(head):s.rindex(')')])


def main():
    K = json.loads((lambda s: s[s.index('['):s.rindex(']') + 1])(open(f'{ROOT}/data/index.js', encoding='utf-8').read()))
    lv = {r[0]: r[1] for r in K}
    cnt = json.loads(open(f'{ROOT}/data/vocab/count.js', encoding='utf-8').read().split(',', 1)[1].rstrip(');\n'))
    seen = {}
    total = 0
    for l in range(1, 6):
        rows = load(f'{ROOT}/data/vocab/n{l}.js', l)
        if len(rows) != cnt.get(str(l)):
            errs.append(f'N{l}: count.js={cnt.get(str(l))} 인데 파일은 {len(rows)}행')
        for i, w in enumerate(rows):
            at = f'N{l} {i + 1}번째 {w[0] if w else "?"}'
            if not isinstance(w, list) or len(w) != 7:
                errs.append(f'{at}: 칸이 7개가 아닙니다 ({len(w) if w else 0})')
                continue
            surf, read, mean, han, toks, kor, src = w
            if not surf or not read or not mean or not toks or not kor:
                errs.append(f'{at}: 빈 칸이 있습니다')
            if not isinstance(src, int) or src not in (0, 1):
                errs.append(f'{at}: 급수 출처 칸이 0/1 이 아닙니다 ({src})')
            if latin(str(mean)):
                errs.append(f'{at}: 뜻에 영어가 남아 있습니다: {mean}')
            if latin(str(kor)):
                errs.append(f'{at}: 예문 번역에 영어가 남아 있습니다: {kor}')
            if not isinstance(toks, list) or not toks:
                errs.append(f'{at}: 예문 조각이 비었습니다')
                continue
            for k, t in enumerate(toks):  # 셋째 칸 1 = 앞 조각과 한 낱말(첫 조각에는 못 붙음)
                if not (isinstance(t, list) and (len(t) == 2 or (len(t) == 3 and t[2] == 1 and k)) and isinstance(t[0], str) and t[0]):
                    errs.append(f'{at}: 예문 조각 모양이 틀렸습니다: {t}')
                    break
                if KANJI.search(t[0]):
                    if not t[1]:
                        errs.append(f'{at}: 한자 조각에 읽기가 없습니다: {t[0]}')
                    elif not KANA.match(t[1]):
                        errs.append(f'{at}: 읽기가 히라가나가 아닙니다: {t[0]} {t[1]}')
            if KANJI.search(surf) and not read:
                warn.append(f'{at}: 표제어 읽기가 비었습니다')
            for c in han:
                if c not in surf:
                    errs.append(f'{at}: 상용한자 칸의 {c} 가 표제어에 없습니다')
                elif c not in lv:
                    warn.append(f'{at}: {c} 가 data/index.js 상용한자에 없습니다')
            if KANJI.search(surf) and not han:
                warn.append(f'{at}: 상용한자 칸이 빕니다 (앱 한자 목록에 없는 글자)')
            key = surf + '|' + read
            if key in seen and key in DUP_OK:
                pass
            elif key in seen:
                errs.append(f'{at}: {seen[key]} 와(과) 같은 단어입니다 ({key})')
            else:
                seen[key] = f'N{l}'
            total += 1
        got = len(rows)
        if got < TARGET[l]:
            errs.append(f'N{l}: {got}개 — 목표 {TARGET[l]}개에 모자랍니다')
        print(f'N{l}: {got:>5}개  (기준 {TARGET[l]}개)')
    print(f'합계 {total}개 · 단어 {len(seen)}종')
    for w in warn[:5]:
        print('주의:', w)
    if warn:
        print(f'주의 {len(warn)}건')
    if errs:
        print(f'\n잘못 {len(errs)}건')
        for e in errs[:40]:
            print(' -', e)
        sys.exit(1)
    print('\n모든 검사 통과')


if __name__ == '__main__':
    main()

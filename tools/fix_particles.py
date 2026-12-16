# -*- coding: utf-8 -*-
"""예문의 조사 は(와)·へ(에) 를 사전(UniDic)으로 확인해 data/k/*.js 의 가나 덩어리를 나눈다.

  한글 독음(app.js koYomi · build_static.py ko_yomi)은 「は」 한 글자짜리 조각을 조사로 읽는다.
  "たちはブラジルから" 처럼 조사가 덩어리 한가운데 있으면 규칙만으로는 알 수 없으므로,
  사전이 ワ·エ 로 읽는 は·へ 를 따로 떼어 ["たち",""],["は",""],["ブラジルから",""] 로 저장한다.
  반대로 「このはさみ」「がはっきり」처럼 낱말 첫 글자인 は 를 조사로 잘못 읽는 곳은
  は 앞에서 덩어리를 나눠 규칙이 걸리지 않게 한다. 문장 글자는 한 자도 바꾸지 않는다.

  준비:  pip install fugashi ; pip download unidic-lite --no-binary :all: --no-deps 후 압축 풀기
  실행:  python tools/fix_particles.py <unidic_lite/dicdir 경로>          (검사만, 틀린 곳 출력)
         python tools/fix_particles.py <unidic_lite/dicdir 경로> --write  (data/k 고치기)
  고친 뒤에는 python tools/build_static.py kanji 로 정적 페이지를 다시 만든다.
"""
import sys, json, glob, os

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
_argv, sys.argv = sys.argv, [sys.argv[0], 'none']
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import build_static as B
sys.argv = _argv

# 사전이 가를 수 없는 낱말: 한자와 오쿠리가나를 한 덩어리로 묶어 둔다 (浅はか 의 は 는 조사가 아니다)
MERGE = {('浅', 'はか'): ('浅はか', 'あさはか')}


def dict_marks(tagger, sent):
    """사전이 ワ·エ 로 읽는 は·へ 의 글자 위치"""
    out, pos = set(), 0
    for w in tagger(sent):
        s = w.surface
        i = sent.index(s, pos)
        pos = i + len(s)
        pron = w.feature[9] if len(w.feature) > 9 else ''
        if len(pron) == len(s):
            out.update(i + j for j, c in enumerate(s) if (c, pron[j]) in (('は', 'ワ'), ('へ', 'エ')))
    return out


def rule_marks(segs):
    """지금 규칙(_split_kana)이 조사로 읽는 は·へ 의 글자 위치"""
    out, off, prev = set(), 0, None
    for t, r in segs:
        if r == '':
            o = off
            for piece, is_p in B._split_kana(t, prev is not None and (B._is_kanji(prev[-1]) or B._is_kata(prev[-1]))):
                if is_p and piece[0] in 'はへ':
                    out.add(o)
                o += len(piece)
                prev = piece
        else:
            prev = t
        off += len(t)
    return out


def split_at(segs, cuts):
    """가나 덩어리를 문장 안 글자 위치 cuts 에서 나눈다"""
    out, off = [], 0
    for t, r in segs:
        if r == '':
            a = 0
            for c in sorted(c - off for c in cuts if off < c < off + len(t)):
                out.append([t[a:c], ''])
                a = c
            out.append([t[a:], ''])
        else:
            out.append([t, r])
        off += len(t)
    return out


def fix(tagger, segs):
    segs = [list(s) for s in segs]
    for i in range(len(segs) - 1):
        m = MERGE.get((segs[i][0], segs[i + 1][0][:2]))
        if m and segs[i + 1][1] == '':
            rest = segs[i + 1][0][2:]
            segs[i:i + 2] = [list(m)] + ([[rest, '']] if rest else [])
            break
    sent = ''.join(t for t, _ in segs)
    want = dict_marks(tagger, sent)
    kana, off = set(), 0
    for t, r in segs:
        if r == '':
            kana.update(range(off, off + len(t)))
        off += len(t)
    want &= kana
    have = rule_marks(segs)
    if want == have:
        return segs, True
    cuts = set()
    for o in want - have:          # 조사인데 못 읽은 곳: は 를 따로 뗀다
        cuts.update((o, o + 1))
    for o in have - want:          # 조사가 아닌데 읽은 곳: は 앞에서 나눈다
        cuts.add(o)
    segs = split_at(segs, cuts)
    return segs, rule_marks(segs) == want


def main():
    if len(sys.argv) < 2:
        sys.exit(__doc__)
    import fugashi
    dic = sys.argv[1]
    tagger = fugashi.GenericTagger(f'-d {dic} -r {dic}/mecabrc')
    write = '--write' in sys.argv
    changed = left = 0
    for f in sorted(glob.glob(f'{ROOT}/data/k/*.js')):
        raw = open(f, encoding='utf-8').read()
        d = json.loads(raw[raw.index('(') + 1:raw.rindex(')')])
        dirty = False
        for xi, x in enumerate(d.get('x', [])):
            new, ok = fix(tagger, x['ja'])
            if not ok:
                left += 1
                print('못 고침', d['c'], xi, ''.join(t for t, _ in x['ja']))
            if new != x['ja']:
                assert ''.join(t for t, _ in new) == ''.join(t for t, _ in x['ja'])
                print(d['c'], xi, B.ko_yomi(x['ja']), '→', B.ko_yomi(new))
                x['ja'], dirty = new, True
                changed += 1
        if dirty and write:
            with open(f, 'w', encoding='utf-8', newline='') as o:
                o.write(raw[:raw.index('(') + 1] + json.dumps(d, ensure_ascii=False, separators=(',', ':')) + raw[raw.rindex(')'):])
    print(f'고칠 예문 {changed}개, 못 고친 예문 {left}개' + ('' if write else ' (검사만 함: --write 로 저장)'))


if __name__ == '__main__':
    main()

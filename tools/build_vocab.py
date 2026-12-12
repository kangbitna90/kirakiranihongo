"""단어 회독(#/vocab) 화면이 읽는 급수별 단어 파일을 만든다.

data/k/*.js 의 예시 단어(x)를 모아 같은 단어(표기+읽기)를 하나로 합치고,
data/vocab/n{1..5}.js 로 나눠 쓴다. 단어 급수는 tools/jlpt/n*.csv (Jonathan Waller 의
tanos.co.uk 목록, CC BY · open-anki-jlpt-decks 정리, MIT) 와 표기·읽기로 맞춰 정한다.
목록에 없는 단어만 "단어에 든 상용한자 중 가장 어려운 한자의 급수"로 추정한다
(예: 毎朝 = 毎 N5 + 朝 N4 → N4). 추정한 단어는 행 끝에 0 을 붙여 화면에 표시한다.

 보강 단어는 tools/vocab_extra/n{1..5}.json (tools/vocab_extra/src/n{1..5}.tsv 에서
tools/make_vocab_extra.py 로 만든다) 에서 읽어, 예문 단어 뒤에 급수별로 더한다. 보강 단어의
급수는 목록·표준 어휘로 정한 것이라 행 끝에 1 을 붙인다 (0 은 한자 급수로 추정한 단어).

실행: python tools/build_vocab.py
data/k/*.js 나 tools/vocab_extra/*.json 를 고친 뒤에는 다시 돌려야 회독 화면에 반영된다.
"""
import csv, glob, json, os, re

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))


def load():
    s = open(f'{ROOT}/data/index.js', encoding='utf-8').read()
    K = json.loads(s[s.index('['):s.rindex(']') + 1])
    D = []
    for f in sorted(glob.glob(f'{ROOT}/data/k/*.js')):
        t = open(f, encoding='utf-8').read().strip()
        D.append(json.loads(t[t.index('(') + 1:t.rindex(')')]))
    return K, D


def jlpt_lists():
    """(표기, 읽기) → 급수, 표기 → 급수. 여러 목록에 있으면 쉬운 급수(큰 N)를 쓴다."""
    by_pair, by_surf = {}, {}
    clean = lambda x: re.sub(r'\s*[(（].*?[)）]', '', x).replace('～', '').replace('〜', '').strip()
    for l in range(1, 6):
        for r in csv.DictReader(open(f'{ROOT}/tools/jlpt/n{l}.csv', encoding='utf-8')):
            exps = [clean(x) for x in r['expression'].split(';')]
            reads = [clean(x) for x in (r['reading'] or r['expression']).split(';')]
            for e in exps:
                if not e:
                    continue
                by_surf[e] = max(by_surf.get(e, 0), l)
                for rd in reads:
                    by_pair[(e, rd)] = max(by_pair.get((e, rd), 0), l)
    return by_pair, by_surf


def excluded():
    """중복 카드로 빼 둔 (표기, 읽기). tools/vocab_extra/exclude.txt (한 줄에 표기·읽기·급수)."""
    path = f'{ROOT}/tools/vocab_extra/exclude.txt'
    out = set()
    if not os.path.exists(path):
        return out
    for ln in open(path, encoding='utf-8'):
        if ln.startswith('#') or not ln.strip():
            continue
        c = ln.rstrip('\n').split('\t')
        if len(c) >= 2:
            out.add((c[0], c[1]))
    return out


def main():
    K, D = load()
    EX = excluded()
    lv = {r[0]: r[1] for r in K}
    order = {r[0]: i for i, r in enumerate(K)}
    D.sort(key=lambda d: order.get(d['c'], 1e9))  # 상용한자 순서대로 모아, 쉬운 단어가 앞에 오게
    by_pair, by_surf = jlpt_lists()
    words = {}
    for d in D:
        for x in d.get('x') or []:
            surf = ''.join(t for t, _ in x['w'])
            read = ''.join(r or t for t, r in x['w'])
            key = surf + '|' + read
            if key in words or (surf, read) in EX:
                continue
            ks = [c for c in surf if c in lv]
            if not ks:
                continue
            g = by_pair.get((surf, read)) or by_surf.get(surf)
            # 행: [표기, 읽기, 뜻, 소속 한자들, 예문 조각, 예문 번역, 급수 출처(1 목록 · 0 한자로 추정)]
            words[key] = (g or min(lv[c] for c in ks), [surf, read, x['ko'], ''.join(dict.fromkeys(ks)), x['ja'], x['kor'], 1 if g else 0])
    for l in range(1, 6):
        path = f'{ROOT}/tools/vocab_extra/n{l}.json'
        if not os.path.exists(path):
            continue
        for row in json.load(open(path, encoding='utf-8')):
            key = row[0] + '|' + row[1]
            if key in words or (row[0], row[1]) in EX:
                continue
            if len(row) != 7 or not all(row[:3]) or not row[4] or not row[5]:
                raise SystemExit(f'보강 단어 행이 잘못되었습니다: N{l} {row[:3]}')
            words[key] = (l, row)
    os.makedirs(f'{ROOT}/data/vocab', exist_ok=True)
    count = {l: sum(1 for g, _ in words.values() if g == l) for l in range(1, 6)}
    with open(f'{ROOT}/data/vocab/count.js', 'w', encoding='utf-8') as f:  # 회독 첫 화면이 급수별 단어 수만 읽는 작은 파일
        f.write('VB(0,' + json.dumps(count) + ');\n')
    for l in range(1, 6):
        rows = [w for g, w in words.values() if g == l]
        rows.sort(key=lambda w: -w[6])  # 목록에 있는 단어를 앞에 (무료 체험도 목록 단어로)
        with open(f'{ROOT}/data/vocab/n{l}.js', 'w', encoding='utf-8') as f:
            f.write(f'VB({l},' + json.dumps(rows, ensure_ascii=False, separators=(',', ':')) + ');\n')
        print(f'N{l}: {len(rows)}개 (목록 {sum(w[6] for w in rows)} · 추정 {sum(1 - w[6] for w in rows)})')


if __name__ == '__main__':
    main()

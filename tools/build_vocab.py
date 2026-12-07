"""단어 회독(#/vocab) 화면이 읽는 급수별 단어 파일을 만든다.

data/k/*.js 의 예시 단어(x)를 모아 같은 단어(표기+읽기)를 하나로 합치고,
data/vocab/n{1..5}.js 로 나눠 쓴다. 단어 자체의 JLPT 급수는 데이터에 없으므로
"단어에 든 상용한자 중 가장 어려운 한자의 급수"를 단어 급수로 삼는다
(예: 勉強 = 勉 N4 + 強 N4 → N4, 毎朝 = 毎 N5 + 朝 N4 → N4).

실행: python tools/build_vocab.py
data/k/*.js 를 고친 뒤에는 다시 돌려야 회독 화면에 반영된다.
"""
import glob, json, os

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))


def load():
    s = open(f'{ROOT}/data/index.js', encoding='utf-8').read()
    K = json.loads(s[s.index('['):s.rindex(']') + 1])
    D = []
    for f in sorted(glob.glob(f'{ROOT}/data/k/*.js')):
        t = open(f, encoding='utf-8').read().strip()
        D.append(json.loads(t[t.index('(') + 1:t.rindex(')')]))
    return K, D


def main():
    K, D = load()
    lv = {r[0]: r[1] for r in K}
    order = {r[0]: i for i, r in enumerate(K)}
    D.sort(key=lambda d: order.get(d['c'], 1e9))  # 상용한자 순서대로 모아, 쉬운 단어가 앞에 오게
    words = {}
    for d in D:
        for x in d.get('x') or []:
            surf = ''.join(t for t, _ in x['w'])
            read = ''.join(r or t for t, r in x['w'])
            key = surf + '|' + read
            if key in words:
                continue
            ks = [c for c in surf if c in lv]
            if not ks:
                continue
            # 행: [표기, 읽기, 뜻, 소속 한자들, 예문 조각, 예문 번역]
            words[key] = (min(lv[c] for c in ks), [surf, read, x['ko'], ''.join(dict.fromkeys(ks)), x['ja'], x['kor']])
    os.makedirs(f'{ROOT}/data/vocab', exist_ok=True)
    count = {l: sum(1 for g, _ in words.values() if g == l) for l in range(1, 6)}
    with open(f'{ROOT}/data/vocab/count.js', 'w', encoding='utf-8') as f:  # 회독 첫 화면이 급수별 단어 수만 읽는 작은 파일
        f.write('VB(0,' + json.dumps(count) + ');\n')
    for l in range(1, 6):
        rows = [w for g, w in words.values() if g == l]
        with open(f'{ROOT}/data/vocab/n{l}.js', 'w', encoding='utf-8') as f:
            f.write(f'VB({l},' + json.dumps(rows, ensure_ascii=False, separators=(',', ':')) + ');\n')
        print(f'N{l}: {len(rows)}개')


if __name__ == '__main__':
    main()

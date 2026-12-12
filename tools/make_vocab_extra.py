"""tools/vocab_extra/src/n{1..5}.tsv → tools/vocab_extra/n{1..5}.json

회독(#/vocab) 단어 보강 자료를 만든다. src 의 TSV(표기·읽기·뜻·예문·예문 번역)를 읽어
예문을 후리가나 조각([[표기, 읽기], ...])으로 나누고, 들어간 상용한자 문자열을 붙여
data/vocab 행 형식과 같은 7칸 행으로 저장한다.

  실행: python tools/make_vocab_extra.py      (fugashi + unidic-lite 필요)

결과 JSON 은 tools/build_vocab.py 가 읽어 data/k/*.js 의 예문 단어와 합친다.
이 스크립트는 보강 자료를 다시 만들 때만 필요하고, 사이트 빌드에는 쓰이지 않는다.
"""
import glob, json, os, re

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SRC = f'{ROOT}/tools/vocab_extra/src'

# 표준 읽기로 바로잡는 말 (UniDic 이 딴 읽기를 내는 흔한 단어)
READ_FIX = {
    '日本': 'にほん', '私': 'わたし', '私達': 'わたしたち', '一人': 'ひとり', '二人': 'ふたり',
    '一日': 'いちにち', '今日': 'きょう', '明日': 'あした', '昨日': 'きのう', '今年': 'ことし',
    '去年': 'きょねん', '毎日': 'まいにち', '大人': 'おとな', '上手': 'じょうず', '下手': 'へた',
    '今朝': 'けさ', '今夜': 'こんや', '今晩': 'こんばん', '何方': 'どちら', '何': 'なに',
    '誰': 'だれ', '人々': 'ひとびと', '時々': 'ときどき', '所々': 'ところどころ',
    '物音': 'ものおと', '八百屋': 'やおや', '眼鏡': 'めがね', '息子': 'むすこ', '娘': 'むすめ',
    '大人しい': 'おとなしい', '若者': 'わかもの', '本当': 'ほんとう', '本当に': 'ほんとうに',
    '一緒': 'いっしょ', '一杯': 'いっぱい', '十分': 'じゅうぶん', '今度': 'こんど',
    '生': 'なま', '生地': 'きじ', '一行': 'いちぎょう', '一口': 'ひとくち', '箱': 'はこ',
    '端': 'はし', '傘': 'かさ', '声': 'こえ', '影': 'かげ', '糸': 'いと', '肩': 'かた',
    '旅': 'たび', '階': 'かい', '貝': 'かい', '型': 'かた', '粉': 'こな', '塵': 'ごみ',
    # 2026-12-12 새로 넣은 단어: 한 덩어리로 묶고 읽기를 바로잡는다
    '泳ぎ方': 'およぎかた', '非常口': 'ひじょうぐち', '予定表': 'よていひょう', '説明書': 'せつめいしょ',
    '旅行社': 'りょこうしゃ', '体温計': 'たいおんけい', '乗務員': 'じょうむいん', '案内板': 'あんないばん',
    '領収書': 'りょうしゅうしょ', '郵便番号': 'ゆうびんばんごう', '宅配便': 'たくはいびん',
    '洗濯物': 'せんたくもの', '一年間': 'いちねんかん',
}

KATA = {c: chr(ord(c) - 0x60) for c in map(chr, range(0x30A1, 0x30F7))}
to_hira = lambda s: ''.join(KATA.get(c, c) for c in s)
KANJI = re.compile(r'[\u4e00-\u9fff]')


def load_words():
    """표기 → 읽기 사전. tools/jlpt/*.csv 와 data/k 의 예문 단어에서 모은다.
    UniDic 이 日曜/日 처럼 나눠 읽어도, 붙여 쓴 말이 사전에 있으면 한 덩어리로 묶는다."""
    import csv
    lex = {}
    def add(surf, read):
        if surf and read and re.search(r'[\u4e00-\u9fff]', surf) and surf not in lex:
            lex[surf] = read
    for l in range(1, 6):
        path = f'{ROOT}/tools/jlpt/n{l}.csv'
        if not os.path.exists(path):
            continue
        for r in csv.DictReader(open(path, encoding='utf-8')):
            exps = [re.sub(r'\s*[(（].*?[)）]', '', x).strip() for x in r['expression'].split(';')]
            reads = [re.sub(r'\s*[(（].*?[)）]', '', x).strip() for x in (r['reading'] or r['expression']).split(';')]
            for e in exps:
                for rd in reads:
                    if len(reads) == 1:
                        add(e, rd)
    for f in sorted(glob.glob(f'{ROOT}/data/k/*.js')):
        t = open(f, encoding='utf-8').read().strip()
        for x in json.loads(t[t.index('(') + 1:t.rindex(')')]).get('x') or []:
            add(''.join(a for a, _ in x['w']), ''.join(b or a for a, b in x['w']))
    lex.update(READ_FIX)
    return lex


def load_hanji():
    s = open(f'{ROOT}/data/index.js', encoding='utf-8').read()
    K = json.loads(s[s.index('['):s.rindex(']') + 1])
    return {r[0] for r in K}


def rows(path):
    for n, line in enumerate(open(path, encoding='utf-8'), 1):
        line = line.rstrip('\n')
        if not line or line.startswith('#'):
            continue
        cols = line.split('\t')
        if len(cols) != 5:
            raise SystemExit(f'{path}:{n}: 칸이 5개가 아닙니다 ({len(cols)})')
        yield n, [c.strip() for c in cols]


def main():
    from fugashi import Tagger
    tagger = Tagger()
    hanji = load_hanji()
    lex = load_words()
    errs = []
    for l in range(1, 6):
        path = f'{SRC}/n{l}.tsv'
        if not os.path.exists(path):
            continue
        out, seen = [], set()
        bad = []
        for n, (surf, read, mean, ja, kor) in rows(path):
            key = surf + '|' + read
            if key in seen:
                bad.append(f'{path}:{n}: 같은 단어가 두 번: {key}')
                continue
            seen.add(key)
            if not all([surf, read, mean, ja, kor]):
                bad.append(f'{path}:{n}: 빈 칸')
                continue
            if not ja.endswith(('。', '？', '！', '?')):
                bad.append(f'{path}:{n}: 예문 부호: {ja}')
                continue
            core = surf[:-2] if surf.endswith('する') else surf if not re.search(r'[ぁ-んァ-ヶ]$', surf) else surf[:-1]
            if not core:
                core = surf
            toks, buf = [], ''
            for w in tagger(ja):
                t = w.surface
                if not t:
                    continue
                if not KANJI.search(t):  # 가나·기호만 있는 조각은 앞뒤와 붙여 쓴다
                    buf += t
                    continue
                r = READ_FIX.get(t) or to_hira(getattr(w.feature, 'kana', '') or '')
                if buf:
                    toks.append([buf, ''])
                    buf = ''
                toks.append([t, r])
            if buf:
                toks.append([buf, ''])
            merged = []  # 붙여 쓴 말이 사전에 있으면 한 덩어리로 (日曜日 にちようび, 誕生日 たんじょうび)
            i = 0
            while i < len(toks):
                got = None
                for span in (4, 3, 2):
                    if i + span > len(toks):
                        continue
                    part = toks[i:i + span]
                    if not all(KANJI.search(t[0]) for t in part):
                        continue
                    surf2 = ''.join(t[0] for t in part)
                    if surf2 in lex:
                        got = [surf2, lex[surf2]]
                        break
                if got:
                    merged.append(got)
                    i += span
                else:
                    merged.append(toks[i])
                    i += 1
            toks = merged
            for t in toks:  # 표제어 조각의 읽기는 목록의 읽기를 그대로 쓴다 (예: 明後日 みょうごにち → あさって)
                if t[0] == surf and KANJI.search(t[0]):
                    t[1] = read
            if core not in ja:
                bad.append(f'{path}:{n}: 예문에 "{surf}" 없음: {ja}')
                continue
            row = [surf, read, mean, ''.join(dict.fromkeys(c for c in surf if c in hanji)), toks, kor, 1]
            out.append(row)
        errs += bad
        dst = f'{ROOT}/tools/vocab_extra/n{l}.json'
        with open(dst, 'w', encoding='utf-8') as f:
            f.write(json.dumps(out, ensure_ascii=False, separators=(',', ':')) + '\n')
        print(f'N{l}: {len(out)}개 → tools/vocab_extra/n{l}.json')
    if errs:
        print('\n'.join(errs))
        raise SystemExit(f'잘못된 줄 {len(errs)}개')


if __name__ == '__main__':
    main()

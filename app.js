// K 행: [글자, 레벨, 획수, 음독, 훈독, 한국 한자음, 한국어 훈음, 부품]
const app = document.getElementById('app');
const V = new URL(document.currentScript.src).searchParams.get('v') || ''; // index.html 의 ?v= 를 데이터·그림에도 붙여 브라우저 캐시에 옛 파일이 남지 않게 한다
const byChar = new Map(K.map((r, i) => [r[0], i]));
const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
// 한국어에서 ')' 뒤에 조사가 바로 붙은 말(몸(月)의, 입(口)으로)이 줄 끝에서 갈라지지 않게
// 보이지 않는 끊지 않는 연결자(WORD JOINER)를 넣는다. 화면에는 보이지 않고, 데이터 파일은 건드리지 않는다.
const escKo = s => esc(s).replace(/\u2060/g, '').replace(/([^\s(])\((?=[^)]{0,8}\))/g, '$1\u2060(').replace(/\)(?=[가-힣])/g, ')\u2060').replace(/([」』’”])(?=[가-힣])/g, '$1\u2060'); // 月(달)·「虎」를: 괄호 앞과 닫는 괄호·낫표 뒤 조사에서 줄이 끊기지 않게 (tools/build_static.py escKo 와 같은 규칙)
// 꾸미는 말(…하는, …한, …의) 바로 뒤에서는 줄이 넘어가지 않게 다음 낱말과 끊지 않는 공백으로 붙인다. 두 낱말 합이 14자 이하일 때만 (build_static.py MODGLUE 와 같은 규칙)
// 줄 끝에 와도 되는 것은 조사·이음 어미로 끝난 말뿐: 꾸미는 말(받침 ㄴ·ㄹ, …는, 목록)·홑이름씨·부사는 다음 낱말과, 문장 끝 서술어는 앞말과 붙인다(덩어리 너비 16자까지: 폭 320 휴대폰 한 줄). tools/build_static.py mod_glue 와 같은 규칙.
const MODE = /(?:의|하는|되는|있는|없는|않는|같은|아는|보는|쓰는|쓰이는|나오는|남기는|놓은|않은|적은|다른|모든|어려운|쉬운|굽은|맞는|알맞은|나타내는|가리키는|보이는|이르는|부르는|드는|세다는|이루지)$/, MODNOT = /(?:을|를|일|만|뿐|란|면|런|에서는|에는|로는|에선|해자는|지금은|글자는|문자는|뜻은|모양은|부분은|자형은|소리는|것은|때는|쪽은|본래는|원래는|일본어는|한국어는|이는|그러나|하지만|또한|한편|본떴는지는|때문|부분|처음|다음|지금|오늘|사람|마을|가을|겨울|본래|원래|처럼|보다|마다|부터|까지|조차|대신|동안|때문에|그리고|여기서|거기서)$/, MOD1 = new Set('큰 두 세 네 그 이 저 한 새 옛 각 단 온 첫 여러 이런 그런 어떤 모든 다른'.split(' ')), CHUNKEND = new Set([...'씩이가을를은는에의로와과도서고며면게지해어아여히리나든데니라다요께만뿐란써봐워져쳐켜려러록듯채때중뒤위앞곧또및즉등후더']), MODNOUN = /(?:소리|머리|자리|거리|다리|꼬리|무리|뿌리|가지|^에도)$/, MOD1NOT = new Set('곧 또 및 즉 등 때 뒤 위 앞 중 후 더 왜 꼭 다 뿐 채 듯 데'.split(' '));
const MODADV = new Set('따로 함께 다시 모두 서로 각각 아직 이미 매우 가장 주로 바로 새로 널리 흔히 특히 잘 더 덜 안 못 다'.split(' '));
const isMod = w => MODADV.has(w) || MOD1.has(w) ? true : w.length === 1 ? !MOD1NOT.has(w) && w >= '가' && w <= '힣' : MODNOT.test(w) ? false : MODE.test(w) || w.endsWith('는') || MODNOUN.test(w) || [4, 8].includes((w.charCodeAt(w.length - 1) - 0xAC00) % 28) || !CHUNKEND.has(w[w.length - 1]);
const wlen = x => { let n = 0; for (const c of x) n += c.codePointAt(0) >= 0x1100 ? 1 : .5; return n; }; // 화면 너비 어림: 한글·한자 1, 그 밖 0.5
const GLUECAP = 16;
// 짧은 따옴표 말은 안에서 줄이 갈라지지 않게 한 덩어리로. 붙은 꾸미는 말('…'라는 뜻)까지 합쳐 한도를 넘으면 그대로 둔다
function quoteGlue(t) {
  return t.replace(/'[^']+'|‘[^’]+’|“[^”]+”|「[^」]+」/g, (q, a) => { if (q[0] === '「') return wlen(q) <= GLUECAP ? q.replace(/ /g, '\u00a0') : q; const b = a + q.length, pre = t.slice(t.lastIndexOf(' ', a - 1) + 1, a);
    let e = t.indexOf(' ', b); if (e < 0) e = t.length; const suf = t.slice(b, e), n = wlen(pre + q + suf); // 따옴표 말은 통째로 두고, 길면 '…'라는 뒤에서 넘긴다
    return n <= GLUECAP ? q.replace(/ /g, '\u00a0') : q; });
}
function modGlue(t) {
  t = quoteGlue(t);
  const re = /([가-힣·]+|[\u3400-\u9fff]+) (?=([^ ]+))/g, tend = t.replace(/\s+$/, '').length, ws = t.slice(0, tend).split(' '), L = ws.length;
  let pen = L > 1 && wlen(ws[L - 2]) + .5 + wlen(ws[L - 1]) <= GLUECAP && !',.'.includes(ws[L - 2].slice(-1)) ? tend - ws[L - 1].length - 1 - ws[L - 2].length : -1; // 문장 끝 서술어는 앞말과 먼저 묶는다
  let out = '', last = 0, unit = 0, started = false, m;
  while ((m = re.exec(t))) { const w = m[1], end = m.index + m[0].length, full = m[2]; let nx = full; const k = nx.indexOf('('); if (k > 0 && !nx.slice(k).includes(')')) nx = nx.slice(0, k);
    const ts = t.lastIndexOf(' ', m.index - 1) + 1, tok = t.slice(ts, end - 1);
    const han = w[0] >= '\u3400' && w[0] <= '\u9fff'; if (han && tok !== w) continue; // 조사 없이 홀로 쓴 한자(去 부분)는 다음 낱말과 붙인다
    const cur = (started && last === ts ? unit : 0) + wlen(tok), label = nx[0] === '「' && tok === w && !/[\u3400-\u9fff]/.test(w[0]) && w.length > 1 && w.length <= 4 && !CHUNKEND.has(w[w.length - 1]);
    if (nx[0] === '¦' || ',.'.includes(tok[tok.length - 1]) || /['’”](?:이라는|라는|이라고|라고|는|의)$/.test(tok)) continue; // '…'라는 뒤는 넘길 수 있는 자리로 둔다
    const mod = han || isMod(w) && !(w.length === 1 && tok !== w && !MODADV.has(w) && w !== '의'), tail = end + full.length >= tend || '.!?'.includes(full[full.length - 1]), aux = '있없않'.includes(nx[0]);
    let need = wlen(nx) + (end === pen ? .5 + wlen(ws[L - 1]) : 0);
    if (end === pen && (mod || label) && cur + .5 + need > GLUECAP && cur + .5 + wlen(nx) <= GLUECAP) { pen = -1; need = wlen(nx); } // 꾸미는 말이 먼저: '…'라는 뜻이 / 나왔습니다
    if (!(label || (tail && pen >= 0 && ts >= pen) || ((mod || tail || aux) && cur + .5 + need <= GLUECAP))) continue;
    out += t.slice(last, end - 1) + '\u00a0'; last = end; unit = cur + .5; started = true; }
  return out + t.slice(last);
}
// 조사 뒤 약한 경계: 한자·낫표 말 바로 뒤 조사(號를, 「虎」와), 한글 낱말 뒤 조사 가운데 꾸미는 말과 헷갈리지 않는 것
const PTEND = /[\u3400-\u9fff)」』’”'\u2060](?:는|은|이|가|을|를|와|과|로|으로|에|에서|도)$/, PTEND2 = /(?:[가-힣]{1,}(?:을|를|에서|으로|에게|와|과)|[가-힣]{2,}가|[가-힣]{1,}에|[가-힣]{2,}로|(?:문자|글자|것|꼴|모습|모양|뜻|부분|소리부|의미부|생략형)로)$/, PTTOP = /(?:에서는|해자에서|에는|로는|으로는|해자는|해자도|지금은|글자는|문자는|뜻은|모양은|부분은|자형은|소리는|것은|때는|쪽은|본래는|원래는|일본어는)$/, PTNOT = /(?:새로|따로|서로|바로|주로|대로|스스로|차례로|실로|홀로|절로|별로|도로|인가|는가|은가|ㄴ가|다가|까|하는가|결과|효과|사과|가을|마을|노을|겨를)$/;
const NS = 'http://www.w3.org/2000/svg';
const shuffle = a => { for (let i = a.length - 1; i > 0; i--) { const j = Math.random() * (i + 1) | 0; [a[i], a[j]] = [a[j], a[i]]; } return a; };
const ko = r => r[5].join('·') || '';
// '→'로 나뉜 문장을 단계(.st) 덩어리로 묶는다. 화살표는 앞 구절에 끊지 않는 공백으로 붙여
// 줄이 바뀌어도 화살표가 혼자 줄 끝·줄 앞에 떨어지지 않고 구절이 통째로 내려간다.
// 흐름 화살표(앞뒤가 띄어쓴 ' → ')만 나누고, '개(犬→大)'처럼 괄호 안 부품 표기의 화살표는 그대로 둔다.
function flowHTML(text, last = 'b', atomicAll = true) {
  const s = String(text);
  const parts = s.split(/\s+→\s*/);
  if (parts.length === 1) return escKo(s);
  const arr = '<span class="arr">\u00a0→</span>'; // 끊지 않는 공백: 화살표가 앞 구절과 떨어지지 않고, 복사하면 띄어쓰기가 남는다
  // 세 단계 이상이면 마지막 두 단계를 한 덩어리로 묶는다: 짧은 결론이 혼자 한 줄을 차지하지 않게
  const tailLen = parts.length >= 3 ? 2 : 1;
  const head = parts.slice(0, parts.length - tailLen), tail = parts.slice(parts.length - tailLen);
  const out = head.map((p, k) => (k === 0 && !atomicAll) ? escKo(p) + arr : `<span class="st">${escKo(p)}${arr}</span>`);
  out.push(tail.length === 1
    ? `<${last} class="st">${escKo(tail[0])}</${last}>`
    : `<span class="st">${escKo(tail[0])}${arr} <${last}>${escKo(tail[1])}</${last}></span>`);
  return out.join(' ');
}
// 해설 문장을 뜻이 끊기는 곳에서 구절(.cl)로 묶는다: 쉼표 뒤(따옴표·괄호·낫표 밖), 그리고 쉼표가 없어도 이음 어미(…보아, …하며, …지만 등) 뒤(.wk, 보조 용언 앞은 제외). 실제로 줄을 바꿀지는 fitCl 이 너비를 재서 정한다.
// 따옴표·낫표 말을 나열한 쉼표('도매', '내리다')에서는 나누지 않는다. 짧은 따옴표 말('오다, 이르다')은 .nb 로 묶어 중간에서 끊기지 않게 한다. tools/build_static.py 의 clause_html 과 같은 규칙.
// 쉼표의 급: 이음 어미·조사 뒤 쉼표는 가장 좋은 자리(false), 이름씨를 늘어놓은 쉼표(등딱지와 발, 꼬리)는 이음 어미 급('wk'), 한자·따옴표 말만 늘어놓은 쉼표(藩主(번주), 廃藩…)는 가장 나중('wk w4')
const COMMAEND = '며고서데만나로니어아여해면라자게지요다도은는와과에이써뿐때';
function commaKind(seg) {
  const w = seg.split(/[ \u00a0]/).pop().replace(/[(][^()]*[)]|'[^']*'|‘[^’]*’|“[^”]*”|「[^」]*」/g, ''), h = w.match(/[가-힣]/g);
  return !h ? 'wk w4' : COMMAEND.includes(h[h.length - 1]) ? false : 'wk';
}
function clauseHTML(text) {
  let s = String(text);
  if (/\s→/.test(s)) return flowHTML(s, 'span', false);
  s = modGlue(s);
  const WK = /(?:며|지만|는데|은데|인데|므로|면서|으나|하여|해서|되어|보아|아서|어서|하고|되고|있고|없고|이고|데서|보고|삼고|쓰고|놓고|따라|통해|더해|합쳐|붙여|빌려|바꿔|본떠|그려|줄여|있어|없어|넣어|대해|처럼|뿐|때문에|위해|대신|보면|하면|되면|쓰면|이나|거나|삼아|맡아|담아|모아|받아|잡아|거쳐|걸쳐|쓰여|바뀌어|갈라|잘라|옮겨|굽혀|견주어|엮어|묶어|쌓아|덮어|세워|올려|구워|벌려|들고|보며|[가-힣]{2}고)$/, AUX = '있없오왔가갔주준줄버놓둔두낸내';
  const cl = []; let buf = '', q = false, d = 0, wk = false, pp = false; // cl: [구절, 앞 경계가 약한가]
  for (let i = 0; i < s.length; i++) {
    const c = s[i]; buf += c;
    if (c === "'") q = !q; else if (c === '‘' || c === '“') q = true; else if (c === '’' || c === '”') q = false;
    else if ('(（「『'.includes(c)) { if (c === '(' && !d && !q && !pp && buf[buf.length - 2] === '다' && /^[(](?:[^()]|[(][^()]*[)]){9,}[)]/.test(s.slice(i))) { cl.push([buf.slice(0, -1), wk]); buf = c; wk = 'pp'; pp = true; } else d++; } // 문장 끝 긴 괄호 풀이는 괄호 앞에서 넘길 수 있고(pp), 그 안은 보통 글처럼 구절을 나눈다
    else if (')）」』'.includes(c)) { if (c === ')' && pp && !d) pp = false; else d = Math.max(0, d - 1); }
    else if (c === ',' && q && !d && s[i + 1] === ' ') { cl.push([buf, wk]); buf = ''; wk = 'wk w4'; i++; } // 묶지 못한 긴 따옴표 말 안의 쉼표: 가장 나중에 쓰는 자리
    else if (c === ',' && !q && !d && s[i + 1] === ' ' && !(/['’”」』],$/.test(buf) && /['‘“「『]/.test(s[i + 2] || ''))) { cl.push([buf, wk]); wk = commaKind(buf); buf = ''; i++; }
    else if (c === ' ' && !q && !d && WK.test(buf.slice(0, -1)) && !/(?:그리|[다라])고$/.test(buf.slice(0, -1)) && s[i + 1] && !AUX.includes(s[i + 1])) { cl.push([buf.slice(0, -1), wk]); buf = ''; wk = 'wk'; }
    else if (c === ' ' && !q && !d && s[i + 1] && /['’”](?:이라는|라는|이라고|라고|는|의)$/.test(buf.slice(0, -1))) { cl.push([buf.slice(0, -1), wk]); buf = ''; wk = 'wk w5'; } // '…'라는 / 뜻으로: 따옴표 말이 길 때만 쓰는 마지막 자리
    else if (c === ' ' && !q && !d && s[i + 1] && (PTEND.test(buf.slice(0, -1)) || PTTOP.test(buf.slice(0, -1)) || (PTEND2.test(buf.slice(0, -1)) && !PTNOT.test(buf.slice(0, -1))))) { const last = buf[buf.length - 2], seg = buf.slice(0, -1); cl.push([seg, wk]); buf = ''; wk = '은는'.includes(last) || PTTOP.test(seg) ? 'wk w3' : '이가'.includes(last) ? 'wk w5' : 'wk w4'; } // 주제(…은/…는) 뒤는 w3, 그 밖의 조사 뒤는 w4
  }
  if (buf) cl.push([buf, wk]);
  // 너무 짧은 구절('즉,' 같은 말, 낱말 나열)은 혼자 한 줄에 남지 않게 옆 구절과 합친다
  const tier = k => !k || k === 'pp' ? 1 : k.includes('w5') ? 5 : k.includes('w4') ? 4 : k.includes('w3') ? 3 : 2, sep = k => k === 'pp' ? '' : ' '; // 앞뒤 경계 가운데 약한 쪽을 없앤다('회의문자로 / 보고 / 풀이' → '회의문자로 보고 / 풀이')
  for (let i = 0; i < cl.length - 1;) { if (cl[i][0].length >= 3) i++; else if (i && (tier(cl[i][1]) > tier(cl[i + 1][1]) || (tier(cl[i][1]) === tier(cl[i + 1][1]) && cl[i - 1][0].length < cl[i + 1][0].length))) cl.splice(i - 1, 2, [cl[i - 1][0] + sep(cl[i][1]) + cl[i][0], cl[i - 1][1]]); else cl.splice(i, 2, [cl[i][0] + sep(cl[i + 1][1]) + cl[i + 1][0], cl[i][1]]); }
  if (cl.length > 1 && cl[cl.length - 1][0].length < 3) cl.splice(cl.length - 2, 2, [cl[cl.length - 2][0] + sep(cl[cl.length - 1][1]) + cl[cl.length - 1][0], cl[cl.length - 2][1]]);
  const nb = t => t.split(/('[^']{1,12}'|‘[^’]{1,12}’|“[^”]{1,12}”)/).map((x, k) => k % 2 ? `<span class="nb">${escKo(x)}</span>` : escKo(x)).join('');
  return cl.length === 1 ? nb(cl[0][0]) : cl.map((x, k) => `${k ? sep(x[1]) : ''}<span class="cl${x[1] ? ' ' + x[1] : ''}">${nb(x[0])}</span>`).join('');
}
const cell = i => `<a href="#/k/${K[i][0]}" title="${esc(K[i][6][0] || '')}"><span class="ch" lang="ja">${K[i][0]}</span><small>${i + 1} ${esc(K[i][5][0] || '')}</small></a>`;
const grid = ids => `<div class="grid">${ids.map(cell).join('')}</div>`;

// 부품 설명: [뜻, 그림]. 표에 없으면 한자 정보로 대신한다.
function partInfo(el) {
  if (P[el]) return P[el];
  const i = byChar.get(el);
  return i === undefined ? [el, ''] : [K[i][6][0], ''];
}

// ---------- 페이지 ----------
// 본 한자 기록 (급수별 진도 막대용)
const seen = new Set(JSON.parse(localStorage.getItem('seen') || '[]'));
const LV = { 5: ['입문 기초', '기초 필수 한자'], 4: ['초급 도약', '일상 회화 한자'], 3: ['중급 핵심', '실용 독해 한자'], 2: ['중상급 완성', '비즈니스·뉴스 한자'], 1: ['상급 마스터', '심화 상용한자 전체'] };
const kana = s => (s || '').replace(/[.-]/g, '');
// 훈독 표기를 점·하이픈 없이 이어 붙일 때, 같은 읽기가 두 번 나오지 않게 순서대로 한 번만
const uniqKana = a => { const o = [], had = new Set(); for (const x of a || []) { const y = kana(x); if (y && !had.has(y)) { had.add(y); o.push(y); } } return o; };
// 뜻 묶음을 괄호로 감싸되, 첫 항목이 이미 괄호로 시작하면 괄호가 겹치지 않게 그대로 쓴다 (丁 "(시가지의) 구획" 등)
const parenList = a => { const s = (a || []).join(', '); return /^[(（]/.test(s) ? s : `(${s})`; };
// r[8] = [상용한자표 음 수, 훈 수]: build.py 가 표 읽기를 앞에 두므로 앞 n 개가 표 읽기, 나머지는 표 외 읽기
const jo = (r, t) => r[t].slice(0, r[8] ? r[8][t - 3] : r[t].length), gai = (r, t) => r[8] ? r[t].slice(r[8][t - 3]) : [];
const tcard = i => { const r = K[i]; return `<a class="tk" href="#/k/${r[0]}"><span class="tn">${i + 1} ${esc(r[5][0] || '')}</span><span class="lv">N${r[1]}</span>
  <span class="ch" lang="ja">${r[0]}</span><b>${esc(r[6].slice(0, 2).join(' / '))}</b><small lang="ja">${esc([jo(r, 3)[0], kana(jo(r, 4)[0])].filter(Boolean).join(' · '))}</small></a>`; };
const today = () => shuffle(K.map((_, i) => i)).slice(0, 12).map(tcard).join('');
const box = (c, href) => `<a class="kbox" href="#/k/${c}" lang="ja">${c}</a>`;

function home() {
  const m = c => esc(K[byChar.get(c)][6][0]);
  app.innerHTML = `<section class="hero">
   <div><span class="pill">눈으로 보고 원리로 이해하는 한자 학습</span>
    <h1>일본어 상용한자 <em>2,136자</em><br>그림으로 머릿속에 반짝!</h1>
    <p class="lead"><b class="first">무작정 외우지 마세요!</b><br><b>그림 조각별 색 구분</b>, <b>직관적인 연상 그림</b>,<br>그리고 <b>획순 애니메이션</b>으로 한자의 모양과 뜻이 자연스럽게 연결됩니다.</p>
    <form class="hsearch" role="search"><label class="sr" for="hq">한자 검색</label>
     <input id="hq" type="search" placeholder="한자, 음독·훈독, 그림 조각으로 검색 (예: 毎, にち, 밝을 명)" autocomplete="off"><button>검색</button></form>
    <p class="often">자주 찾는 검색: ${['明', '東', '影'].map(c => `<a href="#/k/${c}"><span lang="ja">${c}</span> (${m(c)})</a>`).join('')}</p></div>
   <aside class="combo"><p class="cap">그림 조각 조합 &amp; 연상 예시</p>
    <div class="eq">${box('日')}<span>+</span>${box('月')}<span>=</span><a class="kbox big2" href="#/k/明" lang="ja">日月</a></div>
    <div class="eqn"><span>해 (太陽)</span><span></span><span>달 (月)</span><span></span><span>明 · ${m('明')}</span></div>
    <p class="say">“낮의 <b>해(日)</b>와 밤의 <b>달(月)</b>이 함께 모여 세상을 환하게 <b>비춘다(明)</b>”</p></aside>
  </section>
  <section class="start"><div class="sh"><div><h2>처음이라면 이렇게 공부해 보세요</h2><p>한자는 사물을 본뜬 그림 조각의 조합입니다. 각 한자 페이지에서 그림 조각별 색 구분과 연상 그림, 획순 애니메이션을 볼 수 있습니다.</p></div>
    <div class="btns"><a class="btn" href="#/guide">공부 가이드 읽기</a><a class="btn main" href="#/n5?o=p">N5 그림 조각 먼저 시작하기 →</a></div></div>
   <div class="steps">${[['그림 조각별 색 구분', '복잡해 보이는 한자도 그림 조각별로 색상을 나누어 구조를 한눈에 파악합니다.'],
      ['직관적인 연상 그림', '각 그림 조각이 결합해 만들어내는 의미를 그림과 스토리로 연결해 오래 기억합니다.'],
      ['획순 애니메이션', '올바른 획순과 필기 방향을 부드러운 애니메이션으로 따라 익힐 수 있습니다.']]
      .map(([t, d], k) => `<div class="step s${k}"><i></i><div><b>${k + 1}. ${t}</b><p>${d}</p></div></div>`).join('')}</div></section>
  <div class="sh"><h2>오늘의 한자 <small class="cnt">추천 12선</small></h2><button id="more" class="btn">다른 한자 보기</button></div>
  <div class="today" id="today">${today()}</div>`;
  document.getElementById('more').onclick = () => { document.getElementById('today').innerHTML = today(); };
  app.querySelector('.hsearch').onsubmit = e => { e.preventDefault(); location.hash = '#/search/' + encodeURIComponent(document.getElementById('hq').value); };
}

// 암기 체크 (별)
const known = new Set(JSON.parse(localStorage.getItem('known') || '[]'));
const toggleKnown = c => { known.has(c) ? known.delete(c) : known.add(c); localStorage.setItem('known', JSON.stringify([...known])); return known.has(c); };
const LVD = { 5: '일본어 기초를 다지는 가장 중요한 상용한자입니다.', 4: '일상 회화에 자주 나오는 한자입니다.', 3: '신문과 책을 읽기 시작할 때 꼭 필요한 한자입니다.', 2: '비즈니스와 뉴스에서 자주 보는 한자입니다.', 1: '상용한자 전체를 완성하는 심화 한자입니다.' };
const yomi = r => [jo(r, 3)[0], kana(jo(r, 4)[0])].filter(Boolean).join('・');
const kcard = i => { const r = K[i], k = known.has(r[0]); return `<div class="kc${k ? ' known' : ''}"><a href="#/k/${r[0]}" title="${esc(r[6][0] || '')}">
  <span class="ch" lang="ja">${r[0]}</span><span class="kno">${i + 1} <b>${esc(r[5][0] || '')}</b></span><small lang="ja">${esc(yomi(r))}</small></a>
  <button class="star" data-c="${r[0]}" aria-pressed="${k}" aria-label="${r[0]} 암기 체크">${k ? '★' : '☆'}</button></div>`; };

function level(l, q) {
  const parts = q.get('o') === 'p', show = localStorage.getItem('yomi') !== '0';
  let ids = K.map((_, i) => i).filter(i => K[i][1] === l);
  if (parts) ids.sort((a, b) => K[a][2] - K[b][2] || a - b); // 획수 적은(부품이 되는) 글자부터
  const f = K[ids[0]], prog = () => { const d = ids.filter(i => known.has(K[i][0])).length;
    document.getElementById('done').textContent = `${d} / ${ids.length}자 완료`; document.getElementById('pbar').style.width = Math.max(2, d / ids.length * 100) + '%'; };
  app.innerHTML = `<section class="lvhead l${l}"><div class="crumb"><a href="#/">홈</a> › <b>JLPT N${l} 한자</b><span class="tag">${LV[l][0]} 과정</span><label class="sw"><input type="checkbox" id="yomi"${show ? ' checked' : ''}><i></i>일본어 음·훈독 표시</label></div>
   <div class="lvtop"><div><h1>JLPT N${l} 한자 <em>${ids.length.toLocaleString()}자</em></h1><p>${LVD[l]} 타일을 클릭해 그림과 예문을 학습하세요.</p></div>
    <div class="prog"><span>내 학습 달성률 <b id="done"></b></span><i class="bar"><i id="pbar"></i></i></div></div>
   <div class="lvtools"><div class="seg"><a href="#/n${l}"${parts ? '' : ' aria-current="page"'}>레벨 그대로 (1~${ids.length})</a><a href="#/n${l}?o=p"${parts ? ' aria-current="page"' : ''}>그림 조각 먼저 보기</a></div>
    <span class="sp"></span>
    <a class="btn main" href="#/test/n${l}">실력 테스트</a></div></section>
  <div class="hint"><span>첫 번째 한자 <b>「${byChar.get(f[0]) + 1} ${f[0]} (${esc(f[6][0])})」</b> 카드를 클릭하면 상세 학습 화면을 볼 수 있습니다.</span><span>오른쪽 위 별(☆)을 누르면 암기 체크</span></div>
  <div class="kgrid${show ? '' : ' noyomi'}" id="kg">${ids.map(kcard).join('')}</div>`;
  prog();
  document.getElementById('yomi').onchange = e => { localStorage.setItem('yomi', e.target.checked ? '1' : '0'); document.getElementById('kg').classList.toggle('noyomi', !e.target.checked); };
  document.getElementById('kg').onclick = e => { const b = e.target.closest('.star'); if (!b) return;
    const k = toggleKnown(b.dataset.c); b.textContent = k ? '★' : '☆'; b.setAttribute('aria-pressed', k); b.parentNode.classList.toggle('known', k); prog(); };
}

function svg(cls, label) {
  const s = document.createElementNS(NS, 'svg');
  s.setAttribute('viewBox', '0 0 109 109'); s.setAttribute('class', 'kv ' + cls);
  s.setAttribute('role', 'img'); s.setAttribute('aria-label', label);
  s.innerHTML = '<path class="guide" d="M54.5,0V109M0,54.5H109"/>';
  return s;
}
const path = (d, into) => { const p = document.createElementNS(NS, 'path'); p.setAttribute('d', d); into.appendChild(p); return p; };

function kanji(ch) {
  const i = byChar.get(ch);
  if (i === undefined) return notFound();
  const r = K[i];
  seen.add(ch); localStorage.setItem('seen', JSON.stringify([...seen]));
  const kb = () => known.has(ch) ? '★ 암기 완료됨' : '☆ 암기 체크';
  app.innerHTML = `<div class="topbar"><a href="#/n${r[1]}">← N${r[1]} 목록으로</a><span class="sp"></span>
    <button class="btn${known.has(ch) ? ' kn' : ''}" id="knb" aria-pressed="${known.has(ch)}">${kb()}</button>
    <span class="pn2">${i ? `<a href="#/k/${K[i - 1][0]}">‹ ${i} <span lang="ja">${K[i - 1][0]}</span></a>` : ''}${i < K.length - 1 ? `<a href="#/k/${K[i + 1][0]}">${i + 2} <span lang="ja">${K[i + 1][0]}</span> ›</a>` : ''}</span></div>
  <section class="khead"><div class="kbig" lang="ja">${ch}</div>
    <div class="kti"><p class="badges l${r[1]}"><span class="tag">JLPT N${r[1]}</span> 상용한자 ${i + 1}번 · 총 ${r[2]}획 <span class="type" id="tb" hidden></span></p>
    <p class="kmean"><b>${esc(r[6][0])}</b> <span id="means">${r[6].length > 1 ? esc(parenList(r[6].slice(1))) : ''}</span></p></div>
    <button class="btn" id="say">🔊 대표 발음 듣기</button></section>
  <div class="kcols"><section class="card kpics"><div class="ch2"><h2>그림으로 보기</h2><small>눈으로 익히는 3단계 시각화</small></div>
    <div class="pics3"><figure id="f1"><figcaption><b>그림 조각별 색 구분</b></figcaption></figure><figure id="f2"><figcaption><b>연상 그림</b></figcaption></figure>
      <figure id="f3"><figcaption><b>획순</b> <button id="replay">▷ 다시 보기</button></figcaption></figure></div>
    <p class="story" id="story" hidden></p><p class="formula" id="formula"></p></section>
   <section class="card kinfo"><div class="ch2"><h2>기본 정보</h2></div><dl class="read">
    <dt>한국 한자음</dt><dd class="eum">${esc(ko(r))}</dd>
    <dt>음독 <small lang="ja">(音読み)</small></dt><dd lang="ja">${jo(r, 3).map(x => `<span class="kana on">${esc(x)}</span>`).join('') || ''}</dd>
    <dt>훈독 <small lang="ja">(訓読み)</small></dt><dd lang="ja">${jo(r, 4).map(x => `<span class="kana kun">${esc(x)}</span>`).join('') || ''}</dd>
    ${gai(r, 3).length + gai(r, 4).length ? `<dt>표 외 읽기 <small>(상용한자표 밖)</small></dt><dd lang="ja">${gai(r, 3).map(x => `<span class="kana on gai">${esc(x)}</span>`).join('')}${gai(r, 4).map(x => `<span class="kana kun gai">${esc(x)}</span>`).join('')}</dd>` : ''}
    <dt>핵심 뜻</dt><dd id="mean">“${esc(r[6][0])}”${r[6].length > 1 ? ' · ' + esc(r[6].slice(1).join(', ')) : ''}</dd></dl></section>
   <section class="card kety"><div class="ch2"><h2>한자 모양 해설</h2><span class="type" id="tb2" hidden></span></div><div id="ety"><p class="note">해설을 준비하고 있습니다.</p></div></section></div>
  <div class="sh"><h2>실전 단어 &amp; 예문 학습</h2><div class="sws"><label class="sw" title="켜면 후리가나를 가리고, 마우스를 올리면 다시 보입니다"><input type="checkbox" id="hide"${localStorage.getItem('hidefuri') === '1' ? ' checked' : ''}><i></i>히라가나 가리기</label><label class="sw" title="예문 아래에 한글 독음을 보여 줍니다"><input type="checkbox" id="hideko"${localStorage.getItem('hideko') === '1' ? '' : ' checked'}><i></i>한글 독음</label></div></div>
  <div id="ex" class="excols${localStorage.getItem('hidefuri') === '1' ? ' hidefuri' : ''}${localStorage.getItem('hideko') === '1' ? ' hideko' : ''}"></div>
  ${K.some(x => x[7].includes(ch)) ? `<p class="center"><a class="btn" href="#/part/${ch}"><span lang="ja">${ch}</span>이(가) 그림 조각으로 들어간 한자 보기 →</a></p>` : ''}
  <div id="rel"></div>`;
  document.getElementById('knb').onclick = e => { const k = toggleKnown(ch); e.target.textContent = kb(); e.target.classList.toggle('kn', k); e.target.setAttribute('aria-pressed', k); };
  document.getElementById('say').onclick = () => say([jo(r, 3)[0], kana(jo(r, 4)[0])].filter(Boolean).join('、'));
  document.getElementById('hide').onchange = e => { localStorage.setItem('hidefuri', e.target.checked ? '1' : '0'); document.getElementById('ex').classList.toggle('hidefuri', e.target.checked); };
  document.getElementById('hideko').onchange = e => { localStorage.setItem('hideko', e.target.checked ? '0' : '1'); document.getElementById('ex').classList.toggle('hideko', !e.target.checked); };

  // 같은 부품을 쓰는 한자
  const els = [...new Set(r[7])];
  document.getElementById('rel').innerHTML = els.map(el => {
    const ids = K.map((_, j) => j).filter(j => j !== i && K[j][7].includes(el)).slice(0, 16);
    return ids.length ? `<h2><a href="#/part/${el}">${el}</a> 그림 조각이 들어간 한자</h2>${grid(ids)}` : '';
  }).join('');

  window.KD = d => { if (d.c === ch && document.getElementById('f1')) { draw(d.p, r); explain(d.e, r); examples(d.x || []); } }; // 늦게 도착한 다른 글자 데이터는 버린다
  const s = document.createElement('script');
  s.src = `data/k/${ch.codePointAt(0).toString(16)}.js?v=${V}`; s.onload = () => s.remove();
  document.body.appendChild(s);
}

function draw(parts, r) {
  const ch = r[0];
  // 같은 부품(예: 国의 囗 앞뒤)은 같은 색
  const color = new Map(); parts.forEach(([el], n) => { const k = el || '#' + n; if (!color.has(k)) color.set(k, color.size % 6); });
  const cOf = ([el], n) => color.get(el || '#' + n);

  const s1 = svg('', `${ch}의 그림 조각별 색 구분`), s2 = svg('', `${ch}의 연상 그림`);
  const groups = new Map();
  parts.forEach((p, n) => {
    const c = cOf(p, n);
    if (!groups.has(c)) { const g = document.createElementNS(NS, 'g'); g.setAttribute('class', 'p' + c); s1.appendChild(g); groups.set(c, [g, p[0]]); }
    p[1].forEach(d => path(d, groups.get(c)[0]));
  });
  document.getElementById('f1').prepend(s1);
  const story = window.PIC && PIC[ch]; // 삽화가 있으면 삽화를, 없으면 부품 그림 조합을 보여 준다
  if (story) {
    const im = new Image(); im.src = `img/${ch.codePointAt(0).toString(16)}.webp?v=${V}`; im.alt = story; im.className = 'kv';
    document.getElementById('f2').prepend(im);
  } else document.getElementById('f2').prepend(s2);

  // 연상 그림: 각 부품 자리에 그림을 놓는다 (그림이 없는 부품은 획을 그대로 둔다)
  const chips = [];
  groups.forEach(([g, el], c) => {
    const b = g.getBBox(), [name, emoji] = el ? partInfo(el) : ['', ''];
    if (emoji) {
      const t = document.createElementNS(NS, 'text');
      const size = Math.max(22, Math.min(b.width, b.height, 60));
      t.setAttribute('x', b.x + b.width / 2); t.setAttribute('y', b.y + b.height / 2);
      t.setAttribute('font-size', size); t.setAttribute('text-anchor', 'middle'); t.setAttribute('dominant-baseline', 'central');
      t.textContent = emoji; s2.appendChild(t);
    } else s2.appendChild(g.cloneNode(true));
    if (el && el !== ch) chips.push(`<a class="chip p${c}" href="#/part/${el}"><span class="e">${emoji}</span><span><b lang="ja">${el}</b> ${esc(name)}</span></a>`);
  });
  document.getElementById('formula').innerHTML = chips.length
    ? `<b lang="ja">${ch}</b> = ${chips.join(' + ')}`
    : groups.size > 1 ? '' // 金처럼 획 덩어리는 나뉘지만 이름 붙은 부품이 없는 글자
    : `<span><b lang="ja">${ch}</b>은(는) 더 나눌 수 없는 기본 글자입니다. 다른 한자의 그림 조각으로 쓰입니다.</span>`;
  // 연상 문장도 → 앞뒤 구절을 한 덩어리로 묶어, 짧은 뒷부분(→ 등, 등지다)만 어정쩡하게 쪼개지지 않게 한다
  if (story) Object.assign(document.getElementById('story'), { innerHTML: flowHTML('연상: ' + story, 'b', false), hidden: false });

  // 획순
  const play = () => {
    document.querySelector('#f3 svg')?.remove();
    const s3 = svg('draw', `${ch}의 획순, 총 ${r[2]}획`);
    parts.flatMap(p => p[1]).forEach((d, n) => {
      const p = path(d, s3); p.setAttribute('pathLength', 1); p.style.animationDelay = n * 0.5 + 's';
      const [x, y] = d.match(/-?[\d.]+/g), t = document.createElementNS(NS, 'text');
      t.setAttribute('class', 'num'); t.setAttribute('x', x - 6); t.setAttribute('y', +y + 2); t.textContent = n + 1; s3.appendChild(t);
    });
    document.getElementById('f3').prepend(s3);
  };
  document.getElementById('replay').onclick = play; play();
}

// 뜻 + 모양 해설 (review/ety_out*.json). 없으면 기본 정보의 훈음만 남는다
function explain(e, r) {
  if (!e) return;
  document.getElementById('formula').remove(); // 검수한 부품 설명이 있으면 획 데이터로 만든 공식은 겹치거나 틀린다(学 = 子)
  document.getElementById('mean').innerHTML = `“${esc(r[6][0])}” · ${esc(e.mean.join(', '))}`;
  document.getElementById('means').textContent = parenList(e.mean);
  ['tb', 'tb2'].forEach(id => Object.assign(document.getElementById(id), { textContent: e.type + '문자', hidden: false }));
  const role = p => `<li><b lang="ja">${esc(p.c)}</b> <span class="role">${esc(p.role)}</span>${p.name && p.name !== p.c ? ' ' + esc(p.name) : ''}</li>`; // 이름을 모르는 부품은 글자와 역할만
  document.getElementById('ety').innerHTML = `<div class="etybody">${e.parts && e.parts.length ? `<ul class="roles">${e.parts.map(role).join('')}</ul>` : ''}
    <div class="etytxt"><p class="exp">${String(e.exp).trim().split(/(?<=[.!?])\s+/).map(s => `<span class="sen">${clauseHTML(s)}</span>`).join(' ')}</p><p class="chain">${flowHTML(e.chain, 'b', false)}</p>
    ${e.note ? `<p class="note exp">${String(e.note).trim().split(/(?<=[.!?])\s+/).map(s => `<span class="sen">${clauseHTML(s)}</span>`).join(' ')}</p>` : ''}</div></div>`;
  const ety = document.getElementById('ety'); fitCl(ety); document.fonts && document.fonts.ready.then(() => fitCl(ety));
}

// 일본어 읽어 주기: 미리 만든 자연음성 mp3(오디오 폴더)를 먼저 재생하고,
// mp3 가 없는 문장·단어는 브라우저 내장 일본어 음성으로 읽는다.
// 파일 이름은 gen2.py 와 같은 FNV-1a 64bit(UTF-8) base36 해시 → audio/<앞2자>/<해시>.mp3
const ttsCache = new Map();
function ttsHash(text) {
  let h = ttsCache.get(text);
  if (h) return h;
  let n = 0xcbf29ce484222325n;
  for (const b of new TextEncoder().encode(text)) { n ^= BigInt(b); n = (n * 0x100000001b3n) & 0xffffffffffffffffn; }
  if (n === 0n) n = 1n;
  h = n.toString(36); ttsCache.set(text, h); return h;
}
let curAudio = null, jaVoice;
function stopSay() {
  if (curAudio) { const a = curAudio; curAudio = null; a.pause(); a.removeAttribute('src'); }
  if (window.speechSynthesis) speechSynthesis.cancel();
}
// 설치된 음성 중 일본어를 고른다 (Google 일본어 > Kyoko·Otoya·Nanami 등 > 나머지)
function bestJa() {
  if (jaVoice !== undefined) return jaVoice;
  const vs = window.speechSynthesis ? speechSynthesis.getVoices().filter(v => /^ja([-_]|$)/i.test(v.lang)) : [];
  const rank = v => [/Google/i.test(v.name) ? 0 : /Kyoko|Otoya|Nanami|Haruka|Ayumi|Siri/i.test(v.name) ? 1 : 2, v.localService ? 1 : 0];
  vs.sort((a, b) => { const x = rank(a), y = rank(b); return x[0] - y[0] || x[1] - y[1]; });
  return (jaVoice = vs[0] || null);
}
function speak(text) {
  if (!window.speechSynthesis) return;
  const u = new SpeechSynthesisUtterance(text);
  u.lang = 'ja-JP'; u.rate = .9;
  const v = bestJa(); if (v) u.voice = v;
  speechSynthesis.cancel(); speechSynthesis.speak(u);
}
// key: mp3 를 찾을 텍스트(기본 text). 예문은 한자+가나 원문, 단어는 읽기(가나)를 키로 쓴다.
function say(text, key) {
  if (!window.speechSynthesis && !window.Audio) return;
  stopSay();
  const h = ttsHash(key || text);
  // 2026-12-14에 가나 음성을 앞 0.15초·뒤 0.35초 무음 여유를 넣어 다시 만들었다. 아이폰 사파리가 예전에
  // 끊겨 들리던 짧은 파일을 캐시에서 계속 쓰지 않도록, 다시 만든 가나 음성(KV)만 주소에 버전을 붙인다(다른 18,000여 개는 그대로).
  const a = new Audio(`audio/${h.slice(0, 2)}/${h}.mp3${BA.has(h) ? '?v=20261230o' : AZ.has(h) ? '?v=20261217e' : AY.has(h) ? '?v=20261217d' : AX.has(h) ? '?v=20261217c' : AW.has(h) ? '?v=20261217b' : KV.has(h) ? '?v=20261215c' : AV.has(h) ? '?v=20261217a' : ''}`);
  let said = false;
  // mp3 가 없거나 재생 실패: 내장 음성으로. 이미 다른 소리로 바뀌었으면 아무 것도 하지 않는다
  const fallback = () => { if (said || curAudio !== a) return; said = true; speak(text); };
  curAudio = a;
  a.addEventListener('error', fallback);
  a.addEventListener('ended', () => { if (curAudio === a) curAudio = null; });
  a.play().catch(fallback);
}
if (window.speechSynthesis) speechSynthesis.addEventListener?.('voiceschanged', () => { jaVoice = undefined; });
// [[글자, 읽기], ...] -> <ruby>, 배우는 한자는 강조
// 짧은 루비(한자+후리가나 한 단위)는 줄 끝에서 갈라지지 않게 묶고, 문장처럼 긴 루비는 그대로 접히게 둔다.
// 가타카나 단어(バスケットボール)도 단어 중간에서 끊기지 않게 한 덩어리로 묶는다 (最長 11자 → 모바일 폭에 들어간다).
const KW = /[ァ-ヶー・]{2,}/g;
const rb = (segs, ch) => segs.map(([t, r]) => {
  if (!r) return esc(t).replace(KW, m => `<span class="nw">${m}</span>`);
  const h = ch ? esc(t).split(ch).join(`<mark>${ch}</mark>`) : esc(t);
  return `<ruby${t.length <= 6 ? ' class="nb"' : ''}>${h}<rt>${esc(r)}</rt></ruby>`;
}).join('');
// 예문 끝에 문장 듣기 버튼을 붙인다. 마지막 두 글자(또는 마지막 루비)와 버튼을 한 덩어리로 묶어 버튼만 다음 줄로 떨어지지 않게 한다
const rbEnd = (segs, ch, btn) => {
  if (!segs.length) return btn;
  const last = segs[segs.length - 1], pre = segs.slice(0, -1);
  if (last[1]) return `${rb(pre, ch)}<span class="jend">${rb([last], ch)}${btn}</span>`;
  const t = last[0], k = Math.max(0, t.length - 2);
  return `${rb(pre.concat(k ? [[t.slice(0, k), '']] : []), ch)}<span class="jend">${esc(t.slice(k))}${btn}</span>`;
};
const kanaOf = segs => segs.map(([t, r]) => r || t).join('');
/* 예문 한글 독음: 가나 읽기 → 한글 발음 (build_static.py 의 ko_yomi 와 같은 규칙) */
const KCHO = 'ㄱㄲㄴㄷㄸㄹㅁㅂㅃㅅㅆㅇㅈㅉㅊㅋㅌㅍㅎ', KJUNG = 'ㅏㅐㅑㅒㅓㅔㅕㅖㅗㅘㅙㅚㅛㅜㅝㅞㅟㅠㅡㅢㅣ';
const kSyl = (cho, jung, jong = 0) => String.fromCharCode(0xAC00 + (KCHO.indexOf(cho) * 21 + KJUNG.indexOf(jung)) * 28 + jong);
const kParts = s => { const t = s.charCodeAt(0) - 0xAC00; return [Math.floor(t / 588), Math.floor((t % 588) / 28), t % 28]; };
const kIsHangul = c => c >= '\uAC00' && c <= '\uD7A3';
const kIsKanji = c => (c >= '\u4e00' && c <= '\u9fff') || (c >= '\u3400' && c <= '\u4dbf') || (c >= '\uf900' && c <= '\ufaff');
const kIsKata = c => c >= '\u30a1' && c <= '\u30ff';
const kSetJong = (s, jong) => { const [c, u, j] = kParts(s); return j ? s : kSyl(KCHO[c], KJUNG[u], jong); };
const K_NOLONG = ['みずうみ', 'つつうら'];   // す·つ·ず 뒤의 う 가 긴소리가 아닌 낱말 (湖·津々浦々)
const kChoJong = { 'ㄱ': 1, 'ㄲ': 1, 'ㅋ': 1, 'ㅂ': 17, 'ㅃ': 17, 'ㅍ': 17 };
const K_LONGV = 'ㅗㅛㅜㅠㅡ';   // お단·う단(す·つ·ず 는 ㅡ) + う, ー 로 길게 읽는 모음

const KANA = {};
[['あいうえお', '아이우에오'], ['かきくけこ', '카키쿠케코'], ['がぎぐげご', '가기구게고'],
 ['さしすせそ', '사시스세소'], ['ざじずぜぞ', '자지즈제조'], ['ただつてと', '타다츠테토'],
 ['だぢづでど', '다지즈데도'], ['なにぬねの', '나니누네노'], ['はひふへほ', '하히후헤호'],
 ['ばびぶべぼ', '바비부베보'], ['ぱぴぷぺぽ', '파피푸페포'], ['まみむめも', '마미무메모'],
 ['やゆよ', '야유요'], ['らりるれろ', '라리루레로'], ['わゐゑを', '와이에오'],
 ['ぁぃぅぇぉ', '아이우에오']].forEach(([h, k]) => { for (let i = 0; i < h.length; i++) KANA[h[i]] = k[i]; });
Object.assign(KANA, { 'ち': '치', 'ゔ': '부', 'ゎ': '와' });
Object.assign(KANA, {
  'きゃ': '캬', 'きゅ': '큐', 'きょ': '쿄', 'ぎゃ': '갸', 'ぎゅ': '규', 'ぎょ': '교',
  'しゃ': '샤', 'しゅ': '슈', 'しょ': '쇼', 'じゃ': '자', 'じゅ': '주', 'じょ': '조',
  'ちゃ': '차', 'ちゅ': '츄', 'ちょ': '초', 'ぢゃ': '자', 'ぢゅ': '주', 'ぢょ': '조',
  'にゃ': '냐', 'にゅ': '뉴', 'にょ': '뇨', 'ひゃ': '햐', 'ひゅ': '휴', 'ひょ': '효',
  'びゃ': '뱌', 'びゅ': '뷰', 'びょ': '뵤', 'ぴゃ': '퍄', 'ぴゅ': '퓨', 'ぴょ': '표',
  'みゃ': '먀', 'みゅ': '뮤', 'みょ': '묘', 'りゃ': '랴', 'りゅ': '류', 'りょ': '료',
  'うぃ': '위', 'うぇ': '웨', 'うぉ': '워', 'いぇ': '예', 'ふぁ': '화', 'ふぃ': '휘',
  'ふぇ': '훼', 'ふぉ': '훠', 'ふゅ': '휴', 'てぃ': '티', 'てゅ': '튜', 'でぃ': '디',
  'でゅ': '듀', 'とぅ': '투', 'どぅ': '두', 'つぁ': '차', 'つぃ': '치', 'つぇ': '체',
  'つぉ': '초', 'ぐぁ': '과', 'くぁ': '콰' });
Object.keys(KANA).forEach(h => {
  if (/^[\u3041-\u3096]+$/.test(h)) {
    const k = [...h].map(c => String.fromCharCode(c.codePointAt(0) + 0x60)).join('');
    if (!(k in KANA)) KANA[k] = KANA[h];
  }
});
Object.assign(KANA, { 'ヵ': '카', 'ヶ': '카', 'ヮ': '와', 'ヰ': '이', 'ヱ': '에', 'ヲ': '오', 'ヴ': '부' });

const KPUNCT = { '。': '.', '、': ', ', '．': '.', '，': ', ', '！': '!', '？': '?', '・': '·',
  '「': '「', '」': '」', '（': '(', '）': ')', '　': ' ', '…': '…', '：': ':', '；': ';',
  '～': '~', '〜': '~', '”': '”', '‘': '‘', '’': '’', '“': '“', ' ': ' ', '％': '%', '＃': '#' };
const KFIXED = { 'こんにちは': '콘니치와', 'こんばんは': '콘반와', 'こんにちわ': '콘니치와' };
const KPUNCT_ONLY = '。、！？，．…」）';
const KATTACH = 'はがをにでとのもへやかねよなぞぜさわ';
const KLEAD = 'はへをがにのも';       // 앞 낱말 뒤에 붙어 뭉친 조사 후보
const KCASE_AFTER = 'のにとが';       // 이 글자 뒤의 は/へ 는 조사

function kUnits(kana) {   // [종류, 값, 시작위치] — S 음절 / G っ / N ん / L ー / P 문장부호 / X 못 읽음
  const out = [];
  let i = 0;
  while (i < kana.length) {
    const two = kana.slice(i, i + 2);
    if (two.length === 2 && two in KANA) { out.push(['S', KANA[two], i]); i += 2; continue; }
    const c = kana[i];
    if (c === 'っ' || c === 'ッ') out.push(['G', null, i]);
    else if (c === 'ん' || c === 'ン') out.push(['N', null, i]);
    else if (c === 'ー' || c === 'ｰ' || c === '―') out.push(['L', null, i]);
    else if (c in KANA) out.push(['S', KANA[c], i]);
    else if (c in KPUNCT) out.push(['P', KPUNCT[c], i]);
    else out.push(['X', c, i]);
    i += 1;
  }
  return out;
}

function kClean(s) {
  return s.replace(/[ \t]+/g, ' ').replace(/ +([,.;:!?)\]])/g, '$1')
    .replace(/([(\[]) +/g, '$1').replace(/([,.])\1+/g, '$1').trim();
}

function kanaToHangul(kana, surface, lead) {
  surface = surface || '';
  const keepU = !!surface && surface !== kana && [...surface].some(kIsKanji)
    && 'うウ'.includes(surface.slice(-1)) && 'うウ'.includes(kana.slice(-1));
  const units = kUnits(kana);
  const keepAt = new Set();   // 긴소리가 아닌 う (みず+うみ 처럼 낱말 경계)
  K_NOLONG.forEach(w => { for (let i = kana.indexOf(w); i >= 0; i = kana.indexOf(w, i + 1)) keepAt.add(i + w.indexOf('う', 1)); });
  const kept = [];
  let cut = -1;   // 바로 앞에서 뺀 う 의 위치: ごうう(豪雨)·ゆううつ(憂鬱)의 둘째 う 는 새 낱말이라 남긴다
  units.forEach(u => {
    if (u[0] === 'S' && u[2] > 0 && 'うウ'.includes(kana[u[2]]) && kept.length && kept[kept.length - 1][0] === 'S' && cut !== u[2] - 1 && !keepAt.has(u[2])) {
      const prev = kept[kept.length - 1][1];
      if (K_LONGV.includes(KJUNG[kParts(prev)[1]]) && !(keepU && u[2] === kana.length - 1)) { cut = u[2]; return; }
    }
    kept.push(u);
  });
  const out = [...(lead || '')];
  kept.forEach((u, idx) => {
    if (u[0] === 'S') out.push(u[1]);
    else if (u[0] === 'L') return;
    else if (u[0] === 'G') {
      const nxt = kept.slice(idx + 1).find(x => x[0] === 'S' || x[0] === 'P' || x[0] === 'X');
      let jong = 19;
      if (nxt && nxt[0] === 'S') jong = kChoJong[KCHO[kParts(nxt[1])[0]]] || 19;
      if (out.length && kIsHangul(out[out.length - 1])) out[out.length - 1] = kSetJong(out[out.length - 1], jong);
    } else if (u[0] === 'N') {
      const nxt = kept.slice(idx + 1).find(x => x[0] === 'S' || x[0] === 'P' || x[0] === 'X');
      let jong = 4;
      if (nxt && nxt[0] === 'S' && 'ㅁㅂㅃㅍ'.includes(KCHO[kParts(nxt[1])[0]])) jong = 16;
      if (out.length && kIsHangul(out[out.length - 1])) out[out.length - 1] = kSetJong(out[out.length - 1], jong);
    } else if (u[0] === 'P') out.push(u[1]);
    else out.push(u[1]);
  });
  return kClean(out.join(''));
}

function kSplitKana(t, allowLead) {   // 가나 덩어리 → [[조각, 조사여부]] 조사 조각은 앞 낱말에 붙는다
  const n = t.length;
  if (n === 1 && KLEAD.includes(t)) return [[t, true]];
  const out = [];
  let i = 0;
  if (allowLead && n > 1 && KLEAD.includes(t[0]) && !'っんーゃゅょ'.includes(t[1])) {
    out.push([t[0], true]);
    i = 1;
  }
  let bodyEnd = n;
  while (bodyEnd > i && KPUNCT_ONLY.includes(t[bodyEnd - 1])) bodyEnd -= 1;
  let cur = '';
  let lastParticle = out.length ? out[out.length - 1][0] : '';
  while (i < n) {
    const c = t[i];
    if ('はへ'.includes(c) && cur && (i === bodyEnd - 1 || kIsKata(cur.slice(-1)) || KCASE_AFTER.includes(cur.slice(-1)))) {
      out.push([cur, false]);
      out.push([c, true]);
      cur = '';
      lastParticle = c;
      i += 1;
      continue;
    }
    if (!cur && 'はへ'.includes(c) && lastParticle && 'にのとが'.includes(lastParticle)) {
      out.push([c, true]);
      lastParticle = c;
      i += 1;
      continue;
    }
    cur += c;
    i += 1;
  }
  if (cur) out.push([cur, false]);
  return out;
}

function kAttach(prev, tok) {
  if (!prev) return false;
  if ([...tok].every(c => KPUNCT_ONLY.includes(c))) return true;
  if (kIsKanji(prev.slice(-1))) return true;
  return KATTACH.includes(tok[0]) && tok.length <= 4;
}

function koYomi(segs) {
  const words = [];
  let prev = null, forceNew = false;
  segs.forEach(([t, r]) => {
    if (r !== '') {
      words.push(kanaToHangul(r, t));
      prev = t; forceNew = false;
      return;
    }
    const allowLead = prev !== null && (kIsKanji(prev.slice(-1)) || kIsKata(prev.slice(-1)));
    kSplitKana(t, allowLead).forEach(([piece, isParticle]) => {
      if (isParticle) {
        const txt = piece[0] === 'は' ? '와' : (piece[0] === 'へ' ? '에' : kanaToHangul(piece));
        if (words.length) words[words.length - 1] += txt; else words.push(txt);
      } else if (words.length && ((!forceNew && kAttach(prev, piece)) || (piece.length === 1 && KLEAD.includes(piece)))) {
        words[words.length - 1] = kanaToHangul(piece, piece, words[words.length - 1]);
      } else {
        words.push(kanaToHangul(piece, piece));
      }
      prev = piece; forceNew = isParticle;
    });
  });
  return kClean(words.filter(Boolean).join(' '));
}

// 예문 줄 고르게: 마지막 줄에 "た。"처럼 몇 글자만 남지 않도록, 줄 수는 그대로 두고 오른쪽 여백을 늘려 줄 길이를 맞춘다.
// CSS text-wrap(balance·pretty)은 쓰지 않는다: 아이폰(사파리·네이버 앱 등 WebKit)은 후리가나가 든 문장에서 오히려 줄을 하나 더 만든다.
// 글꼴·글자 크기·화면 폭이 나중에 바뀌어도 다시 맞추도록 문장마다 크기를 지켜본다.
function balOne(p){
  p.style.paddingRight='';
  var base=parseFloat(getComputedStyle(p).paddingRight)||0, h=p.offsetHeight, room=p.clientWidth-base;
  if(room>0){ var lo=0, hi=Math.floor(room*0.6);
    while(hi-lo>2){ var mid=(lo+hi)>>1; p.style.paddingRight=(base+mid)+'px'; if(p.offsetHeight>h) hi=mid; else lo=mid; }
    p.style.paddingRight=lo?(base+lo)+'px':''; }
  p._bw=p.offsetWidth; p._bh=p.offsetHeight;
}
var balRO=window.ResizeObserver?new ResizeObserver(function(es){ for(var i=0;i<es.length;i++){ var p=es[i].target; if(p.offsetWidth!==p._bw||p.offsetHeight!==p._bh) balOne(p); } }):null;
function balJa(root){
  var ps=(root||document).querySelectorAll('.exs .ja, .excols .ja');
  for(var i=0;i<ps.length;i++){ balOne(ps[i]); if(balRO) balRO.observe(ps[i]); }
}
if(document.fonts&&document.fonts.addEventListener) document.fonts.addEventListener('loadingdone', function(){ balJa(); });
addEventListener('load', function(){ balJa(); });
var balT; addEventListener('resize', function(){ clearTimeout(balT); balT=setTimeout(function(){ balJa(); },150); });
// 해설 문장의 쉼표 줄바꿈: 구절(.cl) 너비를 실제로 재서, 모든 줄이 칸에 들어가고 앞줄이 칸의 40% 이상·마지막 줄이 25% 이상일 때만
// 쉼표 뒤에서 줄을 바꾼다(.fit/.nl). 조건이 안 맞으면 아무것도 하지 않아 원래대로 길이를 고르게 나눈 줄바꿈이 된다. PC 폭(821px 이상)만.
function fitCl(root){
  var ss=(root||document).querySelectorAll('.exp .sen');
  for(var i=0;i<ss.length;i++){ var sen=ss[i], cs=sen.querySelectorAll('.cl'), n=cs.length, j;
    if(n<2||n>18) continue;
    sen.classList.remove('fit'); for(j=0;j<n;j++) cs[j].classList.remove('nl');
    var W=sen.clientWidth-1; if(W<200) continue;
    // 문장을 한 줄로 펴 놓고(.meas) 구절마다 왼쪽·오른쪽 끝을 잰다: j~k 구절을 한 줄에 두면 너비는 R[k]-L[j]
    sen.classList.add('meas'); var L=[], R=[], nbig=0, q;
    for(j=0;j<n;j++){ q=cs[j].getBoundingClientRect(); L[j]=q.left; R[j]=q.right; if(R[j]-L[j]>W) nbig++; }
    sen.classList.remove('meas');
    var tot=R[n-1]-L[0]; if(tot<=W) continue;
    // 넘길 자리 고르기(2026-12-24): 쉼표 뒤 → 이음 어미 뒤(.wk) → 주제 …은/…는 뒤(.w3) → 그 밖의 조사 뒤(.w4) → 주어 …이/…가 뒤(.w5) 순서로 좋은 자리.
    // 칸에 들어가는 모든 나눔 가운데 점수(나쁜 자리·짧은 줄일수록 큼)가 가장 낮은 것을 고른다.
    // 약한 자리에서 넘기면서 쉼표를 줄 가운데 남겨 두면 감점: 쉼표가 있는 문장은 쉼표에서 먼저 넘긴다.
    // 한 줄보다 긴 구절은 혼자 줄을 차지하고(앞뒤에서 넘김) 그 안에서는 브라우저가 낱말 단위로 넘긴다.
    var best=null, nat=Math.ceil(tot/W), tier=[0], narrow=W<parseFloat(getComputedStyle(sen).fontSize)*26, MINW=narrow?[0,.15,.2,.4,.2,.2]:[0,.2,.3,.15,.3,.3], LAST=[0,.15,.2,.25,.25,.25], COST=[0,0,3,4,6,8];
    for(j=1;j<n;j++){ var cn=cs[j].classList; tier[j]=cn.contains('w5')?5:cn.contains('w4')?4:cn.contains('w3')?3:cn.contains('wk')?2:1; }
    // 기준에 맞는 나눔이 없으면(rx=1) 짧은 줄 기준과 줄 수 한도를 풀어서 다시 찾는다: 그래도 뜻 자리에서만 넘긴다.
    // 좁은 화면에서는 한 줄에 짧은 주제어(지금은, 설문해자는)만 남기지 않는다(2026-12-24 사용자): 다른 길이 전혀 없을 때(rx=2)만 허용
    for(var rx=0;rx<3&&!best;rx++) for(var m=1;m<(1<<(n-1));m++){
      // 한 줄보다 긴 구절은 브라우저가 안에서 넘긴다: 그 줄(fz)은 남은 너비를 어림만 하고 짧은 줄 기준을 보지 않는다
      var cur=R[0]-L[0], lines=1, ok=true, cost=0, weak=false, skip=0, lt=1, fz=false;
      if(cur>W){ lines+=Math.floor(cur/W); cur=cur%W+W*.1; fz=true; }
      for(j=1;j<n;j++){
        if(m>>(j-1)&1){ if(!fz){ if(cur<W*MINW[tier[j]]*(rx&&!(narrow&&tier[j]===3&&rx<2)?.4:1)){ ok=false; break; } cost+=(1-cur/W)*(1-cur/W)*3; }
          lines++; cur=R[j]-L[j]; fz=false; lt=tier[j]; cost+=COST[lt]; if(lt>1) weak=true; }
        else { cur+=R[j]-R[j-1]; if(tier[j]===1) skip++; if(cur>W&&(fz||R[j]-L[j]<=W)){ ok=false; break; } }
        if(cur>W){ lines+=Math.floor(cur/W); cur=cur%W+W*.1; fz=true; }
      }
      if(!ok) continue;
      if(!fz&&cur<W*LAST[lt]*(rx?.4:1)) continue;
      if(lines>nat+(narrow?2:1)+nbig+rx*2) continue;
      cost+=(lines>nat?(lines-nat)*2:0)+(weak?skip*(narrow?10:6):0);
      if(!best||cost<best.c) best={m:m,c:cost};
    }
    if(!best) continue;
    sen.classList.add('fit'); for(j=1;j<n;j++) if(best.m>>(j-1)&1) cs[j].classList.add('nl');
  }
}
if(document.fonts&&document.fonts.addEventListener) document.fonts.addEventListener('loadingdone', function(){ fitCl(); });
addEventListener('load', function(){ fitCl(); });
var fitT; addEventListener('resize', function(){ clearTimeout(fitT); fitT=setTimeout(function(){ fitCl(); },150); });
function examples(xs) {
  const box = document.getElementById('ex');
  if (!box || !xs.length) return;
  const ch = location.hash.split('/')[2] && decodeURIComponent(location.hash.split('/')[2]), r = K[byChar.get(ch)];
  // data-say: 브라우저 음성이 읽을 글(가나) · data-key: mp3 를 찾을 원문(예문은 한자+가나 원문으로 해시)
  const sp = (t, label, key) => `<button class="spk" data-say="${esc(t)}"${key ? ` data-key="${esc(key)}"` : ''} aria-label="${label} 듣기">🔊</button>`;
  // 연탁·반탁음화 안내: 배우는 한자의 후리가나에 기본 읽기는 없고 첫소리만 탁음(゛)·반탁음(゜)으로 바뀐 읽기가 있으면 (星 ほし → 一番星 ぼし)
  // 사전의 "-ぼし" 같은 이미 탁해진 접미 읽기는 기본 읽기에서 뺀다
  const base = [...r[3].map(hira), ...r[4].filter(k => !/^-/.test(k) || k.normalize('NFD').length === k.length).map(k => k.split('.')[0].replace(/-/g, ''))].filter(Boolean);
  const rend = x => {
    const hit = x.w.concat(x.ja).flatMap(([t, rd]) => {
      const i = t.indexOf(ch);
      if (!rd || i < 0 || i === 0 && t.length > 1 || base.some(b => rd.includes(b))) return []; // 여러 글자 덩어리의 첫 글자는 연탁되지 않는다
      return base.flatMap(b => ['゙', '゚'].map(m => [b, (b[0] + m).normalize('NFC') + b.slice(1), m]))
        .filter(([b, v]) => v.length === b.length && (t.length === 1 ? rd === v : i === t.length - 1 ? rd.endsWith(v) : rd.slice(1, -1).includes(v)));
    });
    // 入口 ぐち 처럼 짧은 읽기(く→ぐ)가 긴 읽기(くち→ぐち) 안에 들면 긴 것만 남긴다
    return [...new Map(hit.filter(([, v]) => !hit.some(([, w]) => w.length > v.length && w.includes(v))).map(h => [h[1], h])).values()]
      .map(([b, v, m]) => `<p class="rend">※ ${ch}(${b}) → ${v}: ${m === '゙' ? '앞말에 붙어 소리가 탁해지는 연탁입니다.' : '앞소리에 붙어 ぱ행으로 바뀌는 반탁음화입니다.'}</p>`).join('');
  };
  box.innerHTML = [['on', '음독', r[3].join('・')], ['kun', '훈독', uniqKana(r[4]).join('・')]].map(([t, name, rd]) => {
    const list = xs.filter(x => x.t === t);
    return list.length ? `<section class="card exs"><div class="ch2"><span class="tag ${t}">${name}</span><b>예시 단어와 문장</b></div>${list.map(x => `<div class="exw">
      <div class="wl"><span class="word" lang="ja">${rb(x.w, ch)}</span><span class="wko">${escKo(x.ko)}</span>${sp(kanaOf(x.w), '단어')}</div>
      <p class="ja" lang="ja">${rbEnd(x.ja, ch, sp(kanaOf(x.ja), '문장', x.ja.map(g => g[0]).join('')))}</p><p class="exko">${esc(koYomi(x.ja))}</p><p class="kor">${escKo(x.kor)}</p>${rend(x)}</div>`).join('')}</section>` : '';
  }).join('');
  box.onclick = e => { const b = e.target.closest('.spk'); if (b) say(b.dataset.say, b.dataset.key); };
  balJa(box); document.fonts && document.fonts.ready.then(() => balJa(box));
}

function partsIndex() {
  const n = new Map(); K.forEach(r => new Set(r[7]).forEach(el => n.set(el, (n.get(el) || 0) + 1)));
  app.innerHTML = `<h1>그림 조각 색인 (${n.size}개)</h1><p>많이 쓰이는 그림 조각부터 나열했습니다. 숫자는 그 그림 조각이 들어간 한자 수입니다.</p><div class="grid">${
    [...n].sort((a, b) => b[1] - a[1]).map(([el, c]) => `<a href="#/part/${el}" title="${esc(partInfo(el)[0])}"><span class="ch" lang="ja">${el}</span><small>${partInfo(el)[1]} ${c}자</small></a>`).join('')}</div>`;
}
function part(el) {
  const ids = K.map((_, i) => i).filter(i => K[i][7].includes(el));
  const [name, emoji] = partInfo(el);
  app.innerHTML = `<div class="head"><div class="big" lang="ja">${esc(el)}</div><div><div class="ko">${emoji} ${esc(name)}</div>
    <div class="meta">이 그림 조각이 들어간 한자 ${ids.length}자${byChar.has(el) ? ` · <a href="#/k/${el}">한자 페이지</a>` : ''}</div></div></div>${grid(ids)}`;
}

// 검색: 한자를 글자·한국 한자음·한국어 훈음·일본어 읽기(음독·훈독)·그림 조각에서 찾는다.
// 히라가나와 가타카나는 같은 글자로 보고(ニチ = にち), 점(.)·하이픈(-)·띄어쓰기는 무시한다.
// 결과 순서(같은 순위 안에서는 data 순서):
//   0 글자 그대로(山 → 山) · 1 한국 한자음·훈음(산, 뫼 산) · 2 일본어 읽기(にち, シ, ささえる)
//   3 검색어에 든 글자(山田 → 山, 田) · 4 훈음 부분 일치(밝을 → 밝을 명) · 5 그림 조각(氵)
function search(q) {
  const s = q.trim().toLowerCase();
  const nz = t => hira(String(t).toLowerCase()).replace(/[.\-\s]/g, '');
  const s2 = nz(s);
  // 그림 조각(r[7])도 검색한다: 氵 처럼 부품 이름으로 찾으면 그 조각이 든 한자가 나온다.
  const rank = r => {
    if (r[0] === s) return 0;
    if (s2 && (r[5].some(x => nz(x) === s2) || r[6].some(x => nz(x) === s2))) return 1;
    if (s2 && [...r[3], ...r[4]].some(x => nz(x) === s2)) return 2;
    if (s.includes(r[0])) return 3;
    if (s2 && r[6].some(x => nz(x).includes(s2))) return 4;
    if (r[7].includes(s)) return 5;
    return -1;
  };
  const ids = s ? K.map((r, i) => [rank(r), i]).filter(x => x[0] >= 0).sort((a, b) => a[0] - b[0] || a[1] - b[1]).map(x => x[1]) : [];
  app.innerHTML = `<h1>"${esc(q)}" 검색 결과 ${ids.length}자</h1>${ids.length ? grid(ids) : '<p>결과가 없습니다. 한자, 한국 한자음(예: 지), 뜻(예: 지탱), 일본어 읽기(예: シ, ささえる)로 찾아보세요. 음독은 히라가나로 쳐도 찾을 수 있습니다(예: にち).</p>'}`;
}

function test(l) {
  const pool = K.map((_, i) => i).filter(i => !l || K[i][1] === l);
  const label = i => K[i][6][0];
  const qs = shuffle([...pool]).slice(0, 20); let n = 0, score = 0;
  const ask = () => {
    if (n === qs.length) {
      app.innerHTML = `<h1>결과: ${qs.length}문제 중 ${score}개 정답</h1><p><button id="again">다시 하기</button></p><h2>출제된 한자</h2>${grid(qs)}`;
      return void (document.getElementById('again').onclick = () => test(l));
    }
    const a = qs[n], opts = shuffle([a, ...shuffle(pool.filter(i => i !== a && label(i) !== label(a))).slice(0, 3)]);
    app.innerHTML = `<h1>암기 테스트 ${l ? 'N' + l : '전체'} <span class="meta">${n + 1} / ${qs.length}</span></h1>
      <div class="tools">레벨: <a href="#/test">전체</a>${[5, 4, 3, 2, 1].map(x => `<a href="#/test/n${x}">N${x}</a>`).join('')}</div>
      <div class="card quiz"><div class="big" lang="ja">${K[a][0]}</div>${opts.map(i => `<button data-i="${i}">${esc(label(i))}</button>`).join('')}
      <p aria-live="polite" id="fb"></p></div>`;
    app.querySelectorAll('.quiz button').forEach(b => b.onclick = () => {
      const right = +b.dataset.i === a; score += right;
      app.querySelectorAll('.quiz button').forEach(x => { x.disabled = true; if (+x.dataset.i === a) x.classList.add('ok'); });
      if (!right) b.classList.add('no');
      document.getElementById('fb').innerHTML = `${right ? '정답입니다.' : '틀렸습니다.'} <button id="next">다음</button>`;
      const nx = document.getElementById('next'); nx.onclick = () => { n++; ask(); }; nx.focus();
    });
  };
  ask();
}

function guide() {
  // 줄바꿈은 한자 해설과 같은 기준(2026-12-24): 한 문장씩 줄을 바꾸고(.exp .sen), 한 줄에 안 들어가는 긴 문장은 fitCl 이 쉼표·이음 어미 뒤(.cl)에서 넘긴다. 링크·짧은 따옴표 말(.nb)은 중간에서 끊지 않는다.
  const S = (...x) => `<p class="exp gexp">${x.map(t => `<span class="sen">${t}</span>`).join(' ')}</p>`, C = (...x) => x.map((t, k) => `<span class="cl${k && /^~/.test(t) ? ' wk' : ''}">${t.replace(/^~/, '')}</span>`).join(' ');
  app.innerHTML = `<h1>한자 공부 가이드</h1><div class="card">
  <h2>1. 그림 조각부터</h2>${S('支는 <b>十(가지)</b>와 <b>又(손)</b>으로 이루어집니다.', '가지를 든 손&nbsp;→ <span class="nb">“받치다, 지탱하다”</span>.', C('이렇게 그림 조각의 뜻을 알면', '~2,136자를 통째로 외우지 않아도 됩니다.'), C('<a class="nb" href="#/parts">그림 조각 색인</a>에서', '~자주 쓰이는 그림 조각을 먼저 익히세요.'))}
  <h2>2. 그림으로 연상</h2>${S(C('각 한자 페이지의 <span class="nb">“연상 그림”</span>&#8288;은', '~그림 조각 자리에 그 조각을 뜻하는 그림을 놓은 것입니다.'), C('색 구분 그림과 나란히 보면서', '~스스로 이야기를 만들어 보세요.'))}
  <h2>3. 획순은 손으로</h2>${S(C('획순 애니메이션을 보고', '~종이에 두세 번 따라 쓰면', '~형태가 훨씬 오래 남습니다.'))}
  <h2>4. 순서</h2>${S(C('레벨 페이지의 <b>그림 조각 먼저</b>는', '~획수가 적은 글자(다른 글자의 그림 조각이 되는 글자)부터 보여 줍니다.'), '초보자에게 권합니다.')}
  <h2>5. 테스트</h2>${S('<a class="nb" href="#/test">암기 테스트</a>는 20문제씩 무작위로 출제됩니다.')}
  <h2>6. 단어 앱 글씨체 바꾸기</h2>${S(C('같은 한자도 글씨체가 바뀌면', '~낯설게 보일 수 있습니다.'), C('단어 앱에서는 카드 오른쪽 위 톱니바퀴(⚙)를 눌러', '~일본어 글씨체를 고를 수 있습니다.'), '<b>기본</b>은 획이 또렷한 글씨입니다.', '<b>시험지폰트</b>는 시험지처럼 획 끝이 뾰족한 글씨입니다.', '<b>둥근 글씨</b>는 획이 둥글고 부드러운 글씨입니다.')}</div>`;
  fitCl(app); document.fonts && document.fonts.ready.then(() => fitCl(app));
}
// ---------- 단어 회독 (#/vocab) ----------
// 단어 데이터: data/vocab/n{급수}.js (tools/build_vocab.py 로 만든다). 행 = [표기, 읽기, 뜻, 들어간 상용한자, 예문 조각, 예문 번역, 급수 출처(1 JLPT 목록·표준 어휘 · 0 한자로 추정)]
// 기록: localStorage 'vocab' = { '표기|읽기': [마지막 대답(1 알아요 · 0 몰라요), 본 횟수, 마지막으로 본 시각(ms), 급수, 마지막으로 본 회독, 맞힌 회독, 틀린 회독] }
// 회독: localStorage 'vround' = { 급수: 지금 몇 회독째 } . 한 회독 = 급수 전체를 한 번 보고, 틀린 단어를 다 맞힐 때까지 다시 보는 것
const VS = JSON.parse(localStorage.getItem('vocab') || '{}');
const saveVS = () => localStorage.setItem('vocab', JSON.stringify(VS));
const VOC = {}, vkey = w => w[0] + '|' + w[1];
// 무료 체험 / 정식 버전: 급수별로 앞에서부터 몇 개를 무료로 열지. 여기 없는 급수는 정식 버전에서만 열린다.
// 결제 방식이 정해지면 vPro() 만 바꾸면 된다 (지금은 자리표시: localStorage 'vpro' = '1' 이면 정식 버전).
const VFREE = { 3: 20 };
// 두 급수에 같이 들어 있는 단어 수(N4·N2 紹介·招待, 사용자 결정 2026-12-13). 전체 단어 수 표시는 이만큼 빼서 9,000개로 보인다.
const VDUP = 2;
// 앱(아이폰·안드로이드)에서는 'vpro' 를 스토어 구매 확인 결과로만 채운다 (아래 '앱 결제').
// 검수용 링크(?app=1&full=1): 브라우저 미리보기에서만 전부 열어 보여 준다. 앱(Capacitor) 안에서는 절대 켜지지 않고, 탭을 닫으면 사라진다(sessionStorage)
const VFULL = (() => { try { const q = new URLSearchParams(location.search), c = window.Capacitor; if (q.get('app') === '1' && q.get('full') === '1') sessionStorage.setItem('vfull', '1'); return sessionStorage.getItem('vfull') === '1' && !(c && c.isNativePlatform && c.isNativePlatform()); } catch (e) { return false; } })();
// 카드 뒷면 새 디자인 시안(2026-12-19): 주소에 ?card=a 또는 ?card=b 를 붙이면 켜진다
// 2026-12-19 사용자 "병합해": 사용자 레퍼런스 카드 뒷면(.vc)이 기본. 예전 모양은 ?card=0 (a·b 는 이전 시안)
const VRM = (() => { try { const c = new URLSearchParams(location.search).get('vrm'); if (c) sessionStorage.setItem('vrm', c); return sessionStorage.getItem('vrm') || 's56'; } catch (e) { return 's56'; } })(); // 2026-12-20 사용자 "진행해": 한 크기 56px·간격 규칙(.vrs)이 기본, 예전 비교안은 ?vrm=x|f|g
const VD = (() => { try { const c = new URLSearchParams(location.search).get('card'); if (c) sessionStorage.setItem('vd', c); return sessionStorage.getItem('vd') || 'r'; } catch (e) { return 'r'; } })(); // 2026-12-20 사용자 시안 뒷면(.vc.vr)이 기본, 바로 전 모양은 ?card=c
const vPro = () => VFULL || localStorage.getItem('vpro') === '1';
const vOpen = (l, n) => vPro() || isK(l) ? n : Math.min(n, VFREE[l] || 0); // 이 급수에서 공부할 수 있는 단어 수

// ---------- 앱 결제 (Capacitor 앱 안에서만) ----------
// RevenueCat 으로 '전체 잠금 해제'(비소모성 상품 1개)를 판다. 키는 RevenueCat 대시보드의 공개 SDK 키(appl_… / goog_…) — 공개해도 되는 키다.
// 정식 버전 여부 = RevenueCat 권한(entitlement) IAP.ent 가 살아 있는지. 확인 결과를 'vpro' 에 저장해 두고 오프라인일 때는 그 값을 쓴다.
const CAP = window.Capacitor, INAPP = !!(CAP && CAP.isNativePlatform && CAP.isNativePlatform());
// 화면 미리보기(?app=1): 앱 없이도 일반 브라우저에서 앱 화면(단어 회독)을 보는 모드. 결제는 이 모드에서 절대 켜지 않는다.
// 한 번 ?app=1 로 들어오면 sessionStorage 에 남겨, 주소에서 파라미터가 빠진 뒤의 해시 이동에서도 유지한다.
const PREVIEWQ = new URLSearchParams(location.search).get('app') === '1';
const PREVIEW = PREVIEWQ || (() => { try { return sessionStorage.getItem('vpreview') === '1'; } catch (e) { return false; } })();
// 잠금화면에 단어 띄우기(#/vocab/lock)를 보여 줄지: 미리보기와 아이폰 앱에서만
const VLK_AND = INAPP ? !!CAP.getPlatform && CAP.getPlatform() === 'android' : PREVIEW && new URLSearchParams(location.search).get('os') === 'android'; // 안드로이드: 앱이 잠금화면 배경을 직접 바꾼다(위젯·단축어 없음)
const VLK_OK = PREVIEW || (INAPP && !!CAP.getPlatform && (CAP.getPlatform() === 'ios' || VLK_AND));
if (PREVIEWQ) { try { sessionStorage.setItem('vpreview', '1'); } catch (e) {} }
const IAP = { key: { ios: '', android: '' }, ent: 'pro', pkg: null, price: '', busy: false };
const iapPlugin = () => INAPP && CAP.registerPlugin ? (IAP.p ||= CAP.registerPlugin('Purchases')) : null;
const iapApply = info => {
  const on = !!(info && info.entitlements && info.entitlements.active && info.entitlements.active[IAP.ent]);
  const was = vPro(); localStorage.setItem('vpro', on ? '1' : '0');
  if (was !== on && location.hash.startsWith('#/vocab')) route();
  return on;
};
async function iapInit() {
  const P = iapPlugin(), key = IAP.key[CAP.getPlatform()];
  if (!P || !key) return;
  try {
    if (!IAP.cfg) { await P.configure({ apiKey: key }); IAP.cfg = true; }
    iapApply((await P.getCustomerInfo()).customerInfo);
    const o = await P.getOfferings(), pk = o && o.current && o.current.availablePackages[0];
    if (pk) { IAP.pkg = pk; IAP.price = pk.product.priceString; document.querySelectorAll('.vbuy b').forEach(b => b.textContent = IAP.price); }
  } catch (e) { console.warn('결제 준비 실패', e); }
}
const iapMsg = t => { const m = document.getElementById('vbuymsg'); if (m) m.textContent = t; else alert(t); };
async function iapBuy() {
  const P = iapPlugin();
  if (!P || IAP.busy) return;
  IAP.busy = true;
  // 앱을 켤 때 인터넷이 없었으면 상품을 못 받아 온 상태다. 누를 때 한 번 더 받아 온다(앱을 껐다 켜지 않아도 되게)
  if (!IAP.pkg) { iapMsg('스토어에 연결하는 중…'); await iapInit(); }
  if (!IAP.pkg) { IAP.busy = false; return iapMsg('스토어에 연결하지 못했습니다. 인터넷 연결을 확인하고 잠시 뒤 다시 눌러 주세요.'); }
  iapMsg('');
  try { if (!iapApply((await P.purchasePackage({ aPackage: IAP.pkg })).customerInfo)) iapMsg('구매를 확인하지 못했습니다. 잠시 뒤 구매 복원을 눌러 주세요.'); }
  catch (e) { if (!(e && (e.userCancelled || /cancel/i.test(e.message || '')))) iapMsg('구매하지 못했습니다: ' + ((e && e.message) || e)); }
  IAP.busy = false;
}
async function iapRestore() {
  const P = iapPlugin();
  if (!P || IAP.busy) return;
  IAP.busy = true;
  try { iapMsg(iapApply((await P.restorePurchases()).customerInfo) ? '정식 버전을 복원했습니다.' : '이 계정으로 구매한 기록이 없습니다.'); }
  catch (e) { iapMsg('복원하지 못했습니다: ' + ((e && e.message) || e)); }
  IAP.busy = false;
}
// 잠긴 급수 안내 카드와 단어 회독 첫 화면에 넣는 구매·복원 버튼 (앱에서만)
const iapButtons = () => INAPP ? `<p class="btns vbuy"><button class="btn main" data-iap="buy">정식 버전 열기 <b>${IAP.price}</b></button><button class="btn" data-iap="restore">구매 복원</button></p><p class="note" id="vbuymsg" role="status"></p>` : '';
addEventListener('click', e => { const b = e.target.closest('[data-iap]'); if (b) b.dataset.iap === 'buy' ? iapBuy() : iapRestore(); });
let vkeys = null; // 회독 화면에서만 쓰는 키보드 처리 (route 가 화면을 바꿀 때 비운다)
addEventListener('keydown', e => { if (vkeys && !/INPUT|TEXTAREA|SELECT/.test(document.activeElement.tagName) && !e.ctrlKey && !e.metaKey && !e.altKey) vkeys(e); });
// 0 = 급수별 단어 수, 1~5 = 그 급수 단어. 받는 사이 다른 화면으로 옮겼으면 그리지 않는다
function loadVocab(l, done) {
  if (isK(l)) return done(KROWS[l]);
  if (VOC[l]) return done(VOC[l]);
  const at = location.hash;
  window.VB = (n, rows) => { VOC[n] = rows; if (n) vFixLevel(n, rows); };
  const s = document.createElement('script');
  s.src = `data/vocab/${l ? 'n' + l : 'count'}.js?v=${V}`;
  s.onload = () => { s.remove(); if (VOC[l] && location.hash === at) done(VOC[l]); };
  s.onerror = () => { if (location.hash === at) app.innerHTML = '<h1>단어를 불러오지 못했습니다</h1><p>잠시 뒤 새로고침해 주세요.</p>'; };
  document.body.appendChild(s);
}
// ---------- 장(章) ----------
// 급수 단어를 장으로 나눈다: 50개씩 늘려 가며 앞 단어까지 다시 본다(1~50, 1~100 … 1~300).
// 300개마다 새 묶음(301~350, 301~400 …)을 시작하고, 두 번째 묶음부터는 묶음이 끝날 때마다 처음부터 전체 복습 장(1~600, 1~900 …)을 넣는다. 맨 끝 장은 급수 전체.
// 한 장의 1회독 = 그 장 단어를 한 번씩 다 보고, 몰라요 누른 단어를 다 맞힐 때까지 다시 보는 것. 장마다 원하는 만큼 회독하고 다음 장으로 간다(사용자 결정 2026-12-10).
const VSTEP = 50, VBLOCK = 300;
function vchapters(n) {
  const ch = [];
  for (let s = 0; s < n; s += VBLOCK) {
    const e = Math.min(s + VBLOCK, n);
    for (let t = s + VSTEP; ; t += VSTEP) { const u = Math.min(t, e); ch.push([s, u]); if (u >= e) break; }
    if (s > 0) ch.push([0, e]);
  }
  return ch;
}
// 무료 체험도 장 구성은 정식과 똑같다: 장은 늘 급수 전체로 나누고, 열린 단어(o개)까지만 풀 수 있다.
// 장 i 에서 풀 수 있는 마지막 번호(없으면 0). 열린 범위를 넘는 첫 장은 열린 데까지만 풀린다.
const vplay = (ch, i, o) => { const [a, b] = ch[i] || [0, 0]; if (a >= o) return 0; if (b <= o) return b; return i === ch.findIndex(c => c[1] > o) ? o : 0; };
const vrange = ([a, b]) => `${a + 1}~${b}번`;
const vreview = (ch, i) => ch[i][0] === 0 && i > 0 && ch[i - 1][0] > 0; // 전체 복습 장
// 장 기록: localStorage 'vch' = { '급수-장번호(0부터)': { d: 마친 회독 수, s: 이번 회독에서 본 단어, o: 맞힌 단어, x: 몰라요 누른 단어, w: 지난 회독에서 틀린 단어 } }
const VCH = JSON.parse(localStorage.getItem('vch') || '{}');
const saveVCH = () => localStorage.setItem('vch', JSON.stringify(VCH));
const vchOf = (l, i) => VCH[l + '-' + i] ||= { d: 0, s: [], o: [], x: [], w: [] };
const vchPeek = (l, i) => VCH[l + '-' + i] || { d: 0, s: [], o: [], x: [], w: [] };
// 마지막으로 공부한 장: localStorage 'vlast' = '급수-장번호'
const vlastGet = () => { const [a, b] = String(localStorage.getItem('vlast') || '').split('-'); return { l: isK(a) ? a : +a || 0, i: +b || 0 }; };

// 처음부터 다시 하기(사용자 요청 2026-12-25): 회독 기록을 급수 하나만(l) 또는 전부(l 없음) 지운다. 정식 구매('vpro')·보기 설정·사이트 한자 기록은 건드리지 않는다.
const vHasRec = l => Object.keys(VCH).some(k => k.startsWith(l + '-') && (VCH[k].d || VCH[k].s.length)) || Object.values(VS).some(v => v[3] === l);
// 기록이 다른 급수에만 있어도 장 고르기에서 '처음부터 다시 하기'가 보이게 한다(2026-12-30: 기록 없는 급수에서는 전체 지우기를 찾을 수 없었음)
const vHasAny = () => Object.values(VCH).some(c => c.d || c.s.length) || Object.keys(VS).length > 0;
function vWipe(l) {
  const all = l === undefined, mine = k => all || k.startsWith(l + '-');
  for (const k in VCH) if (mine(k)) delete VCH[k];
  for (const k in VS) if (all || VS[k][3] === l) delete VS[k];
  for (const k in VR) if (all || k === String(l)) delete VR[k];
  const KT = JSON.parse(localStorage.getItem('ktest') || '{}');
  for (const k in KT) if (mine(k)) delete KT[k];
  saveVCH(); saveVS(); localStorage.setItem('vround', JSON.stringify(VR)); localStorage.setItem('ktest', JSON.stringify(KT));
  // 전부 지우면 맨 처음 화면으로, 급수 하나면 마지막 공부 자리가 그 급수일 때만 1장으로 돌린다
  if (all) localStorage.removeItem('vlast'); else if (vlastGet().l === l) localStorage.setItem('vlast', l + '-0');
}
// 무엇을 지울지 고르고, 한 번 더 확인한 뒤에 지운다. 되돌릴 수 없으니 확인 창의 큰 단추는 '취소'
// chap: 카드 화면 설정 창에서 부를 때만 준다({ name, go }). '이 장만' 단추를 맨 위에 더한다(2026-12-30: 설정 창에서 전체 지우기를 못 찾음)
function vResetAsk(l, done, chap) {
  const d = document.createElement('div'), prevKeys = vkeys, close = () => { d.remove(); vkeys = prevKeys; };
  d.className = 'vsheet vpop';
  const sure = one => {
    const nm = one ? vname(l) : '전체';
    d.innerHTML = `<div class="vsin vpin" role="dialog" aria-label="기록 지우기 확인"><h2>${nm} 기록을 지울까요?</h2>
      <p class="vpd">${one ? '다른 급수의 기록은 그대로 남아요.' : 'N5~N1과 히라가나·가타카나 기록이<br>모두 지워져요.'}<br><b>지우면 되돌릴 수 없어요.</b></p>
      <button class="btn main" data-a="no">취소</button><button class="btn vdel" data-a="${one ? 'del1' : 'delall'}">${nm} 기록 지우기</button></div>`;
  };
  d.innerHTML = `<div class="vsin vpin" role="dialog" aria-label="처음부터 다시 하기"><h2>처음부터 다시 할까요?</h2>
    <p class="vpd">지울 기록을 골라 주세요.</p>
    ${chap ? `<button class="btn" data-a="chap">${chap.name} 기록만 지우기</button>` : ''}${vHasRec(l) ? `<button class="btn" data-a="one">${vname(l)} 기록만 지우기</button>` : ''}<button class="btn" data-a="all">전체 기록 지우기</button><button class="btn main" data-a="no">취소</button></div>`;
  d.onclick = e => {
    const a = e.target === d ? 'no' : (e.target.closest('[data-a]') || { dataset: {} }).dataset.a;
    if (a === 'no') close();
    else if (a === 'chap') { close(); chap.go(); }
    else if (a === 'one' || a === 'all') sure(a === 'one');
    else if (a) { vWipe(a === 'del1' ? l : undefined); close(); done(a === 'delall'); }
  };
  vkeys = k => { if (k.key === 'Escape') close(); };
  app.querySelector('.vapp').append(d);
}

// 2026-12 JLPT 급수 정리(N2 에 섞여 있던 N3 단어 226개를 N3 로 옮김) 뒤에, 예전에 저장한 학습 기록의 급수 칸을 지금 데이터에 맞춘다.
// 이 급수에 있는 단어인데 기록의 급수가 다르면 급수를 바꾸고 회독 칸(본·맞힌·틀린 회독)을 비워 새 급수에서 다시 세게 한다.
// 이 급수에서 빠진(급수가 0 인) 기록은 통계에서 빠진다. 다른 급수로 옮겨 간 단어는 그 급수를 열 때 다시 맞춰진다.
function vFixLevel(l, rows) {
  const have = new Set(rows.map(vkey)); let ch = false;
  for (const k of have) { const s = VS[k]; if (s && s[3] !== l) { s[3] = l; s[4] = s[5] = s[6] = 0; ch = true; } }
  for (const k in VS) if (VS[k][3] === l && !have.has(k)) { VS[k][3] = 0; ch = true; }
  if (ch) saveVS();
}
const VR = JSON.parse(localStorage.getItem('vround') || '{}');
const vRound = l => VR[l] || 1, vSetRound = (l, n) => { VR[l] = n; localStorage.setItem('vround', JSON.stringify(VR)); };
const vstat = l => { const r = vRound(l), o = { r, ok: 0 }; for (const k in VS) if (VS[k][3] === l && VS[k][5] === r) o.ok++; return o; };
// ---------- 왕초보: 히라가나·가타카나 (#/vocab/hira, #/vocab/kata) ----------
// 단어 회독과 같은 틀(장·회독·몰라요 다시)을 쓰고, 급수 자리에 'h'(히라가나)·'k'(가타카나)를 넣는다. 전부 무료(사용자 결정 2026-12-12).
// 줄 = 히라가나|한글 읽기|로마자|히라가나 예시 단어|뜻|가타카나 예시 단어|뜻 (예시가 없으면 빈칸: 잘 안 쓰는 글자)
const KANA_SRC = `あ|아|a|あし|발|アイロン|다리미
い|이|i|いえ|집|イギリス|영국
う|우|u|うし|소|ウインク|윙크
え|에|e|つえ|지팡이|エプロン|앞치마
お|오|o|かお|얼굴|オムレツ|오믈렛
か|카|ka|かさ|우산|カメラ|카메라
き|키|ki|きん|금|キリン|기린
く|쿠|ku|くり|밤|クッキー|쿠키
け|케|ke|いけ|연못|ケーキ|케이크
こ|코|ko|こま|팽이|コップ|컵
さ|사|sa|さけ|연어|サラダ|샐러드
し|시|shi|しお|소금|シャツ|셔츠
す|스|su|すし|초밥|スプーン|숟가락
せ|세|se|せみ|매미|セール|세일
そ|소|so|そり|썰매|ソファー|소파
た|타|ta|たい|도미|タオル|수건
ち|치|chi|ちず|지도|チキン|치킨
つ|츠|tsu|つき|달|パンツ|바지·팬티
て|테|te|てつ|철|テレビ|텔레비전
と|토|to|とり|새|トマト|토마토
な|나|na|なし|배|ナイフ|나이프
に|니|ni|にじ|무지개|ニコチン|니코틴
ぬ|누|nu|いぬ|개|カヌー|카누
ね|네|ne|ねこ|고양이|ネクタイ|넥타이
の|노|no|のり|김|ノート|공책
は|하|ha|はり|바늘|ハンカチ|손수건
ひ|히|hi|ひげ|수염|コーヒー|커피
ふ|후|fu|ふく|옷|フォーク|포크
へ|헤|he|へび|뱀|ヘルメット|헬멧
ほ|호|ho|ほし|별|ホテル|호텔
ま|마|ma|まめ|콩|マイク|마이크
み|미|mi|みみ|귀|ミルク|우유
む|무|mu|むし|벌레|ライム|라임
め|메|me|つめ|손톱|メロン|멜론
も|모|mo|いも|감자|モップ|걸레
や|야|ya|やま|산|ヤクルト|야쿠르트
ゆ|유|yu|ゆき|눈|ユーカリ|유칼리
よ|요|yo|よる|밤|ヨット|요트
ら|라|ra|さら|접시|ラーメン|라멘
り|리|ri|あり|개미|リボン|리본
る|루|ru|さる|원숭이|ルビー|루비
れ|레|re|はれ|맑음|レコード|레코드
ろ|로|ro|くろ|검정|ロケット|로켓
わ|와|wa|わに|악어|ワイン|와인
を|오|o (wo)|||||
ん|응|n|ほん|책|ウォン|원
が|가|ga|がっこう|학교|ガム|껌
ぎ|기|gi|ぎんこう|은행|ギター|기타
ぐ|구|gu|ぐるぐる|빙글빙글|グラス|유리잔
げ|게|ge|げた|나막신|ゲーム|게임
ご|고|go|ごはん|밥|ゴルフ|골프
ざ|자|za|ざっし|잡지|ピザ|피자
じ|지|ji|じてんしゃ|자전거|ジーンズ|청바지
ず|즈|zu|ずぼん|바지|ズーム|줌(확대)
ぜ|제|ze|ぜんざい|단팥죽|ゼロ|영(0)
ぞ|조|zo|ぞう|코끼리|ゾンビ|좀비
だ|다|da|だいこん|무|ダンス|댄스
ぢ|지|ji (di)|はなぢ|코피|チヂミ|부침개
づ|즈|zu (du)|こづかい|용돈|ミカヅキ|초승달
で|데|de|でんわ|전화|デパート|백화점
ど|도|do|どんぐり|도토리|ドア|문
ば|바|ba|ばった|메뚜기|バス|버스
び|비|bi|びん|병|ビデオ|비디오
ぶ|부|bu|ぶた|돼지|ブランコ|그네
べ|베|be|べんとう|도시락|ベルト|벨트
ぼ|보|bo|ぼうし|모자|ボール|공
ぱ|파|pa|ぱん|빵|パンダ|판다
ぴ|피|pi|ぴかぴか|반짝반짝|ピアノ|피아노
ぷ|푸|pu|ぷりん|푸딩|プール|수영장
ぺ|페|pe|ぺこぺこ|꼬르륵(배고픔)|ペン|펜
ぽ|포|po|ぽかぽか|따뜻함|ポスト|우체통
きゃ|캬|kya|きゃべつ|양배추|キャンディ|사탕
きゅ|큐|kyu|きゅうり|오이|キューブ|큐브
きょ|쿄|kyo|きょうりゅう|공룡|ホッキョクグマ|북극곰
しゃ|샤|sha|しゃしん|사진|シャワー|샤워
しゅ|슈|shu|しゅくだい|숙제|シューズ|신발
しょ|쇼|sho|しょくじ|식사|ショートケーキ|쇼트케이크
ちゃ|차|cha|ちゃいろ|갈색|チャーハン|볶음밥
ちゅ|추|chu|ちゅうしゃ|주사|チューブ|튜브
ちょ|초|cho|ちょきちょき|싹둑싹둑|チョーク|분필
にゃ|냐|nya|にゃー|야옹|ニャー|야옹
にゅ|뉴|nyu|にゅうぎゅう|젖소|ニューヨーク|뉴욕
にょ|뇨|nyo|にょきにょき|쑥쑥|ニョッキ|뇨키
ひゃ|햐|hya|ひゃくえん|백 엔|ヒャッホー|야호
ひゅ|휴|hyu|ひゅーひゅー|휙휙|ヒューマン|인간
ひょ|효|hyo|ひょう|표범|ヒョウ|표범
みゃ|먀|mya|みゃー|야옹|ミャンマー|미얀마
みゅ|뮤|myu|みゅーじっく|음악|ミュージカル|뮤지컬
みょ|묘|myo|みょうじ|성씨|ミョウガ|양하
りゃ|랴|rya|りゃくず|약도|リャマ|라마
りゅ|류|ryu|りゅう|용|リュート|류트
りょ|료|ryo|りょうり|요리|マトリョーシカ|마트료시카
ぎゃ|갸|gya|ぎゃー|으악|ギャップ|틈(갭)
ぎゅ|규|gyu|ぎゅうどん|소고기덮밥|フィギュア|피규어
ぎょ|교|gyo|ぎょうざ|만두|ギョロギョロ|두리번두리번
じゃ|자|ja|じゃがいも|감자|ジャム|잼
じゅ|주|ju|じゅうたん|양탄자|ジュエリー|보석
じょ|조|jo|じょおう|여왕|ジョギング|조깅
びゃ|뱌|bya|びゃっこ|백호|サンビャクエン|300엔
びゅ|뷰|byu|びゅーん|슝|ビュー|전망(뷰)
びょ|뵤|byo|びょうき|병|ガビョウ|압정
ぴゃ|퍄|pya|はっぴゃく|800|ハッピャクエン|800엔
ぴゅ|퓨|pyu|ぴゅー|삐익|ピューマ|퓨마
ぴょ|표|pyo|ぴょんぴょん|깡충깡충|ピョコピョコ|아장아장`;
// 연상 문장(청음 46자씩): 글자|문장. 그림은 img/kana/{코드포인트}.webp, 그림이 들어온 글자만 KPIC 에 적는다
const KMN = new Map(`あ|칼이 실뭉치에 콕 꽂혀서 "아!"
い|앞니 두 개, "이"
う|입을 쭉 내밀고 "우~"
え|에잇! 하고 뛰어올라요
お|공을 차서 골인, "오!"
か|칼을 휘두르면 "카!" 하고 불꽃이 튀어요
き|열쇠 모양, "키(key)"
く|새가 부리로 "쿠쿠" 쪼아요
け|케이크를 칼로 슥, "케"
こ|코에서 콧물 두 줄, "코"
さ|막대에 꽂은 사탕, "사"
し|낚싯바늘로 시원하게 낚아요, "시"
す|포크에 돌돌 만 스파게티, "스"
せ|막대 세 개로 만든 울타리, "세"
そ|소가 꼬리를 지그재그로 흔들어요, "소"
た|영어 t + a 를 붙인 모양, "타"
ち|치즈를 안고 돌아앉아요, "치"
つ|밀려오는 쓰나미 파도, "츠"
て|손(て)을 쭉 뻗어 "테"
と|발가락(toe)에 가시가 콕, "토"
な|나뭇가지에 매듭을 묶어요, "나"
に|무릎(knee) 옆에 두 줄, "니"
ぬ|젓가락으로 집은 누들, "누"
ね|꼬리를 말고 앉은 고양이(ねこ), "네"
の|금지 표시, "노(No)!"
は|기둥 옆에서 "하하" 웃어요
ひ|히죽 웃는 입, "히"
ふ|촛불을 "후~" 불어요
へ|산을 "헤~" 하고 넘어가요
ほ|기둥에 호롱불을 걸어요, "호"
ま|리본 감긴 마술 지팡이, "마"
み|미끄럼틀을 타고 내려와요, "미"
む|소가 "무~" 하고 울어요
め|눈(め) 모양, "메"
も|낚싯바늘에 미끼 두 개, "모"
や|뿔 달린 야크, "야"
ゆ|길에서 유턴, "유"
よ|요요가 줄에 매달려요, "요"
ら|김이 나는 라면, "라"
り|두 갈래 리본, "리"
る|길 끝이 루프(고리)로 말려요, "루"
れ|레슬링 선수가 무릎을 꿇어요, "레"
ろ|걸쳐 놓은 로프, "로"
わ|백조를 보고 "와!"
を|~을/를에만 쓰는 글자, "오"
ん|고개를 갸웃, "응?"
ア|언덕에 깃발을 꽂고 "아!"
イ|그림 그리는 이젤, "이"
ウ|꼭지 달린 우산, "우"
エ|철골 기둥, "에"
オ|허수아비가 "오!" 하고 춤춰요
カ|칼 모양, "카"
キ|열쇠(key), "키"
ク|한입 베어 문 쿠키, "쿠"
ケ|케이크를 칼로 슥, "케"
コ|코너 모서리, "코"
サ|사다리 꼭대기, "사"
シ|물방울이 옆에서 흘러내려요, "시"
ス|스키를 타고 슝, "스"
セ|세로 기둥에 국자를 걸어요, "세"
ソ|위에서 쏟아지는 소나기, "소"
タ|타코야키를 꼬챙이로 콕, "타"
チ|치킨 다리, "치"
ツ|물방울이 위에서 똑똑, "츠"
テ|T자 테이블, "테"
ト|가지 하나 난 토템 기둥, "토"
ナ|나무 그루터기, "나"
ニ|두 줄 = 2(니)
ヌ|젓가락으로 누들을 집어요, "누"
ネ|네잎클로버, "네"
ノ|노를 저어요, "노"
ハ|하! 하고 벌린 입
ヒ|숟가락으로 "히" 떠먹어요
フ|후크 갈고리, "후"
ヘ|산을 "헤~" 하고 넘어가요
ホ|나무 아래서 "호~"
マ|마! 여기야, 화살표
ミ|물결치는 미역 세 줄, "미"
ム|무릎 꿇고 앉아요, "무"
メ|틀렸다고 X, "메"
モ|모자 걸이, "모"
ヤ|야구 방망이를 휘둘러요, "야"
ユ|U자 받침, "유"
ヨ|빗으로 머리를 빗어요, "요"
ラ|뚜껑 덮은 라면, "라"
リ|두 갈래 리본, "리"
ル|두 다리로 루루 걸어요
レ|L 모양, "레"
ロ|네모 상자(口), "로"
ワ|와인잔, "와"
ヲ|~을/를에만 쓰는 글자, "오"
ン|눈썹을 치켜올리며 "응?"`.split('\n').map(x => x.split('|')));
const KPIC = new Set(KMN.keys()); // 92자 모두 그림 있음 (tools/kana_pics 로 만듦)
// 오십음도 그림(청음 45자씩, 2026-12-17): 글자|파일이름. img/kana/{파일}.webp 로 바꿔 넣는다. を·ヲ는 넣지 않아 예전 연상 그림·문장(KMN) 그대로다
const KGO = new Map(`あ|h_a
い|h_i
う|h_u
え|h_e
お|h_o
か|h_ka
き|h_ki
く|h_ku
け|h_ke
こ|h_ko
さ|h_sa
し|h_shi
す|h_su
せ|h_se
そ|h_so
た|h_ta
ち|h_chi
つ|h_tsu
て|h_te
と|h_to
な|h_na
に|h_ni
ぬ|h_nu
ね|h_ne
の|h_no
は|h_ha
ひ|h_hi
ふ|h_fu
へ|h_he
ほ|h_ho
ま|h_ma
み|h_mi
む|h_mu
め|h_me
も|h_mo
や|h_ya
ゆ|h_yu
よ|h_yo
ら|h_ra
り|h_ri
る|h_ru
れ|h_re
ろ|h_ro
わ|h_wa
ん|h_n
ア|k_a
イ|k_i
ウ|k_u
エ|k_e
オ|k_o
カ|k_ka
キ|k_ki
ク|k_ku
ケ|k_ke
コ|k_ko
サ|k_sa
シ|k_shi
ス|k_su
セ|k_se
ソ|k_so
タ|k_ta
チ|k_chi
ツ|k_tsu
テ|k_te
ト|k_to
ナ|k_na
ニ|k_ni
ヌ|k_nu
ネ|k_ne
ノ|k_no
ハ|k_ha
ヒ|k_hi
フ|k_fu
ヘ|k_he
ホ|k_ho
マ|k_ma
ミ|k_mi
ム|k_mu
メ|k_me
モ|k_mo
ヤ|k_ya
ユ|k_yu
ヨ|k_yo
ラ|k_ra
リ|k_ri
ル|k_ru
レ|k_re
ロ|k_ro
ワ|k_wa
ン|k_n`.split('\n').map(x => x.split('|')));
const kata = s => s.replace(/[ぁ-ゖ]/g, c => String.fromCharCode(c.charCodeAt(0) + 0x60));
const hira = s => s.replace(/[ァ-ヶ]/g, c => String.fromCharCode(c.charCodeAt(0) - 0x60));
// 가나 음성의 해시(글자 104 + 예시 단어). 이 파일들만 오디오 주소에 버전(?v=20261215c)을 붙인다
const KV = new Set();
// 2026-12-17: 후리가나만 고친 예문 20개를 같은 경로(글자 그대로)에 새 읽기로 다시 녹음했다. 아이폰 사파리가
// 예전 mp3 를 계속 들려주지 않도록 이 20개만 주소에 버전을 붙인다(새 문장 33개는 경로가 새로 생겨 그대로 둔다).
const AV = new Set(['3rj2ulnz0vvxg', '2w13w8uraejvw', '37juxcwhjc69e', '25kwyncsdjm8h', 'xip2k1ctjlxv',
  '3r3ofjwdy8bjj', '30tx17edj45v0', '1xporqjq099ow', '2kwvcnwhqjmqx', 'nwtvjf5jvlgm', '2buh4gzrj8w5e',
  '2c9nhyck8tfp5', '152xqtq14bjv2', '28wkxs1zrhyaf', '376928rkxze8h', '2wvkscegd5kw', '2qwjbueumsayg',
  '153m2lz7lnq1d', '2nhlhsdpagw9m', '2xeortwg7xgoq',
  // 같은 날: は·へ 를 わ·え 로 읽던 읽기·단어 소리 19개도 같은 경로에 다시 녹음했다
  '2yc7u9y3s1fj', 'hzdi0k82uohd', '58cc60rciryo', '1emiug9znom4i', '38lgivk23d8g9', '2wsn4ftisb2vx',
  '30sclc2o831q9', 'hmz9ciqg85ew', '3mznodr63jb4p', '1yljtmij6kabc', '1xzl84fn4r86k', 'aq1d0noorygl',
  'zmb6ob4auvxa', '31f0e3ovpotdx', '13kfxs9h5ojg1', '2y463b0xh2lwq', 'eu1hdp888x00', 'spph9582kd0d',
  '3nb9pgwz55he3',
  // 끊어 읽기가 어색하던 예문(発電) 1개를 한자 문장으로 다시 녹음
  '2sgnfd33weo3e']);
// 2026-12-17: は·へ를 わ·え로 읽던 단어 음성 25개를 가타카나로 다시 녹음해 같은 경로에 덮어썼다. へや 하나는
// 가나 카드 예시 단어(KV)와 같은 파일이라 KV보다 먼저 확인해 새 주소로 받게 한다.
const AW = new Set(['1vijg2npoyggz', 'nuv5rdca4x95', '3dj6t40dvprbp', '3dj72gqzrr3od', '1l9wf7f9yzda1',
  'r15wlo8jekz0', '3h320717sazgn', '27fef0j82b04m', '3hqqb9qmaf7d5', '3emz68l0cejev', '1dsor7go4v7cb',
  '1lp8x5977el1d', '2w97t7hn4b0ck', '2w97vjoalbcfq', '2w97wbqiezggs', '3ry53zaizh25m', '2w97tzjuxz4dm',
  '3lu21e2n4x7yw', '3gc4w1z8kce5h', '2vwkrv2350mkm', 'uf5mzqlca2mb', '2w8fqlmv3s2cs', '3r7k8ecxnlzl3',
  '3t43gp0d6bywl', '2esvxixi59wee']);
// 2026-12-17: 단어 음성 41개·예문 음성 6개를 직접 골라 새로 녹음해 같은 경로에 덮어썼다. 아이폰 사파리가
// 예전 소리를 계속 들려주지 않도록 이 51개만 주소에 새 버전을 붙인다(AV·AW에 이미 있던 2개도 이쪽이 먼저다).
const AX = new Set([
  '109jgi1pxsho8', '13lttckutmemt', '13os0usshuq18', '16gkuyvglagpu', '16hclvsz8rq9s', '16hcswcxnsqja',
  '18gp4c49pfo2v', '19swqtt9k9xb0', '1cgqp521p637q', '1fev6q86pyrmb', '1jj1bbl9qdsqd', '1jsw2t7eni2qo',
  '1nekj19f25l5t', '1oej4b7tkf3vu', '1rnh3tdj0og1s', '1usbdrs0f9mxg', '243dvvs6fcl3j', '28wkxs1zrhyaf',
  '2d5flqti9epae', '2fiasgcmwcf', '2hjxs91tdtrcz', '2iy9qxjs4yvnx', '2lrbl8fe8yub6', '2muxpmn8pizm4',
  '2zoa7imlndqbw', '31n2ko6ah2l48', '31q3lzudtcv92', '3491bjnga53tw', '34idoj94kod6v', '36o7ma6o78sf1',
  '376928rkxze8h', '37xup5k5hze4y', '3cz12gaxvdswe', '3g7965l60r992', '3gk4vgkqfu48y', '3gllpnrftwbwq',
  '3h47yb4gy9nfr', '3kihwgkn7ocb2', '3l4k2gsxxaypo', '3qdc5ass9199c', '3rkt6jrmldf5q', '3ruiw56ouogde',
  '3sq11yw35vcsd', '48i3fra5wv96', '6azqlx7dn15m', 'c7d6uguboz1v', 'p7wt56fchwe9', 'sp5rte54drjr',
  'taumeeo5jpyc', 'x44n5gcihbni', 'xf64wnstoze5']);
// 2026-12-17: 단어 음성 6개(欄·硫黄·羽毛·度·匂う·傑出)를 직접 녹음한 소리로 같은 경로에 덮어썼다. AX 에 있던 것도 이쪽이 먼저다.
const AY = new Set(['2zomagzvj04on', '1fev6q86pyrmb', '19swqtt9k9xb0', '16hclvsz8rq9s', '48i3fra5wv96', '3329byr3rag76']);
// 2026-12-17: は·へ를 わ·え로 읽던 예문 7개(部屋の有り様·すり減る·働いています·はれて·母は·葉·花)를 같은 경로에 다시 녹음해 덮어썼다(한자 원문 기준, 읽기가 바로 서도록 표기는 조금 다듬음).
const AZ = new Set(['1fxqshwpfekkr', '1m29r4sex5vb4', '1r1wd4pejkshr', '25kaimpaugc0', '2fr9wasyoojiq', '2jtu8rpzm2fqc', '56hb1ln4ux3g']);
const BA = new Set(['2nfxqupbt8mpo', '2m1zsoirk15oh', '1fftjssxtoy0q', '1mm9sug5lp4a6', '2xxf7ol3gptlt']); // 2026-12-30 竜·肥沃·言及 다시 만듦(사용자가 듣고 고름)


// 행 = [글자, 로마자, 한글 읽기, 예시 단어, 예시 뜻] — 단어 회독 행처럼 vkey(글자|로마자)로 기록한다
const KROWS = (() => {
  const L = KANA_SRC.split('\n').map(x => x.split('|'));
  return { h: L.map(([c, ko, ro, w, m]) => [c, ro, ko, w, m]), k: L.map(([c, ko, ro, , , w, m]) => [kata(c), ro, ko, w, m]) };
})();
// 장: 청음은 10자씩 늘려 앞 글자까지(あ~こ, あ~と …), 그다음 탁음·반탁음, 요음, 마지막은 전체 복습
const KCH = [[0, 10], [0, 20], [0, 30], [0, 38], [0, 46], [46, 71], [71, 104], [0, 104]];
const isK = l => l === 'h' || l === 'k';
const vname = l => l === 'h' ? '히라가나' : l === 'k' ? '가타카나' : 'N' + l;
const vhref = l => l === 'h' ? '#/vocab/hira' : l === 'k' ? '#/vocab/kata' : '#/vocab/n' + l;
const vchFor = (l, n) => isK(l) ? KCH : vchapters(n);
const vrangeL = (l, c) => isK(l) ? (c[0] === 0 && c[1] === 104 ? '전체 104자' : `${KROWS[l][c[0]][0]}~${KROWS[l][c[1] - 1][0]}`) : vrange(c);
const vunit = l => isK(l) ? '글자' : '단어';
for (const l of ['h', 'k']) for (const w of KROWS[l]) { KV.add(ttsHash(hira(w[0]))); if (w[3]) KV.add(ttsHash(w[3])); }
const ksay = w => vSay(hira(w[0])); // 가타카나도 같은 소리 파일(히라가나 키)을 쓴다


// 확인 테스트 (#/vocab/hira/test): 4지선다로 외웠는지 확인. 글자→읽기 고르기와 소리→글자 고르기를 섞어 낸다
// 결과는 카드 기록(VS)에도 남겨 '외운 글자' 수에 반영하고, 묶음별 최고 점수는 localStorage 'ktest' = { 'h-0': 18, … }
// 탁음과 반탁음(ぱ행)은 한 칸 '탁음·반탁음'으로 (사용자 2026-12-14: 따로 칸을 만들었다가 하나로 합치라고 함)
const KTG = [['청음', 0, 46], ['탁음·반탁음', 46, 71], ['요음', 71, 104], ['전체', 0, 104]];
const kKnown = l => KROWS[l].filter(w => (VS[vkey(w)] || [])[0] === 1).length;
function kanaTest(l, gi = +(localStorage.getItem('ktg') || 0), only) {
  if (!KTG[gi]) gi = 0; // 잠깐 있던 '반탁음' 칸(4번)을 골라 둔 기록은 청음으로
  document.body.classList.add('vmode');
  const KT = JSON.parse(localStorage.getItem('ktest') || '{}'), [, a, b] = KTG[gi], pool = KROWS[l].slice(a, b);
  const shuf = x => { x = [...x]; for (let i = x.length - 1; i > 0; i--) { const j = Math.random() * (i + 1) | 0; [x[i], x[j]] = [x[j], x[i]]; } return x; };
  app.innerHTML = `<div class="vapp ktest l${l}"><div class="vbar"><a class="vback" href="${vhref(l)}" aria-label="장 고르기">‹</a><b>${vname(l)} 확인 테스트</b><span class="sp"></span><a class="vhomeb" href="${vhref(l)}/chart">오십음도</a></div><div class="ktbox" id="ktbox"></div></div>`;
  const box = document.getElementById('ktbox');
  const start = qs => {
    let i = 0, ok = 0; const wrong = [];
    const ask = () => {
      if (i >= qs.length) return done();
      const w = qs[i], snd = i % 2 === 1, others = shuf(pool.filter(x => x[2] !== w[2])).slice(0, 3), opts = shuf([w, ...others]);
      box.innerHTML = `<div class="vprog"><span>${i + 1} / ${qs.length}</span><i class="bar"><i style="width:${i / qs.length * 100}%"></i></i><span class="vfreet">맞힘 ${ok}</span></div>
        <div class="card ktq">${snd ? `<p class="ktl">소리를 듣고 글자를 고르세요</p><button class="ktsnd" id="ktsnd" aria-label="다시 듣기">🔊</button>` : `<p class="ktl">어떻게 읽을까요?</p><b class="ktc" lang="ja">${w[0]}</b>`}</div>
        <div class="kto">${opts.map((x, n) => `<button class="btn" data-n="${n}">${snd ? `<b lang="ja">${x[0]}</b>` : `<b>${x[2]}</b>`}</button>`).join('')}</div>`;
      if (snd) { const p = () => say(hira(w[0])); p(); document.getElementById('ktsnd').onclick = p; }
      box.querySelector('.kto').onclick = e => {
        const t = e.target.closest('button'); if (!t || box.dataset.lock) return;
        const right = opts[+t.dataset.n] === w, k = vkey(w), s0 = VS[k] || [];
        VS[k] = [right ? 1 : 0, (s0[1] || 0) + 1, Date.now(), l]; saveVS();
        if (right) ok++; else wrong.push(w);
        box.querySelectorAll('.kto button').forEach((x, n) => { if (opts[n] === w) x.classList.add('right'); else if (x === t) x.classList.add('wrong'); });
        if (!snd) say(hira(w[0]));
        box.dataset.lock = 1; setTimeout(() => { if (!box.isConnected) return; delete box.dataset.lock; i++; ask(); }, right ? 650 : 1400); // 2026-12-30: 답을 누르고 바로 나가면 다음 화면에서 다음 문제 소리가 나던 것 — 화면을 떠났으면 멈춘다
      };
    };
    const done = () => {
      const key = l + '-' + gi; if (!only && ok > (KT[key] || 0)) { KT[key] = ok; localStorage.setItem('ktest', JSON.stringify(KT)); }
      box.innerHTML = `<div class="card vend"><h2>${ok === qs.length ? '🎉 ' : ''}${qs.length}문제 중 <b class="ok">${ok}개</b> 맞혔어요</h2>
        <p>${wrong.length ? '틀린 글자를 카드나 오십음도로 한 번 더 보고 다시 풀어 보세요.' : '다 외웠어요! 다음 묶음도 도전해 보세요.'}</p>
        ${wrong.length ? `<p class="ktwrong">${wrong.map(w => `<span><b lang="ja">${w[0]}</b>${w[2]}</span>`).join('')}</p>` : ''}
        <p class="btns vendb">${wrong.length ? `<button class="btn main" id="ktre">틀린 ${wrong.length}개만 다시</button>` : ''}<button class="btn${wrong.length ? '' : ' main'}" id="ktagain">새 문제로 다시</button><button class="btn" id="ktmenu">묶음 바꾸기</button></p></div>`;
      const re = document.getElementById('ktre'); if (re) re.onclick = () => start(shuf(wrong));
      document.getElementById('ktagain').onclick = () => start(shuf(pool).slice(0, 20));
      document.getElementById('ktmenu').onclick = menu;
    };
    ask();
  };
  const menu = () => {
    const kn = kKnown(l);
    // 사용자 시안(2026-12-15) 바탕: 맨 위 '외운 글자' 카드 → 질문 → 2×2 묶음 카드(왼쪽 위 대표 글자 동그라미, 아래 이름·글자 수, 고르면 주황+✓) → 안내 한 줄 → 시작 버튼.
    // 카드 높이는 남는 공간에 맞추되 너무 커지지 않게 막고, 남는 여백은 질문 위·아래로 나눠 버튼과 카드 사이가 헐겁지 않게 한다
    const gk = n => n === 3 ? '104' : KROWS[l][KTG[n][1]][0];
    const info = '<svg viewBox="0 0 20 20" aria-hidden="true"><circle cx="10" cy="10" r="8.2"/><path d="M10 9v5M10 6.2v.1"/></svg>';
    box.innerHTML = `<div class="card ktprog"><p><span>외운 글자</span><span><b>${kn}</b> / 104</span></p><i class="bar"><i style="width:${Math.max(2, kn / 104 * 100)}%"></i></i></div>
      <div class="ktmid"><h2>어떤 글자로 테스트할까요?</h2>
      <div class="ktg">${KTG.map(([t, x, y], n) => { const k = gk(n), best = KT[l + '-' + n]; return `<button class="${n === gi ? 'on' : ''}" data-g="${n}" aria-pressed="${n === gi}"><span class="ktk${k.length > 1 ? ' s' : ''}"${n === 3 ? '' : ' lang="ja"'}>${k}</span><i class="ktchk" aria-hidden="true"></i><b>${t}</b><small>${y - x}자${best != null ? ` · 최고 ${best}/20` : ''}</small></button>`; }).join('')}</div>
      <p class="ktinfo">${info}한 번에 최대 20문제예요</p></div>
      <button class="btn main ktgo" id="ktgo">테스트 시작</button>`;
    box.querySelector('.ktg').onclick = e => { const t = e.target.closest('[data-g]'); if (t) { localStorage.setItem('ktg', t.dataset.g); kanaTest(l, +t.dataset.g); } };
    document.getElementById('ktgo').onclick = () => start(shuf(pool).slice(0, 20));
  };
  menu();
}


// 쓰기 연습 (#/vocab/hira/write/3): 손가락으로 한 획씩 따라 쓴다. 획마다 정답 획과 비교해 맞으면 진하게 남기고, 틀리면 다시(두 번 틀리면 그 획을 그려 보여 줌)
// 가이드(흐린 글자) 끄면 보지 않고 쓰기. localStorage 'kwguide' = '0' 이면 끔
function kanaWrite(l, i = 0) {
  document.body.classList.add('vmode');
  const rows = KROWS[l]; i = Math.max(0, Math.min(rows.length - 1, i));
  const w = rows[i], guide = localStorage.getItem('kwguide') !== '0';
  app.innerHTML = `<div class="vapp kwrite l${l}${guide ? '' : ' noguide'}"><div class="vbar"><a class="vback" href="${vhref(l)}" aria-label="장 고르기">‹</a><b>${vname(l)} 쓰기</b><span class="sp"></span><button class="vhomeb" id="kwg">${guide ? '가이드 끄기' : '가이드 켜기'}</button></div>
    <div class="kwhead"><button class="kwsay" id="kwsay" aria-label="발음 듣기"><b>${w[2]}</b> 🔊</button><span class="kwst" id="kwst"></span></div>
    <div class="kwpad" id="kwpad"><p class="note">불러오는 중…</p></div>
    <p class="kwmsg" id="kwmsg">${guide ? '번호가 있는 곳에서 시작해 화살표 방향으로 따라 써 보세요' : '보지 않고 써 보세요. 막히면 가이드를 켜요'}</p>
    <div class="kwnav"><a class="btn" href="${vhref(l)}/write/${i}" ${i ? '' : 'aria-disabled="true"'}>‹ 이전</a><button class="btn" id="kwre">다시 쓰기</button><a class="btn main" href="${vhref(l)}/write/${i + 2 > rows.length ? 1 : i + 2}">다음 ›</a></div></div>`;
  document.getElementById('kwg').onclick = () => { localStorage.setItem('kwguide', guide ? '0' : '1'); kanaWrite(l, i); };
  document.getElementById('kwsay').onclick = () => say(hira(w[0]));
  kstrLoad(() => {
    const cs = [...w[0]].filter(x => KSTR[x]), W = 109 * cs.length, pad = document.getElementById('kwpad');
    if (!pad) return;
    const strokes = cs.flatMap((x, n) => KSTR[x].map(d => ({ d, dx: 109 * n })));
    pad.innerHTML = `<svg class="kwsvg" viewBox="-4 -4 ${W + 8} 117" style="aspect-ratio:${(W + 8) / 117}">
      ${cs.map((_, n) => `<g transform="translate(${109 * n} 0)" class="kwgrid"><rect x="0" y="0" width="109" height="109" rx="6"/><path d="M54.5 0V109M0 54.5H109"/></g>`).join('')}
      <g class="kwt">${strokes.map(({ d, dx }) => `<path transform="translate(${dx} 0)" d="${d}"/>`).join('')}</g>
      <g class="kwdone"></g><g class="kwhint"></g><path class="kwink" d=""/></svg>`;
    const svg = pad.querySelector('svg'), tp = [...svg.querySelectorAll('.kwt path')], done = svg.querySelector('.kwdone'), hint = svg.querySelector('.kwhint'), ink = svg.querySelector('.kwink');
    const msg = document.getElementById('kwmsg'), st = document.getElementById('kwst');
    const N = 24, samp = p => { const L = p.getTotalLength(), m = p.transform.baseVal.consolidate(), dx = m ? m.matrix.e : 0; return Array.from({ length: N }, (_, k) => { const q = p.getPointAtLength(L * k / (N - 1)); return [q.x + dx, q.y]; }); };
    const T = tp.map(samp);
    const resample = pts => { const d = [0]; for (let k = 1; k < pts.length; k++) d.push(d[k - 1] + Math.hypot(pts[k][0] - pts[k - 1][0], pts[k][1] - pts[k - 1][1])); const L = d[d.length - 1]; if (L < 1) return null; let j = 0; return Array.from({ length: N }, (_, k) => { const t = L * k / (N - 1); while (j < d.length - 2 && d[j + 1] < t) j++; const f = (t - d[j]) / ((d[j + 1] - d[j]) || 1); return [pts[j][0] + (pts[j + 1][0] - pts[j][0]) * f, pts[j][1] + (pts[j + 1][1] - pts[j][1]) * f]; }); };
    const dist = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);
    let k = 0, miss = 0, total = 0;
    // 시작점 표시: 번호 원은 획 시작에, 방향 화살표는 원 바깥에서 시작한다. 예전엔 화살표를 원 한가운데에서 그어
    // 점선 조각이 원 밖으로 토막 토막 삐져나와 지글지글해 보였다(2026-12-13 지적).
    const showHint = anim => {
      hint.innerHTML = '';
      if (k >= T.length) return;
      const [x, y] = T[k][0];
      hint.innerHTML = `<circle class="kwdot" cx="${x}" cy="${y}" r="5.5"/><text x="${x}" y="${y + 2.6}">${k + 1}</text>${anim ? `<path class="kwanim" d="${tp[k].getAttribute('d')}" transform="${tp[k].getAttribute('transform')}"/>` : ''}`;
      const a = hint.querySelector('.kwanim');
      if (a) { const L = a.getTotalLength(); a.style.strokeDasharray = L; a.style.strokeDashoffset = L; a.getBoundingClientRect(); a.style.transition = `stroke-dashoffset ${Math.max(.4, L / 70)}s linear`; a.style.strokeDashoffset = 0; }
      if (!anim) {
        // 방향은 획을 따라 조금 나아간 점으로 잡아 곡선에서도 흔들리지 않게 한다.
        // 짧은 획(シ·ソ·ツ·ン 등)은 원 바로 밖에서 시작하는 짧은 화살표, 아주 짧은 획(゛·゜·ネ 첫 획)은 번호만 둔다
        const p = tp[k], m = p.transform.baseVal.consolidate(), dx = m ? m.matrix.e : 0, L = p.getTotalLength();
        const q = p.getPointAtLength(Math.min(L, 10));
        const vx = q.x + dx - x, vy = q.y - y, d = Math.hypot(vx, vy);
        if (L >= 12 && d > 3) {
          const ux = vx / d, uy = vy / d, gap = Math.min(8.4, Math.max(7.2, L * .3));
          const len = Math.max(5.5, Math.min(12.5, L - gap - .5)), hl = Math.min(4.2, len * .5), hw = Math.min(2.9, len * .34);
          const x1 = x + ux * gap, y1 = y + uy * gap, x2 = x + ux * (gap + len), y2 = y + uy * (gap + len);
          const hx = x2 - ux * hl, hy = y2 - uy * hl, f = v => v.toFixed(1);
          hint.innerHTML += `<g class="kwarr"><path d="M${f(x1)} ${f(y1)}L${f(hx)} ${f(hy)}"/><path d="M${f(hx - uy * hw)} ${f(hy + ux * hw)}L${f(x2)} ${f(y2)}L${f(hx + uy * hw)} ${f(hy - ux * hw)}"/></g>`;
        }
      }
    };
    const status = () => { st.textContent = k < T.length ? `${k + 1}획 / ${T.length}획` : `${T.length}획 완성`; };
    const ok = () => {
      done.innerHTML += `<path d="${tp[k].getAttribute('d')}" transform="${tp[k].getAttribute('transform')}"/>`;
      k++; miss = 0; status();
      if (k >= T.length) {
        hint.innerHTML = ''; say(hira(w[0])); pad.classList.add('fin');
        msg.innerHTML = `<b>잘 썼어요!</b> ${total ? `틀린 획 ${total}번` : '한 번도 안 틀렸어요'} · <button class="kwlink" id="kwnext">다음 글자 →</button>`;
        document.getElementById('kwnext').onclick = () => location.hash = `${vhref(l)}/write/${i + 2 > rows.length ? 1 : i + 2}`;
      } else { msg.textContent = '좋아요! 다음 획'; showHint(false); }
    };
    const bad = why => {
      miss++; total++; pad.classList.remove('shake'); void pad.offsetWidth; pad.classList.add('shake');
      msg.innerHTML = `<span class="no">${why}</span>${miss >= 2 ? ' · 어떻게 쓰는지 보여 줄게요' : ''}`;
      showHint(miss >= 2);
    };
    let pts = null;
    const P = e => { const m = svg.getScreenCTM().inverse(), q = new DOMPoint(e.clientX, e.clientY).matrixTransform(m); return [q.x, q.y]; };
    svg.addEventListener('pointerdown', e => { if (k >= T.length) return; e.preventDefault(); svg.setPointerCapture(e.pointerId); pts = [P(e)]; ink.setAttribute('d', ''); });
    svg.addEventListener('pointermove', e => { if (!pts) return; pts.push(P(e)); ink.setAttribute('d', 'M' + pts.map(p => p.map(v => v.toFixed(1)).join(' ')).join('L')); });
    const up = () => {
      if (!pts) return; const u = pts.length > 1 ? resample(pts) : null; pts = null; ink.setAttribute('d', '');
      if (!u) return;
      const t = T[k], mean = u.reduce((a, p, n) => a + dist(p, t[n]), 0) / N, back = u.reduce((a, p, n) => a + dist(p, t[N - 1 - n]), 0) / N;
      if (mean < 14 && dist(u[0], t[0]) < 24 && dist(u[N - 1], t[N - 1]) < 24) ok();
      else if (back < 14) bad('방향이 반대예요');
      else if (dist(u[0], t[0]) > 24) bad(`${k + 1}번 자리에서 시작해요`);
      else bad('모양이 조금 달라요');
    };
    svg.addEventListener('pointerup', up); svg.addEventListener('pointercancel', up);
    document.getElementById('kwre').onclick = () => { k = 0; miss = 0; total = 0; done.innerHTML = ''; pad.classList.remove('fin'); status(); showHint(false); msg.textContent = '처음부터 다시 써 봐요'; };
    status(); showHint(false);
  });
}

// 오십음도 (#/vocab/hira/chart): 청음·탁음·요음 탭, 글자를 누르면 소리. 한 화면에 들어가게 표만
const KGRID = [
  ['청음', 5, 'あいうえおかきくけこさしすせそたちつてとなにぬねのはひふへほまみむめもや・ゆ・よらりるれろわ・・・をん・・・・'],
  ['탁음', 5, 'がぎぐげござじずぜぞだぢづでどばびぶべぼ|ぱぴぷぺぽ'], // | = '반탁음' 표시 줄 (사용자 2026-12-14)
  ['요음', 3, 'きゃきゅきょしゃしゅしょちゃちゅちょにゃにゅにょひゃひゅひょみゃみゅみょりゃりゅりょぎゃぎゅぎょじゃじゅじょびゃびゅびょぴゃぴゅぴょ']
];
function kanaChart(l, tab = 0) {
  document.body.classList.add('vmode');
  const byH = new Map(KROWS.h.map((r, n) => [r[0], n])), [, cols, src] = KGRID[tab];
  const toks = src.match(tab === 2 ? /../g : /./g) || [], cols0 = toks.filter(h => h !== '|').length / cols;
  const rows = []; let k = 0; for (const h of toks) { if (h === '|') { rows.push('auto'); k = 0; } else if (k++ % cols === 0) rows.push('minmax(0,1fr)'); }
  const cells = toks.map(h => {
    if (h === '・') return '<span class="kx empty"></span>';
    if (h === '|') return '<span class="kxlab">반탁음</span>';
    const r = KROWS[l][byH.get(h)];
    return `<button class="kx" data-h="${h}"><b lang="ja">${r[0]}</b><small>${r[2]}</small></button>`;
  }).join('');
  app.innerHTML = `<div class="vapp kchart l${l}"><div class="vbar"><a class="vback" href="${vhref(l)}" aria-label="장 고르기">‹</a><b>${vname(l)} 오십음도</b><span class="sp"></span><a class="vhomeb" href="${vhref(l === 'h' ? 'k' : 'h')}/chart">${l === 'h' ? '가타카나' : '히라가나'}</a></div>
    <div class="ktabs" role="tablist">${KGRID.map(([t], n) => `<button role="tab" aria-selected="${n === tab}" data-t="${n}">${t}</button>`).join('')}</div>
    <div class="kxgrid" style="--c:${cols};--r:${Math.ceil(cols0)};grid-template-rows:${rows.join(' ')}">${cells}</div>
    <p class="khint">글자를 누르면 소리가 나요</p>
    <div class="ktools"><a class="btn main" href="${vhref(l)}">카드로 외우기</a><a class="btn" href="${vhref(l)}/test">확인 테스트</a></div></div>`;
  app.querySelector('.ktabs').onclick = e => { const b = e.target.closest('[data-t]'); if (b) kanaChart(l, +b.dataset.t); };
  app.querySelector('.kxgrid').onclick = e => { const b = e.target.closest('.kx[data-h]'); if (!b) return; say(hira(b.dataset.h)); b.classList.remove('hit'); void b.offsetWidth; b.classList.add('hit'); };
}

// 회독 화면은 휴대폰 한 화면에 다 들어가게 그린다: 사이트 머리말·꼬리말을 숨기고(body.vmode) 화면 높이에 맞춘 틀(.vapp) 안에만 그린다.
// 긴 예문·연상 문장은 줄 수를 잘라 스크롤이 생기지 않게 한다.
function vocabHome() {
  document.body.classList.add('vmode');
  app.innerHTML = '<div class="vapp"><p class="note">단어를 불러오는 중…</p></div>';
  loadVocab(0, cnt => {
    const lv = [5, 4, 3, 2, 1].map(l => {
      const n = cnt[l] || 0, o = vOpen(l, n), ch = n ? vchapters(n) : [];
      return { l, n, o, ch, done: ch.filter((_, i) => vchPeek(l, i).d).length };
    });
    const open = lv.filter(x => x.o), openAll = open.reduce((a, x) => a + x.o, 0) - (lv[1].o === lv[1].n && lv[3].o === lv[3].n && lv[1].n ? VDUP : 0); // N4·N2 가 다 열리면 겹치는 단어는 한 번만 센다
    const kl = ['h', 'k'].map(l => ({ l, n: 104, o: 104, ch: KCH, done: KCH.filter((_, i) => vchPeek(l, i).d).length }));
    const known = Object.values(VS).filter(v => v[0] === 1 && !isK(v[3])).length, chDone = open.reduce((a, x) => a + x.done, 0);
    // 이어서 공부하기: 마지막으로 공부한 장, 없으면 열려 있는 첫 급수의 1장
    const L = vlastGet(), tl = [...kl, ...lv].find(x => x.l === L.l && x.o) || open[0];
    const ti = tl && tl.l === L.l && vplay(tl.ch, L.i, tl.o) ? L.i : 0, tc = tl && vchPeek(tl.l, ti), tn = tl ? vplay(tl.ch, ti, tl.o) - tl.ch[ti][0] : 0;
    // 공부 기록이 하나도 없으면(맨 처음) 급수를 정해 주지 않고 말로 묻는다(사용자 2026-12-25: N5 를 먼저 띄우는 것도, '급수를 골라 주세요'도 아님)
    const fresh = !Object.keys(VS).length && !Object.values(VCH).some(c => c.d || c.s.length);
    // 2026-12-24 사용자: 급수 고르기 화면. 위 주황 머리(이어하기·숫자 세 개) + 아래 크림 시트(가나 두 칸·급수 다섯 줄)
    app.innerHTML = `<div class="vapp vhome vhy"><div class="yhtop"><div class="vbar"><a class="vback" href="#/vocab/start" aria-label="대문으로">‹</a><b>JLPT 단어 회독</b><span class="sp"></span><a class="vhomeb" href="#/vocab/guide">공부법</a><button type="button" class="yhgear" id="yhset" aria-label="설정" aria-expanded="false">${VGEAR}</button></div>
     ${fresh ? `<p class="yhcont yhask"><span>어느 급수부터<br>시작할까요?</span></p>` : tl ? `<a class="yhcont" href="${vhref(tl.l)}/${ti + 1}"><span class="yhlab">${localStorage.getItem('vlast') && (tc.d || tc.s.length) ? '이어서 하기' : '여기서 시작하기'}</span><span class="yhrow"><b>${vname(tl.l)} ${ti + 1}장</b><span class="yhgo">${localStorage.getItem('vlast') && (tc.d || tc.s.length) ? '이어하기' : '시작하기'} →</span></span>
      <span class="yhsub">${tc.d + 1}회독째 · ${vrangeL(tl.l, tl.ch[ti])}</span><i class="yhbar"><i style="width:${Math.max(2, tc.s.length / tn * 100)}%"></i></i></a>` : ''}
     <div class="yhstat"><span><b>${known.toLocaleString()}</b>알아요 단어</span><span><b>${chDone.toLocaleString()}</b>회독한 장</span><span><b>${openAll.toLocaleString()}</b>공부할 단어</span></div>${VLK_OK && localStorage.getItem('vlockhide') !== '1' ? `<div class="yhlk" id="yhlk"><a href="#/vocab/lock"><svg viewBox="0 0 18 22" fill="none" aria-hidden="true"><rect x="1.5" y="1.5" width="15" height="19" rx="3.5" stroke="currentColor" stroke-width="2"/><path d="M5.5 11h7M5.5 14.5h4.5" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg><b>잠금화면에 단어 띄우기</b><svg class="yhlka" viewBox="0 0 8 14" fill="none" aria-hidden="true"><path d="M1.5 1.5l5 5.5-5 5.5" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/></svg></a><button type="button" id="yhlkx" aria-label="이 줄 숨기기"><svg viewBox="0 0 12 12" fill="none" aria-hidden="true"><path d="M2 2l8 8M10 2l-8 8" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg></button></div>` : ''}</div>
     <div class="yhsheet"><div class="vlevels"><div class="yhkana">${kl.map(({ l }) => `<a class="yhkt l${l}" href="${vhref(l)}"><b class="yhg" lang="ja">${l === 'h' ? 'あ' : 'ア'}</b><span>${vname(l)}<small>외운 글자 ${kKnown(l)}/104</small></span></a>`).join('')}</div>${lv.map(({ l, n, o, ch, done }) => `<a class="yhlv l${l}${o ? '' : ' vlock'}" href="#/vocab/n${l}"><b>N${l}</b>
      <span class="yhm"><span>${o ? `${done} / ${ch.length}장 회독 · ${o.toLocaleString()}개` : `단어 ${n.toLocaleString()}개`}</span><i class="yhbar"><i style="width:${Math.max(2, done / (ch.length || 1) * 100)}%"></i></i></span>
      <span class="yhtag">${o === n ? LV[l][0] : o ? `무료 ${o}개` : '🔒 정식'}</span></a>`).join('')}</div>
     ${INAPP && vPro() ? '' : iapButtons()}</div>
     <div class="vsheet" id="yhsetsh" hidden><div class="vsin" role="dialog" aria-label="설정">${vfontRow()}
      ${VLK_OK ? `<a class="vrow vlkrow" href="#/vocab/lock"><span>잠금화면에 단어 띄우기</span><svg viewBox="0 0 8 14" fill="none" aria-hidden="true"><path d="M1.5 1.5l5 5.5-5 5.5" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/></svg></a>` : ''}
      <button class="btn main vsclose" id="yhsetx">닫기</button></div></div></div>`;
    { // 급수 화면의 '설정'(사용자 2026-12-30): 글씨체와 잠금화면 단어. 카드 화면의 ⚙ 설정 창과 같은 모양
      const sh = document.getElementById('yhsetsh'), bt = document.getElementById('yhset'), open = on => { sh.hidden = !on; bt.setAttribute('aria-expanded', on); };
      bt.onclick = () => open(true); document.getElementById('yhsetx').onclick = () => open(false);
      sh.onclick = e => { if (e.target === sh) open(false); };
      document.getElementById('vfts').onclick = e => {
        const b = e.target.closest('[data-f]'); if (!b) return;
        localStorage.setItem('vfont', b.dataset.f); vFontSet(b.dataset.f);
        document.querySelectorAll('#vfts .vft').forEach(x => x.setAttribute('aria-pressed', x === b));
      };
    }
    { // 잠금화면 줄의 ✕: 숨기고, 어디서 다시 여는지 잠깐 알려 준 뒤 줄을 없앤다. 다시 여는 곳은 이 화면 오른쪽 위 '설정'과 단어 카드의 ⚙ 설정 창
      const k = document.getElementById('yhlk'), x = document.getElementById('yhlkx');
      if (x) x.onclick = () => { try { localStorage.setItem('vlockhide', '1'); } catch (e) {} k.innerHTML = '<p>오른쪽 위 설정에서 다시 열 수 있어요</p>'; setTimeout(() => { if (k.isConnected) vocabHome(); }, 2600); };
    }
    { // 급수 칸이 눌려 아래 설명과 겹치면(칸 안에서 넘치면) 덜 중요한 것부터 숨긴다
      const h = app.querySelector('.vhome'), g = h.querySelector('.vlevels'), over = () => h.scrollHeight > h.clientHeight + 1 || g.scrollHeight > g.clientHeight + 1;
      for (let k = 1; k <= 3 && over(); k++) h.classList.add('t' + k);
    }
  });
}

// 장 목록 (#/vocab/n3): 한 화면에 들어가는 만큼씩 쪽으로 나눠 넘긴다(스크롤 없음). 처음엔 마지막으로 공부한 장이 있는 쪽
function vocabChapters(l) {
  document.body.classList.add('vmode');
  app.innerHTML = '<div class="vapp"><p class="note">단어를 불러오는 중…</p></div>';
  loadVocab(l, all => {
    const o = vOpen(l, all.length), locked = all.length - o, ch = vchFor(l, all.length);
    const L = vlastGet(), cur = L.l === l && vplay(ch, L.i, o) ? L.i : -1;
    app.innerHTML = `<div class="vapp vchs l${l}"><div class="vbar"><a class="vback" href="#/vocab" aria-label="급수 고르기">‹</a><b>${vname(l)} 장 고르기</b><span class="sp"></span>${isK(l) ? '' : '<a class="vhomeb" href="#/vocab/guide">공부법</a>'}</div>
      ${isK(l) ? `<div class="ktools k3"><a class="btn" href="${vhref(l)}/chart">오십음도</a><a class="btn" href="${vhref(l)}/write/1">✍ 쓰기 연습</a><a class="btn main ktbtn" href="${vhref(l)}/test">✓ 테스트</a></div>` : ''}<div class="vchg" id="vchg"></div>
      ${ch.length > 1 ? `<div class="vchp"><button class="vchn" id="vchprev" aria-label="이전 장">‹</button><span id="vchpi"></span><button class="vchn" id="vchnext" aria-label="다음 장">›</button></div>` : ''}${vHasAny() ? '<button class="vagain" id="vagain" type="button">처음부터 다시 하기</button>' : ''}
      ${locked ? `<p class="vfree">🔒 ${o ? `무료 체험 ${o}개 · 나머지 ` : ''}N${l} 단어 ${locked.toLocaleString()}개는 정식 버전에서 열려요.</p>${iapButtons()}` : ''}</div>`;
    const g = document.getElementById('vchg'), ag = document.getElementById('vagain');
    if (ag) ag.onclick = () => vResetAsk(l, all => { if (all) location.hash = '#/vocab'; else vocabChapters(l); });
    // 한 화면에 장 하나만 크게 보여 주고, ‹ › 나 옆으로 밀어서 다음 장으로 넘긴다(사용자 요청 2026-12-11)
    const tile = i => {
      const e = vplay(ch, i, o), rv = vreview(ch, i), cnt = ch[i][1] - ch[i][0];
      const head = `<p class="vc1t">${vname(l)}${rv ? ' · <em>전체 복습</em>' : ''}</p><b class="vc1n">${i + 1}장</b><p class="vc1r"><span lang="ja">${vrangeL(l, ch[i])}</span> <span>· ${vunit(l)} ${cnt.toLocaleString()}개</span></p>`;
      if (!e) return `<button class="vc1 lock" type="button">${head}<div class="vc1s"><span><b>🔒</b>정식 버전에서 열려요</span></div><span class="btn vc1go">잠금 해제 보기</span></button>`;
      const c = vchPeek(l, i), n = e - ch[i][0], p = c.s.length / n, part = e < ch[i][1];
      return `<a class="vc1${i === cur ? ' on' : ''}" href="${vhref(l)}/${i + 1}">${i === cur ? '<i class="vc1on">이어서</i>' : ''}${head}
        <div class="vc1s"><span><b>${c.d}</b>마친 회독</span><span><b>${Math.round(p * 100)}%</b>${c.d + 1}회독 진행</span>${part ? `<span><b>${n}</b>무료 단어</span>` : ''}</div>
        <i class="bar"><i style="width:${Math.max(c.s.length ? 3 : 0, p * 100)}%"></i></i>
        <span class="btn main vc1go">${c.s.length ? `${c.d + 1}회독 이어서 하기` : `${c.d + 1}회독 시작하기`}</span></a>`;
    };
    let pg = 0;
    const show = n => {
      pg = Math.max(0, Math.min(ch.length - 1, n));
      g.innerHTML = tile(pg);
      const pi = document.getElementById('vchpi'); if (pi) pi.innerHTML = `<b>${pg + 1}장</b> / ${ch.length}장`;
      const a = document.getElementById('vchprev'), b = document.getElementById('vchnext'); if (a) { a.disabled = !pg; b.disabled = pg >= ch.length - 1; }
    };
    show(cur >= 0 ? cur : 0);
    const a = document.getElementById('vchprev'); if (a) { a.onclick = () => show(pg - 1); document.getElementById('vchnext').onclick = () => show(pg + 1); }
    let x0 = null, sw = false; // 옆으로 밀면 쪽 넘기기(밀고 난 뒤의 click 은 장을 열지 않는다)
    g.addEventListener('pointerdown', e => { x0 = e.clientX; sw = false; });
    g.addEventListener('pointerup', e => { if (x0 !== null && Math.abs(e.clientX - x0) > 50) { sw = true; show(pg + (e.clientX < x0 ? 1 : -1)); } x0 = null; });
    g.addEventListener('click', e => { if (sw) { e.preventDefault(); sw = false; return; } if (e.target.closest('.vc1.lock')) { const f = app.querySelector('.vchs .vfree'); if (f) { f.classList.remove('flash'); void f.offsetWidth; f.classList.add('flash'); } } }, true);
    vkeys = e => { if (e.key === 'ArrowRight') show(pg + 1); else if (e.key === 'ArrowLeft') show(pg - 1); };
  });
}

// 한 화면에 안 들어가면(스크롤이 생기면) 덜 중요한 것부터 숨긴다: el 에 t1, t2 … 클래스를 차례로 붙인다
const vtight = (el, n = 2) => { if (!el) return; for (let k = 1; k <= n; k++) el.classList.remove('t' + k); for (let k = 1; k <= n && el.scrollHeight > el.clientHeight + 1; k++) el.classList.add('t' + k); };

// ---------- 앱 대문 (#/vocab/start) ----------
// 앱을 켜면 처음 보이는 화면: 이름, 연상 그림 세 장, 단어 수, '시작하기'와 '공부법 보기'
const vpic = c => `<img src="img/${c.codePointAt(0).toString(16)}.webp?v=${V}" alt="">`;
// 대문 카드 그림(2026-12-14 빛나님 참고 이미지): 한자 모양이 그대로 드러나게 그린 인라인 SVG.
// 한자별 페이지의 그림(img/{코드}.webp)은 그대로 두고, 대문 카드에서만 이 그림을 쓴다.
const VCSVG = {
  '日': `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 120" width="120" height="120" aria-hidden="true"><rect x="1.5" y="1.5" width="117" height="117" rx="30" fill="#FBEBD2"/><g transform="translate(8.4 8.4) scale(.86)"><defs><linearGradient id="vcsun" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#FFE483"/><stop offset="1" stop-color="#FFA22A"/></linearGradient></defs><g stroke="#F7A81B" stroke-width="7" stroke-linecap="round"><path d="M60 3v9"/><path d="M60 108v9"/><path d="M3 60h9"/><path d="M108 60h9"/><path d="M10 10l7 7"/><path d="M110 10l-7 7"/><path d="M10 110l7-7"/><path d="M110 110l-7-7"/></g><rect x="23" y="16" width="74" height="88" rx="17" fill="url(#vcsun)"/><path d="M23 57h74" stroke="#4A2E1C" stroke-width="7.5"/><rect x="23" y="16" width="74" height="88" rx="17" fill="none" stroke="#4A2E1C" stroke-width="7.5"/></g></svg>`,
  '山': `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 120" width="120" height="120" aria-hidden="true"><rect x="1.5" y="1.5" width="117" height="117" rx="30" fill="#E5F0E6"/><g transform="translate(8.4 8.4) scale(.86)"><path d="M10 102h100" stroke="#4A2E1C" stroke-width="9" stroke-linecap="round"/><path d="M10 102 L29 54 L48 102 Z" fill="#D9AF8B" stroke="#4A2E1C" stroke-width="7" stroke-linejoin="round"/><path d="M72 102 L91 52 L110 102 Z" fill="#A9C39C" stroke="#4A2E1C" stroke-width="7" stroke-linejoin="round"/><path d="M34 102 L60 20 L86 102 Z" fill="#7FAF97" stroke="#4A2E1C" stroke-width="7" stroke-linejoin="round"/><path d="M60 23 L63.6 45 L60 50 L56.4 45 Z" fill="#FFFFFF"/></g></svg>`,
  '木': `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 120" width="120" height="120" aria-hidden="true"><rect x="1.5" y="1.5" width="117" height="117" rx="30" fill="#E8F1D8"/><g transform="translate(8.4 8.4) scale(.86)"><path d="M57.4 10 L78.5 14.1 L93 20 L104.9 33.7 L107 48.1 L101.7 60.4 L95 70 L80.6 77 L65.8 81 L50 79.5 L32 74.5 L26.7 65.6 L16 55 L13 41.9 L18.5 30 L29.9 18.2 Z" fill="#7BC47B" stroke="#4A2E1C" stroke-width="7" stroke-linejoin="round"/><g fill="none" stroke="#8B5A33" stroke-width="10" stroke-linecap="round"><path d="M60 22v89"/><path d="M36 66.5h50"/><path d="M60 78 35.5 103"/><path d="M60 78 84.5 103"/></g></g></svg>`,
  '月': `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 120" width="120" height="120" aria-hidden="true"><rect x="1.5" y="1.5" width="117" height="117" rx="30" fill="#E4E8F8"/><g transform="translate(8.4 8.4) scale(.86)"><path d="M16 13q1.6199999999999999 7.38 9 9q-7.38 1.6199999999999999-9 9q-1.6199999999999999-7.38-9-9q7.38-1.6199999999999999 9-9Z" fill="#F7B92B"/><path d="M106 53q1.26 5.739999999999999 7 7q-5.739999999999999 1.26-7 7q-1.26-5.739999999999999-7-7q5.739999999999999-1.26 7-7Z" fill="#F7B92B"/><path d="M14 73q0.8999999999999999 4.1 5 5q-4.1 0.8999999999999999-5 5q-0.8999999999999999-4.1-5-5q4.1-0.8999999999999999 5-5Z" fill="#F7B92B"/><path d="M38 16H88V100H28Q38 86 38 66Z" fill="#FFE58A"/><g fill="none" stroke="#4A2E1C" stroke-width="7.5" stroke-linecap="round" stroke-linejoin="round"><path d="M26 106Q38 90 38 66V16H88V96Q88 104 76 104"/><path d="M38 45H88"/><path d="M38 72H88"/></g></g></svg>`,
  '火': `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 120" width="120" height="120" aria-hidden="true"><rect x="1.5" y="1.5" width="117" height="117" rx="30" fill="#FDE6D8"/><g transform="translate(8.4 8.4) scale(.86)"><path d="M60 6C68 26 96 40 96 72A36 36 0 0 1 24 72C24 56 34 48 38 34C44 40 46 46 46 52C54 40 60 26 60 6Z" fill="#FFC94A" stroke="#4A2E1C" stroke-width="7" stroke-linejoin="round"/><g fill="none" stroke="#E8502A" stroke-width="9" stroke-linecap="round"><path d="M60 40Q60 76 40 98"/><path d="M61 66Q68 86 82 97"/><path d="M38 58L44 70"/><path d="M82 56L76 69"/></g></g></svg>`,
  '水': `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 120" width="120" height="120" aria-hidden="true"><rect x="1.5" y="1.5" width="117" height="117" rx="30" fill="#DFEEF9"/><g transform="translate(8.4 8.4) scale(.86)"><path d="M60 6C74 30 98 50 98 74A38 38 0 0 1 22 74C22 50 46 30 60 6Z" fill="#8ECDF2" stroke="#4A2E1C" stroke-width="7" stroke-linejoin="round"/><g fill="none" stroke="#2F6FB5" stroke-width="8.5" stroke-linecap="round" stroke-linejoin="round"><path d="M60 34V96Q60 102 52 100"/><path d="M34 60H50Q46 80 34 92"/><path d="M84 52Q74 60 64 64"/><path d="M64 64Q72 82 88 92"/></g></g></svg>`,
  '川': `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 120" width="120" height="120" aria-hidden="true"><rect x="1.5" y="1.5" width="117" height="117" rx="30" fill="#E3F0E4"/><g transform="translate(8.4 8.4) scale(.86)"><g fill="none" stroke-linecap="round"><g stroke="#4A2E1C" stroke-width="21"><path d="M34 16V64Q34 90 20 106"/><path d="M62 24V96"/><path d="M92 14V108"/></g><g stroke="#6DB9EC" stroke-width="8"><path d="M34 16V64Q34 90 20 106"/><path d="M62 24V96"/><path d="M92 14V108"/></g><g stroke="#fff" stroke-width="3"><path d="M95 30V46"/><path d="M65 40V52"/></g></g></g></svg>`,
  '田': `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 120" width="120" height="120" aria-hidden="true"><rect x="1.5" y="1.5" width="117" height="117" rx="30" fill="#F1EBCF"/><g transform="translate(8.4 8.4) scale(.86)"><rect x="16" y="18" width="88" height="84" rx="14" fill="#A8D58A"/><g stroke="#4E9A52" stroke-width="5" stroke-linecap="round"><path d="M32 36v12M44 36v12M76 36v12M88 36v12M32 74v12M44 74v12M76 74v12M88 74v12"/></g><g fill="none" stroke="#4A2E1C" stroke-width="7.5"><path d="M16 60H104"/><path d="M60 18V102"/><rect x="16" y="18" width="88" height="84" rx="14"/></g></g></svg>`,
  '口': `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 120" width="120" height="120" aria-hidden="true"><rect x="1.5" y="1.5" width="117" height="117" rx="30" fill="#FBE3E0"/><g transform="translate(8.4 8.4) scale(.86)"><circle cx="60" cy="56" r="54" fill="#FFDDB8"/><circle cx="38" cy="28" r="5.5" fill="#4A2E1C"/><circle cx="82" cy="28" r="5.5" fill="#4A2E1C"/><rect x="28" y="46" width="64" height="54" rx="12" fill="#D9534F"/><path d="M42 100q0-18 18-18t18 18Z" fill="#FF9F98"/><rect x="28" y="46" width="64" height="54" rx="12" fill="none" stroke="#4A2E1C" stroke-width="7.5"/></g></svg>`,
  '雨': `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 120" width="120" height="120" aria-hidden="true"><rect x="1.5" y="1.5" width="117" height="117" rx="30" fill="#DDE6F2"/><g transform="translate(8.4 8.4) scale(.86)"><g fill="#fff"><circle cx="38" cy="22" r="13"/><circle cx="60" cy="16" r="16"/><circle cx="84" cy="22" r="13"/></g><path d="M22 42H98V100H22Z" fill="#CFE6F7"/><g fill="none" stroke="#4A2E1C" stroke-width="7.5" stroke-linecap="round" stroke-linejoin="round"><path d="M26 22H94"/><path d="M22 102V42H98V96Q98 104 88 103"/><path d="M60 22V104"/></g><g stroke="#3F9BE0" stroke-width="8" stroke-linecap="round"><path d="M36 56l8 7"/><path d="M36 78l8 7"/><path d="M74 56l8 7"/><path d="M74 78l8 7"/></g></g></svg>`,
  '目': `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 120" width="120" height="120" aria-hidden="true"><rect x="1.5" y="1.5" width="117" height="117" rx="30" fill="#E6E4F6"/><g transform="translate(8.4 8.4) scale(.86)"><rect x="28" y="12" width="64" height="96" rx="14" fill="#fff"/><circle cx="60" cy="60" r="12.5" fill="#5B8DEF"/><circle cx="60" cy="60" r="5.5" fill="#4A2E1C"/><circle cx="64" cy="56" r="2.4" fill="#fff"/><g fill="none" stroke="#4A2E1C" stroke-width="7.5" stroke-linecap="round" stroke-linejoin="round"><path d="M28 43H92"/><path d="M28 77H92"/><rect x="28" y="12" width="64" height="96" rx="14"/></g></g></svg>`,
  '門': `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 120" width="120" height="120" aria-hidden="true"><rect x="1.5" y="1.5" width="117" height="117" rx="30" fill="#F7E7D6"/><g transform="translate(8.4 8.4) scale(.86)"><path d="M8 108H112" stroke="#C9B08A" stroke-width="6" stroke-linecap="round"/><g stroke="#4A2E1C" stroke-width="7" stroke-linejoin="round"><rect x="24" y="18" width="28" height="44" fill="#EE8A5F"/><rect x="68" y="18" width="28" height="44" fill="#EE8A5F"/><rect x="12" y="12" width="13" height="96" rx="4" fill="#B9773F"/><rect x="95" y="12" width="13" height="96" rx="4" fill="#B9773F"/></g><g fill="none" stroke="#4A2E1C" stroke-width="6" stroke-linecap="round" stroke-linejoin="round"><path d="M25 40H52"/><path d="M68 40H95"/></g><circle cx="45" cy="51" r="3" fill="#FFE08A"/><circle cx="75" cy="51" r="3" fill="#FFE08A"/></g></svg>`,
  '人': `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 120" width="120" height="120" aria-hidden="true"><rect x="1.5" y="1.5" width="117" height="117" rx="30" fill="#DFF0E8"/><g transform="translate(-7.29 -10.36) scale(0.1315)" stroke="#4A2E1C" stroke-width="26" stroke-linejoin="round" stroke-linecap="round"><path d="M232 772L345 868Q350 915 305 918Q290 918 280 905L222 830Q210 790 232 772Z" fill="#8A4F2D"/><path d="M648 812L745 782Q790 790 792 820Q790 838 770 846L690 895Q660 900 645 880Q632 850 648 812Z" fill="#8A4F2D"/><path d="M438 590L557 585L657 670L722 792L642 852L562 742L500 695L455 772L335 847L272 783L372 692L405 605Z" fill="#24365E"/><circle cx="660" cy="520" r="27" fill="#FBD9B5"/><path d="M560 462L648 486Q660 520 640 552L565 542Z" fill="#63B0A4"/><path d="M478 372L478 330Q425 300 428 262Q432 190 512 186Q575 186 592 240Q602 262 598 290Q592 335 558 358L548 362L548 380Q510 392 478 372Z" fill="#FBD9B5"/><path d="M478 330Q425 300 428 262Q432 190 512 186Q575 186 592 240Q560 232 540 262Q520 262 505 282Q512 300 500 312Q490 325 478 330Z" fill="#3A2A22" stroke-width="14.3"/><path d="M478 372L478 330Q425 300 428 262Q432 190 512 186Q575 186 592 240Q602 262 598 290Q592 335 558 358L548 362L548 380Q510 392 478 372Z" fill="none" stroke-width="26"/><ellipse cx="556" cy="272" rx="8" ry="13" fill="#4A2E1C" stroke="none"/><path d="M540 316Q556 330 572 312" fill="none" stroke-width="12"/><path d="M455 368Q400 385 365 440Q340 490 372 560L440 590L557 585L567 470Q560 410 540 388Q500 398 455 368Z" fill="#63B0A4"/><ellipse cx="408" cy="574" rx="25" ry="13" fill="#FBD9B5"/><path d="M462 442Q425 460 432 520L438 560" fill="none" stroke-width="26"/></g></svg>`,
  '大': `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 120" width="120" height="120" aria-hidden="true"><rect x="1.5" y="1.5" width="117" height="117" rx="30" fill="#FCEBD6"/><g transform="translate(-135.50 -10.36) scale(0.1315)" stroke="#4A2E1C" stroke-width="26" stroke-linejoin="round" stroke-linecap="round"><path d="M1235 845L1320 868L1305 912L1195 912Q1170 900 1180 878Z" fill="#8A4F2D"/><path d="M1740 845L1655 868L1670 912L1780 912Q1805 900 1795 878Z" fill="#8A4F2D"/><path d="M1392 545L1582 545L1747 845L1657 872L1507 628L1468 628L1318 872L1228 845Z" fill="#24365E"/><rect x="1095" y="328" width="90" height="72" rx="36" fill="#FBD9B5"/><rect x="1790" y="328" width="90" height="72" rx="36" fill="#FBD9B5"/><path d="M1458 335L1458 305Q1412 285 1412 240Q1414 170 1487 168Q1560 170 1562 240Q1562 285 1517 305L1517 335Z" fill="#FBD9B5"/><path d="M1412 240Q1414 170 1487 168Q1560 170 1562 240Q1545 205 1510 200Q1470 235 1430 222Q1418 230 1412 240Z" fill="#3A2A22" stroke-width="14.3"/><path d="M1458 335L1458 305Q1412 285 1412 240Q1414 170 1487 168Q1560 170 1562 240Q1562 285 1517 305L1517 335Z" fill="none" stroke-width="26"/><ellipse cx="1462" cy="250" rx="7" ry="11" fill="#4A2E1C" stroke="none"/><ellipse cx="1512" cy="250" rx="7" ry="11" fill="#4A2E1C" stroke="none"/><path d="M1468 282Q1487 298 1506 282" fill="none" stroke-width="12"/><path d="M1190 318Q1160 318 1160 363Q1160 408 1190 408L1392 408L1392 545Q1487 565 1582 545L1582 408L1785 408Q1815 408 1815 363Q1815 318 1785 318L1535 318Q1487 352 1440 318Z" fill="#F2994A"/></g></svg>`,
  '土': `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 120" width="120" height="120" aria-hidden="true"><rect x="1.5" y="1.5" width="117" height="117" rx="30" fill="#F3EAD9"/><g transform="translate(8.4 8.4) scale(.86)"><path d="M14 100Q60 44 106 100Z" fill="#D2A679"/><path d="M60 24C50 22 44 14 44 6C54 6 60 14 60 24ZM60 24C70 22 76 14 76 6C66 6 60 14 60 24Z" fill="#7BC47B" stroke="#4A2E1C" stroke-width="5" stroke-linejoin="round"/><g fill="none" stroke="#4A2E1C" stroke-width="9" stroke-linecap="round" stroke-linejoin="round"><path d="M60 24V100"/><path d="M32 62H88"/><path d="M12 100H108"/></g></g></svg>`,
  '車': `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 120" width="120" height="120" aria-hidden="true"><rect x="1.5" y="1.5" width="117" height="117" rx="30" fill="#E0ECF7"/><g transform="translate(8.4 8.4) scale(.86)"><g fill="none" stroke="#4A2E1C" stroke-width="8" stroke-linecap="round" stroke-linejoin="round"><path d="M60 14V106"/></g><g stroke="#4A2E1C" stroke-width="7" stroke-linejoin="round"><rect x="28" y="6" width="64" height="20" rx="10" fill="#6B7280"/><rect x="28" y="94" width="64" height="20" rx="10" fill="#6B7280"/><rect x="20" y="38" width="80" height="44" rx="10" fill="#EE6A5C"/></g><g fill="none" stroke="#4A2E1C" stroke-width="7" stroke-linecap="round" stroke-linejoin="round"><path d="M20 60H100"/><path d="M60 38V82"/></g></g></svg>`,
  '米': `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 120" width="120" height="120" aria-hidden="true"><rect x="1.5" y="1.5" width="117" height="117" rx="30" fill="#F6EFD3"/><g transform="translate(8.4 8.4) scale(.86)"><g fill="none" stroke-linecap="round" stroke-linejoin="round"><g stroke="#4A2E1C" stroke-width="17"><path d="M14 60H106"/><path d="M60 12V108"/></g><g stroke="#F2C14E" stroke-width="6"><path d="M14 60H106"/><path d="M60 12V108"/></g></g><g fill="#fff" stroke="#4A2E1C" stroke-width="6"><ellipse cx="37" cy="31" rx="7" ry="11.5" transform="rotate(-32 37 31)"/><ellipse cx="83" cy="31" rx="7" ry="11.5" transform="rotate(32 83 31)"/><ellipse cx="37" cy="88" rx="7" ry="18" transform="rotate(42 37 88)"/><ellipse cx="83" cy="88" rx="7" ry="18" transform="rotate(-42 83 88)"/></g></g></svg>`,
  '森': `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 120" width="120" height="120" aria-hidden="true"><rect x="1.5" y="1.5" width="117" height="117" rx="30" fill="#E8F1D8"/><g transform="translate(8.4 8.4) scale(.86)"><g transform="translate(31 1) scale(0.48)"><path d="M57.4 10 L78.5 14.1 L93 20 L104.9 33.7 L107 48.1 L101.7 60.4 L95 70 L80.6 77 L65.8 81 L50 79.5 L32 74.5 L26.7 65.6 L16 55 L13 41.9 L18.5 30 L29.9 18.2 Z" fill="#7BC47B" stroke="#4A2E1C" stroke-width="13.541666666666668" stroke-linejoin="round"/><g fill="none" stroke="#8B5A33" stroke-width="15.625" stroke-linecap="round"><path d="M60 22v89"/><path d="M36 66.5h50"/><path d="M60 78 35.5 103"/><path d="M60 78 84.5 103"/></g></g><g transform="translate(1 55) scale(0.48)"><path d="M57.4 10 L78.5 14.1 L93 20 L104.9 33.7 L107 48.1 L101.7 60.4 L95 70 L80.6 77 L65.8 81 L50 79.5 L32 74.5 L26.7 65.6 L16 55 L13 41.9 L18.5 30 L29.9 18.2 Z" fill="#7BC47B" stroke="#4A2E1C" stroke-width="13.541666666666668" stroke-linejoin="round"/><g fill="none" stroke="#8B5A33" stroke-width="15.625" stroke-linecap="round"><path d="M60 22v89"/><path d="M36 66.5h50"/><path d="M60 78 35.5 103"/><path d="M60 78 84.5 103"/></g></g><g transform="translate(61 55) scale(0.48)"><path d="M57.4 10 L78.5 14.1 L93 20 L104.9 33.7 L107 48.1 L101.7 60.4 L95 70 L80.6 77 L65.8 81 L50 79.5 L32 74.5 L26.7 65.6 L16 55 L13 41.9 L18.5 30 L29.9 18.2 Z" fill="#7BC47B" stroke="#4A2E1C" stroke-width="13.541666666666668" stroke-linejoin="round"/><g fill="none" stroke="#8B5A33" stroke-width="15.625" stroke-linecap="round"><path d="M60 22v89"/><path d="M36 66.5h50"/><path d="M60 78 35.5 103"/><path d="M60 78 84.5 103"/></g></g></g></svg>`,
  '竹': `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 120" width="120" height="120" aria-hidden="true"><rect x="1.5" y="1.5" width="117" height="117" rx="30" fill="#E6F2E1"/><g transform="translate(8.4 8.4) scale(.86)"><g fill="none" stroke-linecap="round" stroke-linejoin="round"><g stroke="#4A2E1C" stroke-width="22"><path d="M36 30V108"/><path d="M86 30V108"/></g><g stroke="#8CCB6A" stroke-width="11"><path d="M36 30V108"/><path d="M86 30V108"/></g></g><g fill="none" stroke="#4A2E1C" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"><path d="M27 56H45"/><path d="M27 82H45"/><path d="M77 56H95"/><path d="M77 82H95"/></g><g fill="#5FAE5A" stroke="#4A2E1C" stroke-width="5.5" stroke-linejoin="round"><path d="M36 26Q22 22 14 8Q32 8 36 26Z"/><path d="M38 28Q48 14 64 18Q54 32 38 28Z"/><path d="M86 26Q72 22 64 8Q82 8 86 26Z"/><path d="M88 28Q98 14 114 18Q104 32 88 28Z"/></g></g></svg>`,
  '本': `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 120" width="120" height="120" aria-hidden="true"><rect x="1.5" y="1.5" width="117" height="117" rx="30" fill="#E3EEF9"/><g transform="translate(8.4 8.4) scale(.86)"><g stroke="#4A2E1C" stroke-width="7" stroke-linejoin="round"><path d="M60 30Q38 16 12 24V96Q38 90 60 104Z" fill="#fff"/><path d="M60 30Q82 16 108 24V96Q82 90 60 104Z" fill="#fff"/></g><g fill="none" stroke="#E8502A" stroke-width="7" stroke-linecap="round" stroke-linejoin="round"><path d="M26 48H94"/><path d="M60 20V108"/><path d="M57 52Q46 72 24 82"/><path d="M63 52Q74 72 96 82"/><path d="M48 88H72"/></g></g></svg>`,
  '円': `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 120" width="120" height="120" aria-hidden="true"><rect x="1.5" y="1.5" width="117" height="117" rx="30" fill="#E4F1E4"/><g transform="translate(8.4 8.4) scale(.86)"><circle cx="60" cy="60" r="52" fill="#FFD45A" stroke="#4A2E1C" stroke-width="7"/><circle cx="60" cy="60" r="41" fill="#FFE58A"/><g fill="none" stroke="#B26A00" stroke-width="7" stroke-linecap="round" stroke-linejoin="round"><path d="M36 90V36H84V84Q84 91 75 90"/><path d="M60 36V62"/><path d="M36 62H84"/></g></g></svg>`,
  '星': `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 120" width="120" height="120" aria-hidden="true"><rect x="1.5" y="1.5" width="117" height="117" rx="30" fill="#E4E8F8"/><g stroke="#4A2E1C" stroke-width="4.5" stroke-linejoin="round" stroke-linecap="round"><path d="M60.0 22.0L70.6 47.4L98.0 49.6L77.1 67.6L83.5 94.4L60.0 80.0L36.5 94.4L42.9 67.6L22.0 49.6L49.4 47.4Z" fill="#FFD45A" /><path d="M96.0 17.0L98.4 22.8L104.6 23.2L99.8 27.2L101.3 33.3L96.0 30.0L90.7 33.3L92.2 27.2L87.4 23.2L93.6 22.8Z" fill="#fff" stroke-width="3"/><path d="M22.0 85.0L23.8 89.6L28.7 89.8L24.9 92.9L26.1 97.7L22.0 95.0L17.9 97.7L19.1 92.9L15.3 89.8L20.2 89.6Z" fill="#fff" stroke-width="3"/><path d="M48 60Q52 50 60 46" fill="none" stroke="#fff" stroke-width="3.5"/></g></svg>`,
  '花': `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 120" width="120" height="120" aria-hidden="true"><rect x="1.5" y="1.5" width="117" height="117" rx="30" fill="#FBE3E8"/><g stroke="#4A2E1C" stroke-width="4.5" stroke-linejoin="round" stroke-linecap="round"><path d="M60 66Q62 86 58 104" fill="none" stroke="#4A2E1C" stroke-width="14"/><path d="M60 66Q62 86 58 104" fill="none" stroke="#6DB56B" stroke-width="5"/><path d="M60 92Q44 92 36 78Q54 76 60 92Z" fill="#7BC47B" /><path d="M61 86Q76 86 84 72Q66 70 61 86Z" fill="#7BC47B" /><circle cx="60" cy="28" r="13.5" fill="#FF9DB5" /><circle cx="77.11901729331277" cy="40.43769410125095" r="13.5" fill="#FF9DB5" /><circle cx="70.58013454126451" cy="60.56230589874905" r="13.5" fill="#FF9DB5" /><circle cx="49.41986545873549" cy="60.56230589874905" r="13.5" fill="#FF9DB5" /><circle cx="42.880982706687234" cy="40.43769410125095" r="13.5" fill="#FF9DB5" /><circle cx="60" cy="46" r="10" fill="#FFD45A" /></g></svg>`,
  '雲': `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 120" width="120" height="120" aria-hidden="true"><rect x="1.5" y="1.5" width="117" height="117" rx="30" fill="#DCEBFA"/><g stroke="#4A2E1C" stroke-width="4.5" stroke-linejoin="round" stroke-linecap="round"><path d="M32 82Q16 82 18 68Q20 55 35 57Q38 36 60 36Q82 36 85 55Q102 53 103 68Q103 82 88 82Z" fill="#fff" /><path d="M40 70Q46 64 54 66" fill="none" stroke="#C9DDF2" stroke-width="3.5"/><path d="M84 26Q78 26 79 20Q80 15 86 16Q88 9 96 10Q103 11 103 18Q109 19 108 24Q108 28 102 28H84Z" fill="#fff" stroke-width="3.5"/></g></svg>`,
  '魚': `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 120" width="120" height="120" aria-hidden="true"><rect x="1.5" y="1.5" width="117" height="117" rx="30" fill="#DFF0F6"/><g stroke="#4A2E1C" stroke-width="4.5" stroke-linejoin="round" stroke-linecap="round"><path d="M80 60L104 42Q100 60 104 78Z" fill="#4FA6DD" /><path d="M56 40Q66 26 78 34Q70 40 66 46Z" fill="#4FA6DD" /><ellipse cx="54" cy="60" rx="34" ry="21" fill="#7CC3EC" transform="rotate(0 54 60)" /><path d="M50 46Q58 60 50 74" fill="none" stroke="#4A2E1C" stroke-width="3.5"/><path d="M62 46Q70 60 62 74" fill="none" stroke="#4A2E1C" stroke-width="3.5"/><circle cx="36" cy="55" r="4.5" fill="#fff" stroke-width="3"/><circle cx="36" cy="55" r="2" fill="#4A2E1C" stroke="none"/><path d="M22 64Q27 66 30 63" fill="none" stroke="#4A2E1C" stroke-width="3"/><circle cx="14" cy="40" r="3.5" fill="#fff" stroke-width="3"/><circle cx="20" cy="28" r="2.5" fill="#fff" stroke-width="3"/></g></svg>`,
  '鳥': `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 120" width="120" height="120" aria-hidden="true"><rect x="1.5" y="1.5" width="117" height="117" rx="30" fill="#FFF1D6"/><g stroke="#4A2E1C" stroke-width="4.5" stroke-linejoin="round" stroke-linecap="round"><path d="M56 88V102M50 102H60" fill="none" stroke="#4A2E1C" stroke-width="4.5"/><path d="M70 88V102M64 102H74" fill="none" stroke="#4A2E1C" stroke-width="4.5"/><path d="M84 62L106 50Q104 64 100 74Z" fill="#5FA3DE" /><ellipse cx="62" cy="68" rx="28" ry="22" fill="#7DB8E8" transform="rotate(0 62 68)" /><circle cx="42" cy="46" r="16.5" fill="#7DB8E8" /><path d="M50 60Q70 56 80 70Q64 82 52 72Z" fill="#5FA3DE" /><path d="M28 42L14 48L28 53Z" fill="#F6A23C" /><circle cx="40" cy="43" r="2.8" fill="#4A2E1C" stroke="none"/><path d="M36 60Q52 58 56 68" fill="#7DB8E8" stroke="none"/></g></svg>`,
  '犬': `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 120" width="120" height="120" aria-hidden="true"><rect x="1.5" y="1.5" width="117" height="117" rx="30" fill="#F3E9DC"/><g stroke="#4A2E1C" stroke-width="4.5" stroke-linejoin="round" stroke-linecap="round"><path d="M30 36Q14 40 18 66Q22 78 34 70Q38 50 40 40Z" fill="#A5693A" /><path d="M90 36Q106 40 102 66Q98 78 86 70Q82 50 80 40Z" fill="#A5693A" /><path d="M60 26Q92 26 92 60Q92 96 60 96Q28 96 28 60Q28 26 60 26Z" fill="#E9BE8C" /><ellipse cx="60" cy="76" rx="18" ry="14" fill="#FFF3E2" transform="rotate(0 60 76)" stroke="none"/><circle cx="46" cy="54" r="3.4" fill="#4A2E1C" stroke="none"/><circle cx="74" cy="54" r="3.4" fill="#4A2E1C" stroke="none"/><ellipse cx="60" cy="68" rx="7" ry="5" fill="#4A2E1C" transform="rotate(0 60 68)" stroke="none"/><path d="M60 73V79M60 79Q54 85 48 80M60 79Q66 85 72 80" fill="none" stroke="#4A2E1C" stroke-width="3.2"/><path d="M55 84Q60 94 65 84Z" fill="#F0605D" stroke-width="3"/></g></svg>`,
  '手': `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 120" width="120" height="120" aria-hidden="true"><rect x="1.5" y="1.5" width="117" height="117" rx="30" fill="#FBE9DD"/><g stroke="#4A2E1C" stroke-width="4.5" stroke-linejoin="round" stroke-linecap="round"><path d="M41 62V32" fill="none" stroke="#4A2E1C" stroke-width="21"/><path d="M53 60V22" fill="none" stroke="#4A2E1C" stroke-width="21"/><path d="M65 60V25" fill="none" stroke="#4A2E1C" stroke-width="21"/><path d="M77 62V36" fill="none" stroke="#4A2E1C" stroke-width="21"/><path d="M38 84L21 62" fill="none" stroke="#4A2E1C" stroke-width="21"/><rect x="33" y="54" width="52" height="50" rx="17" fill="#FBD9B5" /><path d="M41 62V32" fill="none" stroke="#FBD9B5" stroke-width="12"/><path d="M53 60V22" fill="none" stroke="#FBD9B5" stroke-width="12"/><path d="M65 60V25" fill="none" stroke="#FBD9B5" stroke-width="12"/><path d="M77 62V36" fill="none" stroke="#FBD9B5" stroke-width="12"/><path d="M38 84L21 62" fill="none" stroke="#FBD9B5" stroke-width="12"/><rect x="35.2" y="56.2" width="47.6" height="45.6" rx="15" fill="#FBD9B5" stroke="none"/><path d="M46 80Q58 88 74 78" fill="none" stroke="#E3B28A" stroke-width="3"/></g></svg>`,
  '耳': `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 120" width="120" height="120" aria-hidden="true"><rect x="1.5" y="1.5" width="117" height="117" rx="30" fill="#FCE5E0"/><g stroke="#4A2E1C" stroke-width="4.5" stroke-linejoin="round" stroke-linecap="round"><path d="M46 102C26 94 26 62 30 46C35 22 58 12 76 22C96 33 94 58 84 70C77 78 78 90 68 99C62 105 53 106 46 102Z" fill="#FBD9B5" /><path d="M74 42C66 28 44 32 44 52C44 62 53 62 55 70C57 78 50 84 57 90" fill="none" stroke="#4A2E1C" stroke-width="4.5"/><path d="M60 44Q54 50 60 58" fill="none" stroke="#4A2E1C" stroke-width="3.5"/></g></svg>`,
  '心': `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 120" width="120" height="120" aria-hidden="true"><rect x="1.5" y="1.5" width="117" height="117" rx="30" fill="#FDE7EA"/><g stroke="#4A2E1C" stroke-width="4.5" stroke-linejoin="round" stroke-linecap="round"><path d="M60 100C18 72 14 44 28 32C40 22 56 28 60 42C64 28 80 22 92 32C106 44 102 72 60 100Z" fill="#F0605D" /><path d="M32 46Q34 38 42 36" fill="none" stroke="#FFC2C0" stroke-width="4"/></g></svg>`,
  '家': `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 120" width="120" height="120" aria-hidden="true"><rect x="1.5" y="1.5" width="117" height="117" rx="30" fill="#E3EEF9"/><g stroke="#4A2E1C" stroke-width="4.5" stroke-linejoin="round" stroke-linecap="round"><rect x="72" y="24" width="11" height="22" rx="2" fill="#C98A52" /><rect x="28" y="56" width="64" height="46" rx="4" fill="#FFF3DC" /><path d="M16 60L60 22L104 60Z" fill="#EE6A5C" /><rect x="52" y="74" width="16" height="28" rx="3" fill="#B9773F" /><circle cx="64" cy="89" r="1.6" fill="#FFE08A" stroke="none"/><rect x="72" y="66" width="13" height="13" rx="2" fill="#9CD3F2" stroke-width="3.5"/><rect x="35" y="66" width="13" height="13" rx="2" fill="#9CD3F2" stroke-width="3.5"/></g></svg>`,
  '傘': `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 120" width="120" height="120" aria-hidden="true"><rect x="1.5" y="1.5" width="117" height="117" rx="30" fill="#E6E4F6"/><g stroke="#4A2E1C" stroke-width="4.5" stroke-linejoin="round" stroke-linecap="round"><path d="M60 18V26" fill="none" stroke="#4A2E1C" stroke-width="4.5"/><path d="M60 62V94Q60 104 51 104Q43 104 43 96" fill="none" stroke="#4A2E1C" stroke-width="5.5"/><path d="M14 64A46 44 0 0 1 106 64Q94 54 83 64Q71 54 60 64Q49 54 37 64Q26 54 14 64Z" fill="#F2994A" /><path d="M60 22Q46 40 37 64" fill="none" stroke="#4A2E1C" stroke-width="3"/><path d="M60 22Q74 40 83 64" fill="none" stroke="#4A2E1C" stroke-width="3"/></g></svg>`,
  '戸': `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 120" width="120" height="120" aria-hidden="true"><rect x="1.5" y="1.5" width="117" height="117" rx="30" fill="#F3EAD9"/><g stroke="#4A2E1C" stroke-width="4.5" stroke-linejoin="round" stroke-linecap="round"><rect x="30" y="16" width="60" height="90" rx="4" fill="#B9773F" /><rect x="37" y="23" width="46" height="83" rx="2" fill="#DDA873" stroke-width="3.5"/><rect x="44" y="30" width="32" height="26" rx="2" fill="#C98A52" stroke-width="3"/><rect x="44" y="64" width="32" height="34" rx="2" fill="#C98A52" stroke-width="3"/><circle cx="79" cy="62" r="3.4" fill="#FFD45A" stroke-width="2.5"/><path d="M22 106H98" fill="none" stroke="#4A2E1C" stroke-width="4.5"/></g></svg>`,
  '卵': `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 120" width="120" height="120" aria-hidden="true"><rect x="1.5" y="1.5" width="117" height="117" rx="30" fill="#E0ECF7"/><g stroke="#4A2E1C" stroke-width="4.5" stroke-linejoin="round" stroke-linecap="round"><path d="M30 44Q44 24 62 30Q76 22 90 36Q104 50 96 66Q104 86 84 94Q68 104 52 96Q30 100 22 80Q14 60 30 44Z" fill="#fff" /><circle cx="60" cy="62" r="17" fill="#FFB93E" /><path d="M50 56Q54 49 61 49" fill="none" stroke="#FFE08A" stroke-width="3.5"/></g></svg>`,
  '茶': `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 120" width="120" height="120" aria-hidden="true"><rect x="1.5" y="1.5" width="117" height="117" rx="30" fill="#EEF3DC"/><g stroke="#4A2E1C" stroke-width="4.5" stroke-linejoin="round" stroke-linecap="round"><path d="M48 30Q42 22 48 14" fill="none" stroke="#4A2E1C" stroke-width="3.5"/><path d="M62 32Q56 24 62 16" fill="none" stroke="#4A2E1C" stroke-width="3.5"/><path d="M76 30Q70 22 76 14" fill="none" stroke="#4A2E1C" stroke-width="3.5"/><path d="M30 48H90L84 94Q60 104 36 94Z" fill="#F6EAD3" /><ellipse cx="60" cy="48" rx="30" ry="9" fill="#9CCB6B" transform="rotate(0 60 48)" /><path d="M42 74Q60 80 78 74" fill="none" stroke="#D9C6A3" stroke-width="3"/><ellipse cx="60" cy="104" rx="24" ry="4" fill="#D9C6A3" transform="rotate(0 60 104)" stroke="none"/></g></svg>`,
  '肉': `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 120" width="120" height="120" aria-hidden="true"><rect x="1.5" y="1.5" width="117" height="117" rx="30" fill="#FBE6DC"/><g stroke="#4A2E1C" stroke-width="4.5" stroke-linejoin="round" stroke-linecap="round"><path d="M18 90L34 78" fill="none" stroke="#4A2E1C" stroke-width="17"/><path d="M18 90L34 78" fill="none" stroke="#fff" stroke-width="8"/><path d="M86 44L102 30" fill="none" stroke="#4A2E1C" stroke-width="17"/><path d="M86 44L102 30" fill="none" stroke="#fff" stroke-width="8"/><circle cx="15" cy="86" r="6" fill="#fff" /><circle cx="21" cy="94" r="6" fill="#fff" /><circle cx="99" cy="26" r="6" fill="#fff" /><circle cx="105" cy="34" r="6" fill="#fff" /><circle cx="18" cy="90" r="5" fill="#fff" stroke="none"/><circle cx="102" cy="30" r="5" fill="#fff" stroke="none"/><ellipse cx="60" cy="61" rx="34" ry="23" fill="#C8643C" transform="rotate(-32 60 61)" /><path d="M40 62Q44 44 62 40" fill="none" stroke="#E59A76" stroke-width="4"/></g></svg>`,
  '雪': `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 120" width="120" height="120" aria-hidden="true"><rect x="1.5" y="1.5" width="117" height="117" rx="30" fill="#DCE9F7"/><g stroke="#4A2E1C" stroke-width="4.5" stroke-linejoin="round" stroke-linecap="round"><circle cx="60" cy="78" r="25" fill="#fff" /><circle cx="60" cy="42" r="17" fill="#fff" /><path d="M44 54Q60 62 76 54L78 62Q60 70 42 62Z" fill="#EE6A5C" /><path d="M70 60L78 78L68 76Z" fill="#EE6A5C" /><circle cx="54" cy="38" r="2.4" fill="#4A2E1C" stroke="none"/><circle cx="66" cy="38" r="2.4" fill="#4A2E1C" stroke="none"/><path d="M60 43L72 47L60 49Z" fill="#F6A23C" stroke-width="2.5"/><circle cx="60" cy="74" r="2.2" fill="#4A2E1C" stroke="none"/><circle cx="60" cy="86" r="2.2" fill="#4A2E1C" stroke="none"/><circle cx="22" cy="30" r="3" fill="#fff" stroke="none"/><circle cx="98" cy="40" r="3" fill="#fff" stroke="none"/><circle cx="26" cy="70" r="2.5" fill="#fff" stroke="none"/><circle cx="96" cy="84" r="2.5" fill="#fff" stroke="none"/></g></svg>`,
  '海': `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 120" width="120" height="120" aria-hidden="true"><defs><clipPath id="vcsea"><rect x="3.7" y="3.7" width="112.6" height="112.6" rx="28"/></clipPath></defs><rect x="1.5" y="1.5" width="117" height="117" rx="30" fill="#E3F1FA"/><g stroke="#4A2E1C" stroke-width="4.5" stroke-linejoin="round" stroke-linecap="round"><g clip-path="url(#vcsea)"><circle cx="88" cy="30" r="12" fill="#FFD45A" /><path d="M-4 62Q8 50 20 62Q32 50 44 62Q56 50 68 62Q80 50 92 62Q104 50 124 62V124H-4Z" fill="#7CC3EC" /><path d="M-4 86Q10 74 24 86Q38 74 52 86Q66 74 80 86Q94 74 108 86Q116 80 124 86V124H-4Z" fill="#4FA6DD" /></g><path d="M34 44H58L52 54H40Z" fill="#EE6A5C" stroke-width="3.5"/><path d="M46 20V44L32 40Z" fill="#fff" stroke-width="3.5"/></g></svg>`,
  '島': `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 120" width="120" height="120" aria-hidden="true"><defs><clipPath id="vcisl"><rect x="3.7" y="3.7" width="112.6" height="112.6" rx="28"/></clipPath></defs><rect x="1.5" y="1.5" width="117" height="117" rx="30" fill="#E3F1FA"/><g stroke="#4A2E1C" stroke-width="4.5" stroke-linejoin="round" stroke-linecap="round"><g clip-path="url(#vcisl)"><path d="M-4 92Q10 84 24 92Q38 84 52 92Q66 84 80 92Q94 84 108 92Q116 88 124 92V124H-4Z" fill="#7CC3EC" /></g><path d="M22 92Q60 56 98 92Z" fill="#F2D59A" /><path d="M62 80Q58 58 68 40" fill="none" stroke="#4A2E1C" stroke-width="15"/><path d="M62 80Q58 58 68 40" fill="none" stroke="#B9773F" stroke-width="6"/><path d="M68 40Q52 28 38 38Q54 36 68 40Z" fill="#6DB56B" /><path d="M68 40Q84 26 100 36Q84 36 68 40Z" fill="#6DB56B" /><path d="M68 40Q60 22 44 20Q58 28 68 40Z" fill="#7BC47B" /><path d="M68 40Q78 22 94 20Q80 28 68 40Z" fill="#7BC47B" /><circle cx="22" cy="28" r="9" fill="#FFD45A" /></g></svg>`,
  '石': `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 120" width="120" height="120" aria-hidden="true"><rect x="1.5" y="1.5" width="117" height="117" rx="30" fill="#EDEFF2"/><g stroke="#4A2E1C" stroke-width="4.5" stroke-linejoin="round" stroke-linecap="round"><path d="M30 96L20 70L36 40L66 30L94 46L102 76L90 96Z" fill="#B8BEC9" /><path d="M36 40L52 58L66 30M52 58L46 82" fill="none" stroke="#8E95A3" stroke-width="3.2"/><path d="M74 60L84 66" fill="none" stroke="#8E95A3" stroke-width="3.2"/><path d="M14 100L10 88L20 80L34 84L36 100Z" fill="#D3D7DE" /><path d="M8 100H110" fill="none" stroke="#4A2E1C" stroke-width="4.5"/></g></svg>`,
  '金': `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 120" width="120" height="120" aria-hidden="true"><rect x="1.5" y="1.5" width="117" height="117" rx="30" fill="#FFF3CF"/><g stroke="#4A2E1C" stroke-width="4.5" stroke-linejoin="round" stroke-linecap="round"><path d="M14 98L22 74H52L60 98Z" fill="#FFC93C" /><path d="M60 98L68 74H98L106 98Z" fill="#FFC93C" /><path d="M37 74L45 50H75L83 74Z" fill="#FFD45A" /><path d="M27 82H47" fill="none" stroke="#FFE89A" stroke-width="3.2"/><path d="M73 82H93" fill="none" stroke="#FFE89A" stroke-width="3.2"/><path d="M50 58H70" fill="none" stroke="#FFF1B8" stroke-width="3.2"/><path d="M92.0 23.0L94.1 29.2L100.6 29.2L95.3 33.1L97.3 39.3L92.0 35.5L86.7 39.3L88.7 33.1L83.4 29.2L89.9 29.2Z" fill="#fff" stroke-width="3"/><path d="M24.0 38.0L25.5 42.0L29.7 42.1L26.4 44.8L27.5 48.9L24.0 46.5L20.5 48.9L21.6 44.8L18.3 42.1L22.5 42.0Z" fill="#fff" stroke-width="3"/></g></svg>`,
  '王': `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 120" width="120" height="120" aria-hidden="true"><rect x="1.5" y="1.5" width="117" height="117" rx="30" fill="#EFE6F7"/><g stroke="#4A2E1C" stroke-width="4.5" stroke-linejoin="round" stroke-linecap="round"><path d="M24 84L18 40L42 60L60 28L78 60L102 40L96 84Z" fill="#FFD45A" /><rect x="22" y="80" width="76" height="14" rx="4" fill="#FFC93C" /><circle cx="18" cy="38" r="5" fill="#EE6A5C" /><circle cx="60" cy="26" r="5.5" fill="#EE6A5C" /><circle cx="102" cy="38" r="5" fill="#EE6A5C" /><circle cx="60" cy="87" r="3.6" fill="#5B8DEF" stroke-width="2.5"/><circle cx="40" cy="87" r="3" fill="#EE6A5C" stroke-width="2.5"/><circle cx="80" cy="87" r="3" fill="#EE6A5C" stroke-width="2.5"/></g></svg>`,
  '猫': `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 120" width="120" height="120" aria-hidden="true"><rect x="1.5" y="1.5" width="117" height="117" rx="30" fill="#FFF1D6"/><g stroke="#4A2E1C" stroke-width="4.5" stroke-linejoin="round" stroke-linecap="round"><path d="M32 44L28 18L52 34Z" fill="#F5B56B" /><path d="M88 44L92 18L68 34Z" fill="#F5B56B" /><ellipse cx="60" cy="64" rx="34" ry="29" fill="#F5B56B" transform="rotate(0 60 64)" /><path d="M52 38V46M60 36V46M68 38V46" fill="none" stroke="#D98A3A" stroke-width="3.2" /><circle cx="46" cy="60" r="3.4" fill="#4A2E1C" stroke="none"/><circle cx="74" cy="60" r="3.4" fill="#4A2E1C" stroke="none"/><path d="M56 68H64L60 73Z" fill="#FF9DB5" stroke-width="2.5"/><path d="M60 73Q54 80 48 76M60 73Q66 80 72 76" fill="none" stroke="#4A2E1C" stroke-width="3.2" /><path d="M38 70L22 66M38 75L22 78M82 70L98 66M82 75L98 78" fill="none" stroke="#4A2E1C" stroke-width="2.8" /></g></svg>`,
  '牛': `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 120" width="120" height="120" aria-hidden="true"><rect x="1.5" y="1.5" width="117" height="117" rx="30" fill="#E6F2E1"/><g stroke="#4A2E1C" stroke-width="4.5" stroke-linejoin="round" stroke-linecap="round"><path d="M34 34Q20 30 20 16Q30 22 40 28Z" fill="#F6EAD3" /><path d="M86 34Q100 30 100 16Q90 22 80 28Z" fill="#F6EAD3" /><ellipse cx="22" cy="48" rx="10" ry="6" fill="#fff" transform="rotate(-20 22 48)" /><ellipse cx="98" cy="48" rx="10" ry="6" fill="#fff" transform="rotate(20 98 48)" /><path d="M60 26Q88 26 88 56Q88 80 60 80Q32 80 32 56Q32 26 60 26Z" fill="#fff" /><path d="M66 28Q88 30 87 54Q72 52 66 28Z" fill="#4A4A4A" stroke="none"/><ellipse cx="60" cy="80" rx="24" ry="17" fill="#FFB9B0" transform="rotate(0 60 80)" /><circle cx="48" cy="52" r="3.2" fill="#4A2E1C" stroke="none"/><circle cx="72" cy="52" r="3.2" fill="#4A2E1C" stroke="none"/><ellipse cx="52" cy="80" rx="3" ry="4.5" fill="#4A2E1C" transform="rotate(0 52 80)" stroke="none"/><ellipse cx="68" cy="80" rx="3" ry="4.5" fill="#4A2E1C" transform="rotate(0 68 80)" stroke="none"/></g></svg>`,
  '虫': `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 120" width="120" height="120" aria-hidden="true"><rect x="1.5" y="1.5" width="117" height="117" rx="30" fill="#EAF3DA"/><g stroke="#4A2E1C" stroke-width="4.5" stroke-linejoin="round" stroke-linecap="round"><path d="M34 52L20 44M30 68H14M36 84L22 94M86 52L100 44M90 68H106M84 84L98 94" fill="none" stroke="#4A2E1C" stroke-width="3.5" /><path d="M52 28Q48 16 40 14M68 28Q72 16 80 14" fill="none" stroke="#4A2E1C" stroke-width="3.5" /><circle cx="60" cy="66" r="31" fill="#EE5A4F" /><path d="M38 44Q60 20 82 44Q60 52 38 44Z" fill="#3A2A22" /><path d="M60 48V97" fill="none" stroke="#4A2E1C" stroke-width="3.5" /><circle cx="46" cy="62" r="5" fill="#4A2E1C" stroke="none"/><circle cx="74" cy="62" r="5" fill="#4A2E1C" stroke="none"/><circle cx="42" cy="80" r="4" fill="#4A2E1C" stroke="none"/><circle cx="78" cy="80" r="4" fill="#4A2E1C" stroke="none"/><circle cx="52" cy="90" r="3.2" fill="#4A2E1C" stroke="none"/><circle cx="68" cy="90" r="3.2" fill="#4A2E1C" stroke="none"/><circle cx="52" cy="38" r="2.4" fill="#fff" stroke="none"/><circle cx="68" cy="38" r="2.4" fill="#fff" stroke="none"/></g></svg>`,
  '足': `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 120" width="120" height="120" aria-hidden="true"><rect x="1.5" y="1.5" width="117" height="117" rx="30" fill="#FBE9DD"/><g stroke="#4A2E1C" stroke-width="4.5" stroke-linejoin="round" stroke-linecap="round"><path d="M46 100Q30 96 34 74Q38 58 34 46Q34 34 52 34Q74 34 80 50Q86 66 76 84Q66 104 46 100Z" fill="#FBD9B5" /><ellipse cx="36" cy="26" rx="6.5" ry="8" fill="#FBD9B5" transform="rotate(0 36 26)" /><ellipse cx="51" cy="20" rx="6" ry="7.5" fill="#FBD9B5" transform="rotate(0 51 20)" /><ellipse cx="65" cy="20" rx="5.5" ry="7" fill="#FBD9B5" transform="rotate(0 65 20)" /><ellipse cx="77" cy="25" rx="5" ry="6.5" fill="#FBD9B5" transform="rotate(0 77 25)" /><ellipse cx="87" cy="34" rx="4.5" ry="6" fill="#FBD9B5" transform="rotate(0 87 34)" /><path d="M48 60Q58 70 54 84" fill="none" stroke="#E3B28A" stroke-width="3" /></g></svg>`,
  '歯': `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 120" width="120" height="120" aria-hidden="true"><rect x="1.5" y="1.5" width="117" height="117" rx="30" fill="#DFF0EC"/><g stroke="#4A2E1C" stroke-width="4.5" stroke-linejoin="round" stroke-linecap="round"><path d="M36 30Q48 22 60 30Q72 22 84 30Q96 42 88 64Q84 84 78 98Q72 102 70 86Q66 70 60 70Q54 70 50 86Q48 102 42 98Q36 84 32 64Q24 42 36 30Z" fill="#fff" /><path d="M40 42Q42 34 50 34" fill="none" stroke="#CFE6F7" stroke-width="3.5" /><path d="M94.0 18.0L95.9 23.4L101.6 23.5L97.0 27.0L98.7 32.5L94.0 29.2L89.3 32.5L91.0 27.0L86.4 23.5L92.1 23.4Z" fill="#FFD45A" stroke-width="3"/></g></svg>`,
  '力': `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 120" width="120" height="120" aria-hidden="true"><rect x="1.5" y="1.5" width="117" height="117" rx="30" fill="#FDEBD3"/><g stroke="#4A2E1C" stroke-width="4.5" stroke-linejoin="round" stroke-linecap="round"><path d="M18 98H92Q106 98 104 82L98 44Q102 24 86 17Q68 12 64 27Q62 39 76 43L78 60Q56 36 30 58Q16 66 16 80Z" fill="#FBD9B5" /><path d="M42 68Q56 54 70 66" fill="none" stroke="#E3B28A" stroke-width="3.2" /><path d="M70 28H84M68 35H80" fill="none" stroke="#E3B28A" stroke-width="3" /><path d="M26 30L34 38M18 46H28M46 22L48 32" fill="none" stroke="#F6A23C" stroke-width="3.8" /></g></svg>`,
  '葉': `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 120" width="120" height="120" aria-hidden="true"><rect x="1.5" y="1.5" width="117" height="117" rx="30" fill="#EAF3DA"/><g stroke="#4A2E1C" stroke-width="4.5" stroke-linejoin="round" stroke-linecap="round"><path d="M30 96Q24 102 18 104" fill="none" stroke="#4A2E1C" stroke-width="5.5" /><path d="M30 96Q16 44 98 22Q104 96 30 96Z" fill="#6DB56B" /><path d="M32 94Q60 60 92 28" fill="none" stroke="#3F8A4A" stroke-width="3.2" /><path d="M48 76Q46 62 44 54M62 62Q62 50 60 42M52 74Q66 76 76 78M66 60Q78 60 88 62" fill="none" stroke="#3F8A4A" stroke-width="2.8" /></g></svg>`,
  '草': `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 120" width="120" height="120" aria-hidden="true"><rect x="1.5" y="1.5" width="117" height="117" rx="30" fill="#E3F1FA"/><g stroke="#4A2E1C" stroke-width="4.5" stroke-linejoin="round" stroke-linecap="round"><path d="M30 98Q30 66 16 50Q38 62 42 98Z" fill="#7BC47B" /><path d="M44 98Q42 54 34 26Q58 54 58 98Z" fill="#6DB56B" /><path d="M58 98Q62 50 80 30Q74 62 74 98Z" fill="#7BC47B" /><path d="M74 98Q80 70 102 54Q90 76 90 98Z" fill="#6DB56B" /><path d="M10 99H110" fill="none" stroke="#4A2E1C" stroke-width="4.5" /><circle cx="96" cy="28" r="6" fill="#fff" stroke-width="3"/><circle cx="96" cy="28" r="2.4" fill="#FFD45A" stroke="none"/></g></svg>`,
  '豆': `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 120" width="120" height="120" aria-hidden="true"><rect x="1.5" y="1.5" width="117" height="117" rx="30" fill="#F6EFD3"/><g stroke="#4A2E1C" stroke-width="4.5" stroke-linejoin="round" stroke-linecap="round"><path d="M96 38Q104 30 100 20" fill="none" stroke="#4A2E1C" stroke-width="4.5" /><ellipse cx="60" cy="64" rx="46" ry="19" fill="#6DB56B" transform="rotate(-22 60 64)" /><ellipse cx="60" cy="64" rx="38" ry="11.5" fill="#C9E7A6" transform="rotate(-22 60 64)" stroke-width="3"/><circle cx="40" cy="72" r="9.5" fill="#8FD06A" stroke-width="3.5"/><circle cx="60" cy="64" r="9.5" fill="#8FD06A" stroke-width="3.5"/><circle cx="80" cy="56" r="9.5" fill="#8FD06A" stroke-width="3.5"/></g></svg>`,
  '窓': `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 120" width="120" height="120" aria-hidden="true"><rect x="1.5" y="1.5" width="117" height="117" rx="30" fill="#F7E7D6"/><g stroke="#4A2E1C" stroke-width="4.5" stroke-linejoin="round" stroke-linecap="round"><rect x="22" y="20" width="76" height="74" rx="5" fill="#B9773F" /><rect x="30" y="28" width="60" height="58" rx="2" fill="#9CD3F2" stroke-width="3.5"/><path d="M60 28V86M30 57H90" fill="none" stroke="#4A2E1C" stroke-width="4.5" /><path d="M38 46L48 36M68 78L80 66" fill="none" stroke="#fff" stroke-width="3" /><rect x="16" y="92" width="88" height="9" rx="3" fill="#C98A52" /></g></svg>`,
  '机': `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 120" width="120" height="120" aria-hidden="true"><rect x="1.5" y="1.5" width="117" height="117" rx="30" fill="#E3EEF9"/><g stroke="#4A2E1C" stroke-width="4.5" stroke-linejoin="round" stroke-linecap="round"><rect x="22" y="54" width="9" height="46" rx="2" fill="#B9773F" /><rect x="66" y="54" width="32" height="34" rx="2" fill="#DDA873" /><rect x="90" y="88" width="8" height="12" rx="2" fill="#B9773F" /><path d="M66 71H98" fill="none" stroke="#4A2E1C" stroke-width="3.2" /><circle cx="82" cy="62.5" r="2.2" fill="#FFD45A" stroke-width="2"/><circle cx="82" cy="79.5" r="2.2" fill="#FFD45A" stroke-width="2"/><rect x="14" y="42" width="92" height="12" rx="4" fill="#C98A52" /><rect x="34" y="26" width="22" height="16" rx="2" fill="#fff" stroke-width="3.5"/><path d="M39 32H51M39 37H48" fill="none" stroke="#9CA7B8" stroke-width="2.2" /></g></svg>`,
  '箱': `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 120" width="120" height="120" aria-hidden="true"><rect x="1.5" y="1.5" width="117" height="117" rx="30" fill="#EEF3DC"/><g stroke="#4A2E1C" stroke-width="4.5" stroke-linejoin="round" stroke-linecap="round"><path d="M24 52H96V98Q96 102 92 102H28Q24 102 24 98Z" fill="#D9A066" /><path d="M24 52L14 36H50L60 52Z" fill="#E9BE8C" /><path d="M96 52L106 36H70L60 52Z" fill="#E9BE8C" /><rect x="54" y="52" width="12" height="50" rx="0" fill="#F6EAD3" stroke-width="3"/><path d="M34 88H44" fill="none" stroke="#B9773F" stroke-width="3" /></g></svg>`,
  '鍵': `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 120" width="120" height="120" aria-hidden="true"><rect x="1.5" y="1.5" width="117" height="117" rx="30" fill="#E6E4F6"/><g stroke="#4A2E1C" stroke-width="4.5" stroke-linejoin="round" stroke-linecap="round"><g transform="rotate(-38 60 60)"><rect x="48" y="55" width="56" height="10" rx="3" fill="#FFC93C" /><rect x="84" y="64" width="8" height="13" rx="2" fill="#FFC93C" /><rect x="96" y="64" width="7" height="10" rx="2" fill="#FFC93C" /><circle cx="34" cy="60" r="20" fill="#FFD45A" /><circle cx="34" cy="60" r="7.5" fill="#E6E4F6" /></g></g></svg>`,
  '紙': `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 120" width="120" height="120" aria-hidden="true"><rect x="1.5" y="1.5" width="117" height="117" rx="30" fill="#E0ECF7"/><g stroke="#4A2E1C" stroke-width="4.5" stroke-linejoin="round" stroke-linecap="round"><path d="M30 16H74L92 34V104H30Z" fill="#fff" /><path d="M74 16V34H92Z" fill="#D9E2EE" /><path d="M40 48H82M40 60H82M40 72H82M40 84H66" fill="none" stroke="#9CA7B8" stroke-width="3.2" /></g></svg>`,
  '糸': `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 120" width="120" height="120" aria-hidden="true"><rect x="1.5" y="1.5" width="117" height="117" rx="30" fill="#FBE9DD"/><g stroke="#4A2E1C" stroke-width="4.5" stroke-linejoin="round" stroke-linecap="round"><path d="M82 58Q102 60 98 80Q94 98 108 102" fill="none" stroke="#EE5A4F" stroke-width="3" /><rect x="40" y="34" width="40" height="52" rx="0" fill="#EE6A5C" /><path d="M40 46L80 40M40 58L80 52M40 70L80 64M40 82L80 76" fill="none" stroke="#C94A40" stroke-width="2.8" /><rect x="30" y="22" width="60" height="13" rx="5" fill="#DDA873" /><rect x="30" y="85" width="60" height="13" rx="5" fill="#DDA873" /></g></svg>`,
  '服': `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 120" width="120" height="120" aria-hidden="true"><rect x="1.5" y="1.5" width="117" height="117" rx="30" fill="#E3EEF9"/><g stroke="#4A2E1C" stroke-width="4.5" stroke-linejoin="round" stroke-linecap="round"><path d="M42 22Q60 36 78 22L106 40L96 60L84 54V100H36V54L24 60L14 40Z" fill="#5FA3DE" /><path d="M42 22Q60 42 78 22" fill="none" stroke="#4A2E1C" stroke-width="4.5" /><path d="M46 70H58" fill="none" stroke="#fff" stroke-width="3.2" /></g></svg>`,
  '靴': `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 120" width="120" height="120" aria-hidden="true"><rect x="1.5" y="1.5" width="117" height="117" rx="30" fill="#EEF3DC"/><g stroke="#4A2E1C" stroke-width="4.5" stroke-linejoin="round" stroke-linecap="round"><path d="M18 86V52Q18 44 28 44H42Q46 44 48 50Q56 66 76 70Q102 72 102 86Z" fill="#EE6A5C" /><rect x="14" y="84" width="92" height="13" rx="6" fill="#fff" /><path d="M50 54L60 48M56 62L66 56M63 68L73 63" fill="none" stroke="#fff" stroke-width="3" /><path d="M18 62H40" fill="none" stroke="#fff" stroke-width="3" /></g></svg>`,
  '袋': `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 120" width="120" height="120" aria-hidden="true"><rect x="1.5" y="1.5" width="117" height="117" rx="30" fill="#FCEBD6"/><g stroke="#4A2E1C" stroke-width="4.5" stroke-linejoin="round" stroke-linecap="round"><path d="M44 36Q36 24 48 20Q60 30 72 20Q84 24 76 36Z" fill="#E9BE8C" /><path d="M42 44Q18 72 28 94Q34 106 60 106Q86 106 92 94Q102 72 78 44Z" fill="#D9A066" /><rect x="40" y="36" width="40" height="9" rx="4" fill="#EE6A5C" /><path d="M80 42Q92 44 90 56" fill="none" stroke="#EE6A5C" stroke-width="3.5" /><path d="M40 70Q44 60 52 56" fill="none" stroke="#E9BE8C" stroke-width="3.5" /></g></svg>`,
  '夜': `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 120" width="120" height="120" aria-hidden="true"><rect x="1.5" y="1.5" width="117" height="117" rx="30" fill="#2F3E6E"/><g stroke="#4A2E1C" stroke-width="4.5" stroke-linejoin="round" stroke-linecap="round"><path d="M72 22A38 38 0 1 0 98 78A30 30 0 1 1 72 22Z" fill="#FFD45A" /><path d="M90.0 26.0L91.9 31.4L97.6 31.5L93.0 35.0L94.7 40.5L90.0 37.2L85.3 40.5L87.0 35.0L82.4 31.5L88.1 31.4Z" fill="#fff" stroke-width="3"/><path d="M30.0 24.0L31.4 28.1L35.7 28.1L32.3 30.7L33.5 34.9L30.0 32.4L26.5 34.9L27.7 30.7L24.3 28.1L28.6 28.1Z" fill="#fff" stroke-width="3"/><path d="M24.0 79.0L25.2 82.4L28.8 82.5L25.9 84.6L26.9 88.0L24.0 86.0L21.1 88.0L22.1 84.6L19.2 82.5L22.8 82.4Z" fill="#fff" stroke-width="3"/><circle cx="100" cy="58" r="2" fill="#fff" stroke="none"/><circle cx="52" cy="16" r="1.8" fill="#fff" stroke="none"/></g></svg>`,
  '朝': `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 120" width="120" height="120" aria-hidden="true"><defs><clipPath id="vcasa"><rect x="3.7" y="3.7" width="112.6" height="112.6" rx="28"/></clipPath></defs><rect x="1.5" y="1.5" width="117" height="117" rx="30" fill="#FFE9C9"/><g stroke="#4A2E1C" stroke-width="4.5" stroke-linejoin="round" stroke-linecap="round"><g clip-path="url(#vcasa)"><path d="M60 26V36M30 38L37 46M90 38L83 46M16 64H27M93 64H104" fill="none" stroke="#F6A23C" stroke-width="4" /><circle cx="60" cy="78" r="27" fill="#FFC93C" /><path d="M-4 82Q30 66 60 82Q90 66 124 82V124H-4Z" fill="#7BC47B" /></g></g></svg>`,
  '虹': `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 120" width="120" height="120" aria-hidden="true"><rect x="1.5" y="1.5" width="117" height="117" rx="30" fill="#E3F1FA"/><g stroke="#4A2E1C" stroke-width="4.5" stroke-linejoin="round" stroke-linecap="round"><path d="M18 90A42 42 0 0 1 102 90" fill="none" stroke="#4A2E1C" stroke-width="0" /><path d="M27.5 90A32.5 32.5 0 0 1 92.5 90" fill="none" stroke="#4A2E1C" stroke-width="41" stroke-linecap="butt"/><path d="M15.5 90A44.5 44.5 0 0 1 104.5 90" fill="none" stroke="#EE5A4F" stroke-width="8.2" stroke-linecap="butt"/><path d="M23.5 90A36.5 36.5 0 0 1 96.5 90" fill="none" stroke="#FFC93C" stroke-width="8.2" stroke-linecap="butt"/><path d="M31.5 90A28.5 28.5 0 0 1 88.5 90" fill="none" stroke="#7BC47B" stroke-width="8.2" stroke-linecap="butt"/><path d="M39.5 90A20.5 20.5 0 0 1 80.5 90" fill="none" stroke="#5FA3DE" stroke-width="8.2" stroke-linecap="butt"/><path d="M8 100Q4 100 5 94Q6 88 13 89Q15 81 25 82Q34 83 34 90Q42 91 41 97Q40 101 34 101Z" fill="#fff" stroke-width="3.5"/><path d="M78 100Q74 100 75 94Q76 88 83 89Q85 81 95 82Q104 83 104 90Q112 91 111 97Q110 101 104 101Z" fill="#fff" stroke-width="3.5"/></g></svg>`,
  '飯': `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 120" width="120" height="120" aria-hidden="true"><rect x="1.5" y="1.5" width="117" height="117" rx="30" fill="#FCEBD6"/><g stroke="#4A2E1C" stroke-width="4.5" stroke-linejoin="round" stroke-linecap="round"><path d="M46 22Q40 14 46 8M62 20Q56 12 62 6M78 22Q72 14 78 8" fill="none" stroke="#4A2E1C" stroke-width="3.5" /><path d="M28 62Q24 44 40 42Q48 26 64 32Q80 28 84 44Q98 46 92 62Z" fill="#fff" /><rect x="48" y="94" width="24" height="9" rx="3" fill="#C94A40" /><path d="M22 60H98Q98 96 60 98Q22 96 22 60Z" fill="#EE6A5C" /><path d="M30 72Q60 80 90 72" fill="none" stroke="#FFD45A" stroke-width="3.2" /></g></svg>`,
  '酒': `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 120" width="120" height="120" aria-hidden="true"><rect x="1.5" y="1.5" width="117" height="117" rx="30" fill="#E6F2E1"/><g stroke="#4A2E1C" stroke-width="4.5" stroke-linejoin="round" stroke-linecap="round"><path d="M48 16H64V36Q80 48 80 70V96Q80 102 74 102H38Q32 102 32 96V70Q32 48 48 36Z" fill="#F6EAD3" /><rect x="32" y="62" width="48" height="20" rx="0" fill="#5B8DEF" stroke-width="3.5"/><path d="M48 26H64" fill="none" stroke="#4A2E1C" stroke-width="3.2" /><circle cx="56" cy="72" r="5" fill="#fff" stroke="none"/><path d="M86 80H108L103 100H91Z" fill="#fff" /><path d="M88 86H106" fill="none" stroke="#5B8DEF" stroke-width="3" /></g></svg>`,
  '氷': `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 120" width="120" height="120" aria-hidden="true"><rect x="1.5" y="1.5" width="117" height="117" rx="30" fill="#DFF0F6"/><g stroke="#4A2E1C" stroke-width="4.5" stroke-linejoin="round" stroke-linecap="round"><path d="M18 56H58V96H18Z" fill="#BFE3F7" /><path d="M18 56L30 44H70L58 56Z" fill="#E9F7FD" /><path d="M58 56L70 44V84L58 96Z" fill="#8CC9EE" /><path d="M26 66L36 76" fill="none" stroke="#fff" stroke-width="3.2" /><path d="M64 70H94V100H64Z" fill="#BFE3F7" /><path d="M64 70L74 60H104L94 70Z" fill="#E9F7FD" /><path d="M94 70L104 60V90L94 100Z" fill="#8CC9EE" /><path d="M71 78L78 85" fill="none" stroke="#fff" stroke-width="3.2" /><circle cx="92" cy="30" r="4" fill="#fff" stroke-width="3"/><circle cx="100" cy="42" r="2.6" fill="#fff" stroke-width="2.5"/></g></svg>`,
  '船': `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 120" width="120" height="120" aria-hidden="true"><defs><clipPath id="vcfune"><rect x="3.7" y="3.7" width="112.6" height="112.6" rx="28"/></clipPath></defs><rect x="1.5" y="1.5" width="117" height="117" rx="30" fill="#E3F1FA"/><g stroke="#4A2E1C" stroke-width="4.5" stroke-linejoin="round" stroke-linecap="round"><g clip-path="url(#vcfune)"><path d="M-4 96Q10 88 24 96Q38 88 52 96Q66 88 80 96Q94 88 108 96Q116 92 124 96V124H-4Z" fill="#7CC3EC" /></g><path d="M58 16V76" fill="none" stroke="#4A2E1C" stroke-width="5.5" /><path d="M62 20L96 70H62Z" fill="#fff" /><path d="M54 30L28 70H54Z" fill="#FFD45A" /><path d="M16 76H104L92 96H30Z" fill="#EE6A5C" /><path d="M58 16L72 20L58 25Z" fill="#EE6A5C" stroke-width="3"/></g></svg>`,
  '橋': `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 120" width="120" height="120" aria-hidden="true"><defs><clipPath id="vchashi"><rect x="3.7" y="3.7" width="112.6" height="112.6" rx="28"/></clipPath></defs><rect x="1.5" y="1.5" width="117" height="117" rx="30" fill="#E3F1FA"/><g stroke="#4A2E1C" stroke-width="4.5" stroke-linejoin="round" stroke-linecap="round"><g clip-path="url(#vchashi)"><path d="M-4 92Q10 84 24 92Q38 84 52 92Q66 84 80 92Q94 84 108 92Q116 88 124 92V124H-4Z" fill="#7CC3EC" /></g><path d="M26 40V70M43 32V62M60 28V58M77 32V62M94 40V70" fill="none" stroke="#4A2E1C" stroke-width="4.5" /><path d="M8 78Q60 30 112 78V90Q60 44 8 90Z" fill="#EE6A5C" /><path d="M14 54Q60 14 106 54" fill="none" stroke="#EE6A5C" stroke-width="5.5" /><path d="M14 54Q60 14 106 54" fill="none" stroke="#4A2E1C" stroke-width="0" /></g></svg>`,
  '道': `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 120" width="120" height="120" aria-hidden="true"><defs><clipPath id="vcmichi"><rect x="3.7" y="3.7" width="112.6" height="112.6" rx="28"/></clipPath></defs><rect x="1.5" y="1.5" width="117" height="117" rx="30" fill="#DDF0D6"/><g stroke="#4A2E1C" stroke-width="4.5" stroke-linejoin="round" stroke-linecap="round"><g clip-path="url(#vcmichi)"><rect x="-4" y="-4" width="128" height="48" rx="0" fill="#DCEBFA" stroke="none"/><path d="M-4 44Q30 28 60 44Q90 28 124 44V124H-4Z" fill="#A8D58A" /><path d="M34 124L54 44H66L86 124Z" fill="#9AA3B2" /><path d="M60 52V62M60 72V86M60 98V116" fill="none" stroke="#FFD45A" stroke-width="4" /></g><circle cx="92" cy="24" r="9" fill="#FFD45A" /></g></svg>`,
  '音': `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 120" width="120" height="120" aria-hidden="true"><rect x="1.5" y="1.5" width="117" height="117" rx="30" fill="#E6E4F6"/><g stroke="#4A2E1C" stroke-width="4.5" stroke-linejoin="round" stroke-linecap="round"><path d="M46 82V30L90 20V72" fill="none" stroke="#4A2E1C" stroke-width="6.5" /><path d="M46 30L90 20V32L46 42Z" fill="#5B6EE0" /><ellipse cx="35" cy="84" rx="13" ry="10" fill="#5B6EE0" transform="rotate(-20 35 84)" /><ellipse cx="79" cy="74" rx="13" ry="10" fill="#5B6EE0" transform="rotate(-20 79 74)" /><path d="M98 44Q104 50 98 56M22 36Q16 42 22 48" fill="none" stroke="#F6A23C" stroke-width="3.2" /></g></svg>`,
  '絵': `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 120" width="120" height="120" aria-hidden="true"><rect x="1.5" y="1.5" width="117" height="117" rx="30" fill="#F3EAD9"/><g stroke="#4A2E1C" stroke-width="4.5" stroke-linejoin="round" stroke-linecap="round"><path d="M60 12V22" fill="none" stroke="#4A2E1C" stroke-width="4.5" /><rect x="16" y="22" width="88" height="74" rx="5" fill="#FFC93C" /><rect x="26" y="32" width="68" height="54" rx="2" fill="#CFE8FA" stroke-width="3.5"/><path d="M28 86L48 56L62 74L74 60L92 86Z" fill="#7BC47B" stroke-width="3.5"/><circle cx="78" cy="44" r="6" fill="#FFB93E" stroke-width="3"/></g></svg>`,
  '時': `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 120" width="120" height="120" aria-hidden="true"><rect x="1.5" y="1.5" width="117" height="117" rx="30" fill="#E0ECF7"/><g stroke="#4A2E1C" stroke-width="4.5" stroke-linejoin="round" stroke-linecap="round"><circle cx="60" cy="60" r="42" fill="#EE6A5C" /><circle cx="60" cy="60" r="33" fill="#fff" stroke-width="3.5"/><path d="M60 60V38M60 60L76 68" fill="none" stroke="#4A2E1C" stroke-width="5" /><path d="M60 31V35M60 85V89M31 60H35M85 60H89" fill="none" stroke="#4A2E1C" stroke-width="3" /><circle cx="60" cy="60" r="3" fill="#4A2E1C" stroke="none"/></g></svg>`,
  '羊': `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 120" width="120" height="120" aria-hidden="true"><rect x="1.5" y="1.5" width="117" height="117" rx="30" fill="#E6F2E1"/><g stroke="#4A2E1C" stroke-width="4.5" stroke-linejoin="round" stroke-linecap="round"><path d="M46 84V102M74 84V102" fill="none" stroke="#4A2E1C" stroke-width="5.5" /><path d="M34 86Q18 86 20 70Q14 58 26 52Q26 36 42 38Q50 26 62 34Q76 26 82 40Q98 40 96 56Q106 66 96 76Q96 90 80 86Q60 96 34 86Z" fill="#fff" /><ellipse cx="34" cy="62" rx="13" ry="16" fill="#5A4A42" transform="rotate(0 34 62)" /><ellipse cx="22" cy="52" rx="7" ry="4" fill="#5A4A42" transform="rotate(-30 22 52)" /><ellipse cx="46" cy="52" rx="7" ry="4" fill="#5A4A42" transform="rotate(30 46 52)" /><circle cx="30" cy="60" r="2" fill="#fff" stroke="none"/><circle cx="38" cy="60" r="2" fill="#fff" stroke="none"/></g></svg>`,
  '豚': `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 120" width="120" height="120" aria-hidden="true"><rect x="1.5" y="1.5" width="117" height="117" rx="30" fill="#FDE7EA"/><g stroke="#4A2E1C" stroke-width="4.5" stroke-linejoin="round" stroke-linecap="round"><path d="M30 40L22 18L46 30Z" fill="#FF9DB5" /><path d="M90 40L98 18L74 30Z" fill="#FF9DB5" /><circle cx="60" cy="62" r="35" fill="#FFB9C6" /><ellipse cx="60" cy="72" rx="17" ry="12" fill="#FF8FA8" transform="rotate(0 60 72)" /><ellipse cx="54" cy="72" rx="3" ry="4.5" fill="#4A2E1C" transform="rotate(0 54 72)" stroke="none"/><ellipse cx="66" cy="72" rx="3" ry="4.5" fill="#4A2E1C" transform="rotate(0 66 72)" stroke="none"/><circle cx="45" cy="54" r="3.2" fill="#4A2E1C" stroke="none"/><circle cx="75" cy="54" r="3.2" fill="#4A2E1C" stroke="none"/></g></svg>`,
  '亀': `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 120" width="120" height="120" aria-hidden="true"><rect x="1.5" y="1.5" width="117" height="117" rx="30" fill="#DFF0F6"/><g stroke="#4A2E1C" stroke-width="4.5" stroke-linejoin="round" stroke-linecap="round"><ellipse cx="30" cy="88" rx="8" ry="6" fill="#8FD06A" transform="rotate(0 30 88)" /><ellipse cx="74" cy="88" rx="8" ry="6" fill="#8FD06A" transform="rotate(0 74 88)" /><path d="M92 66Q110 58 108 72Q106 82 90 78Z" fill="#8FD06A" /><path d="M14 78L6 84L16 84Z" fill="#8FD06A" /><path d="M14 82Q16 40 52 40Q90 40 92 82Z" fill="#4E9A52" /><path d="M34 82L42 62H62L70 82M42 62L36 48M62 62L70 48M52 62V41" fill="none" stroke="#2F6B3A" stroke-width="3.2" /><circle cx="100" cy="66" r="2.2" fill="#4A2E1C" stroke="none"/><path d="M10 84H96" fill="none" stroke="#4A2E1C" stroke-width="4.5" /></g></svg>`,
  '桜': `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 120" width="120" height="120" aria-hidden="true"><rect x="1.5" y="1.5" width="117" height="117" rx="30" fill="#FDE7EE"/><g stroke="#4A2E1C" stroke-width="4.5" stroke-linejoin="round" stroke-linecap="round"><path d="M60 58Q44 40 52 24L60 30L68 24Q76 40 60 58Z" fill="#FFB7CC" transform="rotate(0 60 58)"/><path d="M60 58Q44 40 52 24L60 30L68 24Q76 40 60 58Z" fill="#FFB7CC" transform="rotate(72 60 58)"/><path d="M60 58Q44 40 52 24L60 30L68 24Q76 40 60 58Z" fill="#FFB7CC" transform="rotate(144 60 58)"/><path d="M60 58Q44 40 52 24L60 30L68 24Q76 40 60 58Z" fill="#FFB7CC" transform="rotate(216 60 58)"/><path d="M60 58Q44 40 52 24L60 30L68 24Q76 40 60 58Z" fill="#FFB7CC" transform="rotate(288 60 58)"/><circle cx="60" cy="58" r="6" fill="#F0607F" stroke-width="3"/><path d="M60 52V44" fill="none" stroke="#F0607F" stroke-width="2.6" transform="rotate(36 60 58)"/><path d="M60 52V44" fill="none" stroke="#F0607F" stroke-width="2.6" transform="rotate(108 60 58)"/><path d="M60 52V44" fill="none" stroke="#F0607F" stroke-width="2.6" transform="rotate(180 60 58)"/><path d="M60 52V44" fill="none" stroke="#F0607F" stroke-width="2.6" transform="rotate(252 60 58)"/><path d="M60 52V44" fill="none" stroke="#F0607F" stroke-width="2.6" transform="rotate(324 60 58)"/><ellipse cx="98" cy="98" rx="6" ry="3.5" fill="#FFB7CC" transform="rotate(-30 98 98)" stroke-width="3"/><ellipse cx="20" cy="96" rx="5" ry="3" fill="#FFB7CC" transform="rotate(20 20 96)" stroke-width="3"/></g></svg>`,
  '松': `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 120" width="120" height="120" aria-hidden="true"><rect x="1.5" y="1.5" width="117" height="117" rx="30" fill="#E3EEF9"/><g stroke="#4A2E1C" stroke-width="4.5" stroke-linejoin="round" stroke-linecap="round"><rect x="54" y="84" width="12" height="18" rx="2" fill="#B9773F" /><path d="M22 88L60 54L98 88Z" fill="#3F8A4A" /><path d="M28 66L60 36L92 66Z" fill="#4E9A52" /><path d="M36 44L60 16L84 44Z" fill="#5FAE5A" /><path d="M14 102H106" fill="none" stroke="#4A2E1C" stroke-width="4.5" /></g></svg>`,
  '麦': `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 120" width="120" height="120" aria-hidden="true"><rect x="1.5" y="1.5" width="117" height="117" rx="30" fill="#FFF3CF"/><g stroke="#4A2E1C" stroke-width="4.5" stroke-linejoin="round" stroke-linecap="round"><path d="M60 108V56" fill="none" stroke="#C9973A" stroke-width="5" /><ellipse cx="49" cy="70" rx="6" ry="10" fill="#F2C14E" transform="rotate(-28 49 70)" /><ellipse cx="71" cy="70" rx="6" ry="10" fill="#F2C14E" transform="rotate(28 71 70)" /><ellipse cx="49" cy="54" rx="6" ry="10" fill="#F2C14E" transform="rotate(-28 49 54)" /><ellipse cx="71" cy="54" rx="6" ry="10" fill="#F2C14E" transform="rotate(28 71 54)" /><ellipse cx="49" cy="38" rx="6" ry="10" fill="#F2C14E" transform="rotate(-28 49 38)" /><ellipse cx="71" cy="38" rx="6" ry="10" fill="#F2C14E" transform="rotate(28 71 38)" /><ellipse cx="60" cy="24" rx="6.5" ry="11" fill="#F2C14E" transform="rotate(0 60 24)" /><path d="M49 60L40 46M71 60L80 46M49 44L42 30M71 44L78 30M60 13V4" fill="none" stroke="#C9973A" stroke-width="2.8" /><path d="M60 92Q74 88 82 76" fill="none" stroke="#7BC47B" stroke-width="3.5" /></g></svg>`,
  '刀': `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 120" width="120" height="120" aria-hidden="true"><rect x="1.5" y="1.5" width="117" height="117" rx="30" fill="#E6E4F6"/><g stroke="#4A2E1C" stroke-width="4.5" stroke-linejoin="round" stroke-linecap="round"><g transform="rotate(-45 60 60)"><path d="M40 55H112Q118 60 106 65H40Z" fill="#E3E8EF" /><path d="M46 60H104" fill="none" stroke="#A9B4C4" stroke-width="2.6" /><rect x="2" y="54" width="34" height="12" rx="3" fill="#3A2A22" /><path d="M10 54L16 66M18 54L24 66M26 54L32 66" fill="none" stroke="#FFD45A" stroke-width="2.6" /><rect x="34" y="48" width="7" height="24" rx="3" fill="#FFC93C" /></g></g></svg>`,
  '弓': `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 120" width="120" height="120" aria-hidden="true"><rect x="1.5" y="1.5" width="117" height="117" rx="30" fill="#EEF3DC"/><g stroke="#4A2E1C" stroke-width="4.5" stroke-linejoin="round" stroke-linecap="round"><path d="M34 14V106" fill="none" stroke="#4A2E1C" stroke-width="3" /><path d="M34 14Q84 60 34 106" fill="none" stroke="#4A2E1C" stroke-width="7.5" /><path d="M34 14Q84 60 34 106" fill="none" stroke="#C98A52" stroke-width="4" /><path d="M18 60H96" fill="none" stroke="#4A2E1C" stroke-width="4.5" /><path d="M96 52L110 60L96 68Z" fill="#B8BEC9" /><path d="M18 60L10 52H22L28 60L22 68H10Z" fill="#EE6A5C" stroke-width="3"/></g></svg>`,
  '旗': `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 120" width="120" height="120" aria-hidden="true"><rect x="1.5" y="1.5" width="117" height="117" rx="30" fill="#E3F1FA"/><g stroke="#4A2E1C" stroke-width="4.5" stroke-linejoin="round" stroke-linecap="round"><path d="M30 20V106" fill="none" stroke="#4A2E1C" stroke-width="6.5" /><circle cx="30" cy="16" r="5" fill="#FFD45A" /><path d="M32 24Q50 14 66 24Q82 34 100 24V64Q82 74 66 64Q50 54 32 64Z" fill="#EE6A5C" /><circle cx="64" cy="44" r="9" fill="#fff" stroke-width="3"/><path d="M18 106H44" fill="none" stroke="#4A2E1C" stroke-width="4.5" /></g></svg>`,
  '薬': `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 120" width="120" height="120" aria-hidden="true"><rect x="1.5" y="1.5" width="117" height="117" rx="30" fill="#DFF0EC"/><g stroke="#4A2E1C" stroke-width="4.5" stroke-linejoin="round" stroke-linecap="round"><g transform="rotate(-35 52 54)"><rect x="18" y="40" width="68" height="28" rx="14" fill="#fff" /><path d="M52 40H72Q86 40 86 54Q86 68 72 68H52Z" fill="#EE6A5C" /><path d="M28 48H42" fill="none" stroke="#E3E8EF" stroke-width="3.2" /></g><circle cx="84" cy="88" r="14" fill="#FFD45A" /><path d="M74 88H94" fill="none" stroke="#4A2E1C" stroke-width="3.2" /></g></svg>`,
  '湯': `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 120" width="120" height="120" aria-hidden="true"><rect x="1.5" y="1.5" width="117" height="117" rx="30" fill="#FBE9DD"/><g stroke="#4A2E1C" stroke-width="4.5" stroke-linejoin="round" stroke-linecap="round"><path d="M42 44Q34 34 42 24Q50 14 42 6M60 46Q52 36 60 26Q68 16 60 8M78 44Q70 34 78 24Q86 14 78 6" fill="none" stroke="#EE6A5C" stroke-width="3.8" /><path d="M18 62H102V88Q102 102 88 102H32Q18 102 18 88Z" fill="#C98A52" /><ellipse cx="60" cy="62" rx="42" ry="10" fill="#9CD3F2" transform="rotate(0 60 62)" /><path d="M40 72V98M60 73V100M80 72V98" fill="none" stroke="#9B6A3A" stroke-width="3" /><path d="M18 80H102" fill="none" stroke="#4A2E1C" stroke-width="3.5" /></g></svg>`,
  '皿': `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 120" width="120" height="120" aria-hidden="true"><rect x="1.5" y="1.5" width="117" height="117" rx="30" fill="#E0ECF7"/><g stroke="#4A2E1C" stroke-width="4.5" stroke-linejoin="round" stroke-linecap="round"><circle cx="56" cy="62" r="40" fill="#fff" /><circle cx="56" cy="62" r="30" fill="#fff" stroke="#5B8DEF" stroke-width="3.5" stroke-dasharray="6 5"/><circle cx="56" cy="62" r="19" fill="#F3F6FA" stroke-width="3"/><path d="M100 20L92 104" fill="none" stroke="#4A2E1C" stroke-width="4.5" /><path d="M110 22L102 104" fill="none" stroke="#4A2E1C" stroke-width="4.5" /></g></svg>`,
  '夕': `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 120" width="120" height="120" aria-hidden="true"><rect x="1.5" y="1.5" width="117" height="117" rx="30" fill="#E9E4F6"/><g stroke="#4A2E1C" stroke-width="4.5" stroke-linejoin="round" stroke-linecap="round"><path d="M47.9 17.2A42 42 0 1 0 98.7 68.2A36 36 0 0 1 47.9 17.2Z" fill="#FFE08A"/> <path d="M58 52L61.6 60.4L70 64L61.6 67.6L58 76L54.4 67.6L46 64L54.4 60.4Z" fill="#FFB93E" stroke-width="3"/> <path d="M92 22L94.4 27.6L100 28L95.6 31.6L96.8 37.2L92 34L87.2 37.2L88.4 31.6L84 28L89.6 27.6Z" fill="#fff" stroke-width="2.5"/> <path d="M104 46L105.8 50.2L110 50.5L106.8 53.2L107.7 57.5L104 55.2L100.3 57.5L101.2 53.2L98 50.5L102.2 50.2Z" fill="#fff" stroke-width="2.2"/></g></svg>`,
  '炎': `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 120" width="120" height="120" aria-hidden="true"><rect x="1.5" y="1.5" width="117" height="117" rx="30" fill="#FDECE0"/><g stroke="#4A2E1C" stroke-width="4.5" stroke-linejoin="round" stroke-linecap="round"><path d="M60 8C66 22 78 28 78 42A18 18 0 0 1 42 42C42 32 54 22 60 8Z" fill="#FFC94A"/> <g fill="none" stroke="#E8502A" stroke-width="5.5" stroke-linecap="round"> <path d="M60 32Q60 44 54 52"/><path d="M60 42Q63 48 68 51"/> </g> <g transform="translate(22.8 40.3) scale(0.62)"> <path d="M60 6C68 26 96 40 96 72A36 36 0 0 1 24 72C24 56 34 48 38 34C44 40 46 46 46 52C54 40 60 26 60 6Z" fill="#FFC94A"/> <g fill="none" stroke="#E8502A" stroke-width="14" stroke-linecap="round"> <path d="M60 40Q60 76 40 98"/><path d="M61 66Q68 86 82 97"/> </g> </g></g></svg>`,
  '灯': `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 120" width="120" height="120" aria-hidden="true"><rect x="1.5" y="1.5" width="117" height="117" rx="30" fill="#FFF1D6"/><g stroke="#4A2E1C" stroke-width="4.5" stroke-linejoin="round" stroke-linecap="round"><rect x="74" y="26" width="14" height="82" rx="5" fill="#C98A52"/> <rect x="40" y="26" width="68" height="12" rx="6" fill="#C98A52"/> <path d="M48 38V48" fill="none" stroke="#4A2E1C" stroke-width="4"/> <path d="M48 44C54 54 62 58 62 68A14 14 0 0 1 34 68C34 60 44 54 48 44Z" fill="#FFC94A"/> <path d="M48 62Q48 72 42 78" fill="none" stroke="#E8502A" stroke-width="4.5" stroke-linecap="round"/> <path d="M48 64Q52 70 56 72" fill="none" stroke="#E8502A" stroke-width="4" stroke-linecap="round"/></g></svg>`,
  '谷': `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 120" width="120" height="120" aria-hidden="true"><rect x="1.5" y="1.5" width="117" height="117" rx="30" fill="#E5F0E6"/><g stroke="#4A2E1C" stroke-width="4.5" stroke-linejoin="round" stroke-linecap="round"><path d="M20 44L40 14L58 44Z" fill="#B9D6B0"/> <path d="M62 44L80 14L100 44Z" fill="#B9D6B0"/> <path d="M28 70L60 38L92 70Z" fill="#7FAF97"/> <path d="M60 40L63.6 52L60 56L56.4 52Z" fill="#FFFFFF" stroke="none"/> <rect x="38" y="76" width="44" height="32" rx="9" fill="#6EC1EE"/> <path d="M48 90Q54 86 60 90Q66 94 72 90" fill="none" stroke="#fff" stroke-width="3"/></g></svg>`,
  '岩': `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 120" width="120" height="120" aria-hidden="true"><rect x="1.5" y="1.5" width="117" height="117" rx="30" fill="#E9F0E2"/><g stroke="#4A2E1C" stroke-width="4.5" stroke-linejoin="round" stroke-linecap="round"><path d="M18 58H102" fill="none" stroke="#4A2E1C" stroke-width="8" stroke-linecap="round"/> <path d="M18 58L30 38L42 58Z" fill="#D9AF8B"/> <path d="M78 58L90 38L102 58Z" fill="#A9C39C"/> <path d="M38 58L60 16L82 58Z" fill="#7FAF97"/> <path d="M60 19L63 34L60 38L57 34Z" fill="#FFFFFF" stroke="none"/> <path d="M20 70H100" fill="none" stroke="#4A2E1C" stroke-width="7" stroke-linecap="round"/> <path d="M58 70Q48 86 30 102" fill="none" stroke="#4A2E1C" stroke-width="7" stroke-linecap="round"/> <rect x="46" y="76" width="52" height="28" rx="9" fill="#B8BEC9"/> <path d="M54 84Q56 80 61 78" fill="none" stroke="#8E95A3" stroke-width="3"/></g></svg>`,
  '林': `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 120" width="120" height="120" aria-hidden="true"><rect x="1.5" y="1.5" width="117" height="117" rx="30" fill="#E8F1D8"/><g stroke="#4A2E1C" stroke-width="4.5" stroke-linejoin="round" stroke-linecap="round"><circle cx="34" cy="34" r="20" fill="#7BC47B"/> <circle cx="86" cy="30" r="19" fill="#8FD08A"/> <g fill="none" stroke="#4A2E1C" stroke-width="11" stroke-linecap="round"> <path d="M34 42V104"/><path d="M18 62H50"/><path d="M34 72L22 100"/><path d="M34 72L46 100"/> <path d="M86 38V104"/><path d="M70 58H102"/><path d="M86 68L74 100"/><path d="M86 68L98 100"/> </g> <g fill="none" stroke="#8B5A33" stroke-width="5.5" stroke-linecap="round"> <path d="M34 42V104"/><path d="M18 62H50"/><path d="M34 72L22 100"/><path d="M34 72L46 100"/> <path d="M86 38V104"/><path d="M70 58H102"/><path d="M86 68L74 100"/><path d="M86 68L98 100"/> </g></g></svg>`,
  '休': `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 120" width="120" height="120" aria-hidden="true"><rect x="1.5" y="1.5" width="117" height="117" rx="30" fill="#E8F1D8"/><g stroke="#4A2E1C" stroke-width="4.5" stroke-linejoin="round" stroke-linecap="round"><path d="M80 50H96L98 102H78Z" fill="#B9773F"/><path d="M88 60Q64 62 60 42Q56 26 70 20Q78 8 92 13Q106 12 108 28Q114 44 104 54Q98 60 88 60Z" fill="#7BC47B"/><path d="M52 82H26Q16 82 16 92V102H56Z" fill="#24365E"/><path d="M20 80Q9 82 9 93V102H21Z" fill="#8A4F2D"/><path d="M46 70Q58 62 72 70L78 102H46Z" fill="#5FA3DE"/><circle cx="59" cy="52" r="13.5" fill="#FBD9B5"/><path d="M46.5 49Q48 37 59 37.5Q71 38 72.5 50Q64 43 54 45.5Q49 46.5 46.5 49Z" fill="#3A2A22" stroke-width="2.6"/><path d="M50.5 54Q53.5 56.5 56.5 54" fill="none" stroke-width="2.4"/><path d="M53 60.5Q55.5 62.5 58 60.5" fill="none" stroke-width="2.2"/><path d="M54 76L50 88H38" fill="none" stroke="#4A2E1C" stroke-width="11"/><path d="M54 76L50 88H40" fill="none" stroke="#5FA3DE" stroke-width="5.5"/><circle cx="36" cy="88" r="4" fill="#FBD9B5" stroke-width="3"/><path d="M30 46H38L30 55H38" fill="none" stroke-width="3"/><path d="M14 26H26L14 40H26" fill="none" stroke-width="3.6"/><path d="M8 102H112" fill="none"/></g></svg>`,
  '眉': `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 120" width="120" height="120" aria-hidden="true"><rect x="1.5" y="1.5" width="117" height="117" rx="30" fill="#FBE7EE"/><g stroke="#4A2E1C" stroke-width="4.5" stroke-linejoin="round" stroke-linecap="round"><path d="M18 34Q54 10 100 30" fill="none" stroke="#4A2E1C" stroke-width="14" stroke-linecap="round"/> <path d="M18 34Q54 10 100 30" fill="none" stroke="#8B5A33" stroke-width="7" stroke-linecap="round"/> <path d="M18 34Q12 44 22 54" fill="none" stroke="#4A2E1C" stroke-width="5" stroke-linecap="round"/> <rect x="26" y="42" width="66" height="58" rx="12" fill="#fff"/> <path d="M26 61H92M26 80H92" fill="none" stroke="#4A2E1C" stroke-width="4.5"/> <circle cx="59" cy="70" r="13" fill="#5B8DEF"/> <circle cx="59" cy="70" r="6" fill="#4A2E1C"/> <circle cx="63" cy="66" r="2.6" fill="#fff" stroke="none"/></g></svg>`,
  '自': `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 120" width="120" height="120" aria-hidden="true"><rect x="1.5" y="1.5" width="117" height="117" rx="30" fill="#FDF0D8"/><g stroke="#4A2E1C" stroke-width="4.5" stroke-linejoin="round" stroke-linecap="round"><path d="M40 34Q60 30 80 34Q84 58 88 76Q92 94 78 98Q68 100 60 94Q52 100 42 98Q28 94 32 76Q36 58 40 34Z" fill="#FAD7B5"/> <path d="M42 54Q60 50 78 54" fill="none" stroke="#C58B65" stroke-width="4" stroke-linecap="round"/> <path d="M40 72Q60 68 80 72" fill="none" stroke="#C58B65" stroke-width="4" stroke-linecap="round"/> <ellipse cx="47" cy="86" rx="5.5" ry="3.8" fill="#4A2E1C" stroke="none"/> <ellipse cx="73" cy="86" rx="5.5" ry="3.8" fill="#4A2E1C" stroke="none"/> <path d="M48 40Q52 48 50 62" fill="none" stroke="#FFF2E3" stroke-width="4" stroke-linecap="round"/> <g stroke="#4A2E1C" stroke-width="4.2" stroke-linejoin="round" stroke-linecap="round"> <path d="M98 14L66 14Q56 14 48 22L41 31Q37 36 42 40Q47 43 52 38L62 28L96 28Q102 28 102 21Q102 14 98 14Z" fill="#FFE2C6"/> <path d="M51 32Q48 36 44 37" fill="none" stroke="#F0B593" stroke-width="2.6"/> </g></g></svg>`,
  '貝': `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 120" width="120" height="120" aria-hidden="true"><rect x="1.5" y="1.5" width="117" height="117" rx="30" fill="#E3F1FA"/><g stroke="#4A2E1C" stroke-width="4.5" stroke-linejoin="round" stroke-linecap="round"><ellipse cx="60" cy="91" rx="34" ry="7" fill="#CBE1EE" stroke="none"/> <path d="M41 84L37 92Q41 94 46 89Z" fill="#E89D72"/> <path d="M79 84L83 92Q79 94 74 89Z" fill="#E89D72"/> <path d="M16 66Q16 54 60 54Q104 54 104 66Q104 86 60 88Q16 86 16 66Z" fill="#FAD2A8"/> <path d="M16 64Q22 26 60 24Q98 26 104 64Q84 78 60 78Q36 78 16 64Z" fill="#FFF1D6"/> <path d="M36 42Q60 48 84 42" fill="none" stroke="#F0BD8E" stroke-width="3.2" stroke-linecap="round"/> <path d="M26 56Q60 64 94 56" fill="none" stroke="#F0BD8E" stroke-width="3.2" stroke-linecap="round"/> <path d="M44 33Q60 36 76 33" fill="none" stroke="#F0BD8E" stroke-width="2.6" stroke-linecap="round"/> <path d="M32 39Q42 31 54 29" fill="none" stroke="#FFFFFF" stroke-width="4" stroke-linecap="round"/> <path d="M16 64Q36 78 60 78Q84 78 104 64" fill="none" stroke="#4A2E1C" stroke-width="4.5" stroke-linecap="round"/></g></svg>`,
  '角': `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 120" width="120" height="120" aria-hidden="true"><rect x="1.5" y="1.5" width="117" height="117" rx="30" fill="#FFF3DC"/><g stroke="#4A2E1C" stroke-width="4.5" stroke-linejoin="round" stroke-linecap="round"><path d="M38 106Q30 62 42 36Q48 20 34 10Q62 12 74 34Q88 62 82 106Z" fill="#FFE0A8"/> <path d="M60 36V104" fill="none" stroke="#4A2E1C" stroke-width="4.5"/> <path d="M44 58H78M42 80H80" fill="none" stroke="#4A2E1C" stroke-width="4.5"/> <path d="M50 44Q58 46 66 44" fill="none" stroke="#E3B27A" stroke-width="3"/></g></svg>`,
  '羽': `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 120" width="120" height="120" aria-hidden="true"><rect x="1.5" y="1.5" width="117" height="117" rx="30" fill="#E6F2FB"/><g stroke="#4A2E1C" stroke-width="4.5" stroke-linejoin="round" stroke-linecap="round"><path d="M14 30Q36 20 52 28L52 76Q52 94 40 98" fill="#8EC6F0"/> <path d="M14 30Q36 20 52 28" fill="none" stroke="#4A2E1C" stroke-width="6.5"/> <path d="M30 48L44 42M30 68L44 62" fill="none" stroke="#2F6FB5" stroke-width="5" stroke-linecap="round"/> <path d="M68 30Q90 20 106 28L106 76Q106 94 94 98" fill="#8EC6F0"/> <path d="M68 30Q90 20 106 28" fill="none" stroke="#4A2E1C" stroke-width="6.5"/> <path d="M84 48L98 42M84 68L98 62" fill="none" stroke="#2F6FB5" stroke-width="5" stroke-linecap="round"/> <path d="M14 30V62M68 30V62" fill="none" stroke="#4A2E1C" stroke-width="6.5"/></g></svg>`,
  '鳴': `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 120" width="120" height="120" aria-hidden="true"><rect x="1.5" y="1.5" width="117" height="117" rx="30" fill="#E6F2FB"/><g stroke="#4A2E1C" stroke-width="4.5" stroke-linejoin="round" stroke-linecap="round"><rect x="8" y="32" width="30" height="30" rx="7" fill="#FFF3DC"/> <g transform="translate(32 20) scale(0.78)"> <path d="M56 88V102M50 102H60" fill="none" stroke="#4A2E1C" stroke-width="5"/> <path d="M70 88V102M64 102H74" fill="none" stroke="#4A2E1C" stroke-width="5"/> <path d="M84 62L106 50Q104 64 100 74Z" fill="#5FA3DE" /> <ellipse cx="62" cy="68" rx="28" ry="22" fill="#7DB8E8" /> <circle cx="42" cy="46" r="16.5" fill="#7DB8E8" /> <path d="M50 60Q70 56 80 70Q64 82 52 72Z" fill="#5FA3DE" /> <path d="M28 42L14 48L28 53Z" fill="#F6A23C" /> <circle cx="40" cy="43" r="2.8" fill="#4A2E1C" stroke="none"/> </g> <path d="M14 26Q20 20 28 20" fill="none" stroke="#5B8DEF" stroke-width="3.5" stroke-linecap="round"/></g></svg>`,
  '巣': `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 120" width="120" height="120" aria-hidden="true"><rect x="1.5" y="1.5" width="117" height="117" rx="30" fill="#E5F0E8"/><g stroke="#4A2E1C" stroke-width="4.5" stroke-linejoin="round" stroke-linecap="round"><path d="M36 26Q38 14 46 12M52 24Q56 12 62 10M68 24Q74 14 82 14" fill="none" stroke="#4A2E1C" stroke-width="5" stroke-linecap="round"/> <rect x="26" y="26" width="68" height="38" rx="12" fill="#E3C48A"/> <path d="M26 45Q40 40 54 43Q68 46 94 42" fill="none" stroke="#4A2E1C" stroke-width="4"/> <circle cx="42" cy="55" r="6" fill="#FFF7E4" stroke-width="3"/> <circle cx="60" cy="55" r="6" fill="#FFF7E4" stroke-width="3"/> <circle cx="78" cy="55" r="6" fill="#FFF7E4" stroke-width="3"/> <g fill="none" stroke="#4A2E1C" stroke-width="12" stroke-linecap="round"> <path d="M60 64V106"/><path d="M20 76H100"/><path d="M60 82L30 104"/><path d="M60 82L90 104"/> </g> <g fill="none" stroke="#8B5A33" stroke-width="6" stroke-linecap="round"> <path d="M60 64V106"/><path d="M20 76H100"/><path d="M60 82L30 104"/><path d="M60 82L90 104"/> </g></g></svg>`,
  '果': `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 120" width="120" height="120" aria-hidden="true"><rect x="1.5" y="1.5" width="117" height="117" rx="30" fill="#F6EFD9"/><g stroke="#4A2E1C" stroke-width="4.5" stroke-linejoin="round" stroke-linecap="round"><ellipse cx="60" cy="10" rx="9" ry="5" fill="#7BC47B"/> <rect x="36" y="16" width="48" height="36" rx="12" fill="#FF9A4D"/> <path d="M46 30Q54 24 62 26" fill="none" stroke="#FFD0A8" stroke-width="3.5"/> <g fill="none" stroke="#4A2E1C" stroke-width="12" stroke-linecap="round"> <path d="M60 52V106"/><path d="M16 63H104"/><path d="M60 72L24 104"/><path d="M60 72L96 104"/> </g> <g fill="none" stroke="#8B5A33" stroke-width="6" stroke-linecap="round"> <path d="M60 52V106"/><path d="M16 63H104"/><path d="M60 72L24 104"/><path d="M60 72L96 104"/> </g></g></svg>`,
  '串': `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 120" width="120" height="120" aria-hidden="true"><rect x="1.5" y="1.5" width="117" height="117" rx="30" fill="#FDE7EE"/><g stroke="#4A2E1C" stroke-width="4.5" stroke-linejoin="round" stroke-linecap="round"><rect x="55" y="6" width="10" height="108" rx="5" fill="#D9A066"/> <rect x="36" y="19" width="48" height="33" rx="14" fill="#FFB7CC"/> <path d="M46 29Q50 24 57 24" fill="none" stroke="#fff" stroke-width="3.5"/> <rect x="34" y="66" width="52" height="34" rx="14" fill="#C9E7A6"/> <path d="M45 76Q49 71 56 71" fill="none" stroke="#fff" stroke-width="3.5"/></g></svg>`,
  '臼': `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 120" width="120" height="120" aria-hidden="true"><rect x="1.5" y="1.5" width="117" height="117" rx="30" fill="#F3EFE6"/><g stroke="#4A2E1C" stroke-width="4.5" stroke-linejoin="round" stroke-linecap="round"><path d="M60 64L66 6" fill="none" stroke="#4A2E1C" stroke-width="17" stroke-linecap="round"/> <path d="M60 64L66 6" fill="none" stroke="#C98A52" stroke-width="9" stroke-linecap="round"/> <path d="M22 24H48V52H72V24H98V84Q98 104 60 104Q22 104 22 84Z" fill="#C9C2B8"/> <path d="M32 62Q40 66 34 76M82 60Q90 66 86 78" fill="none" stroke="#8E95A3" stroke-width="3"/></g></svg>`,
  '釜': `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 120" width="120" height="120" aria-hidden="true"><rect x="1.5" y="1.5" width="117" height="117" rx="30" fill="#FDECE0"/><g stroke="#4A2E1C" stroke-width="4.5" stroke-linejoin="round" stroke-linecap="round"><path d="M44 12L52 20M76 12L68 20M42 30L78 18M42 18L78 30" fill="none" stroke="#4A2E1C" stroke-width="7" stroke-linecap="round"/> <path d="M18 52H102" fill="none" stroke="#4A2E1C" stroke-width="10" stroke-linecap="round"/> <path d="M18 52H102" fill="none" stroke="#8E95A3" stroke-width="5" stroke-linecap="round"/> <path d="M24 56Q22 100 60 104Q98 100 96 56Z" fill="#6B7280"/> <path d="M26 66H94M28 82H92" fill="none" stroke="#4A2E1C" stroke-width="4.5"/> <path d="M60 56V102" fill="none" stroke="#4A2E1C" stroke-width="4.5"/> <circle cx="34" cy="92" r="4" fill="#FFC93C" stroke-width="3"/> <circle cx="86" cy="92" r="4" fill="#FFC93C" stroke-width="3"/></g></svg>`,
  '筆': `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 120" width="120" height="120" aria-hidden="true"><rect x="1.5" y="1.5" width="117" height="117" rx="30" fill="#F6EFD9"/><g stroke="#4A2E1C" stroke-width="4.5" stroke-linejoin="round" stroke-linecap="round"><rect x="32" y="12" width="9" height="18" rx="4" fill="#8CCB6A"/> <rect x="79" y="12" width="9" height="18" rx="4" fill="#8CCB6A"/> <path d="M32 16Q22 12 18 5Q29 5 37 14Z" fill="#8CCB6A"/> <path d="M41 16Q49 8 59 9Q51 18 41 16Z" fill="#8CCB6A"/> <path d="M79 16Q69 12 65 5Q76 5 84 14Z" fill="#8CCB6A"/> <path d="M88 16Q96 8 106 9Q98 18 88 16Z" fill="#8CCB6A"/> <rect x="54" y="28" width="12" height="44" rx="4" fill="#C98A52"/> <path d="M46 44H74M46 54H74" fill="none" stroke="#4A2E1C" stroke-width="4.5"/> <rect x="36" y="64" width="48" height="10" rx="5" fill="#C98A52"/> <path d="M44 74H76Q76 96 60 108Q44 96 44 74Z" fill="#EFE2CC"/> <path d="M49 88Q53 100 60 108Q67 100 71 88Z" fill="#3A2A22" stroke="none"/></g></svg>`,
  '衣': `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 120" width="120" height="120" aria-hidden="true"><rect x="1.5" y="1.5" width="117" height="117" rx="30" fill="#FBE7EE"/><g stroke="#4A2E1C" stroke-width="4.5" stroke-linejoin="round" stroke-linecap="round"><path d="M60 22V14Q60 6 67 6" fill="none" stroke="#4A2E1C" stroke-width="5" stroke-linecap="round"/> <path d="M28 24H92" fill="none" stroke="#4A2E1C" stroke-width="10" stroke-linecap="round"/> <path d="M34 24L60 44L86 24L108 50L92 62V104H28V62L12 50Z" fill="#F2A7BC"/> <path d="M34 24L60 44L86 24" fill="none" stroke="#4A2E1C" stroke-width="4.5"/> <path d="M60 44V104" fill="none" stroke="#4A2E1C" stroke-width="4.5"/> <path d="M28 76H92" fill="none" stroke="#4A2E1C" stroke-width="6"/></g></svg>`,
  '舟': `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 120" width="120" height="120" aria-hidden="true"><rect x="1.5" y="1.5" width="117" height="117" rx="30" fill="#E3F0FA"/><g stroke="#4A2E1C" stroke-width="4.5" stroke-linejoin="round" stroke-linecap="round"><path d="M24 58H96Q94 88 60 90Q26 88 24 58Z" fill="#C98A52"/> <path d="M12 56H108" fill="none" stroke="#4A2E1C" stroke-width="7" stroke-linecap="round"/> <path d="M56 40Q52 28 46 20" fill="none" stroke="#4A2E1C" stroke-width="6" stroke-linecap="round"/> <path d="M40 34L80 34L88 50H32Z" fill="#FFE0A8"/> <path d="M60 58V88M44 62Q44 76 50 84M76 62Q76 76 70 84" fill="none" stroke="#4A2E1C" stroke-width="4"/></g></svg>`,
  '馬': `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 120" width="120" height="120" aria-hidden="true"><rect x="1.5" y="1.5" width="117" height="117" rx="30" fill="#E6F2E1"/><g stroke="#4A2E1C" stroke-width="4.5" stroke-linejoin="round" stroke-linecap="round"><path d="M66 24Q98 30 104 64V104H92V64Q86 36 62 32Z" fill="#6B3F22" /><path d="M72 104L62 62Q40 64 28 78Q16 82 16 70Q20 52 44 38L48 18L60 32Q86 36 92 62L96 104Z" fill="#C98B52" /><circle cx="50" cy="52" r="3" fill="#4A2E1C" stroke="none"/><circle cx="23" cy="72" r="2" fill="#4A2E1C" stroke="none"/><path d="M30 78Q36 74 38 68" fill="none" stroke="#4A2E1C" stroke-width="3" /></g></svg>`,
  '象': `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 120" width="120" height="120" aria-hidden="true"><rect x="1.5" y="1.5" width="117" height="117" rx="30" fill="#E3EEF9"/><g stroke="#4A2E1C" stroke-width="4.5" stroke-linejoin="round" stroke-linecap="round"><circle cx="26" cy="54" r="21" fill="#AEB9C9" /><circle cx="94" cy="54" r="21" fill="#AEB9C9" /><circle cx="60" cy="52" r="30" fill="#C3CCDA" /><path d="M49 66V88Q49 104 64 104Q78 104 78 92H68Q68 95 64 95Q60 95 61 88L71 66Z" fill="#C3CCDA" /><path d="M42 68Q38 80 44 84L48 72Z" fill="#fff" stroke-width="3"/><path d="M78 68Q82 80 76 84L72 72Z" fill="#fff" stroke-width="3"/><circle cx="46" cy="48" r="3" fill="#4A2E1C" stroke="none"/><circle cx="74" cy="48" r="3" fill="#4A2E1C" stroke="none"/><path d="M54 78H60M54 86H59" fill="none" stroke="#4A2E1C" stroke-width="2.6" /></g></svg>`,
  '熊': `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 120" width="120" height="120" aria-hidden="true"><rect x="1.5" y="1.5" width="117" height="117" rx="30" fill="#FCEBD6"/><g stroke="#4A2E1C" stroke-width="4.5" stroke-linejoin="round" stroke-linecap="round"><circle cx="32" cy="34" r="13" fill="#A9713F" /><circle cx="88" cy="34" r="13" fill="#A9713F" /><circle cx="32" cy="34" r="5" fill="#F3D9B5" stroke="none"/><circle cx="88" cy="34" r="5" fill="#F3D9B5" stroke="none"/><circle cx="60" cy="62" r="36" fill="#A9713F" /><ellipse cx="60" cy="75" rx="16" ry="12" fill="#F3D9B5" transform="rotate(0 60 75)" stroke-width="3.5"/><ellipse cx="60" cy="70" rx="6" ry="4" fill="#4A2E1C" transform="rotate(0 60 70)" stroke="none"/><path d="M60 74V79M54 81Q60 85 66 81" fill="none" stroke="#4A2E1C" stroke-width="3" /><circle cx="45" cy="56" r="3.2" fill="#4A2E1C" stroke="none"/><circle cx="75" cy="56" r="3.2" fill="#4A2E1C" stroke="none"/></g></svg>`,
  '蜂': `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 120" width="120" height="120" aria-hidden="true"><rect x="1.5" y="1.5" width="117" height="117" rx="30" fill="#FFF3CF"/><g stroke="#4A2E1C" stroke-width="4.5" stroke-linejoin="round" stroke-linecap="round"><path d="M88 62L104 68L88 76Z" fill="#4A2E1C" /><ellipse cx="62" cy="70" rx="28" ry="20" fill="#FFD45A" transform="rotate(0 62 70)" /><path d="M60 51V89M74 53V87" fill="none" stroke="#4A2E1C" stroke-width="6" /><ellipse cx="54" cy="42" rx="13" ry="10" fill="#EAF6FF" transform="rotate(-20 54 42)" /><ellipse cx="74" cy="42" rx="13" ry="10" fill="#EAF6FF" transform="rotate(20 74 42)" /><circle cx="43" cy="66" r="3" fill="#4A2E1C" stroke="none"/><path d="M40 76Q44 80 49 78" fill="none" stroke="#4A2E1C" stroke-width="2.8" /><path d="M42 54Q36 42 28 42M48 51Q48 40 42 34" fill="none" stroke="#4A2E1C" stroke-width="3" /></g></svg>`,
  '鯨': `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 120" width="120" height="120" aria-hidden="true"><rect x="1.5" y="1.5" width="117" height="117" rx="30" fill="#DFF0F6"/><g stroke="#4A2E1C" stroke-width="4.5" stroke-linejoin="round" stroke-linecap="round"><path d="M48 30V20M48 20Q40 10 32 18M48 20Q56 10 64 18" fill="none" stroke="#5B9BD8" stroke-width="3.8" /><path d="M12 66Q14 36 52 36Q86 36 94 62L108 48Q112 62 104 72Q112 80 108 90L94 78Q80 96 48 94Q14 92 12 66Z" fill="#5B9BD8" /><path d="M14 72Q40 84 82 80Q68 94 48 94Q20 92 14 72Z" fill="#E9F4FC" stroke-width="3.5"/><circle cx="32" cy="60" r="3" fill="#4A2E1C" stroke="none"/></g></svg>`,
  '蛇': `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 120" width="120" height="120" aria-hidden="true"><rect x="1.5" y="1.5" width="117" height="117" rx="30" fill="#E6F2E1"/><g stroke="#4A2E1C" stroke-width="4.5" stroke-linejoin="round" stroke-linecap="round"><path d="M22 98H86Q100 98 100 85Q100 72 86 72H38Q24 72 24 59Q24 46 38 46H66" fill="none" stroke="#4A2E1C" stroke-width="20" /><path d="M22 98H86Q100 98 100 85Q100 72 86 72H38Q24 72 24 59Q24 46 38 46H66" fill="none" stroke="#6CBF5F" stroke-width="11" /><path d="M90 46H101M101 46L106 41M101 46L106 51" fill="none" stroke="#E5484D" stroke-width="2.8" /><ellipse cx="78" cy="45" rx="15" ry="11" fill="#6CBF5F" transform="rotate(0 78 45)" /><circle cx="83" cy="42" r="2.6" fill="#4A2E1C" stroke="none"/><path d="M40 98V98.1M58 98V98.1M76 98V98.1M52 72V72.1M70 72V72.1" fill="none" stroke="#4E9A52" stroke-width="5" /></g></svg>`,
  '春': `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 120" width="120" height="120" aria-hidden="true"><rect x="1.5" y="1.5" width="117" height="117" rx="30" fill="#FDE7EE"/><g stroke="#4A2E1C" stroke-width="4.5" stroke-linejoin="round" stroke-linecap="round"><path d="M60 62V100" fill="none" stroke="#4A2E1C" stroke-width="14" /><path d="M60 62V100" fill="none" stroke="#4E9A52" stroke-width="5" /><path d="M60 96Q38 94 34 70Q54 74 60 96Z" fill="#7BC47B" /><path d="M60 96Q82 94 86 70Q66 74 60 96Z" fill="#7BC47B" /><path d="M38 28L50 40L60 24L70 40L82 28Q88 62 60 64Q32 62 38 28Z" fill="#FF8FA8" /><path d="M14 104H106" fill="none" stroke="#4A2E1C" stroke-width="4.5" /><ellipse cx="96" cy="30" rx="6" ry="4" fill="#FFD45A" transform="rotate(-30 96 30)" stroke-width="3"/><ellipse cx="104" cy="36" rx="5" ry="3.5" fill="#FFD45A" transform="rotate(40 104 36)" stroke-width="3"/></g></svg>`,
  '夏': `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 120" width="120" height="120" aria-hidden="true"><rect x="1.5" y="1.5" width="117" height="117" rx="30" fill="#DFF0F6"/><g stroke="#4A2E1C" stroke-width="4.5" stroke-linejoin="round" stroke-linecap="round"><g transform="rotate(0 86 34)"><path d="M86 12V17" fill="none" stroke="#F6A23C" stroke-width="3.8" /></g><g transform="rotate(45 86 34)"><path d="M86 12V17" fill="none" stroke="#F6A23C" stroke-width="3.8" /></g><g transform="rotate(90 86 34)"><path d="M86 12V17" fill="none" stroke="#F6A23C" stroke-width="3.8" /></g><g transform="rotate(135 86 34)"><path d="M86 12V17" fill="none" stroke="#F6A23C" stroke-width="3.8" /></g><g transform="rotate(180 86 34)"><path d="M86 12V17" fill="none" stroke="#F6A23C" stroke-width="3.8" /></g><g transform="rotate(225 86 34)"><path d="M86 12V17" fill="none" stroke="#F6A23C" stroke-width="3.8" /></g><g transform="rotate(270 86 34)"><path d="M86 12V17" fill="none" stroke="#F6A23C" stroke-width="3.8" /></g><g transform="rotate(315 86 34)"><path d="M86 12V17" fill="none" stroke="#F6A23C" stroke-width="3.8" /></g><circle cx="86" cy="34" r="13" fill="#FFC93C" /><path d="M12 60H108Q104 104 60 104Q16 104 12 60Z" fill="#4E9A52" /><path d="M21 62H99Q95 95 60 95Q25 95 21 62Z" fill="#F2585B" stroke-width="3"/><circle cx="44" cy="74" r="2.6" fill="#4A2E1C" stroke="none"/><circle cx="60" cy="82" r="2.6" fill="#4A2E1C" stroke="none"/><circle cx="76" cy="74" r="2.6" fill="#4A2E1C" stroke="none"/></g></svg>`,
  '秋': `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 120" width="120" height="120" aria-hidden="true"><rect x="1.5" y="1.5" width="117" height="117" rx="30" fill="#FFF0D6"/><g stroke="#4A2E1C" stroke-width="4.5" stroke-linejoin="round" stroke-linecap="round"><path d="M60 88V106" fill="none" stroke="#4A2E1C" stroke-width="5" /><path d="M60 14L68 34L86 26L80 46L102 50L86 64L94 80L72 78L68 90H52L48 78L26 80L34 64L18 50L40 46L34 26L52 34Z" fill="#E8642C" /><path d="M60 84V40M60 66L42 52M60 66L78 52" fill="none" stroke="#B9431C" stroke-width="3" /></g></svg>`,
  '冬': `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 120" width="120" height="120" aria-hidden="true"><rect x="1.5" y="1.5" width="117" height="117" rx="30" fill="#E3EEF9"/><g stroke="#4A2E1C" stroke-width="4.5" stroke-linejoin="round" stroke-linecap="round"><g transform="rotate(0 60 60)"><path d="M60 16V104" fill="none" stroke="#4A2E1C" stroke-width="14" /><path d="M60 16V104" fill="none" stroke="#BFE3F7" stroke-width="5" /></g><g transform="rotate(60 60 60)"><path d="M60 16V104" fill="none" stroke="#4A2E1C" stroke-width="14" /><path d="M60 16V104" fill="none" stroke="#BFE3F7" stroke-width="5" /></g><g transform="rotate(120 60 60)"><path d="M60 16V104" fill="none" stroke="#4A2E1C" stroke-width="14" /><path d="M60 16V104" fill="none" stroke="#BFE3F7" stroke-width="5" /></g><g transform="rotate(0 60 60)"><path d="M60 32L51 23M60 32L69 23" fill="none" stroke="#4A2E1C" stroke-width="3.6" /></g><g transform="rotate(60 60 60)"><path d="M60 32L51 23M60 32L69 23" fill="none" stroke="#4A2E1C" stroke-width="3.6" /></g><g transform="rotate(120 60 60)"><path d="M60 32L51 23M60 32L69 23" fill="none" stroke="#4A2E1C" stroke-width="3.6" /></g><g transform="rotate(180 60 60)"><path d="M60 32L51 23M60 32L69 23" fill="none" stroke="#4A2E1C" stroke-width="3.6" /></g><g transform="rotate(240 60 60)"><path d="M60 32L51 23M60 32L69 23" fill="none" stroke="#4A2E1C" stroke-width="3.6" /></g><g transform="rotate(300 60 60)"><path d="M60 32L51 23M60 32L69 23" fill="none" stroke="#4A2E1C" stroke-width="3.6" /></g><circle cx="60" cy="60" r="8" fill="#fff" /></g></svg>`,
  '風': `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 120" width="120" height="120" aria-hidden="true"><rect x="1.5" y="1.5" width="117" height="117" rx="30" fill="#E6F2E1"/><g stroke="#4A2E1C" stroke-width="4.5" stroke-linejoin="round" stroke-linecap="round"><path d="M14 46H70Q86 46 86 33Q86 22 75 22Q66 22 66 31" fill="none" stroke="#6FB4E8" stroke-width="6" /><path d="M14 64H90Q106 64 106 77Q106 89 94 89Q85 89 85 80" fill="none" stroke="#6FB4E8" stroke-width="6" /><path d="M14 82H54Q66 82 66 92Q66 101 57 101" fill="none" stroke="#6FB4E8" stroke-width="6" /><ellipse cx="32" cy="26" rx="10" ry="5.5" fill="#8FD06A" transform="rotate(-30 32 26)" /><ellipse cx="98" cy="44" rx="8" ry="4.5" fill="#F6A23C" transform="rotate(25 98 44)" /></g></svg>`,
  '波': `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 120" width="120" height="120" aria-hidden="true"><defs><clipPath id="vcnami"><rect x="3.7" y="3.7" width="112.6" height="112.6" rx="28"/></clipPath></defs><rect x="1.5" y="1.5" width="117" height="117" rx="30" fill="#DFF0F6"/><g stroke="#4A2E1C" stroke-width="4.5" stroke-linejoin="round" stroke-linecap="round"><g clip-path="url(#vcnami)"><path d="M-4 124V72Q16 28 56 28Q84 28 88 50Q89 64 76 64Q66 64 66 54Q54 58 54 72Q54 90 78 92Q100 92 124 72V124Z" fill="#5B9BD8" /><path d="M10 96Q24 88 38 100" fill="none" stroke="#fff" stroke-width="3.2" /></g><circle cx="96" cy="36" r="4.5" fill="#fff" stroke-width="3"/><circle cx="104" cy="52" r="3" fill="#fff" stroke-width="2.6"/><circle cx="84" cy="22" r="3" fill="#fff" stroke-width="2.6"/></g></svg>`,
  '空': `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 120" width="120" height="120" aria-hidden="true"><rect x="1.5" y="1.5" width="117" height="117" rx="30" fill="#CFE8FA"/><g stroke="#4A2E1C" stroke-width="4.5" stroke-linejoin="round" stroke-linecap="round"><circle cx="92" cy="28" r="11" fill="#FFC93C" /><path d="M18 28Q24 21 29 28Q34 21 40 28" fill="none" stroke="#4A2E1C" stroke-width="3.2" /><path d="M28 76Q13 76 15 62Q17 50 31 52Q35 36 53 38Q70 32 78 48Q95 46 97 62Q99 76 84 76Z" fill="#fff" /><path d="M66 102Q57 102 58 94Q59 87 67 88Q70 80 80 82Q90 81 92 89Q100 90 99 97Q98 102 92 102Z" fill="#fff" stroke-width="3.5"/></g></svg>`,
  '陽': `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 120" width="120" height="120" aria-hidden="true"><rect x="1.5" y="1.5" width="117" height="117" rx="30" fill="#FFF3CF"/><g stroke="#4A2E1C" stroke-width="4.5" stroke-linejoin="round" stroke-linecap="round"><g transform="rotate(0 60 60)"><path d="M53 26L60 10L67 26Z" fill="#FFB93E" stroke-width="3.5"/></g><g transform="rotate(45 60 60)"><path d="M53 26L60 10L67 26Z" fill="#FFB93E" stroke-width="3.5"/></g><g transform="rotate(90 60 60)"><path d="M53 26L60 10L67 26Z" fill="#FFB93E" stroke-width="3.5"/></g><g transform="rotate(135 60 60)"><path d="M53 26L60 10L67 26Z" fill="#FFB93E" stroke-width="3.5"/></g><g transform="rotate(180 60 60)"><path d="M53 26L60 10L67 26Z" fill="#FFB93E" stroke-width="3.5"/></g><g transform="rotate(225 60 60)"><path d="M53 26L60 10L67 26Z" fill="#FFB93E" stroke-width="3.5"/></g><g transform="rotate(270 60 60)"><path d="M53 26L60 10L67 26Z" fill="#FFB93E" stroke-width="3.5"/></g><g transform="rotate(315 60 60)"><path d="M53 26L60 10L67 26Z" fill="#FFB93E" stroke-width="3.5"/></g><circle cx="60" cy="60" r="26" fill="#FFC93C" /><circle cx="51" cy="56" r="3" fill="#4A2E1C" stroke="none"/><circle cx="69" cy="56" r="3" fill="#4A2E1C" stroke="none"/><path d="M51 66Q60 74 69 66" fill="none" stroke="#4A2E1C" stroke-width="3" /><ellipse cx="44" cy="64" rx="4" ry="2.5" fill="#FF9D7A" transform="rotate(0 44 64)" stroke="none"/><ellipse cx="76" cy="64" rx="4" ry="2.5" fill="#FF9D7A" transform="rotate(0 76 64)" stroke="none"/></g></svg>`,
  '雷': `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 120" width="120" height="120" aria-hidden="true"><rect x="1.5" y="1.5" width="117" height="117" rx="30" fill="#E6E4F6"/><g stroke="#4A2E1C" stroke-width="4.5" stroke-linejoin="round" stroke-linecap="round"><path d="M62 50L42 82H58L48 110L84 70H66L78 50Z" fill="#FFD45A" /><path d="M28 58Q12 58 14 44Q16 32 30 34Q34 18 52 20Q70 14 78 30Q96 28 98 44Q100 58 84 58Z" fill="#9AA3B2" /></g></svg>`,
  '桃': `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 120" width="120" height="120" aria-hidden="true"><rect x="1.5" y="1.5" width="117" height="117" rx="30" fill="#FDE7EA"/><g stroke="#4A2E1C" stroke-width="4.5" stroke-linejoin="round" stroke-linecap="round"><path d="M60 104Q22 98 22 64Q22 38 46 36Q57 36 60 46Q63 36 74 36Q98 38 98 64Q98 98 60 104Z" fill="#FFB0B8" /><path d="M60 46Q50 74 60 102" fill="none" stroke="#F0607F" stroke-width="3" /><path d="M60 42Q60 20 84 16Q86 38 60 42Z" fill="#7BC47B" /><path d="M34 60Q36 50 44 46" fill="none" stroke="#fff" stroke-width="3.2" /></g></svg>`,
  '柿': `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 120" width="120" height="120" aria-hidden="true"><rect x="1.5" y="1.5" width="117" height="117" rx="30" fill="#FFF0D6"/><g stroke="#4A2E1C" stroke-width="4.5" stroke-linejoin="round" stroke-linecap="round"><path d="M20 68Q20 40 60 40Q100 40 100 68Q100 102 60 102Q20 102 20 68Z" fill="#F6923C" /><path d="M60 40V26" fill="none" stroke="#4A2E1C" stroke-width="6" /><path d="M60 42L38 34L48 46L32 54L54 54L60 64L66 54L88 54L72 46L82 34Z" fill="#5E9A4A" stroke-width="3.5"/><path d="M30 70Q30 60 36 54" fill="none" stroke="#fff" stroke-width="3.2" /></g></svg>`,
  '梅': `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 120" width="120" height="120" aria-hidden="true"><rect x="1.5" y="1.5" width="117" height="117" rx="30" fill="#F6EAD3"/><g stroke="#4A2E1C" stroke-width="4.5" stroke-linejoin="round" stroke-linecap="round"><path d="M12 106Q40 100 54 76" fill="none" stroke="#6B3F22" stroke-width="7" /><path d="M30 102Q36 90 30 82" fill="none" stroke="#6B3F22" stroke-width="4.5" /><g transform="rotate(0 66 54)"><circle cx="66" cy="35" r="13" fill="#F47C9A" /></g><g transform="rotate(72 66 54)"><circle cx="66" cy="35" r="13" fill="#F47C9A" /></g><g transform="rotate(144 66 54)"><circle cx="66" cy="35" r="13" fill="#F47C9A" /></g><g transform="rotate(216 66 54)"><circle cx="66" cy="35" r="13" fill="#F47C9A" /></g><g transform="rotate(288 66 54)"><circle cx="66" cy="35" r="13" fill="#F47C9A" /></g><circle cx="66" cy="54" r="8" fill="#FFD45A" stroke-width="3"/><g transform="rotate(36 66 54)"><circle cx="66" cy="43" r="1.8" fill="#B9431C" stroke="none"/></g><g transform="rotate(108 66 54)"><circle cx="66" cy="43" r="1.8" fill="#B9431C" stroke="none"/></g><g transform="rotate(180 66 54)"><circle cx="66" cy="43" r="1.8" fill="#B9431C" stroke="none"/></g><g transform="rotate(252 66 54)"><circle cx="66" cy="43" r="1.8" fill="#B9431C" stroke="none"/></g><g transform="rotate(324 66 54)"><circle cx="66" cy="43" r="1.8" fill="#B9431C" stroke="none"/></g></g></svg>`,
  '塩': `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 120" width="120" height="120" aria-hidden="true"><rect x="1.5" y="1.5" width="117" height="117" rx="30" fill="#E3EEF9"/><g stroke="#4A2E1C" stroke-width="4.5" stroke-linejoin="round" stroke-linecap="round"><path d="M40 46H80L86 100Q86 105 81 105H39Q34 105 34 100Z" fill="#fff" /><path d="M40 46Q40 20 60 20Q80 20 80 46Z" fill="#9AA3B2" /><circle cx="51" cy="34" r="2.2" fill="#4A2E1C" stroke="none"/><circle cx="60" cy="30" r="2.2" fill="#4A2E1C" stroke="none"/><circle cx="69" cy="34" r="2.2" fill="#4A2E1C" stroke="none"/><rect x="44" y="62" width="32" height="24" rx="4" fill="#9CD3F2" stroke-width="3.2"/><path d="M52 74H68" fill="none" stroke="#fff" stroke-width="3" /></g></svg>`,
  '油': `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 120" width="120" height="120" aria-hidden="true"><rect x="1.5" y="1.5" width="117" height="117" rx="30" fill="#FFF3CF"/><g stroke="#4A2E1C" stroke-width="4.5" stroke-linejoin="round" stroke-linecap="round"><path d="M52 26H68V40Q84 50 84 66V98Q84 105 77 105H43Q36 105 36 98V66Q36 50 52 40Z" fill="#FFE08A" /><rect x="50" y="13" width="20" height="13" rx="3" fill="#E5484D" /><path d="M60 60Q49 76 49 83Q49 94 60 94Q71 94 71 83Q71 76 60 60Z" fill="#F6A23C" stroke-width="3.5"/><path d="M55 84Q55 88 59 89" fill="none" stroke="#fff" stroke-width="2.6" /></g></svg>`,
  '餅': `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 120" width="120" height="120" aria-hidden="true"><rect x="1.5" y="1.5" width="117" height="117" rx="30" fill="#FDE7EA"/><g stroke="#4A2E1C" stroke-width="4.5" stroke-linejoin="round" stroke-linecap="round"><rect x="22" y="97" width="76" height="9" rx="2" fill="#C98B52" /><ellipse cx="60" cy="82" rx="37" ry="17" fill="#fff" transform="rotate(0 60 82)" /><ellipse cx="60" cy="60" rx="26" ry="14" fill="#fff" transform="rotate(0 60 60)" /><circle cx="60" cy="38" r="11" fill="#F6923C" /><ellipse cx="70" cy="27" rx="7" ry="4" fill="#5E9A4A" transform="rotate(-30 70 27)" stroke-width="3"/></g></svg>`,
  '鍋': `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 120" width="120" height="120" aria-hidden="true"><rect x="1.5" y="1.5" width="117" height="117" rx="30" fill="#FCEBD6"/><g stroke="#4A2E1C" stroke-width="4.5" stroke-linejoin="round" stroke-linecap="round"><path d="M44 24Q39 17 44 10M76 24Q71 17 76 10" fill="none" stroke="#4A2E1C" stroke-width="3.5" /><path d="M22 66H10M98 66H110" fill="none" stroke="#4A2E1C" stroke-width="7.5" /><path d="M22 54H98V84Q98 103 79 103H41Q22 103 22 84Z" fill="#E5484D" /><path d="M24 54Q26 36 60 36Q94 36 96 54Z" fill="#D5DCE6" /><circle cx="60" cy="32" r="5.5" fill="#6B3F22" /><path d="M32 68V84" fill="none" stroke="#fff" stroke-width="3.2" /></g></svg>`,
  '箸': `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 120" width="120" height="120" aria-hidden="true"><rect x="1.5" y="1.5" width="117" height="117" rx="30" fill="#F3EAD9"/><g stroke="#4A2E1C" stroke-width="4.5" stroke-linejoin="round" stroke-linecap="round"><rect x="14" y="86" width="44" height="14" rx="7" fill="#8CC9EE" /><path d="M26 96L92 18" fill="none" stroke="#4A2E1C" stroke-width="14" /><path d="M26 96L92 18" fill="none" stroke="#C94A40" stroke-width="5" /><path d="M40 102L106 28" fill="none" stroke="#4A2E1C" stroke-width="14" /><path d="M40 102L106 28" fill="none" stroke="#C94A40" stroke-width="5" /><path d="M79 33L92 18M93 43L106 28" fill="none" stroke="#FFD45A" stroke-width="5" /></g></svg>`,
  '杯': `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 120" width="120" height="120" aria-hidden="true"><rect x="1.5" y="1.5" width="117" height="117" rx="30" fill="#E3F1FA"/><g stroke="#4A2E1C" stroke-width="4.5" stroke-linejoin="round" stroke-linecap="round"><path d="M76 52H86Q95 52 95 62V76Q95 86 86 86H76" fill="none" stroke="#4A2E1C" stroke-width="14" /><path d="M76 52H86Q95 52 95 62V76Q95 86 86 86H76" fill="none" stroke="#fff" stroke-width="5" /><rect x="28" y="36" width="48" height="68" rx="7" fill="#FFD45A" /><path d="M42 58V90M54 58V90M66 58V90" fill="none" stroke="#F6A23C" stroke-width="3.2" /><path d="M24 44Q18 28 34 28Q38 16 52 20Q62 12 70 24Q84 22 80 44Q70 50 60 44Q50 52 40 44Q32 50 24 44Z" fill="#fff" /></g></svg>`,
  '棚': `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 120" width="120" height="120" aria-hidden="true"><rect x="1.5" y="1.5" width="117" height="117" rx="30" fill="#E6F2E1"/><g stroke="#4A2E1C" stroke-width="4.5" stroke-linejoin="round" stroke-linecap="round"><rect x="20" y="16" width="80" height="90" rx="5" fill="#C98B52" /><rect x="29" y="25" width="62" height="72" rx="1" fill="#F6EAD3" stroke-width="3.5"/><path d="M29 49H91M29 73H91" fill="none" stroke="#4A2E1C" stroke-width="4.5" /><rect x="35" y="29" width="8" height="20" rx="1" fill="#E5484D" stroke-width="3"/><rect x="43" y="27" width="8" height="22" rx="1" fill="#5B8DEF" stroke-width="3"/><rect x="51" y="32" width="8" height="17" rx="1" fill="#FFD45A" stroke-width="3"/><circle cx="74" cy="56" r="7" fill="#7BC47B" stroke-width="3"/><rect x="67" y="61" width="14" height="12" rx="2" fill="#EE6A5C" stroke-width="3"/><rect x="37" y="80" width="24" height="17" rx="2" fill="#9CD3F2" stroke-width="3"/><circle cx="49" cy="88" r="2.5" fill="#4A2E1C" stroke="none"/></g></svg>`,
  '鏡': `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 120" width="120" height="120" aria-hidden="true"><rect x="1.5" y="1.5" width="117" height="117" rx="30" fill="#E6E4F6"/><g stroke="#4A2E1C" stroke-width="4.5" stroke-linejoin="round" stroke-linecap="round"><rect x="53" y="76" width="14" height="32" rx="6" fill="#E58AA5" /><circle cx="60" cy="48" r="35" fill="#F6A8BC" /><circle cx="60" cy="48" r="26" fill="#DDF1FB" stroke-width="3.5"/><path d="M46 44L58 32M52 54L70 36" fill="none" stroke="#fff" stroke-width="3.4" /></g></svg>`,
  '枕': `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 120" width="120" height="120" aria-hidden="true"><rect x="1.5" y="1.5" width="117" height="117" rx="30" fill="#DCE6F7"/><g stroke="#4A2E1C" stroke-width="4.5" stroke-linejoin="round" stroke-linecap="round"><path d="M82 14H94L82 28H94" fill="none" stroke="#4A2E1C" stroke-width="3.4" /><path d="M100 30H107L100 38H107" fill="none" stroke="#4A2E1C" stroke-width="2.8" /><path d="M18 54Q13 43 24 45Q60 37 96 45Q107 43 102 54Q108 72 102 90Q107 101 96 99Q60 107 24 99Q13 101 18 90Q12 72 18 54Z" fill="#fff" /><path d="M34 47V97M86 47V97" fill="none" stroke="#9CD3F2" stroke-width="3.4" /></g></svg>`,
  '帽': `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 120" width="120" height="120" aria-hidden="true"><rect x="1.5" y="1.5" width="117" height="117" rx="30" fill="#DFF0F6"/><g stroke="#4A2E1C" stroke-width="4.5" stroke-linejoin="round" stroke-linecap="round"><ellipse cx="60" cy="80" rx="49" ry="15" fill="#F2D08A" transform="rotate(0 60 80)" /><path d="M33 78Q33 34 60 34Q87 34 87 78Q60 87 33 78Z" fill="#F7DFA5" /><path d="M34 64Q60 73 86 64L87 78Q60 87 33 78Z" fill="#E5484D" stroke-width="3.5"/></g></svg>`,
  '帯': `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 120" width="120" height="120" aria-hidden="true"><rect x="1.5" y="1.5" width="117" height="117" rx="30" fill="#FDE7EE"/><g stroke="#4A2E1C" stroke-width="4.5" stroke-linejoin="round" stroke-linecap="round"><rect x="26" y="16" width="68" height="90" rx="8" fill="#F6A8BC" /><path d="M42 17L60 46L78 17" fill="none" stroke="#4A2E1C" stroke-width="4.5" /><rect x="20" y="52" width="80" height="30" rx="3" fill="#7A5BC9" /><path d="M20 67H100" fill="none" stroke="#FFD45A" stroke-width="3.6" /><rect x="51" y="58" width="18" height="18" rx="5" fill="#FFD45A" stroke-width="3.5"/></g></svg>`,
  '指': `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 120" width="120" height="120" aria-hidden="true"><rect x="1.5" y="1.5" width="117" height="117" rx="30" fill="#FFF0D6"/><g stroke="#4A2E1C" stroke-width="4.5" stroke-linejoin="round" stroke-linecap="round"><rect x="8" y="46" width="14" height="42" rx="3" fill="#5B8DEF" /><rect x="46" y="47" width="62" height="18" rx="9" fill="#FBD9B5" /><rect x="78" y="45" width="10" height="22" rx="2" fill="#FFC93C" stroke-width="3"/><path d="M83 29L77 36L83 43L89 36Z" fill="#7CC3EC" stroke-width="3"/><rect x="20" y="42" width="42" height="48" rx="14" fill="#FBD9B5" /><ellipse cx="44" cy="41" rx="15" ry="7.5" fill="#FBD9B5" transform="rotate(-6 44 41)" /><path d="M32 62H52M32 73H52M32 83H48" fill="none" stroke="#4A2E1C" stroke-width="3" /><path d="M98 26L102 20M106 35L113 32" fill="none" stroke="#F6A23C" stroke-width="3" /></g></svg>`,
  '針': `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 120" width="120" height="120" aria-hidden="true"><rect x="1.5" y="1.5" width="117" height="117" rx="30" fill="#FDE7EA"/><g stroke="#4A2E1C" stroke-width="4.5" stroke-linejoin="round" stroke-linecap="round"><path d="M92 32Q112 50 90 62Q58 78 76 96Q86 106 102 98" fill="none" stroke="#E5484D" stroke-width="3.6" /><path d="M20 102L84 30Q92 20 99 27Q104 34 95 41Z" fill="#D5DCE6" /><ellipse cx="91" cy="34" rx="2.6" ry="5.5" fill="#fff" transform="rotate(45 91 34)" stroke-width="2.6"/></g></svg>`,
  '鐘': `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 120" width="120" height="120" aria-hidden="true"><rect x="1.5" y="1.5" width="117" height="117" rx="30" fill="#E0ECF7"/><g stroke="#4A2E1C" stroke-width="4.5" stroke-linejoin="round" stroke-linecap="round"><circle cx="60" cy="92" r="9" fill="#F6A23C" /><path d="M60 18Q88 22 90 64L102 86H18L30 64Q32 22 60 18Z" fill="#FFC93C" /><circle cx="60" cy="15" r="5.5" fill="#F6A23C" /><path d="M31 70H89" fill="none" stroke="#F6A23C" stroke-width="3.4" /><path d="M106 38Q113 49 106 60M14 38Q7 49 14 60" fill="none" stroke="#4A2E1C" stroke-width="3.4" /></g></svg>`,
  '鈴': `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 120" width="120" height="120" aria-hidden="true"><rect x="1.5" y="1.5" width="117" height="117" rx="30" fill="#FDE7EA"/><g stroke="#4A2E1C" stroke-width="4.5" stroke-linejoin="round" stroke-linecap="round"><circle cx="60" cy="72" r="31" fill="#FFC93C" /><path d="M38 80H82" fill="none" stroke="#4A2E1C" stroke-width="4.5" /><circle cx="60" cy="80" r="5" fill="#4A2E1C" stroke="none"/><path d="M40 58Q44 48 54 46" fill="none" stroke="#fff" stroke-width="3.4" /><rect x="54" y="33" width="12" height="10" rx="3" fill="#F6A23C" /><path d="M60 26L38 14V38Z" fill="#E5484D" /><path d="M60 26L82 14V38Z" fill="#E5484D" /><circle cx="60" cy="26" r="6" fill="#E5484D" /></g></svg>`,
  '塔': `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 120" width="120" height="120" aria-hidden="true"><rect x="1.5" y="1.5" width="117" height="117" rx="30" fill="#E6F2E1"/><g stroke="#4A2E1C" stroke-width="4.5" stroke-linejoin="round" stroke-linecap="round"><path d="M60 8V22" fill="none" stroke="#4A2E1C" stroke-width="4.5" /><rect x="38" y="92" width="44" height="12" rx="0" fill="#F6EAD3" /><path d="M18 92L36 76H84L102 92Z" fill="#C94A40" /><rect x="43" y="62" width="34" height="14" rx="0" fill="#F6EAD3" /><path d="M26 64L42 49H78L94 64Z" fill="#C94A40" /><rect x="48" y="36" width="24" height="13" rx="0" fill="#F6EAD3" /><path d="M34 38L60 20L86 38Z" fill="#C94A40" /><path d="M22 104H98" fill="none" stroke="#4A2E1C" stroke-width="4.5" /><rect x="56" y="95" width="8" height="9" rx="0" fill="#4A2E1C" stroke="none"/></g></svg>`,
  '城': `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 120" width="120" height="120" aria-hidden="true"><rect x="1.5" y="1.5" width="117" height="117" rx="30" fill="#DFF0F6"/><g stroke="#4A2E1C" stroke-width="4.5" stroke-linejoin="round" stroke-linecap="round"><path d="M22 105L32 78H88L98 105Z" fill="#B8BFCA" /><path d="M40 90H56M64 96H82" fill="none" stroke="#8C95A3" stroke-width="3" /><rect x="36" y="56" width="48" height="22" rx="0" fill="#fff" /><path d="M22 58L40 44H80L98 58Z" fill="#5B7A99" /><rect x="47" y="32" width="26" height="12" rx="0" fill="#fff" /><path d="M36 34L60 14L84 34Z" fill="#5B7A99" /><rect x="55" y="62" width="10" height="11" rx="1" fill="#4A2E1C" stroke="none"/><circle cx="60" cy="10" r="3" fill="#FFC93C" stroke-width="2.6"/></g></svg>`,
  '寺': `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 120" width="120" height="120" aria-hidden="true"><rect x="1.5" y="1.5" width="117" height="117" rx="30" fill="#F3EAD9"/><g stroke="#4A2E1C" stroke-width="4.5" stroke-linejoin="round" stroke-linecap="round"><rect x="18" y="96" width="84" height="9" rx="2" fill="#B8BFCA" /><rect x="28" y="60" width="64" height="36" rx="0" fill="#F6EAD3" /><rect x="51" y="70" width="18" height="26" rx="0" fill="#C94A40" /><path d="M37 62V96M83 62V96" fill="none" stroke="#C94A40" stroke-width="5" /><path d="M8 58Q34 52 44 30H76Q86 52 112 58L104 64H16Z" fill="#6B7A8F" /><circle cx="60" cy="24" r="5" fill="#FFC93C" /></g></svg>`,
  '店': `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 120" width="120" height="120" aria-hidden="true"><rect x="1.5" y="1.5" width="117" height="117" rx="30" fill="#FFF0D6"/><g stroke="#4A2E1C" stroke-width="4.5" stroke-linejoin="round" stroke-linecap="round"><rect x="22" y="48" width="76" height="57" rx="2" fill="#F6EAD3" /><rect x="33" y="68" width="21" height="37" rx="1" fill="#C98B52" /><circle cx="49" cy="88" r="2.2" fill="#4A2E1C" stroke="none"/><rect x="62" y="66" width="28" height="21" rx="2" fill="#CFE8FA" /><path d="M76 66V87" fill="none" stroke="#4A2E1C" stroke-width="3" /><path d="M16 28H104L110 52H10Z" fill="#E5484D" /><path d="M38 28H53L51 52H33Z" fill="#fff" stroke-width="3.2"/><path d="M67 28H82L87 52H69Z" fill="#fff" stroke-width="3.2"/></g></svg>`,
  '港': `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 120" width="120" height="120" aria-hidden="true"><defs><clipPath id="vcminato"><rect x="3.7" y="3.7" width="112.6" height="112.6" rx="28"/></clipPath></defs><rect x="1.5" y="1.5" width="117" height="117" rx="30" fill="#DFF0F6"/><g stroke="#4A2E1C" stroke-width="4.5" stroke-linejoin="round" stroke-linecap="round"><g clip-path="url(#vcminato)"><path d="M74 32L106 22M74 38L106 48" fill="none" stroke="#FFD45A" stroke-width="3.6" /><path d="M40 100L47 42H67L74 100Z" fill="#fff" /><path d="M45.5 58H68.5L70.5 76H43.5Z" fill="#E5484D" stroke-width="3.5"/><rect x="44" y="26" width="26" height="16" rx="2" fill="#FFD45A" /><path d="M40 26L57 12L74 26Z" fill="#E5484D" /><path d="M-4 100Q10 92 24 100Q38 92 52 100Q66 92 80 100Q94 92 108 100Q116 96 124 100V124H-4Z" fill="#7CC3EC" /></g><path d="M82 86H106L100 96H88Z" fill="#C98B52" stroke-width="3.5"/><path d="M94 86V72" fill="none" stroke="#4A2E1C" stroke-width="3.2" /><path d="M94 72L104 82H94Z" fill="#fff" stroke-width="3"/></g></svg>`,
  '畑': `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 120" width="120" height="120" aria-hidden="true"><defs><clipPath id="vchata"><rect x="3.7" y="3.7" width="112.6" height="112.6" rx="28"/></clipPath></defs><rect x="1.5" y="1.5" width="117" height="117" rx="30" fill="#DFF0F6"/><g stroke="#4A2E1C" stroke-width="4.5" stroke-linejoin="round" stroke-linecap="round"><g clip-path="url(#vchata)"><rect x="-4" y="58" width="128" height="70" rx="0" fill="#B9773F" /><path d="M24 60L6 118M48 60L40 118M72 60L80 118M96 60L114 118" fill="none" stroke="#8A5A2B" stroke-width="3.4" /></g><path d="M36 80V71" fill="none" stroke="#4E9A52" stroke-width="3" /><ellipse cx="31.5" cy="69" rx="5.5" ry="3.2" fill="#7BC47B" transform="rotate(30 31.5 69)" stroke-width="2.6"/><ellipse cx="40.5" cy="69" rx="5.5" ry="3.2" fill="#7BC47B" transform="rotate(-30 40.5 69)" stroke-width="2.6"/><path d="M60 80V71" fill="none" stroke="#4E9A52" stroke-width="3" /><ellipse cx="55.5" cy="69" rx="5.5" ry="3.2" fill="#7BC47B" transform="rotate(30 55.5 69)" stroke-width="2.6"/><ellipse cx="64.5" cy="69" rx="5.5" ry="3.2" fill="#7BC47B" transform="rotate(-30 64.5 69)" stroke-width="2.6"/><path d="M84 80V71" fill="none" stroke="#4E9A52" stroke-width="3" /><ellipse cx="79.5" cy="69" rx="5.5" ry="3.2" fill="#7BC47B" transform="rotate(30 79.5 69)" stroke-width="2.6"/><ellipse cx="88.5" cy="69" rx="5.5" ry="3.2" fill="#7BC47B" transform="rotate(-30 88.5 69)" stroke-width="2.6"/><path d="M26 104V95" fill="none" stroke="#4E9A52" stroke-width="3" /><ellipse cx="21.5" cy="93" rx="5.5" ry="3.2" fill="#7BC47B" transform="rotate(30 21.5 93)" stroke-width="2.6"/><ellipse cx="30.5" cy="93" rx="5.5" ry="3.2" fill="#7BC47B" transform="rotate(-30 30.5 93)" stroke-width="2.6"/><path d="M60 104V95" fill="none" stroke="#4E9A52" stroke-width="3" /><ellipse cx="55.5" cy="93" rx="5.5" ry="3.2" fill="#7BC47B" transform="rotate(30 55.5 93)" stroke-width="2.6"/><ellipse cx="64.5" cy="93" rx="5.5" ry="3.2" fill="#7BC47B" transform="rotate(-30 64.5 93)" stroke-width="2.6"/><path d="M94 104V95" fill="none" stroke="#4E9A52" stroke-width="3" /><ellipse cx="89.5" cy="93" rx="5.5" ry="3.2" fill="#7BC47B" transform="rotate(30 89.5 93)" stroke-width="2.6"/><ellipse cx="98.5" cy="93" rx="5.5" ry="3.2" fill="#7BC47B" transform="rotate(-30 98.5 93)" stroke-width="2.6"/><circle cx="92" cy="30" r="11" fill="#FFC93C" /><path d="M24 44Q16 44 17 37Q18 31 25 32Q28 24 37 26Q46 25 48 33Q55 34 54 40Q53 44 48 44Z" fill="#fff" stroke-width="3.5"/></g></svg>`,
  '笑': `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 120" width="120" height="120" aria-hidden="true"><rect x="1.5" y="1.5" width="117" height="117" rx="30" fill="#FDE7EA"/><g stroke="#4A2E1C" stroke-width="4.5" stroke-linejoin="round" stroke-linecap="round"><circle cx="60" cy="60" r="39" fill="#FFD45A" /><path d="M38 54Q45 44 52 54M68 54Q75 44 82 54" fill="none" stroke="#4A2E1C" stroke-width="4.5" /><path d="M38 66H82Q80 90 60 90Q40 90 38 66Z" fill="#fff" /><path d="M48 84Q60 76 72 84Q66 90 60 90Q54 90 48 84Z" fill="#F47C9A" stroke-width="3"/></g></svg>`,
  '泣': `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 120" width="120" height="120" aria-hidden="true"><rect x="1.5" y="1.5" width="117" height="117" rx="30" fill="#DFF0F6"/><g stroke="#4A2E1C" stroke-width="4.5" stroke-linejoin="round" stroke-linecap="round"><circle cx="60" cy="60" r="39" fill="#FFD45A" /><path d="M38 50Q45 57 52 50M68 50Q75 57 82 50" fill="none" stroke="#4A2E1C" stroke-width="4.5" /><path d="M48 84Q60 73 72 84" fill="none" stroke="#4A2E1C" stroke-width="4.5" /><path d="M45 58Q37 70 37 76Q37 84 45 84Q53 84 53 76Q53 70 45 58Z" fill="#6FB4E8" stroke-width="3.5"/><path d="M75 58Q67 70 67 76Q67 84 75 84Q83 84 83 76Q83 70 75 58Z" fill="#6FB4E8" stroke-width="3.5"/></g></svg>`,
  '眠': `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 120" width="120" height="120" aria-hidden="true"><rect x="1.5" y="1.5" width="117" height="117" rx="30" fill="#E6E4F6"/><g stroke="#4A2E1C" stroke-width="4.5" stroke-linejoin="round" stroke-linecap="round"><circle cx="54" cy="68" r="35" fill="#FFD45A" /><path d="M36 68Q42 74 48 68M60 68Q66 74 72 68" fill="none" stroke="#4A2E1C" stroke-width="4.5" /><circle cx="54" cy="84" r="4.5" fill="#B9431C" stroke-width="3"/><path d="M21 58Q22 26 56 28Q80 30 94 16Q102 36 86 52Q54 40 21 58Z" fill="#7A5BC9" /><circle cx="96" cy="16" r="7" fill="#fff" /><path d="M96 44H106L96 56H106" fill="none" stroke="#4A2E1C" stroke-width="3.2" /></g></svg>`,
  '顔': `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 120" width="120" height="120" aria-hidden="true"><rect x="1.5" y="1.5" width="117" height="117" rx="30" fill="#FFF0D6"/><g stroke="#4A2E1C" stroke-width="4.5" stroke-linejoin="round" stroke-linecap="round"><circle cx="25" cy="66" r="7" fill="#FBD9B5" /><circle cx="95" cy="66" r="7" fill="#FBD9B5" /><circle cx="60" cy="64" r="35" fill="#FBD9B5" /><path d="M25 60Q24 24 60 24Q96 24 95 60Q78 42 60 46Q42 42 25 60Z" fill="#5A3A22" /><circle cx="47" cy="66" r="3.2" fill="#4A2E1C" stroke="none"/><circle cx="73" cy="66" r="3.2" fill="#4A2E1C" stroke="none"/><path d="M50 80Q60 88 70 80" fill="none" stroke="#4A2E1C" stroke-width="3.2" /><ellipse cx="40" cy="76" rx="5" ry="3" fill="#FF9D8A" transform="rotate(0 40 76)" stroke="none"/><ellipse cx="80" cy="76" rx="5" ry="3" fill="#FF9D8A" transform="rotate(0 80 76)" stroke="none"/></g></svg>`,
  '髪': `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 120" width="120" height="120" aria-hidden="true"><rect x="1.5" y="1.5" width="117" height="117" rx="30" fill="#FDE7EE"/><g stroke="#4A2E1C" stroke-width="4.5" stroke-linejoin="round" stroke-linecap="round"><path d="M20 106V58Q20 16 60 16Q100 16 100 58V106H78V62H42V106Z" fill="#3A2A22" /><circle cx="60" cy="62" r="25" fill="#FBD9B5" /><path d="M35 58Q38 32 60 32Q82 32 85 58Q72 46 60 48Q48 46 35 58Z" fill="#3A2A22" stroke-width="3"/><circle cx="51" cy="64" r="2.8" fill="#4A2E1C" stroke="none"/><circle cx="69" cy="64" r="2.8" fill="#4A2E1C" stroke="none"/><path d="M54 74Q60 79 66 74" fill="none" stroke="#4A2E1C" stroke-width="3" /><path d="M28 48Q30 32 42 26" fill="none" stroke="#8A6A58" stroke-width="3.4" /><path d="M84 26L98 18V34Z" fill="#E5484D" stroke-width="3"/><path d="M84 26L92 10L76 14Z" fill="#E5484D" stroke-width="3"/></g></svg>`,
  '骨': `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 120" width="120" height="120" aria-hidden="true"><rect x="1.5" y="1.5" width="117" height="117" rx="30" fill="#E3EEF9"/><g stroke="#4A2E1C" stroke-width="4.5" stroke-linejoin="round" stroke-linecap="round"><g transform="rotate(-35 60 60)"><rect x="30" y="52" width="60" height="16" rx="0" fill="#fff" /><circle cx="28" cy="50" r="10" fill="#fff" /><circle cx="28" cy="70" r="10" fill="#fff" /><circle cx="92" cy="50" r="10" fill="#fff" /><circle cx="92" cy="70" r="10" fill="#fff" /><rect x="30" y="52" width="60" height="16" rx="0" fill="#fff" stroke="none"/><circle cx="28" cy="50" r="10" fill="#fff" stroke="none"/><circle cx="28" cy="70" r="10" fill="#fff" stroke="none"/><circle cx="92" cy="50" r="10" fill="#fff" stroke="none"/><circle cx="92" cy="70" r="10" fill="#fff" stroke="none"/><path d="M40 57H60" fill="none" stroke="#D5DCE6" stroke-width="3" /></g></g></svg>`,
  '球': `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 120" width="120" height="120" aria-hidden="true"><rect x="1.5" y="1.5" width="117" height="117" rx="30" fill="#E6F2E1"/><g stroke="#4A2E1C" stroke-width="4.5" stroke-linejoin="round" stroke-linecap="round"><circle cx="60" cy="60" r="39" fill="#fff" /><path d="M34 31Q54 60 34 89M86 31Q66 60 86 89" fill="none" stroke="#E5484D" stroke-width="3.6" /><path d="M40 44L47 41M43 56L50 56M40 76L47 79M80 44L73 41M77 56L70 56M80 76L73 79" fill="none" stroke="#E5484D" stroke-width="2.8" /></g></svg>`,
  '輪': `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 120" width="120" height="120" aria-hidden="true"><rect x="1.5" y="1.5" width="117" height="117" rx="30" fill="#FFF0D6"/><g stroke="#4A2E1C" stroke-width="4.5" stroke-linejoin="round" stroke-linecap="round"><circle cx="60" cy="60" r="41" fill="#5A6270" /><circle cx="60" cy="60" r="29" fill="#F2F4F7" /><g transform="rotate(0 60 60)"><path d="M60 31V89" fill="none" stroke="#4A2E1C" stroke-width="3.6" /></g><g transform="rotate(60 60 60)"><path d="M60 31V89" fill="none" stroke="#4A2E1C" stroke-width="3.6" /></g><g transform="rotate(120 60 60)"><path d="M60 31V89" fill="none" stroke="#4A2E1C" stroke-width="3.6" /></g><circle cx="60" cy="60" r="9" fill="#9AA3B2" /></g></svg>`,
  '矢': `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 120" width="120" height="120" aria-hidden="true"><rect x="1.5" y="1.5" width="117" height="117" rx="30" fill="#E0ECF7"/><g stroke="#4A2E1C" stroke-width="4.5" stroke-linejoin="round" stroke-linecap="round"><path d="M26 94L12 92L30 72L38 82Z" fill="#E5484D" /><path d="M26 94L28 108L48 90L38 82Z" fill="#E5484D" /><path d="M30 90L84 36" fill="none" stroke="#4A2E1C" stroke-width="13" /><path d="M30 90L84 36" fill="none" stroke="#C98B52" stroke-width="4" /><path d="M102 18L74 28L92 46Z" fill="#B8BFCA" /></g></svg>`,
  '滝': `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 120" width="120" height="120" aria-hidden="true"><defs><clipPath id="vctaki"><rect x="3.7" y="3.7" width="112.6" height="112.6" rx="28"/></clipPath></defs><rect x="1.5" y="1.5" width="117" height="117" rx="30" fill="#DFF0F6"/><g stroke="#4A2E1C" stroke-width="4.5" stroke-linejoin="round" stroke-linecap="round"><g clip-path="url(#vctaki)"><rect x="42" y="-4" width="36" height="104" rx="0" fill="#8CC9EE" /><path d="M51 8V78M60 20V88M69 8V78" fill="none" stroke="#fff" stroke-width="3.4" /><path d="M-4 -4H42V98H-4Z" fill="#8FAE7A" /><path d="M78 -4H124V98H78Z" fill="#8FAE7A" /><path d="M10 30H26M18 56H34M90 40H106M86 66H100" fill="none" stroke="#6F9160" stroke-width="3.2" /><path d="M-4 94Q18 86 40 94Q60 102 80 94Q102 86 124 94V124H-4Z" fill="#5B9BD8" /></g><circle cx="46" cy="92" r="6" fill="#fff" stroke-width="3"/><circle cx="60" cy="96" r="7" fill="#fff" stroke-width="3"/><circle cx="74" cy="92" r="6" fill="#fff" stroke-width="3"/></g></svg>`,
  '池': `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 120" width="120" height="120" aria-hidden="true"><rect x="1.5" y="1.5" width="117" height="117" rx="30" fill="#E6F2E1"/><g stroke="#4A2E1C" stroke-width="4.5" stroke-linejoin="round" stroke-linecap="round"><ellipse cx="60" cy="68" rx="48" ry="32" fill="#8CC9EE" transform="rotate(0 60 68)" /><path d="M30 56Q38 52 46 56M70 50Q78 46 86 50" fill="none" stroke="#fff" stroke-width="3" /><path d="M38 78A12 9 0 1 0 50 72L39 74Z" fill="#7BC47B" stroke-width="3.4"/><path d="M92 76L102 68V84Z" fill="#F6923C" stroke-width="3.2"/><ellipse cx="80" cy="76" rx="14" ry="8" fill="#F6923C" transform="rotate(0 80 76)" stroke-width="3.4"/><circle cx="72" cy="74" r="2" fill="#4A2E1C" stroke="none"/><path d="M12 60V46M18 58V40M24 56V48" fill="none" stroke="#4E9A52" stroke-width="3.4" /><circle cx="60" cy="84" r="3" fill="#fff" stroke-width="2.4"/></g></svg>`,
  '丘': `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 120" width="120" height="120" aria-hidden="true"><defs><clipPath id="vcoka"><rect x="3.7" y="3.7" width="112.6" height="112.6" rx="28"/></clipPath></defs><rect x="1.5" y="1.5" width="117" height="117" rx="30" fill="#CFE8FA"/><g stroke="#4A2E1C" stroke-width="4.5" stroke-linejoin="round" stroke-linecap="round"><g clip-path="url(#vcoka)"><path d="M30 124V78Q80 30 124 62V124Z" fill="#6CBF5F" /><path d="M-4 124V84Q34 46 84 88Q102 102 124 96V124Z" fill="#8FD06A" /></g><path d="M88 58V44" fill="none" stroke="#8A5A2B" stroke-width="5" /><circle cx="88" cy="34" r="12" fill="#3F8A4A" /><circle cx="26" cy="28" r="10" fill="#FFC93C" /><path d="M52 34Q45 34 46 28Q47 23 53 24Q56 17 64 19Q72 18 74 25Q80 26 79 31Q78 34 74 34Z" fill="#fff" stroke-width="3.4"/></g></svg>`,
  '鬼': `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 120" width="120" height="120" aria-hidden="true"><rect x="1.5" y="1.5" width="117" height="117" rx="30" fill="#FFF3CF"/><g stroke="#4A2E1C" stroke-width="4.5" stroke-linejoin="round" stroke-linecap="round"><path d="M40 38L32 10L54 28Z" fill="#FFD45A" /><path d="M80 38L88 10L66 28Z" fill="#FFD45A" /><circle cx="60" cy="66" r="35" fill="#EE6A5C" /><path d="M25 60Q24 32 44 32Q52 24 60 30Q68 24 76 32Q96 32 95 60Q80 46 60 48Q40 46 25 60Z" fill="#3A2A22" /><path d="M38 58L53 64M82 58L67 64" fill="none" stroke="#4A2E1C" stroke-width="4.5" /><circle cx="47" cy="69" r="3" fill="#4A2E1C" stroke="none"/><circle cx="73" cy="69" r="3" fill="#4A2E1C" stroke="none"/><path d="M44 82Q60 90 76 82" fill="none" stroke="#4A2E1C" stroke-width="4.5" /><path d="M48 84L51.5 74L55 86Z" fill="#fff" stroke-width="2.6"/><path d="M65 86L68.5 74L72 84Z" fill="#fff" stroke-width="2.6"/></g></svg>`,
  '宝': `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 120" width="120" height="120" aria-hidden="true"><rect x="1.5" y="1.5" width="117" height="117" rx="30" fill="#FFF0D6"/><g stroke="#4A2E1C" stroke-width="4.5" stroke-linejoin="round" stroke-linecap="round"><rect x="18" y="58" width="84" height="44" rx="4" fill="#C98B52" /><path d="M18 58Q18 28 60 28Q102 28 102 58Z" fill="#A9713F" /><path d="M36 36V100" fill="none" stroke="#4A2E1C" stroke-width="14" /><path d="M36 36V100" fill="none" stroke="#FFC93C" stroke-width="5" /><path d="M84 36V100" fill="none" stroke="#4A2E1C" stroke-width="14" /><path d="M84 36V100" fill="none" stroke="#FFC93C" stroke-width="5" /><path d="M18 58H102" fill="none" stroke="#4A2E1C" stroke-width="4.5" /><rect x="52" y="50" width="16" height="18" rx="3" fill="#FFC93C" /><circle cx="60" cy="59" r="2.4" fill="#4A2E1C" stroke="none"/><path d="M98 6L101 15L110 18L101 21L98 30L95 21L86 18L95 15Z" fill="#FFD45A" stroke-width="3"/><path d="M20 12L22 18L28 20L22 22L20 28L18 22L12 20L18 18Z" fill="#FFD45A" stroke-width="2.6"/></g></svg>`,
  '扇': `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 120" width="120" height="120" aria-hidden="true"><rect x="1.5" y="1.5" width="117" height="117" rx="30" fill="#F6EAD3"/><g stroke="#4A2E1C" stroke-width="4.5" stroke-linejoin="round" stroke-linecap="round"><path d="M60 102L12 50Q60 10 108 50Z" fill="#F6A8BC" /><path d="M60 102L34 32M60 102L60 26M60 102L86 32" fill="none" stroke="#D9708F" stroke-width="3" /><circle cx="60" cy="44" r="9" fill="#E5484D" stroke-width="3"/><path d="M60 102L39 79Q60 64 81 79Z" fill="#C98B52" stroke-width="3.5"/><circle cx="60" cy="96" r="3" fill="#4A2E1C" stroke="none"/></g></svg>`,
  '鹿': `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 120" width="120" height="120" aria-hidden="true"><rect x="1.5" y="1.5" width="117" height="117" rx="30" fill="#E6F2E1"/><g stroke="#4A2E1C" stroke-width="4.5" stroke-linejoin="round" stroke-linecap="round"><path d="M48 50Q42 32 32 24M43 36H28M45 28L40 12" fill="none" stroke="#6B3F22" stroke-width="5.5" /><path d="M72 50Q78 32 88 24M77 36H92M75 28L80 12" fill="none" stroke="#6B3F22" stroke-width="5.5" /><ellipse cx="33" cy="58" rx="12" ry="6.5" fill="#C98B52" transform="rotate(25 33 58)" /><ellipse cx="87" cy="58" rx="12" ry="6.5" fill="#C98B52" transform="rotate(-25 87 58)" /><path d="M38 62Q38 44 60 44Q82 44 82 62Q82 76 74 90Q68 104 60 104Q52 104 46 90Q38 76 38 62Z" fill="#C98B52" /><ellipse cx="60" cy="92" rx="11" ry="9" fill="#F3D9B5" transform="rotate(0 60 92)" stroke-width="3.2"/><ellipse cx="60" cy="88" rx="5.5" ry="4" fill="#4A2E1C" transform="rotate(0 60 88)" stroke="none"/><circle cx="48" cy="68" r="3.2" fill="#4A2E1C" stroke="none"/><circle cx="72" cy="68" r="3.2" fill="#4A2E1C" stroke="none"/><circle cx="52" cy="54" r="2" fill="#fff" stroke="none"/><circle cx="66" cy="52" r="2" fill="#fff" stroke="none"/><circle cx="60" cy="58" r="1.8" fill="#fff" stroke="none"/></g></svg>`,
  '猿': `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 120" width="120" height="120" aria-hidden="true"><rect x="1.5" y="1.5" width="117" height="117" rx="30" fill="#FFF0D6"/><g stroke="#4A2E1C" stroke-width="4.5" stroke-linejoin="round" stroke-linecap="round"><circle cx="24" cy="60" r="12" fill="#8A5A2B" /><circle cx="96" cy="60" r="12" fill="#8A5A2B" /><circle cx="24" cy="60" r="5" fill="#F3C9A0" stroke="none"/><circle cx="96" cy="60" r="5" fill="#F3C9A0" stroke="none"/><circle cx="60" cy="58" r="35" fill="#8A5A2B" /><path d="M60 42Q44 30 37 46Q33 60 44 66Q40 88 60 90Q80 88 76 66Q87 60 83 46Q76 30 60 42Z" fill="#F3C9A0" stroke-width="3.5"/><circle cx="49" cy="55" r="3.2" fill="#4A2E1C" stroke="none"/><circle cx="71" cy="55" r="3.2" fill="#4A2E1C" stroke="none"/><circle cx="57" cy="68" r="1.6" fill="#4A2E1C" stroke="none"/><circle cx="63" cy="68" r="1.6" fill="#4A2E1C" stroke="none"/><path d="M50 76Q60 84 70 76" fill="none" stroke="#4A2E1C" stroke-width="3.2" /></g></svg>`,
  '虎': `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 120" width="120" height="120" aria-hidden="true"><rect x="1.5" y="1.5" width="117" height="117" rx="30" fill="#FFF3CF"/><g stroke="#4A2E1C" stroke-width="4.5" stroke-linejoin="round" stroke-linecap="round"><circle cx="32" cy="32" r="12" fill="#F6A23C" /><circle cx="88" cy="32" r="12" fill="#F6A23C" /><circle cx="32" cy="32" r="5" fill="#FFE2B0" stroke="none"/><circle cx="88" cy="32" r="5" fill="#FFE2B0" stroke="none"/><circle cx="60" cy="62" r="36" fill="#F6A23C" /><path d="M60 28V42M48 30L51 41M72 30L69 41" fill="none" stroke="#4A2E1C" stroke-width="4.5" /><path d="M25 58H37M26 70H36M95 58H83M94 70H84" fill="none" stroke="#4A2E1C" stroke-width="4.5" /><ellipse cx="60" cy="77" rx="15" ry="11" fill="#fff" transform="rotate(0 60 77)" stroke-width="3.5"/><path d="M55 70H65L60 76Z" fill="#F47C9A" stroke-width="3"/><path d="M60 76V80M54 82Q60 86 66 82" fill="none" stroke="#4A2E1C" stroke-width="3" /><circle cx="46" cy="56" r="3.2" fill="#4A2E1C" stroke="none"/><circle cx="74" cy="56" r="3.2" fill="#4A2E1C" stroke="none"/></g></svg>`,
  '笛': `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 120" width="120" height="120" aria-hidden="true"><rect x="1.5" y="1.5" width="117" height="117" rx="30" fill="#E6E4F6"/><g stroke="#4A2E1C" stroke-width="4.5" stroke-linejoin="round" stroke-linecap="round"><g transform="rotate(-40 60 60)"><rect x="10" y="51" width="100" height="18" rx="6" fill="#E8C27A" /><rect x="10" y="51" width="16" height="18" rx="4" fill="#C98B52" /><circle cx="40" cy="60" r="3" fill="#4A2E1C" stroke="none"/><circle cx="54" cy="60" r="3" fill="#4A2E1C" stroke="none"/><circle cx="68" cy="60" r="3" fill="#4A2E1C" stroke="none"/><circle cx="82" cy="60" r="3" fill="#4A2E1C" stroke="none"/><circle cx="96" cy="60" r="3" fill="#4A2E1C" stroke="none"/></g><path d="M26 34V16L40 12V30" fill="none" stroke="#4A2E1C" stroke-width="3.4" /><ellipse cx="22" cy="35" rx="5" ry="4" fill="#4A2E1C" transform="rotate(-20 22 35)" stroke="none"/><ellipse cx="36" cy="31" rx="5" ry="4" fill="#4A2E1C" transform="rotate(-20 36 31)" stroke="none"/><path d="M92 92V78" fill="none" stroke="#4A2E1C" stroke-width="3.4" /><ellipse cx="88" cy="93" rx="5" ry="4" fill="#4A2E1C" transform="rotate(-20 88 93)" stroke="none"/></g></svg>`,
  '鼓': `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 120" width="120" height="120" aria-hidden="true"><rect x="1.5" y="1.5" width="117" height="117" rx="30" fill="#FCEBD6"/><g stroke="#4A2E1C" stroke-width="4.5" stroke-linejoin="round" stroke-linecap="round"><path d="M34 86L26 106M86 86L94 106" fill="none" stroke="#4A2E1C" stroke-width="6" /><path d="M24 42H96V80Q96 92 60 92Q24 92 24 80Z" fill="#C94A40" /><ellipse cx="60" cy="42" rx="36" ry="12" fill="#F6EAD3" transform="rotate(0 60 42)" /><circle cx="30" cy="59" r="2.6" fill="#4A2E1C" stroke="none"/><circle cx="42" cy="63" r="2.6" fill="#4A2E1C" stroke="none"/><circle cx="54" cy="65" r="2.6" fill="#4A2E1C" stroke="none"/><circle cx="66" cy="65" r="2.6" fill="#4A2E1C" stroke="none"/><circle cx="78" cy="63" r="2.6" fill="#4A2E1C" stroke="none"/><circle cx="90" cy="59" r="2.6" fill="#4A2E1C" stroke="none"/><path d="M22 12L50 38" fill="none" stroke="#4A2E1C" stroke-width="13" /><path d="M22 12L50 38" fill="none" stroke="#E8C27A" stroke-width="4" /><path d="M98 12L70 38" fill="none" stroke="#4A2E1C" stroke-width="13" /><path d="M98 12L70 38" fill="none" stroke="#E8C27A" stroke-width="4" /></g></svg>`,
  '琴': `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 120" width="120" height="120" aria-hidden="true"><rect x="1.5" y="1.5" width="117" height="117" rx="30" fill="#E6F2E1"/><g stroke="#4A2E1C" stroke-width="4.5" stroke-linejoin="round" stroke-linecap="round"><g transform="rotate(-18 60 60)"><rect x="8" y="42" width="104" height="36" rx="10" fill="#C98B52" /><path d="M16 50H104M16 57H104M16 64H104M16 71H104" fill="none" stroke="#fff" stroke-width="2.2" /><path d="M34 46L38 54H30Z" fill="#F6EAD3" stroke-width="2.6"/><path d="M52 53L56 61H48Z" fill="#F6EAD3" stroke-width="2.6"/><path d="M70 60L74 68H66Z" fill="#F6EAD3" stroke-width="2.6"/><path d="M88 67L92 75H84Z" fill="#F6EAD3" stroke-width="2.6"/></g></g></svg>`,
  '芋': `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 120" width="120" height="120" aria-hidden="true"><rect x="1.5" y="1.5" width="117" height="117" rx="30" fill="#FFF0D6"/><g stroke="#4A2E1C" stroke-width="4.5" stroke-linejoin="round" stroke-linecap="round"><path d="M46 30Q40 22 46 14M64 28Q58 20 64 12" fill="none" stroke="#4A2E1C" stroke-width="3.5" /><path d="M12 72Q20 46 54 42Q90 38 108 54Q98 84 64 90Q28 96 12 72Z" fill="#B5477A" /><path d="M30 62Q46 52 64 52" fill="none" stroke="#DDA0BF" stroke-width="3.4" /><circle cx="74" cy="70" r="2" fill="#4A2E1C" stroke="none"/><circle cx="54" cy="76" r="2" fill="#4A2E1C" stroke="none"/><circle cx="88" cy="60" r="2" fill="#4A2E1C" stroke="none"/></g></svg>`,
  '梨': `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 120" width="120" height="120" aria-hidden="true"><rect x="1.5" y="1.5" width="117" height="117" rx="30" fill="#E6F2E1"/><g stroke="#4A2E1C" stroke-width="4.5" stroke-linejoin="round" stroke-linecap="round"><path d="M60 30V14" fill="none" stroke="#4A2E1C" stroke-width="6" /><ellipse cx="74" cy="20" rx="11" ry="5.5" fill="#7BC47B" transform="rotate(-25 74 20)" /><circle cx="60" cy="66" r="37" fill="#E8C96A" /><circle cx="44" cy="56" r="1.8" fill="#B8923A" stroke="none"/><circle cx="70" cy="50" r="1.8" fill="#B8923A" stroke="none"/><circle cx="78" cy="72" r="1.8" fill="#B8923A" stroke="none"/><circle cx="52" cy="82" r="1.8" fill="#B8923A" stroke="none"/><circle cx="62" cy="64" r="1.8" fill="#B8923A" stroke="none"/><circle cx="40" cy="74" r="1.8" fill="#B8923A" stroke="none"/><circle cx="68" cy="90" r="1.8" fill="#B8923A" stroke="none"/><path d="M34 58Q36 46 46 40" fill="none" stroke="#fff" stroke-width="3.4" /></g></svg>`,
  '菜': `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 120" width="120" height="120" aria-hidden="true"><rect x="1.5" y="1.5" width="117" height="117" rx="30" fill="#FFF3CF"/><g stroke="#4A2E1C" stroke-width="4.5" stroke-linejoin="round" stroke-linecap="round"><ellipse cx="38" cy="46" rx="17" ry="25" fill="#5FAE5A" transform="rotate(-18 38 46)" /><ellipse cx="82" cy="46" rx="17" ry="25" fill="#5FAE5A" transform="rotate(18 82 46)" /><ellipse cx="60" cy="40" rx="18" ry="27" fill="#6CBF5F" transform="rotate(0 60 40)" /><path d="M60 26V62M38 34L44 60M82 34L76 60" fill="none" stroke="#3F8A4A" stroke-width="3" /><path d="M38 64Q60 56 82 64L73 100Q60 107 47 100Z" fill="#F5F9EA" /><path d="M54 70L56 98M66 70L64 98" fill="none" stroke="#C9D9B0" stroke-width="3" /></g></svg>`,
  '根': `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 120" width="120" height="120" aria-hidden="true"><defs><clipPath id="vcne"><rect x="3.7" y="3.7" width="112.6" height="112.6" rx="28"/></clipPath></defs><rect x="1.5" y="1.5" width="117" height="117" rx="30" fill="#DFF0F6"/><g stroke="#4A2E1C" stroke-width="4.5" stroke-linejoin="round" stroke-linecap="round"><g clip-path="url(#vcne)"><rect x="-4" y="48" width="128" height="80" rx="0" fill="#B9773F" /></g><path d="M60 60L38 82" fill="none" stroke="#4A2E1C" stroke-width="13" /><path d="M60 60L38 82" fill="none" stroke="#F6EAD3" stroke-width="4" /><path d="M60 72L84 94" fill="none" stroke="#4A2E1C" stroke-width="13" /><path d="M60 72L84 94" fill="none" stroke="#F6EAD3" stroke-width="4" /><path d="M60 56L82 68" fill="none" stroke="#4A2E1C" stroke-width="13" /><path d="M60 56L82 68" fill="none" stroke="#F6EAD3" stroke-width="4" /><path d="M60 84L46 104" fill="none" stroke="#4A2E1C" stroke-width="13" /><path d="M60 84L46 104" fill="none" stroke="#F6EAD3" stroke-width="4" /><path d="M60 48V98" fill="none" stroke="#4A2E1C" stroke-width="15" /><path d="M60 48V98" fill="none" stroke="#F6EAD3" stroke-width="6" /><path d="M60 48V28" fill="none" stroke="#4A2E1C" stroke-width="14" /><path d="M60 48V28" fill="none" stroke="#6CBF5F" stroke-width="5" /><ellipse cx="48" cy="24" rx="11" ry="6" fill="#8FD06A" transform="rotate(25 48 24)" /><ellipse cx="72" cy="24" rx="11" ry="6" fill="#8FD06A" transform="rotate(-25 72 24)" /><path d="M8 48H50M70 48H112" fill="none" stroke="#4A2E1C" stroke-width="4.5" /></g></svg>`,
  '枝': `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 120" width="120" height="120" aria-hidden="true"><rect x="1.5" y="1.5" width="117" height="117" rx="30" fill="#E3F1FA"/><g stroke="#4A2E1C" stroke-width="4.5" stroke-linejoin="round" stroke-linecap="round"><path d="M58 72L62 44" fill="none" stroke="#4A2E1C" stroke-width="13" /><path d="M58 72L62 44" fill="none" stroke="#8A5A2B" stroke-width="4" /><path d="M78 52L98 62" fill="none" stroke="#4A2E1C" stroke-width="13" /><path d="M78 52L98 62" fill="none" stroke="#8A5A2B" stroke-width="4" /><path d="M12 98Q52 82 100 30" fill="none" stroke="#4A2E1C" stroke-width="15" /><path d="M12 98Q52 82 100 30" fill="none" stroke="#8A5A2B" stroke-width="6" /><ellipse cx="62" cy="34" rx="8" ry="13" fill="#7BC47B" transform="rotate(8 62 34)" /><ellipse cx="101" cy="64" rx="11" ry="7" fill="#7BC47B" transform="rotate(15 101 64)" /><ellipse cx="103" cy="26" rx="7" ry="12" fill="#7BC47B" transform="rotate(42 103 26)" /><ellipse cx="34" cy="76" rx="7" ry="12" fill="#8FD06A" transform="rotate(-25 34 76)" /></g></svg>`,
  '芽': `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 120" width="120" height="120" aria-hidden="true"><rect x="1.5" y="1.5" width="117" height="117" rx="30" fill="#FFF3CF"/><g stroke="#4A2E1C" stroke-width="4.5" stroke-linejoin="round" stroke-linecap="round"><path d="M16 102Q60 62 104 102Z" fill="#B9773F" /><path d="M60 84V54" fill="none" stroke="#4A2E1C" stroke-width="14" /><path d="M60 84V54" fill="none" stroke="#6CBF5F" stroke-width="5" /><path d="M60 56Q34 58 28 34Q56 30 60 56Z" fill="#8FD06A" /><path d="M60 56Q86 58 92 34Q64 30 60 56Z" fill="#8FD06A" /><path d="M10 102H110" fill="none" stroke="#4A2E1C" stroke-width="4.5" /><path d="M96 54Q92.25 59.5 92.25 61.5Q92.25 65.25 96 65.25Q99.75 65.25 99.75 61.5Q99.75 59.5 96 54Z" fill="#6FB4E8" stroke-width="3"/><path d="M24 60Q21 64.4 21 66Q21 69 24 69Q27 69 27 66Q27 64.4 24 60Z" fill="#6FB4E8" stroke-width="3"/></g></svg>`,
  '実': `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 120" width="120" height="120" aria-hidden="true"><rect x="1.5" y="1.5" width="117" height="117" rx="30" fill="#FDE7EA"/><g stroke="#4A2E1C" stroke-width="4.5" stroke-linejoin="round" stroke-linecap="round"><path d="M62 18Q44 38 40 62M62 18Q78 38 82 58" fill="none" stroke="#4A2E1C" stroke-width="3.8" /><ellipse cx="76" cy="18" rx="13" ry="7" fill="#7BC47B" transform="rotate(-15 76 18)" /><circle cx="40" cy="80" r="19" fill="#E5484D" /><circle cx="82" cy="76" r="19" fill="#E5484D" /><path d="M30 76Q32 68 38 66M72 72Q74 64 80 62" fill="none" stroke="#fff" stroke-width="3.2" /></g></svg>`,
  '種': `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 120" width="120" height="120" aria-hidden="true"><rect x="1.5" y="1.5" width="117" height="117" rx="30" fill="#E6F2E1"/><g stroke="#4A2E1C" stroke-width="4.5" stroke-linejoin="round" stroke-linecap="round"><ellipse cx="24" cy="88" rx="7.5" ry="11" fill="#C98B52" transform="rotate(-30 24 88)" /><ellipse cx="98" cy="86" rx="7.5" ry="11" fill="#C98B52" transform="rotate(25 98 86)" /><path d="M60 46V28" fill="none" stroke="#4A2E1C" stroke-width="13" /><path d="M60 46V28" fill="none" stroke="#6CBF5F" stroke-width="4" /><ellipse cx="51" cy="23" rx="8" ry="4.5" fill="#8FD06A" transform="rotate(30 51 23)" stroke-width="3.4"/><ellipse cx="69" cy="23" rx="8" ry="4.5" fill="#8FD06A" transform="rotate(-30 69 23)" stroke-width="3.4"/><path d="M60 42Q86 68 60 104Q34 68 60 42Z" fill="#C98B52" /><path d="M60 58V92" fill="none" stroke="#8A5A2B" stroke-width="3" /></g></svg>`,
  '稲': `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 120" width="120" height="120" aria-hidden="true"><rect x="1.5" y="1.5" width="117" height="117" rx="30" fill="#DFF0F6"/><g stroke="#4A2E1C" stroke-width="4.5" stroke-linejoin="round" stroke-linecap="round"><path d="M42 94Q26 72 22 50" fill="none" stroke="#4A2E1C" stroke-width="13" /><path d="M42 94Q26 72 22 50" fill="none" stroke="#7BC47B" stroke-width="4" /><path d="M42 106Q44 52 74 28" fill="none" stroke="#4A2E1C" stroke-width="13" /><path d="M42 106Q44 52 74 28" fill="none" stroke="#C9A24A" stroke-width="4" /><ellipse cx="82" cy="30" rx="5" ry="8" fill="#FFD45A" transform="rotate(60 82 30)" stroke-width="3"/><ellipse cx="90" cy="40" rx="5" ry="8" fill="#FFD45A" transform="rotate(30 90 40)" stroke-width="3"/><ellipse cx="94" cy="52" rx="5" ry="8" fill="#FFD45A" transform="rotate(10 94 52)" stroke-width="3"/><ellipse cx="94" cy="65" rx="5" ry="8" fill="#FFD45A" transform="rotate(-5 94 65)" stroke-width="3"/><ellipse cx="90" cy="78" rx="5" ry="8" fill="#FFD45A" transform="rotate(-20 90 78)" stroke-width="3"/><ellipse cx="80" cy="44" rx="5" ry="8" fill="#FFD45A" transform="rotate(40 80 44)" stroke-width="3"/><ellipse cx="83" cy="57" rx="5" ry="8" fill="#FFD45A" transform="rotate(15 83 57)" stroke-width="3"/><ellipse cx="82" cy="70" rx="5" ry="8" fill="#FFD45A" transform="rotate(0 82 70)" stroke-width="3"/></g></svg>`,
  '煙': `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 120" width="120" height="120" aria-hidden="true"><rect x="1.5" y="1.5" width="117" height="117" rx="30" fill="#E3EEF9"/><g stroke="#4A2E1C" stroke-width="4.5" stroke-linejoin="round" stroke-linecap="round"><path d="M52 60Q40 58 42 48Q44 40 52 40Q50 28 62 26Q60 12 76 14Q92 14 90 30Q100 36 94 46Q90 54 80 50Q76 62 64 58Q58 62 52 60Z" fill="#D5DCE6" /><rect x="46" y="72" width="28" height="36" rx="2" fill="#C94A40" /><rect x="42" y="64" width="36" height="11" rx="2" fill="#A9713F" /><path d="M46 88H74M60 76V88M52 88V100" fill="none" stroke="#8A2F28" stroke-width="3" /></g></svg>`,
  '霧': `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 120" width="120" height="120" aria-hidden="true"><rect x="1.5" y="1.5" width="117" height="117" rx="30" fill="#DCE6F7"/><g stroke="#4A2E1C" stroke-width="4.5" stroke-linejoin="round" stroke-linecap="round"><path d="M20 100L38 44L56 100Z" fill="#8FAE7A" /><path d="M58 100L80 30L102 100Z" fill="#7A9C68" /><path d="M12 56H74" fill="none" stroke="#4A2E1C" stroke-width="16" /><path d="M12 56H74" fill="none" stroke="#fff" stroke-width="7" /><path d="M42 76H108" fill="none" stroke="#4A2E1C" stroke-width="16" /><path d="M42 76H108" fill="none" stroke="#fff" stroke-width="7" /><path d="M16 96H72" fill="none" stroke="#4A2E1C" stroke-width="16" /><path d="M16 96H72" fill="none" stroke="#fff" stroke-width="7" /></g></svg>`,
  '泡': `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 120" width="120" height="120" aria-hidden="true"><rect x="1.5" y="1.5" width="117" height="117" rx="30" fill="#DFF0F6"/><g stroke="#4A2E1C" stroke-width="4.5" stroke-linejoin="round" stroke-linecap="round"><circle cx="44" cy="72" r="27" fill="#EAF6FF" /><circle cx="86" cy="44" r="19" fill="#EAF6FF" /><circle cx="90" cy="90" r="11" fill="#EAF6FF" stroke-width="3.5"/><circle cx="30" cy="28" r="9" fill="#EAF6FF" stroke-width="3.2"/><path d="M28 64Q32 54 42 50M76 38Q79 31 86 30" fill="none" stroke="#fff" stroke-width="3.4" /><circle cx="56" cy="84" r="3" fill="#fff" stroke="none"/><circle cx="94" cy="50" r="2.4" fill="#fff" stroke="none"/></g></svg>`,
  '涙': `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 120" width="120" height="120" aria-hidden="true"><rect x="1.5" y="1.5" width="117" height="117" rx="30" fill="#DFF0F6"/><g stroke="#4A2E1C" stroke-width="4.5" stroke-linejoin="round" stroke-linecap="round"><path d="M30 34L24 24M46 26L43 15M74 26L77 15M90 34L96 24" fill="none" stroke="#4A2E1C" stroke-width="3.4" /><path d="M12 54Q60 14 108 54Q60 88 12 54Z" fill="#fff" /><circle cx="60" cy="52" r="16" fill="#6B3F22" /><circle cx="60" cy="52" r="6.5" fill="#4A2E1C" stroke="none"/><circle cx="54" cy="46" r="3" fill="#fff" stroke="none"/><path d="M86 70Q80 78.8 80 82Q80 88 86 88Q92 88 92 82Q92 78.8 86 70Z" fill="#6FB4E8" stroke-width="3.5"/></g></svg>`,
  '汗': `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 120" width="120" height="120" aria-hidden="true"><rect x="1.5" y="1.5" width="117" height="117" rx="30" fill="#FFF0D6"/><g stroke="#4A2E1C" stroke-width="4.5" stroke-linejoin="round" stroke-linecap="round"><circle cx="60" cy="62" r="42" fill="#FFD45A" /><ellipse cx="36" cy="76" rx="7" ry="4.5" fill="#FF9D7A" transform="rotate(0 36 76)" stroke="none"/><ellipse cx="84" cy="76" rx="7" ry="4.5" fill="#FF9D7A" transform="rotate(0 84 76)" stroke="none"/><path d="M34 55L48 50M86 55L72 50" fill="none" stroke="#4A2E1C" stroke-width="4.5" /><path d="M40 64Q45 69 50 64M70 64Q75 69 80 64" fill="none" stroke="#4A2E1C" stroke-width="3.6" /><ellipse cx="60" cy="86" rx="9" ry="7.5" fill="#B9431C" transform="rotate(0 60 86)" stroke-width="3.4"/><ellipse cx="60" cy="90" rx="5" ry="3" fill="#F47C9A" transform="rotate(0 60 90)" stroke="none"/><path d="M34 26Q29.125 33.15 29.125 35.75Q29.125 40.625 34 40.625Q38.875 40.625 38.875 35.75Q38.875 33.15 34 26Z" fill="#6FB4E8" stroke-width="3.5"/><path d="M60 24Q56.25 29.5 56.25 31.5Q56.25 35.25 60 35.25Q63.75 35.25 63.75 31.5Q63.75 29.5 60 24Z" fill="#6FB4E8" stroke-width="3.2"/><path d="M88 34Q82.375 42.25 82.375 45.25Q82.375 50.875 88 50.875Q93.625 50.875 93.625 45.25Q93.625 42.25 88 34Z" fill="#6FB4E8" stroke-width="3.5"/><path d="M96 66Q91.875 72.05 91.875 74.25Q91.875 78.375 96 78.375Q100.125 78.375 100.125 74.25Q100.125 72.05 96 66Z" fill="#6FB4E8" stroke-width="3.2"/><path d="M24 58Q20.25 63.5 20.25 65.5Q20.25 69.25 24 69.25Q27.75 69.25 27.75 65.5Q27.75 63.5 24 58Z" fill="#6FB4E8" stroke-width="3.2"/></g></svg>`,
  '血': `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 120" width="120" height="120" aria-hidden="true"><rect x="1.5" y="1.5" width="117" height="117" rx="30" fill="#FDE7EA"/><g stroke="#4A2E1C" stroke-width="4.5" stroke-linejoin="round" stroke-linecap="round"><path d="M60 12Q28 54 28 74Q28 104 60 104Q92 104 92 74Q92 54 60 12Z" fill="#E5484D" /><path d="M40 76Q40 90 54 94" fill="none" stroke="#fff" stroke-width="3.6" /><path d="M98 30Q93.875 36.05 93.875 38.25Q93.875 42.375 98 42.375Q102.125 42.375 102.125 38.25Q102.125 36.05 98 30Z" fill="#E5484D" stroke-width="3"/><path d="M20 84Q16.625 88.95 16.625 90.75Q16.625 94.125 20 94.125Q23.375 94.125 23.375 90.75Q23.375 88.95 20 84Z" fill="#E5484D" stroke-width="3"/></g></svg>`
};
const vcpic = c => VCSVG[c] || vpic(c);
// 대문 카드에 함께 보일 일본어 대표 읽기 한 쌍(훈독 · 음독). 2026-12-15 빛나님: "우리어플은 일본어한자를 가르켜주는 어플이니까 일본어를 넣어줘"
// 木은 사전 차례가 ボク·モク라 [3][0]만 쓰면 ボク가 나오는데, 실제로 가장 많이 쓰는 읽기는 モク(木曜日·木造)라 그것을 쓴다
const VCRD = { '日': ['ひ', 'ニチ'], '山': ['やま', 'サン'], '木': ['き', 'モク'], '月': ['つき', 'ゲツ'], '火': ['ひ', 'カ'], '水': ['みず', 'スイ'], '川': ['かわ', 'セン'], '田': ['た', 'デン'], '口': ['くち', 'コウ'],
  '雨': ['あめ', 'ウ'], '目': ['め', 'モク'], '門': ['もん', 'モン'], '人': ['ひと', 'ジン'], '大': ['おお', 'ダイ'], '土': ['つち', 'ド'], '車': ['くるま', 'シャ'], '米': ['こめ', 'ベイ'], '森': ['もり', 'シン'], '竹': ['たけ', 'チク'], '本': ['ほん', 'ホン'], '円': ['えん', 'エン'],
  '星': ['ほし', 'セイ'], '花': ['はな', 'カ'], '雲': ['くも', 'ウン'], '魚': ['さかな', 'ギョ'], '鳥': ['とり', 'チョウ'], '犬': ['いぬ', 'ケン'], '手': ['て', 'シュ'], '耳': ['みみ', 'ジ'], '心': ['こころ', 'シン'], '家': ['いえ', 'カ'], '傘': ['かさ', 'サン'], '戸': ['と', 'コ'], '卵': ['たまご', 'ラン'], '茶': ['ちゃ', 'チャ'], '肉': ['にく', 'ニク'], '雪': ['ゆき', 'セツ'], '海': ['うみ', 'カイ'], '島': ['しま', 'トウ'], '石': ['いし', 'セキ'], '金': ['かね', 'キン'], '王': ['おう', 'オウ'],
  '猫': ['ねこ', 'ビョウ'], '牛': ['うし', 'ギュウ'], '虫': ['むし', 'チュウ'], '足': ['あし', 'ソク'], '歯': ['は', 'シ'], '力': ['ちから', 'リョク'], '葉': ['は', 'ヨウ'], '草': ['くさ', 'ソウ'], '豆': ['まめ', 'トウ'], '窓': ['まど', 'ソウ'], '机': ['つくえ', 'キ'], '箱': ['はこ', 'ソウ'], '鍵': ['かぎ', 'ケン'], '紙': ['かみ', 'シ'], '糸': ['いと', 'シ'], '服': ['ふく', 'フク'], '靴': ['くつ', 'カ'], '袋': ['ふくろ', 'タイ'], '夜': ['よる', 'ヤ'], '朝': ['あさ', 'チョウ'], '虹': ['にじ', 'コウ'],
  '飯': ['めし', 'ハン'], '酒': ['さけ', 'シュ'], '氷': ['こおり', 'ヒョウ'], '船': ['ふね', 'セン'], '橋': ['はし', 'キョウ'], '道': ['みち', 'ドウ'], '音': ['おと', 'オン'], '絵': ['え', 'エ'], '時': ['とき', 'ジ'], '羊': ['ひつじ', 'ヨウ'], '豚': ['ぶた', 'トン'], '亀': ['かめ', 'キ'], '桜': ['さくら', 'オウ'], '松': ['まつ', 'ショウ'], '麦': ['むぎ', 'バク'], '刀': ['かたな', 'トウ'], '弓': ['ゆみ', 'キュウ'], '旗': ['はた', 'キ'], '薬': ['くすり', 'ヤク'], '湯': ['ゆ', 'トウ'], '皿': ['さら', 'ベイ'],
  '夕': ['ゆう', 'セキ'], '炎': ['ほのお', 'エン'], '灯': ['ひ', 'トウ'], '谷': ['たに', 'コク'], '岩': ['いわ', 'ガン'], '林': ['はやし', 'リン'], '休': ['やすむ', 'キュウ'], '眉': ['まゆ', 'ビ'], '自': ['じ', 'ジ'], '貝': ['かい', 'バイ'], '角': ['つの', 'カク'], '羽': ['はね', 'ウ'], '鳴': ['なく', 'メイ'], '巣': ['す', 'ソウ'], '果': ['はたす', 'カ'], '串': ['くし', 'カン'], '臼': ['うす', 'キュウ'], '釜': ['かま', 'フ'], '筆': ['ふで', 'ヒツ'], '衣': ['ころも', 'イ'], '舟': ['ふね', 'シュウ'],
  '馬': ['うま', 'バ'], '象': ['ぞう', 'ゾウ'], '熊': ['くま', 'ユウ'], '蜂': ['はち', 'ホウ'], '鯨': ['くじら', 'ゲイ'], '蛇': ['へび', 'ジャ'], '春': ['はる', 'シュン'], '夏': ['なつ', 'カ'], '秋': ['あき', 'シュウ'], '冬': ['ふゆ', 'トウ'], '風': ['かぜ', 'フウ'], '波': ['なみ', 'ハ'], '空': ['そら', 'クウ'], '陽': ['ひ', 'ヨウ'], '雷': ['らい', 'ライ'], '桃': ['もも', 'トウ'], '柿': ['かき', 'シ'], '梅': ['うめ', 'バイ'], '塩': ['しお', 'エン'], '油': ['あぶら', 'ユ'], '餅': ['もち', 'ヘイ'], '鍋': ['なべ', 'カ'], '箸': ['はし', 'チョ'], '杯': ['はい', 'ハイ'], '棚': ['たな', 'ホウ'], '鏡': ['かがみ', 'キョウ'], '枕': ['まくら', 'チン'], '帽': ['ぼう', 'ボウ'], '帯': ['おび', 'タイ'], '指': ['ゆび', 'シ'], '針': ['はり', 'シン'], '鐘': ['かね', 'ショウ'], '鈴': ['すず', 'レイ'], '塔': ['とう', 'トウ'], '城': ['しろ', 'ジョウ'], '寺': ['てら', 'ジ'], '店': ['みせ', 'テン'], '港': ['みなと', 'コウ'], '畑': ['はたけ', 'はた'], '笑': ['わらう', 'ショウ'], '泣': ['なく', 'キュウ'], '眠': ['ねむる', 'ミン'], '顔': ['かお', 'ガン'], '髪': ['かみ', 'ハツ'], '骨': ['ほね', 'コツ'], '球': ['たま', 'キュウ'], '輪': ['わ', 'リン'], '矢': ['や', 'シ'], '滝': ['たき', 'ロウ'], '池': ['いけ', 'チ'], '丘': ['おか', 'キュウ'], '鬼': ['おに', 'キ'], '宝': ['たから', 'ホウ'], '扇': ['おうぎ', 'セン'],
  '鹿': ['しか', 'ロク'], '猿': ['さる', 'エン'], '虎': ['とら', 'コ'], '笛': ['ふえ', 'テキ'], '鼓': ['つづみ', 'コ'], '琴': ['こと', 'キン'], '芋': ['いも', 'ウ'], '梨': ['なし', 'リ'], '菜': ['な', 'サイ'], '根': ['ね', 'コン'], '枝': ['えだ', 'シ'], '芽': ['め', 'ガ'], '実': ['み', 'ジツ'], '種': ['たね', 'シュ'], '稲': ['いね', 'トウ'], '煙': ['けむり', 'エン'], '霧': ['きり', 'ム'], '泡': ['あわ', 'ホウ'], '涙': ['なみだ', 'ルイ'], '汗': ['あせ', 'カン'], '血': ['ち', 'ケツ'] };
// 대문 카드에 함께 보일 대표 단어(단어 · 히라가나 · 한국어 뜻). 읽기는 사이트 단어 데이터와 같은 것(日本 にほん, 山道 やまみち, 木曜日 もくようび)
const VCW = { '日': ['日本', 'にほん', '일본'], '山': ['山道', 'やまみち', '산길'], '木': ['木曜日', 'もくようび', '목요일'],
  '月': ['月曜日', 'げつようび', '월요일'], '火': ['花火', 'はなび', '불꽃놀이'], '水': ['水道', 'すいどう', '수도'], '川': ['小川', 'おがわ', '시냇물'], '田': ['水田', 'すいでん', '논'], '口': ['入口', 'いりぐち', '입구'],
  '雨': ['大雨', 'おおあめ', '큰비'], '目': ['目的', 'もくてき', '목적'], '門': ['正門', 'せいもん', '정문'], '人': ['日本人', 'にほんじん', '일본인'], '大': ['大学', 'だいがく', '대학'],
  '土': ['土曜日', 'どようび', '토요일'], '車': ['電車', 'でんしゃ', '전철'], '米': ['新米', 'しんまい', '햅쌀'], '森': ['森林', 'しんりん', '삼림'], '竹': ['竹林', 'ちくりん', '대숲'], '本': ['本屋', 'ほんや', '서점'], '円': ['百円', 'ひゃくえん', '백 엔'],
  '星': ['星座', 'せいざ', '별자리'], '花': ['花見', 'はなみ', '꽃구경'], '雲': ['雨雲', 'あまぐも', '비구름'], '魚': ['金魚', 'きんぎょ', '금붕어'], '鳥': ['小鳥', 'ことり', '작은 새'], '犬': ['子犬', 'こいぬ', '강아지'], '手': ['手紙', 'てがみ', '편지'], '耳': ['耳元', 'みみもと', '귓가'], '心': ['安心', 'あんしん', '안심'], '家': ['家族', 'かぞく', '가족'], '傘': ['雨傘', 'あまがさ', '우산'], '戸': ['井戸', 'いど', '우물'], '卵': ['生卵', 'なまたまご', '날달걀'], '茶': ['紅茶', 'こうちゃ', '홍차'], '肉': ['牛肉', 'ぎゅうにく', '소고기'], '雪': ['大雪', 'おおゆき', '큰눈'], '海': ['海外', 'かいがい', '해외'], '島': ['半島', 'はんとう', '반도'], '石': ['宝石', 'ほうせき', '보석'], '金': ['金曜日', 'きんようび', '금요일'], '王': ['王様', 'おうさま', '임금님'],
  '猫': ['子猫', 'こねこ', '새끼 고양이'], '牛': ['牛乳', 'ぎゅうにゅう', '우유'], '虫': ['虫歯', 'むしば', '충치'], '足': ['足音', 'あしおと', '발소리'], '歯': ['歯医者', 'はいしゃ', '치과'], '力': ['体力', 'たいりょく', '체력'], '葉': ['言葉', 'ことば', '말'], '草': ['草原', 'そうげん', '초원'], '豆': ['豆腐', 'とうふ', '두부'], '窓': ['窓口', 'まどぐち', '창구'], '机': ['机上', 'きじょう', '탁상'], '箱': ['本箱', 'ほんばこ', '책장'], '鍵': ['合鍵', 'あいかぎ', '여벌 열쇠'], '紙': ['表紙', 'ひょうし', '표지'], '糸': ['毛糸', 'けいと', '털실'], '服': ['洋服', 'ようふく', '옷'], '靴': ['靴下', 'くつした', '양말'], '袋': ['手袋', 'てぶくろ', '장갑'], '夜': ['今夜', 'こんや', '오늘 밤'], '朝': ['毎朝', 'まいあさ', '매일 아침'], '虹': ['虹色', 'にじいろ', '무지갯빛'],
  '飯': ['夕飯', 'ゆうはん', '저녁밥'], '酒': ['日本酒', 'にほんしゅ', '일본 술'], '氷': ['氷水', 'こおりみず', '얼음물'], '船': ['船長', 'せんちょう', '선장'], '橋': ['鉄橋', 'てっきょう', '철교'], '道': ['近道', 'ちかみち', '지름길'], '音': ['音楽', 'おんがく', '음악'], '絵': ['絵本', 'えほん', '그림책'], '時': ['時計', 'とけい', '시계'], '羊': ['羊毛', 'ようもう', '양털'], '豚': ['豚肉', 'ぶたにく', '돼지고기'], '亀': ['海亀', 'うみがめ', '바다거북'], '桜': ['夜桜', 'よざくら', '밤 벚꽃'], '松': ['松葉', 'まつば', '솔잎'], '麦': ['小麦', 'こむぎ', '밀'], '刀': ['小刀', 'こがたな', '작은 칼'], '弓': ['弓道', 'きゅうどう', '궁도'], '旗': ['国旗', 'こっき', '국기'], '薬': ['薬局', 'やっきょく', '약국'], '湯': ['湯気', 'ゆげ', '김'], '皿': ['小皿', 'こざら', '작은 접시'],
  '夕': ['夕日', 'ゆうひ', '석양'], '炎': ['炎', 'ほのお', '불꽃'], '灯': ['電灯', 'でんとう', '전등'], '谷': ['谷間', 'たにま', '골짜기'], '岩': ['岩山', 'いわやま', '바위산'], '林': ['松林', 'まつばやし', '솔숲'], '休': ['休む', 'やすむ', '쉬다'], '眉': ['眉毛', 'まゆげ', '눈썹'], '自': ['自分', 'じぶん', '자기'], '貝': ['貝殻', 'かいがら', '조개껍데기'], '角': ['角', 'つの', '뿔'], '羽': ['羽根', 'はね', '깃털'], '鳴': ['鳴く', 'なく', '울다'], '巣': ['巣箱', 'すばこ', '새집'], '果': ['果物', 'くだもの', '과일'], '串': ['串焼き', 'くしやき', '꼬치구이'], '臼': ['石臼', 'いしうす', '맷돌'], '釜': ['釜飯', 'かまめし', '솥밥'], '筆': ['鉛筆', 'えんぴつ', '연필'], '衣': ['衣服', 'いふく', '옷'], '舟': ['小舟', 'こぶね', '작은 배'],
  '馬': ['子馬', 'こうま', '망아지'], '象': ['象', 'ぞう', '코끼리'], '熊': ['白熊', 'しろくま', '흰곰'], '蜂': ['蜂蜜', 'はちみつ', '벌꿀'], '鯨': ['鯨', 'くじら', '고래'], '蛇': ['毒蛇', 'どくへび', '독사'], '春': ['春休み', 'はるやすみ', '봄방학'], '夏': ['夏休み', 'なつやすみ', '여름방학'], '秋': ['秋風', 'あきかぜ', '가을바람'], '冬': ['真冬', 'まふゆ', '한겨울'], '風': ['台風', 'たいふう', '태풍'], '波': ['大波', 'おおなみ', '큰 파도'], '空': ['青空', 'あおぞら', '푸른 하늘'], '陽': ['太陽', 'たいよう', '태양'], '雷': ['雷', 'かみなり', '천둥'], '桃': ['桃色', 'ももいろ', '분홍색'], '柿': ['干し柿', 'ほしがき', '곶감'], '梅': ['梅酒', 'うめしゅ', '매실주'], '塩': ['塩味', 'しおあじ', '소금 맛'], '油': ['油', 'あぶら', '기름'], '餅': ['鏡餅', 'かがみもち', '설 떡'], '鍋': ['土鍋', 'どなべ', '질냄비'], '箸': ['箸置き', 'はしおき', '수저받침'], '杯': ['乾杯', 'かんぱい', '건배'], '棚': ['本棚', 'ほんだな', '책장'], '鏡': ['手鏡', 'てかがみ', '손거울'], '枕': ['枕元', 'まくらもと', '머리맡'], '帽': ['帽子', 'ぼうし', '모자'], '帯': ['帯', 'おび', '허리띠'], '指': ['指輪', 'ゆびわ', '반지'], '針': ['針', 'はり', '바늘'], '鐘': ['鐘', 'かね', '종'], '鈴': ['鈴', 'すず', '방울'], '塔': ['塔', 'とう', '탑'], '城': ['城', 'しろ', '성'], '寺': ['お寺', 'おてら', '절'], '店': ['店員', 'てんいん', '점원'], '港': ['港町', 'みなとまち', '항구 도시'], '畑': ['花畑', 'はなばたけ', '꽃밭'], '笑': ['笑顔', 'えがお', '웃는 얼굴'], '泣': ['泣き虫', 'なきむし', '울보'], '眠': ['居眠り', 'いねむり', '졸기'], '顔': ['丸顔', 'まるがお', '둥근 얼굴'], '髪': ['髪型', 'かみがた', '머리 모양'], '骨': ['骨折', 'こっせつ', '골절'], '球': ['野球', 'やきゅう', '야구'], '輪': ['車輪', 'しゃりん', '바퀴'], '矢': ['矢印', 'やじるし', '화살표'], '滝': ['滝', 'たき', '폭포'], '池': ['池', 'いけ', '연못'], '丘': ['丘', 'おか', '언덕'], '鬼': ['鬼', 'おに', '도깨비'], '宝': ['宝物', 'たからもの', '보물'], '扇': ['扇子', 'せんす', '부채'],
  '鹿': ['子鹿', 'こじか', '아기 사슴'], '猿': ['猿', 'さる', '원숭이'], '虎': ['虎', 'とら', '호랑이'], '笛': ['笛', 'ふえ', '피리'], '鼓': ['太鼓', 'たいこ', '북'], '琴': ['琴', 'こと', '고토'], '芋': ['焼き芋', 'やきいも', '군고구마'], '梨': ['梨', 'なし', '배'], '菜': ['野菜', 'やさい', '채소'], '根': ['根', 'ね', '뿌리'], '枝': ['小枝', 'こえだ', '잔가지'], '芽': ['新芽', 'しんめ', '새싹'], '実': ['木の実', 'このみ', '나무 열매'], '種': ['種', 'たね', '씨앗'], '稲': ['稲', 'いね', '벼'], '煙': ['煙突', 'えんとつ', '굴뚝'], '霧': ['霧', 'きり', '안개'], '泡': ['泡', 'あわ', '거품'], '涙': ['涙', 'なみだ', '눈물'], '汗': ['汗', 'あせ', '땀'], '血': ['血液', 'けつえき', '혈액'] };
// 훈음이 길거나 그림과 다른 글자만 대문에서 쓸 짧은 훈음
const VCHUN = { '滝': '폭포 롱', '畑': '밭 전', '空': '하늘 공' };
// 대문 카드 세 장은 주마다 다음 묶음으로 바뀐다(2026-12-27 사용자). 휴대폰의 오늘 날짜로 고르므로 서버가 필요 없다
const VCSETS = [['日', '山', '木'], ['月', '火', '水'], ['川', '田', '口'], ['雨', '目', '門'], ['人', '大', '本'], ['森', '竹', '米'], ['土', '車', '円'],
  ['星', '花', '雲'], ['魚', '鳥', '犬'], ['手', '耳', '心'], ['家', '傘', '戸'], ['卵', '茶', '肉'], ['雪', '海', '島'], ['石', '金', '王'],
  ['猫', '牛', '虫'], ['足', '歯', '力'], ['葉', '草', '豆'], ['窓', '机', '箱'], ['鍵', '紙', '糸'], ['服', '靴', '袋'], ['夜', '朝', '虹'],
  ['飯', '酒', '氷'], ['船', '橋', '道'], ['音', '絵', '時'], ['羊', '豚', '亀'], ['桜', '松', '麦'], ['刀', '弓', '旗'], ['薬', '湯', '皿'],
  ['夕', '炎', '灯'], ['谷', '岩', '林'], ['休', '眉', '自'], ['貝', '角', '羽'], ['鳴', '巣', '果'], ['串', '臼', '釜'], ['筆', '衣', '舟'],
  ['馬', '象', '熊'], ['蜂', '鯨', '蛇'], ['春', '夏', '秋'], ['冬', '風', '波'], ['空', '陽', '雷'], ['桃', '柿', '梅'], ['塩', '油', '餅'], ['鍋', '箸', '杯'], ['棚', '鏡', '枕'], ['帽', '帯', '指'], ['針', '鐘', '鈴'], ['塔', '城', '寺'], ['店', '港', '畑'], ['笑', '泣', '眠'], ['顔', '髪', '骨'], ['球', '輪', '矢'], ['滝', '池', '丘'], ['鬼', '宝', '扇'],
  ['鹿', '猿', '虎'], ['笛', '鼓', '琴'], ['芋', '梨', '菜'], ['根', '枝', '芽'], ['実', '種', '稲'], ['煙', '霧', '泡'], ['涙', '汗', '血']];
// 출시일부터 7일마다 다음 묶음으로 바뀐다(2026-12-27 사용자: 일주일에 한 번, 내일부터가 아니라 앱 출시일부터).
// VCSTART 에 출시일('2027-03-01' 꼴)을 적으면 그날부터 돌기 시작한다. 비어 있거나 그날이 되기 전에는 첫 묶음(日·山·木)만 보인다
const VCSTART = '';
const vcset = (now = new Date()) => { if (!VCSTART) return VCSETS[0]; const [y, m, d] = VCSTART.split('-').map(Number), n = Math.round((new Date(now.getFullYear(), now.getMonth(), now.getDate()) - new Date(y, m - 1, d)) / 864e5); return n < 0 ? VCSETS[0] : VCSETS[Math.floor(n / 7) % VCSETS.length]; };
const vcrd = c => VCRD[c] || [K[byChar.get(c)][4][0], K[byChar.get(c)][3][0]].map(v => String(v || '').split('.')[0].replace(/-/g, ''));
// 대문 디데이(2026-12-26 사용자: 시작하기 버튼 위 한 줄). 공식 날짜가 아직 안 나와 날짜 뒤에 '(예상)'(사용자) → 공식 공지로 확인되면 뺄 것. 시험일은 7월·12월 첫째 일요일 관례로 적은 것 → 공식 공지가 나오면 여기 날짜를 맞출 것.
// 오늘 이후 가장 가까운 시험일까지 남은 날을 세고, 적어 둔 날짜가 다 지나면 줄을 숨긴다
const VJLPT = ['2027-07-04', '2027-12-05'];
function vdday(now = new Date()) {
  const t0 = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  for (const s of VJLPT) { const [y, m, d] = s.split('-').map(Number), n = Math.round((new Date(y, m - 1, d) - t0) / 864e5); if (n >= 0) return { y, m, d, n }; }
  return null;
}
function vocabCover() {
  document.body.classList.add('vmode');
  const pics = vcset().filter(c => byChar.has(c));
  // 한 번이라도 공부한 사람에게는 '시작하기' 대신 마지막으로 공부한 장과 회독 수가 보이는 버튼(2026-12-17 사용자 결정)
  const cvL = localStorage.getItem('vlast') ? vlastGet() : null, cvOk = cvL && (isK(cvL.l) || (cvL.l >= 1 && cvL.l <= 5));
  const cvDd = vdday();
  const cvSp = `<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M12 0c1.2 7.4 4.6 10.8 12 12-7.4 1.2-10.8 4.6-12 12C10.8 16.6 7.4 13.2 0 12 7.4 10.8 10.8 7.4 12 0Z"/></svg>`;
  const cvCk = `<i class="cvck" aria-hidden="true"><svg viewBox="0 0 12 12" fill="none"><path d="M2 6.4 4.8 9 10 3" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/></svg></i>`;
  const cvAr = `<i class="cvar" aria-hidden="true"><svg viewBox="0 0 20 20" fill="none"><path d="M3 10h13M11 4l6 6-6 6" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/></svg></i>`;
  // 2026-12-17 사용자가 준 시안(대문2.html)대로 다시 만든 대문. 그림은 앱의 연상 그림을 그대로 쓴다
  app.innerHTML = `<div class="vapp vcv2"><i class="cvwash tr" aria-hidden="true"></i><div class="cvin">
    <div class="cvtop cvrise d1"><span class="cvbadge">JLPT 단어 <span id="vcvn">9,000</span>개</span></div>
    <p class="cveye cvrise d2">KIRAKIRA NIHONGO</p>
    <h1 class="cvh cvrise d3">JLPT 단어는<br><em>그림</em>으로<br>외워요</h1>
    <p class="cvsub cvrise d4">한자 그림으로 뜻을 떠올리고,<br>단어와 예문까지 한 번에 외워요.</p>
    <div class="cvgrp"><div class="cvstage"><span class="cvsp s1">${cvSp}</span><span class="cvsp s2">${cvSp}</span><span class="cvsp s3">${cvSp}</span>
      <div class="cvcards">${pics.map(c => { const r = VCHUN[c] || K[byChar.get(c)][6][0] || '', w = VCW[c] || ['', '', '']; return `<figure class="cvcard" data-c="${c}"><div class="cvart">${vcpic(c)}</div>
        <div class="cvrow"><b lang="ja">${c}</b><span><i lang="ja">${esc(vcrd(c)[0])}</i><small>${esc(r)}</small></span></div>
        <div class="cvrow w${w[0].length > 2 ? ' l3' : ''}"><b lang="ja">${esc(w[0])}</b><span><i lang="ja">${esc(w[1])}</i><small>${esc(w[2])}</small></span></div></figure>`; }).join('')}</div></div>
    <ul class="cvpills cvrise d5"><li>${cvCk}연상 그림</li><li>${cvCk}누적 회독</li><li>${cvCk}단어·예문 청취</li></ul></div>
    <i class="cvgap" aria-hidden="true"></i><div class="cvcta cvrise d6">${cvDd ? `<p class="cvdd">${cvDd.y}년 ${cvDd.m}월 ${cvDd.d}일(예상) 시험까지<b>${cvDd.n ? 'D-' + cvDd.n : 'D-DAY'}</b></p>` : ''}${cvOk ? `<a class="cvgo cont" href="${vhref(cvL.l)}/${cvL.i + 1}">${vname(cvL.l)} ${cvL.i + 1}장 · ${(vchPeek(cvL.l, cvL.i).d || 0) + 1}회독째 이어서 하기${cvAr}</a>` : `<a class="cvgo" href="#/vocab">시작하기${cvAr}</a>`}
      <a class="cvhow" href="#/vocab/guide">공부법 보기<svg viewBox="0 0 16 16" fill="none" aria-hidden="true"><path d="M6 3l5 5-5 5" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/></svg></a></div>
    <p class="cvcopy">© KIRAKIRANIHONGO. All rights reserved.</p>
  </div></div>`;
  loadVocab(0, cnt => {
    const n = document.getElementById('vcvn'); if (n) n.textContent = (Object.values(cnt).reduce((a, x) => a + (+x || 0), 0) - VDUP).toLocaleString();
  });
  cvAlign(); setTimeout(cvAlign, 400); setTimeout(cvAlign, 1700);
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(cvAlign);
}
// 가나 카드 예시 단어 알약(.kex): 뜻(한글)과 스피커가 일본어 글자보다 위로 떠 보인다(글꼴마다 글자가 줄 안에서 앉는 높이가 달라서).
// 기기의 실제 글꼴로 잉크 높이를 재서 뜻과 스피커의 세로 가운데를 일본어 글자의 세로 가운데에 맞춘다(2026-12-17 사용자 요청)
function kexAlign() {
  const cx = document.createElement('canvas').getContext('2d');
  const mid = el => { const cs = getComputedStyle(el); cx.font = `${cs.fontStyle} ${cs.fontWeight} ${cs.fontSize} ${cs.fontFamily}`; cx.textBaseline = 'alphabetic'; const m = cx.measureText(el.textContent);
    const p = document.createElement('span'); p.style.cssText = 'display:inline-block;width:0;height:0;vertical-align:baseline'; el.appendChild(p); const y = p.getBoundingClientRect().bottom; p.remove();
    return y - (m.actualBoundingBoxAscent - m.actualBoundingBoxDescent) / 2; };
  document.querySelectorAll('.kex').forEach(k => {
    const b = k.querySelector('b'), s = k.querySelector('span:not(.khl)'), i = k.querySelector('i'); if (!b || !b.getClientRects().length) return;
    const wrap = k.closest('.kinfo2'); if (wrap) wrap.style.gap = '';
    [s, i].forEach(e => { if (e) { e.style.transform = ''; e.style.whiteSpace = 'nowrap'; e.style.flex = '0 0 auto'; } });
    // 창 크기를 바꿔 다시 부를 때도 처음 상태부터 재도록, 앞서 좁은 화면용으로 넣은 인라인 크기·여백을 모두 지운다(2026-12-18)
    k.style.minHeight = ''; k.style.paddingLeft = ''; k.style.paddingRight = ''; k.style.columnGap = '';
    b.style.fontSize = ''; b.style.letterSpacing = ''; if (s) s.style.fontSize = ''; if (i) i.style.fontSize = '';
    if (i && s) {
      // 뒤집히는 중에는 화면 좌표가 눌려 보이므로 배치 폭(offsetWidth)으로 잰다. 알약 높이는 줄이기 전 높이(h0)로 묶어 다른 카드와 같게 둔다
      // 알약은 내용에 맞춰 줄어드는 버튼이라 k.clientWidth 대신 그림 옆에 남는 최대 폭(kinfo2 폭 - 그림 - 간격)을 기준으로 삼는다(2026-12-18)
      const room = () => {
        const c = getComputedStyle(k), bw = parseFloat(c.borderLeftWidth) || 0, im = wrap && wrap.querySelector('.kpic');
        const ws = wrap ? getComputedStyle(wrap) : null, wg = wrap ? (parseFloat(ws.columnGap) || parseFloat(ws.gap) || 0) : 0;
        const avail = wrap ? wrap.clientWidth - (im ? im.offsetWidth : 0) - wg - 2 * bw : k.clientWidth;
        return avail - parseFloat(c.paddingLeft) - parseFloat(c.paddingRight) - 2 * (parseFloat(c.columnGap) || 0);
      };
      // offsetWidth 는 정수로 반올림되어 실제 폭보다 1.5px까지 작게 나올 수 있으므로 2px 여유를 두고 넘침을 판단한다(2026-12-18: 0.2~0.5px 넘침 방지)
      const out = () => b.offsetWidth + s.offsetWidth + i.offsetWidth > room() - 2 + .5;
      const h0 = k.offsetHeight;
      // 긴 예시 단어(ショートケーキ·ちょこれーと)가 알약 밖으로 넘치면 단어 글씨만 1px씩 줄여 한 줄에 담는다(2026-12-18). 일본어 글씨는 12px 아래로 줄이지 않는다(가장 작은 카드 12.4px)
      for (let z = parseFloat(getComputedStyle(b).fontSize); out() && z > 13; ) { b.style.fontSize = (z -= 1) + 'px'; k.style.minHeight = h0 + 'px'; }
      // 그래도 넘치면(320×568 ショートケーキ·ギョロギョロ): 알약 좌우 padding과 간격을 조금 줄이고, 뜻(한글) 글씨를 0.5px씩 12px까지, 그래도 모자라면 스피커도 12px까지 줄인다.
      // 알약 높이·위치는 h0 로 묶어 다른 카드와 같게 두고, 글꼴이 조금 달라도 넘치지 않게 6px 여유를 남긴다
      if (out()) {
        k.style.minHeight = h0 + 'px'; k.style.paddingLeft = k.style.paddingRight = '.5rem'; k.style.columnGap = '.25rem';
        const tight = () => b.offsetWidth + s.offsetWidth + i.offsetWidth > room() - 6 + .5;
        let zs = parseFloat(getComputedStyle(s).fontSize);
        while (tight() && zs > 12) s.style.fontSize = (zs = Math.max(12, zs - .5)) + 'px';
        let zi = parseFloat(getComputedStyle(i).fontSize);
        while (tight() && zi > 12) i.style.fontSize = (zi = Math.max(12, zi - .5)) + 'px';
        // 2026-12-18 320×568 マトリョーシカ: 단어(7자)·뜻(8자)이 둘 다 길면 그림과 알약 사이 간격을 .4rem으로 줄여 알약 폭을 넓히고,
        // 알약 좌우 여백·안쪽 간격을 한 번 더 줄인다. 그래도 모자라면 뜻 글씨를 11px까지 줄여 본다. 일본어 단어는 12.4px 아래로 줄이지 않는다
        if (tight()) {
          if (wrap) wrap.style.gap = '.4rem';
          k.style.paddingLeft = k.style.paddingRight = '.25rem'; k.style.columnGap = '3px';
          const tight2 = () => b.offsetWidth + s.offsetWidth + i.offsetWidth > room() - 2 + .5;
          while (tight2() && zs > 11) s.style.fontSize = (zs = Math.max(11, zs - .5)) + 'px';
        }
      }
    }
    const c = mid(b);
    if (s) { const d = c - mid(s); if (isFinite(d)) s.style.transform = `translateY(${d.toFixed(2)}px)`; }
    if (i) { const r = i.getBoundingClientRect(), d = c - (r.top + r.bottom) / 2; if (isFinite(d)) i.style.transform = `translateY(${d.toFixed(2)}px)`; }
  });
}
// 대문 그림 카드 글자 정렬(2026-12-17 사용자가 그림으로 준 위치): 한자·단어는 왼쪽 칸 가운데(줄 폭의 30% 지점), 읽기와 뜻은 오른쪽 칸 가운데(70% 지점)에
// 서로 가운데 맞춤, 왼쪽 글자의 세로 가운데 = 읽기 위 끝~뜻 아래 끝의 가운데. 글자마다 글꼴 안쪽 빈틈이 달라 상자가 아니라 잉크를 기기의 실제 글꼴로 재서 맞춘다.
// 글자가 길어 서로 닿으면(木曜日) 사이 5px 가 되도록 양쪽으로 똑같이 벌린다.
const CV_L = .3, CV_R = .7, CV_GAP = 5;
function cvAlign() {
  const rows = document.querySelectorAll('.vcv2 .cvrow'); if (!rows.length) return;
  const cx = document.createElement('canvas').getContext('2d');
  // 잉크 상자 [왼쪽, 오른쪽, 위, 아래] (화면 좌표)
  const ink = el => { const cs = getComputedStyle(el), t = [...el.textContent], ls = parseFloat(cs.letterSpacing) || 0; cx.font = `${cs.fontStyle} ${cs.fontWeight} ${cs.fontSize} ${cs.fontFamily}`; cx.textAlign = 'left'; cx.textBaseline = 'alphabetic';
    const f = cx.measureText(t[0]), l = cx.measureText(t[t.length - 1]), all = cx.measureText(el.textContent), r = document.createRange(); r.selectNodeContents(el); const q = r.getBoundingClientRect();
    const p = document.createElement('span'); p.style.cssText = 'display:inline-block;width:0;height:0;vertical-align:baseline'; el.appendChild(p); const y = p.getBoundingClientRect().bottom; p.remove();
    return [q.left - f.actualBoundingBoxLeft, q.right - ls - (l.width - l.actualBoundingBoxRight), y - all.actualBoundingBoxAscent, y + all.actualBoundingBoxDescent]; };
  rows.forEach(row => {
    const b = row.querySelector('b'), i = row.querySelector('i'), s = row.querySelector('small'); if (!b || !i || !s) return;
    [b, i, s].forEach(e => { e.style.transform = ''; });
    const cs = getComputedStyle(row), rr = row.getBoundingClientRect(), L = rr.left + parseFloat(cs.paddingLeft), R = rr.right - parseFloat(cs.paddingRight), W = R - L;
    const kb = ink(b), ki = ink(i), ks = ink(s), wb = kb[1] - kb[0], wi = ki[1] - ki[0], ws = ks[1] - ks[0], wr = Math.max(wi, ws);
    const wd = row.classList.contains('w') ? .02 : 0; // 단어 줄은 글자가 길어 28%·72% 지점
    let cl = L + W * (CV_L - wd), cr = L + W * (CV_R + wd);
    // 2026-12-17 사용자: 山 카드의 やま·뫼 산만 오른쪽으로 한 칸(3px)
    const yama = !wd && row.closest('.cvcard') && row.closest('.cvcard').dataset.c === '山'; if (yama) cr += 3;
    const lack = (cl + wb / 2 + CV_GAP) - (cr - wr / 2); if (lack > 0) { cl -= lack / 2; cr += lack / 2; }
    if (cl - wb / 2 < L) cl = L + wb / 2; if (cr + wr / 2 > R) cr = R - wr / 2;
    const dy = (ki[2] + ks[3]) / 2 - (kb[2] + kb[3]) / 2, v = [cl - (kb[0] + kb[1]) / 2, cr - (ki[0] + ki[1]) / 2, cr - (ks[0] + ks[1]) / 2 + (yama ? 1 : 0)]; // 뫼 산만 1px 더 오른쪽(사용자 요청)
    if (![dy, ...v].every(isFinite)) return;
    b.style.transform = `translate(${v[0].toFixed(2)}px,${dy.toFixed(2)}px)`; i.style.transform = `translateX(${v[1].toFixed(2)}px)`; s.style.transform = `translateX(${v[2].toFixed(2)}px)`;
  });
}

// ---------- 공부법 (#/vocab/guide) ----------
// 한 화면에 한 장씩 넘겨 본다(스크롤 없음): 다음 버튼, 좌우 스와이프, 점 누르기, ←·→ 키
// '이전' 버튼은 없앰(2026-12-13 사용자: 옆으로 밀어 넘길 수 있으니 필요 없음)
const VG = [
  // 2026-12-19 사용자: 1장·2장 내용이 겹친다 → 한 장으로 합침(6장→5장). 설명 줄은 뜻 단위로 끊기게 <br>로 나눔('줄 맞춤이 안 되어 있다')
  ['50개씩 늘려 가며 회독해요', `<div class="vgch"><span><b>1장</b>1~50</span><span><b>2장</b>1~100</span><span><b>3장</b>1~150</span><span class="dots">…</span><span><b>7장</b>301~350</span><span class="rv"><b>13장</b>1~600 전체 복습</span></div>`,
    ['1장은 1~50번, 2장은 1~100번처럼<br><b>50개씩 늘어나고</b> 앞 단어도 다시 봐요.', '300개마다 새 묶음을 시작하고<br>묶음이 끝나면 <b>전체 복습</b> 장이 나와요.', '<b>몰라요</b>를 누른 단어는 다시 나와요.<br>다 맞히면 <b>1회독 끝</b>이에요.', '<b>2회독, 3회독…</b> 원하는 만큼 하고<br>다음 장으로 넘어가요.']],
  ['카드 보는 법', `<div class="vgcard"><span class="vgw" lang="ja">日本</span><span class="vgf">눌러서 뜻 보기</span><div class="vgab"><span class="no">몰라요</span><span class="yes">알아요</span></div></div>`,
    ['한자를 보고 읽기와 뜻을 떠올려요.', '<b>눌러서 뜻 보기</b>로 맞았는지 확인해요.', '알았으면 <b>알아요</b>,<br>헷갈리면 <b>몰라요</b>를 눌러요.', '카드를 오른쪽으로 밀면 알아요,<br>왼쪽으로 밀면 몰라요예요.']],
  ['소리 듣기', `<div class="vgcard"><span class="vgw" lang="ja">日本</span><span class="vgs" lang="ja">日本の夏はとても暑くて、<br>雨も多いです。</span><span class="vgspk">🔊 켜짐 · 🔇 꺼짐</span></div>`,
    ['<b>한자</b>를 누르면 단어 발음이 나와요.', '<b>예문</b>을 누르면 문장을 읽어 줘요.', '카드 위 <b>🔊</b>를 누르면<br>소리를 끄고 켤 수 있어요.']],
  ['그림으로 기억하기', () => `<div class="vgpics">${['日', '本'].filter(c => byChar.has(c)).map(c => `<figure>${vpic(c)}<figcaption><b lang="ja">${c}</b> ${esc(K[byChar.get(c)][6][0])}</figcaption></figure>`).join('')}</div>`,
    ['뜻을 펼치면 단어에 든 한자의<br>연상 그림이 나와요.', '그림을 누르면<br>그 한자의 연상 문장을 볼 수 있어요.', '그림과 함께 떠올리면<br>한자가 오래 기억에 남아요.']],
  ['⚙ 설정으로 보기 바꾸기', () => `<div class="vgset"><p class="vgsh"><span class="vggear">${VGEAR}</span>설정</p>${VT.map(([, t], n) => `<span>${t}<i class="${n === 0 ? 'off' : ''}"></i></span>`).join('')}</div>`,
    ['카드 오른쪽 위 <b>⚙</b>를 누르면<br>설정 창이 열려요.', '<b>히라가나·한글 뜻·예문·연상 그림</b>을<br>하나씩 켜고 꺼요.', '히라가나를 끄면 읽기 연습,<br>한글 뜻을 끄면 뜻 연습이 돼요.', '이 장 기록을 지우고<br>1회독부터 다시 할 수도 있어요.']],
  ['글씨체 바꾸기', () => `<div class="vfts vgfts">${VFT.map(([k, t]) => `<span class="vft"><b class="jf${k || 'base'}" lang="ja">日本</b>${t}</span>`).join('')}</div>`,
    ['카드 오른쪽 위 <b>⚙</b>를 누르면<br>맨 위에서 글씨체를 골라요.', '<b>기본</b>은 획이 또렷한 글씨예요.', '<b>시험지폰트</b>는 시험지처럼<br>획 끝이 뾰족한 글씨예요.', '<b>둥근 글씨</b>는<br>획이 둥글고 부드러운 글씨예요.']],
  // 2026-12-19 사용자 검수 요청: 공부법에 히라가나·가타카나 안내가 없어서 넣음
  ['히라가나·가타카나도 있어요', `<div class="vgch"><span><b>오십음도</b>한눈에 보기</span><span><b>✍ 쓰기 연습</b>따라 쓰기</span><span><b>✓ 테스트</b>외웠는지 확인</span></div>`,
    ['급수 고르기 맨 위에서<br><b>히라가나·가타카나</b>를 골라요.', '카드의 글자를 누르면 소리가 나와요.<br><b>공부하기</b>를 누르면 따라 쓸 수 있어요.', '<b>오십음도</b>로 글자를 한눈에 보고<br><b>테스트</b>로 외웠는지 확인해요.']]
];
function vocabGuide() {
  document.body.classList.add('vmode');
  let i = 0;
  app.innerHTML = `<div class="vapp vguide"><div class="vbar"><a class="vback" href="#/vocab" aria-label="급수 고르기">‹</a><b>공부법</b><span class="sp"></span><a class="vhomeb" href="#/vocab">건너뛰기</a></div>
    <div class="vgbody" id="vgbody"></div>
    <div class="vgdots" id="vgdots">${VG.map((_, n) => `<i data-n="${n}"></i>`).join('')}</div>
    <div class="vbtns one"><button class="btn main" id="vgnext">다음</button></div>
    </div>`;
  const body = document.getElementById('vgbody'), nextB = document.getElementById('vgnext');
  const show = n => {
    i = Math.max(0, Math.min(VG.length - 1, n));
    const [t, pic, lines] = VG[i];
    body.innerHTML = `<p class="vgn">${i + 1} / ${VG.length}</p><h2>${t}</h2><div class="vgpic">${typeof pic === 'function' ? pic() : pic}</div><ol>${lines.map(x => `<li>${x}</li>`).join('')}</ol>`;
    document.querySelectorAll('#vgdots i').forEach((d, n) => d.classList.toggle('on', n === i));
    { // 그림이 들어갈 자리가 모자라면(작은 화면) 그림을 빼고 설명만 보여 준다
      body.classList.remove('t1'); const pc = body.querySelector('.vgpic');
      if (pc.scrollHeight > pc.clientHeight + 2 || body.scrollHeight > body.clientHeight + 1) body.classList.add('t1');
    }
    nextB.textContent = i === VG.length - 1 ? '공부 시작하기' : '다음';
  };
  nextB.onclick = () => i === VG.length - 1 ? (location.hash = '#/vocab') : show(i + 1);
  document.getElementById('vgdots').onclick = e => { const d = e.target.closest('i'); if (d) show(+d.dataset.n); };
  let x0 = null;
  body.addEventListener('pointerdown', e => { x0 = e.clientX; });
  body.addEventListener('pointerup', e => { if (x0 !== null && Math.abs(e.clientX - x0) > 50) show(i + (e.clientX < x0 ? 1 : -1)); x0 = null; });
  vkeys = e => { if (e.key === 'ArrowRight') nextB.click(); else if (e.key === 'ArrowLeft') show(i - 1); };
  show(0);
}

// 뒷면 '그림으로 기억하기': 단어에 든 상용한자마다 연상 그림 타일을 한 줄로 놓고, 고른 한자 하나의 연상 문장만 아래에 보여 준다
// (한자가 여러 개여도 한 화면에 들어가게). 그림은 사이트의 img/{코드포인트}.webp 그대로 → 앱에 같이 넣으면 오프라인 동작
const vhun = c => K[byChar.get(c)][6][0].replace(/\s*[（(].*$/, ''); // 그림 타일·제목에는 괄호 풀이를 뺀 훈음만
// 단어는 통용 자형(剥·頬·叱)으로 적혀 있고 그림은 상용한자표 자형(剝·頰·𠮟)에 있는 글자를 이어 준다(2026-12-30)
const VALT = { '剥': '剝', '頬': '頰', '叱': '𠮟' };
const vpics = w => { const cs = [...w[3], ...[...w[0]].map(c => VALT[c]).filter(c => c && !w[3].includes(c))].filter(c => byChar.has(c)).slice(0, 4); return cs.length ? `<div class="vpics"><div class="vpks">${cs.map((c, n) =>
  `<button class="vpk${n ? '' : ' on'}" data-c="${c}"><img src="img/${c.codePointAt(0).toString(16)}.webp?v=${V}" alt=""><span><b lang="ja">${c}</b> ${esc(vhun(c))}</span></button>`).join('')}</div>
  <div class="vpd"><img class="vbig" id="vbig" src="img/${cs[0].codePointAt(0).toString(16)}.webp?v=${V}" alt=""><div class="vpx"><b class="vpt" id="vpt"><span lang="ja">${cs[0]}</span> ${esc(vhun(cs[0]))}</b><p class="vps" id="vps">${vstory(cs[0])}</p></div></div></div>` : ''; };
const vstory = c => window.PIC && PIC[c] ? flowHTML(PIC[c], 'b', false) : ''; // 회독 카드에서는 사이트 한자 페이지로 넘어가지 않는다('자세히' 없음, 사용자 결정 2026-12-10)

// 카드 뒷면 보기 토글 4개: [저장 키, 이름, 끄면 .vapp 에 붙는 클래스]. 기본은 모두 켜짐. 끈 항목 자리는 남은 항목이 쓴다
// 왕초보 카드 ⚙ 토글: 획순(뒤집으면 큰 글자가 획순 애니메이션으로), 연상 그림
const KVT = [['kstroke', '획순 보기', 'nostroke'], ['kpicon', '연상 그림', 'nokpic']];
const kstrLoad = done => { if (window.KSTR) return done(); const s = document.createElement('script'); s.src = `data/kana-strokes.js?v=${V}`; s.onload = () => { s.remove(); done(); }; document.body.appendChild(s); };
// el(.kword) 안 글자를 획순 그림으로 바꾸고 한 획씩 그린다. 획 시작점에 번호. 다시 부르면 처음부터 다시 그린다
function kstroke(el, c) {
  if (!el || !window.KSTR) return;
  let svg = el.querySelector('.kstr');
  if (!svg) {
    const cs = [...c].filter(x => KSTR[x]); if (!cs.length) return;
    el.innerHTML = `<svg class="kstr" viewBox="0 0 ${109 * cs.length} 109" aria-label="${c} 획순">${cs.map((x, i) => `<g transform="translate(${109 * i} 0)">${KSTR[x].map(d => `<path class="kbg" d="${d}"/>`).join('')}${KSTR[x].map(d => `<path class="kfg" d="${d}"/>`).join('')}</g>`).join('')}</svg>`;
    svg = el.querySelector('.kstr');
  }
  svg.querySelectorAll('.knum').forEach(n => n.remove());
  const fg = [...svg.querySelectorAll('.kfg')]; let t = .15;
  fg.forEach(p => { const L = p.getTotalLength(); p.style.transition = 'none'; p.style.strokeDasharray = L; p.style.strokeDashoffset = L; });
  svg.getBoundingClientRect();
  fg.forEach((p, i) => {
    const L = p.getTotalLength(), dur = Math.max(.2, L / 140), st = p.getPointAtLength(0);
    const n = document.createElementNS('http://www.w3.org/2000/svg', 'text'); n.setAttribute('class', 'knum'); n.setAttribute('x', st.x - 7); n.setAttribute('y', st.y - 4); n.textContent = i + 1; n.style.transitionDelay = t + 's';
    p.parentNode.append(n);
    p.style.transition = `stroke-dashoffset ${dur}s linear ${t}s`; p.style.strokeDashoffset = 0; t += dur + .12;
  });
  svg.getBoundingClientRect(); svg.querySelectorAll('.knum').forEach(n => n.classList.add('on'));
}
const VT = [['vfuri', '히라가나', 'nofuri'], ['vmean', '한글 뜻', 'nomean'], ['vex', '예문', 'noex'], ['vpic', '연상 그림', 'nopic']]; // 한글 뜻은 단어 뜻과 예문 번역을 함께 숨긴다
const vOn = k => localStorage.getItem(k) !== '0';
// 일본어 글씨체(사용자 2026-12-25): localStorage 'vfont' = '' 기본 · 'exam' 시험지폰트(Zen Old Mincho. MS·Yu Mincho 파일은 배포 금지라 넣지 말 것) · 'round' 둥근 글씨(Zen Maru Gothic). 앱에 쓰는 글자만 추린 파일이 fonts/ 에 있고, 고른 글씨체만 받는다
const VFT = [['', '기본'], ['exam', '시험지폰트'], ['round', '둥근 글씨']];
const vFont = () => { const f = localStorage.getItem('vfont'); return f === 'exam' || f === 'round' ? f : ''; };
function vFontSet(f) {
  for (const [k] of VFT) if (k) document.documentElement.classList.toggle('jf-' + k, k === f);
  if (f && document.fonts && document.fonts.load) { const n = f === 'exam' ? 'KiraExam' : 'KiraRound'; Promise.all([400, 700].map(w => document.fonts.load(`${w} 20px ${n}`, '日あ'))).then(() => document.getElementById('vcard') && vfit()).catch(() => {}); }
}
vFontSet(vFont());
const vfontRow = () => `<b class="vsh">일본어 글씨체</b><div class="vfts" id="vfts" role="group" aria-label="일본어 글씨체">${VFT.map(([k, t]) => `<button type="button" class="vft" data-f="${k}" aria-pressed="${k === vFont()}"><b class="jf${k || 'base'}" lang="ja">日本</b>${t}</button>`).join('')}</div>`;
// 단어 글자 크기의 기준 수(--n): 2026-12-18 빛나님 — 1~3글자는 글자 수 그대로의 크게 보이는 크기를 유지하고,
// 4~5글자만 같은 크기(5 기준 = 56.55px)로 보여 준다. 전에는 글자 수를 그대로 나눠(4글자 84cqw/4, 5글자 84cqw/5)
// カンニング이 こじれる보다 20% 작게 나왔고, 5글자로 다 맞추니 名札 같은 2글자까지 절반 가까이 작아졌다.
// 5글자가 카드 폭을 넘지 않는 최대치이므로, 6글자 이상은 글자 수 그대로 그보다 조금씩 작아진다.
// 1글자 단어는 2글자와 같은 크기(--n=2)로 보여 준다(2026-12-18: --n=1이 되어 224px로 커졌던 #68 회귀를 되돌림)
const VWN = n => n < 4 ? Math.max(2, n) : Math.max(5, n);
// 회독 카드 소리 켜기/끄기 (카드 위 🔊 버튼). 끄면 단어를 눌러도, 뜻을 펼쳐도 소리가 나지 않는다
const vSnd = () => localStorage.getItem('vsnd') !== '0';
const vSay = (t, k) => { if (vSnd()) say(t, k); };
// 읽기가 가나 한 글자인 단어(木 き·手 て …)는 가나 카드와 읽기가 같아 같은 파일(가나 카드용 녹음)이 나왔다. 단어 카드에서는 'w:'+읽기 로 만든 단어 목소리 파일을 쓴다(2026-12-30 사용자가 듣고 고름). 가나 카드·오십음도는 그대로
const VWK = new Set('ご き て め せ え く こ し ど に ひ ち け ゆ じ あ た の よ み さ ね わ い お す か ちゃ ま や ほ も は と'.split(' '));
const vWKey = r => VWK.has(r) ? 'w:' + r : undefined;
const vSndBtn = () => `<button class="vsnd${vSnd() ? '' : ' off'}" id="vsnd" aria-pressed="${vSnd()}" aria-label="소리 ${vSnd() ? '끄기' : '켜기'}">${vSnd() ? '🔊' : '🔇'}</button>`;

// ⚙ 아이콘: 앞면 카드 오른쪽 위(발음 버튼 옆)에 두고 보기 설정 창을 연다. 카드를 다시 그릴 때마다 새로 넣으므로 문자열로 둔다
const VGEAR = '<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z"/></svg>';
// 일본어 예문을 낱말·구두점 단위로만 줄바꿈한다: 낱말 중간(暑く/て)에서 끊기지 않게
// Intl.Segmenter 로 낱말을 나누고, 짧은 가나(조사·어미)와 구두점은 앞 낱말에 붙여 덩어리로 만든다
const VSEG = (() => { try { return new Intl.Segmenter('ja', { granularity: 'word' }); } catch (e) { return null; } })();
const jaChunks = s => {
  s = String(s || '');
  if (!VSEG || !/[\u3040-\u30FF\u4E00-\u9FFF]/.test(s)) return [s];
  const out = [];
  for (const { segment } of VSEG.segment(s)) {
    if (!out.length) { out.push(segment); continue; }
    // 짧은 가나(조사·어미: の·は·て·しました)와 구두점은 앞 낱말에 붙여 한 덩어리로 만든다
    if (/^[\u3040-\u309F\u30FC]{1,2}$/.test(segment) || /^[、。，．・！？!?」』）]$/.test(segment)) out[out.length - 1] += segment;
    else out.push(segment);
  }
  return out;
};
// 덩어리마다 끊지 않는 <span> 으로 감싼다: 줄은 덩어리 사이에서만 바뀌고, 낱말 중간(暑く/て)에서는 바뀌지 않는다
const jaSoft = s => jaChunks(s).map(c => `<span class="jch">${esc(c)}</span>`).join('');
// 뒷면 예문([글자, 읽기] 조각들): 같은 덩어리 경계에서 잘라 후리가나(ruby)를 붙인다
// 히라가나 글자만 .kn 으로 감싼다(단어 앱 뒷면 예문 전용, 2026-12-25 사용자: 뒷면은 한자는 그대로 두고 히라가나만 1px 크게, 앞면은 예문 전체 +1). 태그와 읽는 법(<rt>) 안은 건드리지 않는다
const vKn = h => h.replace(/(<rt>.*?<\/rt>)|(<[^>]+>)|([ぁ-ゖゝゞ]+)/g, (m, a, b, k) => k ? `<span class="kn">${k}</span>` : m);
const jaSoften = (segs, ch) => {
  const txt = segs.map(g => g[0]).join(''), chunks = jaChunks(txt), out = [];
  let buf = [], pos = 0, ci = 0; const ends = []; chunks.reduce((a, c) => (ends.push(a + c.length), a + c.length), 0);
  // 낱말 조각(.jsg): 예문이 한 덩어리(.jch 1개)로 나오는 카드에서도 줄을 낱말 경계에서 고르게 나누고,
  // 문장 끝 구두점(。)만 다음 줄로 떨어지지 않게 하기 위해서다(vbal). 읽기(후리가나)가 붙은 조각은 통째로 두어 ruby 를 깨지 않는다
  const piece = ([t, r, u]) => {
    if (u) return `<span class="jsg" style="white-space:nowrap">${rb(u, ch)}</span>`;
    if (r || !VSEG) return `<span class="jsg">${rb([[t, r]], ch)}</span>`;
    const parts = [...VSEG.segment(t)].map(s => s.segment);
    return parts.length < 2 ? `<span class="jsg">${rb([[t, r]], ch)}</span>`
      : parts.map(p => `<span class="jsg">${rb([[p, '']], ch)}</span>`).join('');
  };
  const push = () => { if (buf.length) out.push(`<span class="jch">${buf.map(piece).join('')}</span>`); buf = []; };
  // 셋째 칸이 1인 조각은 앞 조각과 한 낱말이다(["取","と"],["り","",1],["扱","あつか",1]): 후리가나는 한자 위에만 붙이고, 줄은 낱말 중간에서 바꾸지 않는다(2026-12-30)
  const units = [];
  for (const g of segs) { if (g[2] && units.length) units[units.length - 1].push(g); else units.push([g]); }
  for (const un of units) {
    if (un.length > 1) {
      const w = un.map(g => g[0]).join('');
      buf.push([w, '', un.map(g => [g[0], g[1]])]); pos += w.length;
      if (ci < ends.length && pos >= ends[ci]) { push(); while (ci < ends.length && pos >= ends[ci]) ci++; }
      continue;
    }
    const [t, r] = un[0];
    let rest = t, r0 = r;
    while (rest.length) {
      const room = ci < ends.length ? ends[ci] - pos : Infinity;
      // 후리가나가 붙은 조각(天気予報 てんきよほう)은 낱말 경계가 안에 있어도 자르지 않는다: 자르면 읽기가 앞 반쪽(天気)에만 붙어 글자 사이가 벌어진다
      if (rest.length <= room || r0) { buf.push([rest, r0]); pos += rest.length; rest = ''; }
      else { buf.push([rest.slice(0, room), r0]); pos += room; rest = rest.slice(room); r0 = ''; }
      if (ci < ends.length && pos >= ends[ci]) { push(); while (ci < ends.length && pos >= ends[ci]) ci++; }
    }
  }
  push();
  return out.join('');
};
// 예문이 두 줄에 들어가도록 글씨를 조금씩 줄이고(최소 14px), 낱말 덩어리 단위로 두 줄을 고르게 나눈다
// .vc 예문: 후리가나는 한자 위에 떠 있어 폭을 차지하지 않는다(style.css). 그래서 이웃한 두 후리가나(入浴 にゅうよく + 剤 ざい)가
// 겹칠 때만 뒤 낱말을 겹친 만큼(+1px) 띄운다. 겹치지 않으면 한자 사이는 늘 같은 간격
function vrtGap(el, keep) {
  // 겹치면 먼저 두 후리가나를 각자 한자 끝에 맞을 때까지 좌우로 밀고(앞 것은 왼쪽, 뒤 것은 오른쪽), 그래도 겹치는 만큼만 뒤 한자를 띄운다
  const rs = [...el.querySelectorAll('.rb')]; if (!keep) rs.forEach(r => { r.style.marginLeft = ''; const t = r.querySelector('.rtx'); if (t) t.style.removeProperty('--dx'); });
  // 가운데 자리는 % 나 transform 없이 px 로 직접 넣는다(아이폰 사파리에서도 같은 자리에 오게)
  rs.forEach(r => { const t = r.querySelector('.rtx'); if (t) t.style.setProperty('--rl', ((r.offsetWidth - t.offsetWidth) / 2).toFixed(1) + 'px'); });
  const dx = t => parseFloat(t.style.getPropertyValue('--dx')) || 0;
  // 예문 글자 영역(안쪽 여백을 뺀 .ja 상자)의 왼쪽·오른쪽 끝: 후리가나는 이 안을 벗어나지 않는다
  const cs = getComputedStyle(el), er = el.getBoundingClientRect();
  const limL = er.left + (parseFloat(cs.paddingLeft) || 0), limR = er.right - (parseFloat(cs.paddingRight) || 0);
  const rt = rs.map(r => r.querySelector('.rtx'));
  // 모든 후리가나를 상자 안으로 당긴다(--dx): 한자보다 넓은 후리가나(줄 맨 앞 せんせい·わ 등)는 가운데 정렬만으로 상자 왼쪽 밖으로 나가고,
  // 이웃을 왼쪽·오른쪽으로 밀 때도 상자 끝을 넘을 수 있어서 실제 자리를 재어 안쪽으로 맞춘다(넘친 만큼 0.1px 단위로 올려 딱 맞춤)
  const clamp = () => {
    for (const t of rt) {
      if (!t) continue;
      const r = t.getBoundingClientRect(); if (!r.width) continue;
      const span = limR - limL;
      if (r.width > span + .05) { t.style.setProperty('--dx', (dx(t) + (limL + limR) / 2 - (r.left + r.right) / 2).toFixed(1) + 'px'); continue; }
      if (r.left < limL - .05) t.style.setProperty('--dx', (dx(t) + Math.ceil((limL - r.left) * 10) / 10).toFixed(1) + 'px');
      else if (r.right > limR + .05) t.style.setProperty('--dx', (dx(t) - Math.ceil((r.right - limR) * 10) / 10).toFixed(1) + 'px');
    }
  };
  clamp();
  for (let i = 1; i < rs.length; i++) {
    const a = rt[i - 1], b = rt[i]; if (!a || !b) continue;
    const ra = a.getBoundingClientRect(), rb2 = b.getBoundingClientRect();
    if (Math.abs(ra.top - rb2.top) > 2) continue;
    let ov = ra.right + 1 - rb2.left; if (ov <= .1) continue;
    const ba = rs[i - 1].getBoundingClientRect(), bb = rs[i].getBoundingClientRect();
    const p = i > 1 && rt[i - 2], rp = p && p.getBoundingClientRect();
    let roomA = Math.max(0, ra.right - ba.right); if (rp && Math.abs(rp.top - ra.top) < 2) roomA = Math.min(roomA, Math.max(0, ra.left - rp.right - 1)); roomA = Math.min(roomA, Math.max(0, ra.left - limL)); // 예문 상자 안쪽 왼쪽 끝까지만 왼쪽으로 밀 수 있다
    const mA = Math.min(roomA, ov / 2), mB = Math.min(Math.max(0, bb.left - rb2.left), ov - mA), mA2 = Math.min(roomA, ov - mB);
    a.style.setProperty('--dx', (dx(a) - mA2).toFixed(1) + 'px'); b.style.setProperty('--dx', (dx(b) + mB).toFixed(1) + 'px'); ov -= mA2 + mB;
    if (ov > .1) rs[i].style.marginLeft = ((parseFloat(rs[i].style.marginLeft) || 0) + ov).toFixed(1) + 'px';
  }
  clamp();
}
// 앞면 단어(2026-12-25 사용자 "이게 낫네"): 긴 단어도 글씨 높이는 짧은 단어와 같게 두고, 칸보다 넓으면 뒷면처럼 가로로만 좁힌다(글씨를 줄이지 않는다)
function vfrontFit() {
  const wd = document.querySelector('.vapp:not(.vkana-on) #vcard:not(.open) .vfront .vword'); if (!wd) return;
  wd.style.transform = ''; wd.style.textAlign = ''; wd.style.transformOrigin = '';
  const g = document.createRange(); g.selectNodeContents(wd); const sw = g.getBoundingClientRect().width, cw = wd.clientWidth;
  if (cw && sw > cw + .5) { wd.style.textAlign = 'left'; wd.style.transformOrigin = '0 50%'; wd.style.transform = `scaleX(${(cw / sw).toFixed(3)})`; }
}
// 앞면 윗줄 알약('새 단어'·'지난 회독에서 틀림'·'급수 추정')이 "새 …"처럼 잘리지 않게: 자리가 모자라면 알약 옆 여백을 줄이고, 다음은 덜 중요한 '급수 추정'부터 접고, 그래도 모자라면 짧은 말로 바꾼다(2026-12-26)
function vtopFit() {
  const cs = [...document.querySelectorAll('.vapp:not(.vkana-on) #vcard:not(.open) .vtop .vst')]; if (!cs.length) return;
  const a = cs[0], full = a.dataset.t || (a.dataset.t = a.textContent), cut = () => cs.some(c => c.scrollWidth > c.clientWidth + 1);
  a.textContent = full; cs.forEach(c => { c.style.display = ''; c.style.padding = ''; });
  if (cut()) cs.forEach(c => { c.style.padding = '.05rem .4rem'; });
  if (cs[1] && cut()) cs[1].style.display = 'none';
  if (cut()) a.textContent = full.replace('지난 회독에서 틀림', '지난번 틀림').replace('틀린 단어 다시', '다시');
  if (cut()) a.style.display = 'none';
}
function vfit() {
  // 예문(.ja)·앞면 예문(.vfex)과 연상 그림 설명(#vps)을 두 줄 안에: 글씨를 0.5px씩 줄인다
  for (const [sel, min] of [['#vcard .vex .ja', 12], ['#vcard .vfex', 12], ['#vcard #vps', 12]]) {
    const el = document.querySelector(sel); if (!el || !el.offsetParent) continue;
    el.querySelectorAll('br.vbr').forEach(b => b.remove());
    el.style.fontSize = '';
    if (sel === '#vcard .vex .ja' && el.closest('.vc')) {
      // 아이폰 사파리는 <rt> 위치를 CSS 로 못 옮긴다 → ruby 를 보통 span 으로 바꾼다(한 번만). 글자·강조(mark)는 그대로
      el.querySelectorAll('ruby').forEach(r => { const rt = r.querySelector('rt'), s = document.createElement('span'), x = document.createElement('span'); s.className = 'rb'; x.className = 'rtx'; x.textContent = rt ? rt.textContent : ''; if (rt) rt.remove(); s.append(...r.childNodes, x); r.replaceWith(s); });
      vrtGap(el);
    }
    // 2026-12-19: 먼저 원래 크기에서 두 줄로 고르게 나눠 보고(vbal), 그래도 세 줄이면 그때 줄인다.
    // 예전엔 줄이기를 먼저 해서, 낱말 조각에서 끊으면 두 줄에 들어가는 예문(白い)까지 12px로 줄었다
    const isJa = sel === '#vcard .vex .ja' && !!el.closest('.vc'); if (isJa) el.classList.remove('jold');
    // 2026-12-25 사용자 "글씨가 작아지면 안 되는데": 히라가나를 키운 크기(.kn +1px·읽는 법 11)로 두 줄에 안 들어가는 카드는 키우기 전 크기(.jold)로 되돌려 예전과 똑같이 맞춘다 → 어떤 카드도 전보다 작아지지 않는다
    for (let pass = 0; pass < 2; pass++) {
    if (pass) { el.classList.add('jold'); el.style.fontSize = ''; el.querySelectorAll('br.vbr').forEach(b => b.remove()); if (isJa) vrtGap(el); }
    const fs0 = parseFloat(getComputedStyle(el).fontSize); // 줄이기 전 크기(vbal 도 글씨를 줄일 수 있어 그 앞에서 잰다)
    if (sel !== '#vcard #vps') vbal(sel);
    let fs = parseFloat(getComputedStyle(el).fontSize);
    const lines = () => Math.round(el.scrollHeight / (parseFloat(getComputedStyle(el).lineHeight) || fs * 1.45));
    while (lines() > 2 && fs > min) { fs -= .5; el.style.fontSize = fs + 'px'; }
    if (sel === '#vcard .vex .ja' && el.closest('.vc')) for (let t = 0; t < 6; t++) { vrtGap(el, t > 0); // 처음엔 다시 재기: 글씨를 줄였으면 예전 간격이 남아 벌어져 보인다(諸君 校長 先生)
      const hit = () => { const ts = [...el.querySelectorAll('.rtx')].map(x => x.getBoundingClientRect()).filter(r => r.width); for (let k = 1; k < ts.length; k++) if (Math.abs(ts[k].top - ts[k - 1].top) < 3 && ts[k].left < ts[k - 1].right - .5) return true; return false; }; // 2026-12-25 후리가나 10→11px: 줄 끝이라 더 띄울 데가 없어 이웃 후리가나가 닿으면(重量超過) 글씨를 조금 더 줄인다
      if ((lines() <= 2 && (pass || !hit())) || fs <= min) break; fs -= .5; el.style.fontSize = fs + 'px'; }
    if (!isJa || pass || fs >= fs0 - .01) break; } // 줄이 나뉜 뒤 같은 줄에서 새로 겹친 후리가나만 더 띄우고, 그 때문에 세 줄이 되면 조금 더 줄인다
  }
  vfrontFit(); vtopFit();
  vfitPics();
  // 창 크기·방향이 바뀌거나 설정을 바꿀 때도, 뒤집힌 가나 카드의 예시 단어 알약 맞춤을 다시 계산한다(2026-12-18)
  if (document.querySelector('#vcard.open .kex')) kexAlign();
}
// 뒷면 연상 그림 크기를 카드에 꽉 차게 맞춘다: 크게 시작해서, 카드 아래로 넘치는 동안 조금씩 줄인다(연상 문장까지 카드 안에)
// 레퍼런스 고정 배치(.vc): 카드 높이에 맞춰 위치 변수만 정한다. 카드마다 같은 값이 나온다(카드 높이는 기기마다만 다름)
// 휴대폰 가로 화면(2026-12-25)은 .vapp 을 세로 화면 높이로 그리고 위아래로 민다 → 화면 높이 대신 실제로 그린 높이로 판단
function vcVH() { const a = document.querySelector('.vapp'); return Math.max(innerHeight, a ? a.clientHeight : 0); }
function vcLayout(card) {
  const H = card.clientHeight, N = 600; // 레퍼런스 카드 높이
  const narrow = innerWidth <= 359; // 2026-12-19: 320×568 등 아주 좁은 화면 전용 보정(360px 이상은 손대지 않는다)
  const st = (k, v) => card.style.setProperty(k, v);
  st('--oy', '0px'); st('--y0', '0px'); st('--g1', '0px'); st('--g2', '0px'); st('--g3', '0px'); st('--k', 1);
  // 좁은 화면: 긴 읽기가 오른쪽 위 🔊 버튼 밑으로 겹치지 않게 왼쪽으로 살짝 옮기고, 그래도 겹치면 글씨를 조금 줄인다(ドライクリーニング 등 20장)
  const vr0 = card.querySelector('.vread'); if (vr0) { vr0.style.fontSize = ''; vr0.style.paddingRight = ''; const sb = document.getElementById('vsnd');
    if (narrow && sb) { const rg = document.createRange(); rg.selectNodeContents(vr0);
      let r = rg.getBoundingClientRect(); const lim = sb.getBoundingClientRect().left - 2, cr = card.getBoundingClientRect();
      let sh = r.right - lim;
      if (sh > 0) { const max = Math.max(0, r.left - (cr.left + 6)); sh = Math.min(sh, max); if (sh > 0) { vr0.style.paddingRight = Math.ceil(sh * 2) + 'px'; r = rg.getBoundingClientRect(); } // 글자 가운데 정렬을 유지한 채 오른쪽 여백으로 왼쪽으로 민다(상자 폭은 그대로)
        let f = parseFloat(getComputedStyle(vr0).fontSize); while (f > 10 && r.right > lim) { f -= .5; vr0.style.fontSize = f + 'px'; r = rg.getBoundingClientRect(); } } } }
  // 단어 글씨는 53px 고정. 카드 폭보다 넓어 물리적으로 안 들어가는 단어(7글자 이상 등)만 들어갈 만큼 줄인다
  const wd = card.querySelector('.vword'); if (wd) { wd.style.fontSize = ''; let f = 53; while (wd.scrollWidth > wd.clientWidth + .5 && f > 20) { f -= 1; wd.style.fontSize = f + 'px'; } }
  const mn0 = card.querySelector('.vfront .vmean'); if (mn0) { mn0.style.fontSize = ''; let f = 20; while (mn0.scrollWidth > mn0.clientWidth + .5 && f > 10) { f -= .5; mn0.style.fontSize = f + 'px'; } } // 긴 뜻만(外堀) 넘치지 않을 만큼 줄인다
  const hun = () => {
    // 2026-12-19 사용자: 예문 상자(.vsec) 안은 위아래 가운데 맞춤 하지 않는다 — 번역이 1줄이거나 한글 뜻을 꺼도
    // 첫 줄 후리가나/일본어가 늘 상자 위 같은 자리(위 16px, 志 기준)에서 시작하도록 CSS 상단 여백 21px 고정
    card.querySelectorAll('.vpk span').forEach(sp => { sp.style.fontSize = ''; let f = parseFloat(getComputedStyle(sp).fontSize); while (sp.scrollWidth > sp.clientWidth + .5 && f > (narrow ? 4 : 6)) { f -= .25; sp.style.fontSize = f + 'px'; } }); // 좁은 화면은 타일 글씨가 5.5px(11px×--k 0.5)이라 4px 까지 더 줄일 수 있게
    const ps = card.querySelector('#vps'); if (ps) { ps.style.lineHeight = ''; let f = parseFloat(getComputedStyle(ps).fontSize); while (ps.scrollHeight > ps.clientHeight + 1 && f > 10) { f -= .5; ps.style.fontSize = f + 'px'; } if (ps.scrollHeight > ps.clientHeight + 1) ps.style.lineHeight = (ps.clientHeight / 3).toFixed(1) + 'px'; }; // 긴 훈음(供 이바지할 공)만 칸 안에 들어갈 만큼 줄인다
    // 좁은 화면: 번역(.kor)이 2줄(40px)을 넘으면 줄간격은 두고 글씨만 11.5px 까지 줄여 잘림 0
    if (narrow) { const ko = card.querySelector('.vex .kor'); if (ko) { ko.style.fontSize = ''; let f = parseFloat(getComputedStyle(ko).fontSize); while ((ko.scrollHeight > ko.clientHeight + 1 || ko.scrollWidth > ko.clientWidth + .5) && f > 11.5) { f -= .5; ko.style.fontSize = f + 'px'; } } } };
  // 2026-12-20 시안 비교 ?vrm=s56 등: 단어·읽기 글씨는 한 크기로 고정(줄이지 않음), 폭이 넘치는 몇 장만 가로로만 눌러 담는다(높이·자리는 모든 카드 같음)
  const vrFix = S => { const rd = card.querySelector('.vread'), cv = (vrFit.cv ||= document.createElement('canvas').getContext('2d')), r1 = v => Math.round(v * 10) / 10 + 'px';
    const sq = e => { e.style.transform = ''; e.style.textAlign = ''; if (e.scrollWidth > e.clientWidth + .5) { const r = e.clientWidth / e.scrollWidth; e.style.textAlign = 'left'; e.style.transformOrigin = '0 0'; e.style.transform = `scaleX(${r.toFixed(3)})`; } };
    const base = e => { const cs = getComputedStyle(e); cv.font = `${cs.fontWeight} ${cs.fontSize} ${cs.fontFamily}`; const m = cv.measureText('世'); const rg = document.createRange(); rg.selectNodeContents(e); const rr = rg.getClientRects()[0]; return rr ? rr.top + (rr.height - (m.fontBoundingBoxAscent + m.fontBoundingBoxDescent)) / 2 + m.fontBoundingBoxAscent : 0; };
    if (rd) { rd.style.fontSize = '17px'; sq(rd);
      // 2026-12-25 읽기 16→17px: 낮은 화면에서 읽기 줄이 🔊 옆에 올 때 긴 읽기(億万長者 등)가 🔊에 닿으면 가운데를 지킨 채 가로로만 살짝 좁힌다
      const sb = document.getElementById('vsnd'); if (sb && !rd.style.transform) { const g = document.createRange(); g.selectNodeContents(rd); const r = g.getBoundingClientRect(), s = sb.getBoundingClientRect();
        const sm = document.querySelector('#vsum .no') || document.getElementById('vsum'), q = sm && (() => { const g2 = document.createRange(); g2.selectNodeContents(sm); return g2.getBoundingClientRect(); })(), hitL = q && q.width && r.left < q.right + 2 && r.top < q.bottom && r.bottom > q.top; // 2026-12-30: 왼쪽 ✓·✗ 숫자에 닿을 때도 같이 좁힌다(아이폰 8 플러스 폭에서 긴 읽기 40여 장)
        if (r.width && ((r.right > s.left - 2 && r.top < s.bottom && r.bottom > s.top) || hitL)) { const mid = (r.left + r.right) / 2, k = Math.min((s.left - 2 - mid) * 2 / r.width, hitL ? Math.max(.55, (mid - q.right - 2) * 2 / r.width) : 9); if (k < 1 && k > .5) { rd.style.transformOrigin = '50% 50%'; rd.style.transform = `translateY(var(--rt,0px)) scaleX(${k.toFixed(3)})`; } } } }
    if (!wd) return; const hz = parseFloat(card.style.getPropertyValue('--hz')) || 0, F = S - hz * 1.1; wd.style.fontSize = F + 'px'; wd.style.whiteSpace = 'nowrap'; wd.style.transform = ''; wd.style.textAlign = '';
    { const cw = wd.clientWidth, Wm = cw - 2 * 28, sw = (() => { const rg = document.createRange(); rg.selectNodeContents(wd); return rg.getBoundingClientRect().width; })(), mode = (new URLSearchParams(location.search).get('vrw')) || 'a'; // 2026-12-20 사용자 "1안으로 병합해": 긴 단어는 높이 56px 그대로 두고 양옆 28px 안쪽까지 가로로만 좁힘(?vrw=b 는 글씨를 줄이는 안) // 비교안 ?vrw=a: 긴 단어를 양옆 28px 안쪽까지 가로로만 더 좁힘 / b: 그 폭에 맞게 그 단어만 글씨를 줄임
      if (mode === 'a' && sw > Wm) { wd.style.textAlign = 'left'; wd.style.transformOrigin = '0 0'; wd.style.transform = `translateX(${((cw - Wm) / 2).toFixed(1)}px) scaleX(${(Wm / sw).toFixed(3)})`; }
      else if (mode === 'b' && sw > Wm) { wd.style.fontSize = (F * Wm / sw).toFixed(1) + 'px'; sq(wd); }
      else sq(wd); }
    card.style.setProperty('--wt', '0px'); card.style.setProperty('--mt', '0px');
    const cs = getComputedStyle(wd); cv.font = `${cs.fontWeight} ${F}px ${cs.fontFamily}`; const m = cv.measureText('世'), asc = m.actualBoundingBoxAscent, kH = asc + m.actualBoundingBoxDescent;
    const gp = vcVH() >= 640 ? 14 : 8, top0 = (rd ? base(rd) + 2 : 0) + gp; // 읽기 글자 아래 끝(기준선 +2px)에서 8px 밑이 단어(한자) 윗선
    const f = parseFloat(getComputedStyle(wd).fontSize); let dz = 0; if (f < F - .1) { cv.font = `${cs.fontWeight} ${f}px ${cs.fontFamily}`; const m2 = cv.measureText('世'); dz = asc - m2.actualBoundingBoxAscent; } // 사용자(12-20 05:52 "여기 벌어지는 게 더 싫어"): 가운데 대신 윗선을 짧은 단어와 같게, 남는 틈은 아래로 // 2026-12-20 사용자 "간격 벌어지는 건 어쩔 수 없어?": 줄어든 긴 단어는 56px 줄의 세로 가운데에 놓아 남는 틈을 위아래로 나눈다
    card.style.setProperty('--wt', r1(top0 + asc - base(wd) - dz));
    const mn = card.querySelector('.vfront .vmean'); if (mn) { const mc = getComputedStyle(mn); cv.font = `${mc.fontWeight} ${mc.fontSize} ${mc.fontFamily}`; const ma = cv.measureText('한').actualBoundingBoxAscent; const fx = document.documentElement.classList.contains('jf-exam') ? 3 : document.documentElement.classList.contains('jf-round') ? 1 : 0; // 2026-12-30 사용자 "3px 올려서 맞춰줘": 명조·둥근 글씨는 한자가 고딕보다 작게 찍혀 단어↔뜻이 3px·1px 넓어 보였다
      card.style.setProperty('--mt', r1(top0 + kH + gp + 6 + ma - base(mn) - fx)); } };
  const vrFit = () => { if (/^s\d+$/.test(VRM)) return vrFix(+VRM.slice(1)); const rd = card.querySelector('.vread'); if (rd) { rd.style.fontSize = ''; let f = parseFloat(getComputedStyle(rd).fontSize); while (rd.scrollWidth > rd.clientWidth + .5 && f > 8) { f -= .5; rd.style.fontSize = f + 'px'; } } if (!wd) return; wd.style.fontSize = ''; let f = parseFloat(getComputedStyle(wd).fontSize); while (wd.scrollWidth > wd.clientWidth + .5 && f > 20) { f -= 1; wd.style.fontSize = f + 'px'; } 
    // 2026-12-20 사용자 "단어 길이마다 왜 위치가 바뀌어, 고정 안 돼?": 단어가 작아져도 글자 윗선이 읽기 바로 밑(6px) 같은 자리에 오게 맞춘다(잉크 기준)
    card.style.setProperty('--wt', '0px'); card.style.setProperty('--rt', '0px'); if (rd) { const cv = (vrFit.cv ||= document.createElement('canvas').getContext('2d'));
      const ink = e => { const cs = getComputedStyle(e); cv.font = `${cs.fontWeight} ${cs.fontSize} ${cs.fontFamily}`; const m = cv.measureText(e.textContent); const rg = document.createRange(); rg.selectNodeContents(e); const rr = rg.getClientRects()[0]; if (!rr) return null; const base = rr.top + (rr.height - (m.fontBoundingBoxAscent + m.fontBoundingBoxDescent)) / 2 + m.fontBoundingBoxAscent; return [base - m.actualBoundingBoxAscent, base + m.actualBoundingBoxDescent]; };
      const a = ink(rd), b = ink(wd), mn = card.querySelector('.vfront .vmean'), c = mn && ink(mn);
        // 2026-12-20 사용자 "단어랑 한글 뜻 왜 움직여? 단어 길이 때문에 안 변하게": 단어는 '72px 한자 한 줄'이 들어갈 칸의 세로 가운데, 뜻은 그 칸 12px 밑에 늘 같은 자리
        if (a && b) { const cs = getComputedStyle(wd), full = parseFloat(getComputedStyle(card).getPropertyValue('--wf')) || 72, hz = parseFloat(card.style.getPropertyValue('--hz')) || 0;
          cv.font = `${cs.fontWeight} ${full - hz * 1.1}px ${cs.fontFamily}`; const m = cv.measureText('世'), kH = m.actualBoundingBoxAscent + m.actualBoundingBoxDescent, top0 = a[1] + 6;
          // 2026-12-20 사용자 "세대 위엔 붙어 있고 드라이클리닝 위엔 엄청 떨어져": 단어 글자 윗선을 모든 카드에서 읽기 6px 밑에 맞춘다(뜻 자리는 그대로)
          const wH = b[1] - b[0], r1 = v => Math.round(v * 10) / 10 + 'px';
          // 시안 비교(?vrm=f|g): f = 뜻이 단어 아랫선 12px 밑을 따라옴 / g = 읽기·단어·뜻 묶음 간격을 같게 하고 묶음째 칸 가운데
          if (VRM === 'g') { const d = (kH - wH) / 2; card.style.setProperty('--rt', r1(d)); card.style.setProperty('--wt', r1(top0 + d - b[0])); if (c) card.style.setProperty('--mt', r1(top0 + d + wH + 12 - c[0])); }
          else { card.style.setProperty('--wt', r1(top0 - b[0])); if (c) card.style.setProperty('--mt', r1(top0 + (VRM === 'f' ? wH : kH) + 12 - c[0])); } }} }; // 시안 뒷면: 큰 단어(84px)도 폭을 넘을 때만 줄이고, 윗선을 읽기 밑에 고정
  if (card.closest('.vr')) { // 2026-12-20 사용자 시안 뒷면: 머리를 아이콘 옆으로 올리고(최대 26px), 그래도 모자라면 그림 타일만 줄인다(예문 상자·글씨는 그대로)
    st('--hz', '0px'); st('--bz', '0px'); st('--mt', '0px'); const NR = card.closest('.vrs') && vcVH() >= 640 ? 608 : 562; if (H >= NR) { st('--oy', (H >= 800 ? Math.round((H - NR) / 2) : 0) + 'px'); vrFit(); hun(); return; }
    const vs = !!card.closest('.vrs') && vcVH() >= 640; let e = NR - H; const y = Math.min(vs ? 44 : 26, e); st('--y0', y + 'px'); e -= y;
    const z = Math.min(/^s\d+$/.test(VRM) ? 14 : 36, e); st('--hz', z + 'px'); e -= z; // 그다음 큰 단어를 줄여 머리 높이를 덜어낸다. 2026-12-30: 단어가 56px 고정(s56)이 된 뒤로는 14px 까지만(56→약 40px) — 36px 을 다 빼면 아이폰 SE 에서 단어가 16px 로 예문보다 작아졌다. 모자란 높이는 그림 칸(--k)이 줄어든다
    const sc = card.querySelector('.vsec'), lo = card.querySelector('.vex .kor') || card.querySelector('.vex .ja'); const room = sc && lo ? Math.max(0, Math.floor(sc.getBoundingClientRect().bottom - lo.getBoundingClientRect().bottom - 14)) : 0;
    const bz = Math.min(vs ? 30 : 16, e, room); st('--bz', bz + 'px'); e -= bz; // 예문 상자 아래 빈칸을 덜어낸다(128→112)
    if (e > 0) st('--k', Math.max(.3, (150 - e) / 150).toFixed(3));
    vrFit(); hun(); return; }
  if (H >= N - 14) { st('--oy', (H >= 800 ? Math.round((H - N) / 2) : 0) + 'px'); hun(); return; } // 폰은 레퍼런스 좌표 그대로(위에 붙임), 아이패드만 가운데
  let d = N - 14 - H; // 아래 여백(레퍼런스 22px)은 8px 까지 쓸 수 있다
  const take = (k, max) => { const v = Math.min(max, d); st(k, v + 'px'); d -= v; };
  take('--g2', 40); take('--g1', 30); take('--y0', 30); take('--g3', 14); // 한자 칸 위 간격 → 예문 상자 위 간격 → 머리를 아이콘 옆으로
  if (d > 0) st('--k', Math.max(.5, (93 - d) / 93).toFixed(3)); // 그래도 모자라면 한자 칸만 줄인다
  hun();
}
function vfitPics() {
  const card = document.getElementById('vcard'), pk = card && card.querySelector('.vpks');
  if (card && card.closest('.vc')) { if (card.classList.contains('open')) vcLayout(card); return; }
  if (card && card.closest('.vd')) { // 새 디자인: 크기는 전부 CSS 로 고정. 여기서는 넘칠 때만 글씨를 줄인다(뜻 한 줄, 풀이)
    if (!card.classList.contains('open')) return;
    const mn = card.querySelector('.vfront .vmean'); if (mn) { mn.style.fontSize = ''; let f = parseFloat(getComputedStyle(mn).fontSize); while (mn.scrollWidth > mn.clientWidth && f > 11) { f -= .5; mn.style.fontSize = f + 'px'; } }
    const pc = card.querySelector('.vpics'); card.style.removeProperty('--k');
    if (pc) { const lim = () => card.getBoundingClientRect().bottom - parseFloat(getComputedStyle(card).paddingBottom) + .5; let k = 1; while (pc.getBoundingClientRect().bottom > lim() && k > .35) { k -= .05; card.style.setProperty('--k', k.toFixed(2)); } } // 아주 작은 화면에서만: 그림 크기를 줄여 카드 안에 넣는다
    const ps = card.querySelector('#vps'), box = card.querySelector('.vpd'); if (ps && box) { ps.style.fontSize = ''; let f = parseFloat(getComputedStyle(ps).fontSize); while ((card.closest('.vc') ? ps.scrollHeight > ps.clientHeight + 1 : ps.parentElement.scrollHeight > box.clientHeight + 1) && f > 10) { f -= .5; ps.style.fontSize = f + 'px'; } }
    return;
  }
  if (!pk || !card.classList.contains('open') || !pk.offsetParent) return;
  const wd = card.querySelector('.vword'), ja = card.querySelector('.vex .ja'), ko = card.querySelector('.vex .kor');
  [wd, ko].forEach(e => { if (e) e.style.fontSize = ''; }); // 예문(.ja) 글씨는 vfit 이 먼저 되돌린다
  const n = pk.children.length, cs = getComputedStyle(card);
  const inner = card.clientWidth - parseFloat(cs.paddingLeft) - parseFloat(cs.paddingRight);
  const bottom = () => card.getBoundingClientRect().bottom - parseFloat(cs.paddingBottom);
  const last = card.querySelector('.vbk').lastElementChild;
  let size = Math.min(170, Math.floor((inner - 24 - (n - 1) * 8) / n - 10));
  const over = () => last.getBoundingClientRect().bottom > bottom() + .5;
  card.style.setProperty('--pk', size + 'px');
  // 훈음 칸은 그림보다 넓어질 수 있지만, 그림 줄 전체가 카드 너비를 넘지는 않게 한 칸 몫까지만(테두리·안쪽 여백 12px 뺌)
  card.style.setProperty('--lw', Math.floor((inner - parseFloat(getComputedStyle(pk).columnGap || 0) * (n - 1)) / n - 12) + 'px');
  while (over() && size > 36) { size -= 4; card.style.setProperty('--pk', size + 'px'); }
  // 2026-12-19 사용자: 작은 화면에서도 훈음이 "…"로 잘리지 않게, 칸에 안 들어가는 훈음은 글씨를 줄인다(가장 작게 8px)
  for (const sp of pk.querySelectorAll('.vpk span')) { sp.style.fontSize = ''; let f = parseFloat(getComputedStyle(sp).fontSize); while (sp.scrollWidth > sp.clientWidth && f > 8) { f -= .5; sp.style.fontSize = f + 'px'; } }
  // 그림을 다 줄여도 넘치면 연상 문장 글씨를 줄인다
  const ps = card.querySelector('#vps');
  if (ps) { ps.style.fontSize = ''; let fs = parseFloat(getComputedStyle(ps).fontSize); while (over() && fs > 11) { fs -= .5; ps.style.fontSize = fs + 'px'; } }
  // 2026-12-18 사용자: 작은 화면(320×568)에서 그림·설명을 다 줄여도 설명 끝줄이 잘리던 712장(+375×667 金属). 그래도 넘치면
  // 뒷면 큰 단어 글씨를 30px까지, 그다음 예문을 14px·번역을 12px까지 줄인다. 넘치지 않는 카드는 그대로다
  for (const [e, min, st] of [[wd, 30, 2], [ja, 14, .5], [ko, 12, .5]]) {
    if (!e) continue;
    let f = parseFloat(getComputedStyle(e).fontSize);
    while (over() && f > min) { f = Math.max(min, f - st); e.style.fontSize = f + 'px'; }
  }
}
// 예문을 낱말 덩어리 사이에서 두 줄로 고르게 나눈다(브라우저의 text-wrap:balance 는 <span> 덩어리를 고르게 나누지 못한다).
// 한 줄에 들어가면 그대로 두고, 두 줄로도 넘치면 글씨를 줄인다.
function vbal(sel) {
  const el = document.querySelector(sel);
  if (!el || !el.offsetParent) return;
  el.querySelectorAll('br.vbr').forEach(b => b.remove());
  let sp = [...el.querySelectorAll('.jch')];
  // 예문이 한 덩어리로 나온 카드(Intl.Segmenter 가 こ·じ·れ·て처럼 잘게 나눠 1~2글자 가나가 모두 앞에 붙는 경우)는
  // 낱말 조각(.jsg) 경계에서 끊는다. 예전에는 덩어리가 하나라 여기서 그냥 돌아갔고, 줄바꿈을 브라우저(overflow-wrap:anywhere)에
  // 맡겨 낱말 중간에서 끊기거나 문장 끝 。만 다음 줄로 떨어졌다(2026-12-17 カンニング 카드).
  const single = sp.length < 2;
  if (single) { sp = [...el.querySelectorAll('.jsg')]; if (sp.length < 2) return; }
  const cs = getComputedStyle(el);
  const avail = el.clientWidth - parseFloat(cs.paddingLeft || 0) - parseFloat(cs.paddingRight || 0);
  // 2026-12-19 사용자: 🔊는 문장 끝이 아니라 예문 칸 오른쪽 위 같은 자리에 둔다(CSS 로 고정). 줄 나누기에서 버튼 너비를 셈하지 않는다.
  // 덩어리가 두 줄에 걸치면 getBoundingClientRect 는 두 줄을 감싼 상자라 너비가 틀린다: 줄마다 너비를 더한다
  const w = sp.map(x => [...x.getClientRects()].reduce((a, r) => a + r.width, 0));
  const total = w.reduce((a, b) => a + b, 0);
  // 레퍼런스(.vc): 한 줄에 들어가도 문장 가운데 쉼표(、)가 있으면 쉼표 뒤에서 줄을 바꾼다(天気予報によると、/ 明日は雪です。)
  if (el.closest('.vc') && total <= avail - 3) { // 딱 맞는 길이(299/299)는 실제로는 넘쳐 끝 글자만 떨어진다(靴下 寝/た。) → 3px 여유
    const cut = [];
    for (const list of [sp, [...el.querySelectorAll('.jsg')]]) { let acc = 0; list.forEach((x, k) => { if (k && /、$/.test(list[k - 1].textContent)) cut.push([Math.abs(acc - total / 2), x]); acc += [...x.getClientRects()].reduce((a, r) => a + r.width, 0); }); if (cut.length) break; }
    if (cut.length) { cut.sort((a, b) => a[0] - b[0]); const br = document.createElement('br'); br.className = 'vbr'; cut[0][1].before(br); }
    return;
  }
  if (total <= (el.closest('.vc') ? avail - 3 : avail + 1)) return;
  // 끊을 자리 찾기: 두 줄 중 긴 쪽이 가장 짧아지는 곳. fine = 낱말 조각(.jsg) 경계에서 찾을 때는 끊을 만한 자리만 고른다
  const pick = (sp, w, fine, loose) => {
    let best = 0, bestW = Infinity, acc = 0, pre = '';
    for (let k = 1; k < sp.length; k++) {
      acc += w[k - 1]; pre += sp[k - 1].textContent;
      // 괄호 안에서는 끊지 않는다(「おまちどお / さまでした」, 「 / どういたしまして」). 끊을 곳이 그것뿐이면 loose 로 다시 찾는다
      if (!loose && (pre.match(/[「『（(]/g) || []).length > (pre.match(/[」』）)]/g) || []).length) continue;
      if (/^[、。，．！？!?」』）]/.test(sp[k].textContent)) continue; // 줄 머리에 구두점이 오지 않게(四日 "/ 、旅行に")
      if (fine) { // 첫 줄에 들어가고, 다음 줄이 구두점으로 시작하지 않는 곳
        const t = sp[k].textContent;
        if (acc > avail + 1 || /^[、。，．！？!?」』）]/.test(t)) continue;
        if ([...t].length < 2 && !/[はがをにでとものへや]$/.test(sp[k - 1].textContent)) continue; // 2글자 낱말 앞이나 조사 뒤에서만
      }
      const m = Math.max(acc, total - acc);
      if (m < bestW) { bestW = m; best = k; }
    }
    return [best, bestW];
  };
  let [best, bestW] = pick(sp, w, single); if (bestW === Infinity) [best, bestW] = pick(sp, w, single, true);
  if (single && bestW === Infinity) return; // 끊을 자리가 없으면 브라우저에 맡긴다(글씨를 줄이지 않는다)
  // 2026-12-19: 덩어리 경계로는 두 줄에 안 들어가면(白い "コーヒーをこぼしてしまいました。"가 한 덩어리) 글씨를 줄이기 전에 낱말 조각 경계에서 다시 찾는다
  if (!single && bestW > avail + 1) {
    const sg = [...el.querySelectorAll('.jsg')], wg = sg.map(x => [...x.getClientRects()].reduce((a, r) => a + r.width, 0));
    if (sg.length > 1 && Math.abs(wg.reduce((a, b) => a + b, 0) - total) < 2) { let [b2, w2] = pick(sg, wg, true); if (w2 === Infinity) [b2, w2] = pick(sg, wg, true, true); if (w2 <= avail + 1) { sp = sg; best = b2; bestW = w2; } }
  }
  // 2026-12-20 사용자 "예문 상자 긴 문장 줄맞춤": 두 줄 예문도 쉼표(、)로 끊어 두 줄에 다 들어가면 쉼표 뒤에서 넘긴다(一戸建てに住む世帯より、/ マンションに住む世帯のほうが増えている。)
  if (el.closest('.vc')) { const cut = [];
    for (const list of [sp, [...el.querySelectorAll('.jsg')]]) { const lw = list.map(x => [...x.getClientRects()].reduce((a, r) => a + r.width, 0)), tt = lw.reduce((a, b) => a + b, 0); if (Math.abs(tt - total) > 2) continue; let acc = 0;
      list.forEach((x, k) => { if (k && /、$/.test(list[k - 1].textContent) && acc <= avail - 3 && tt - acc <= avail - 3) cut.push([Math.abs(acc - tt / 2), list, k, Math.max(acc, tt - acc)]); acc += lw[k]; }); }
    if (cut.length) { cut.sort((a, b) => a[0] - b[0]); [, sp, best, bestW] = cut[0]; } }
  let fs = parseFloat(cs.fontSize);
  if (!single && bestW > avail + 1) { fs = Math.max(12, Math.floor(fs * avail / bestW * 10) / 10); el.style.fontSize = fs + 'px'; }
  const br = document.createElement('br'); br.className = 'vbr';
  sp[best].before(br);
  // 어림셈이 빗나가 세 줄이 되면(후리가나·괄호는 글씨 크기에 딱 비례하지 않음) 두 줄이 될 때까지 0.5px씩 줄인다
  const lines = () => Math.round(el.scrollHeight / (parseFloat(getComputedStyle(el).lineHeight) || fs * 1.45));
  while (lines() > 2 && fs > 11) { fs -= .5; el.style.fontSize = fs + 'px'; }
}
addEventListener('resize', () => vfit());

// 연상: 청음 90자는 오십음도 그림 + 예시 단어(KGO), を·ヲ는 예전 연상 그림+문장, 탁음·반탁음은 '원래 글자 + ゛/゜', 요음은 '앞 글자 + 작은 ゃゅょ'
function kmemo(c) {
  const h = hira(c), K = c !== h, cv = x => K ? kata(x) : x;
  // 탁음·반탁음·요음 116자: 사용자가 준 예시 단어 그림(2026-12-18, img/kana/{글자 코드포인트 이어 붙임}.webp). 청음처럼 그림 + 예시 단어만 보인다
  if (h.length === 2 || h.normalize('NFD').length === 2) return `<div class="kmn"><img class="kpic kgp" src="img/kana/${[...c].map(x => x.codePointAt(0).toString(16)).join('')}.webp?v=${V}" alt=""></div>`;
  const g = KGO.get(c);
  if (g) return `<div class="kmn"><img class="kpic kgp" src="img/kana/${g}.webp?v=${V}" alt=""></div>`;
  const m = KMN.get(c); if (!m) return '';
  const pic = KPIC.has(c) ? `<img class="kpic" src="img/kana/${c.codePointAt(0).toString(16)}.webp?v=${V}" alt="">` : '';
  return `<div class="kmn">${pic}<p class="kmemo">${esc(m)}</p></div>`;
}
// 예시 단어에서 지금 배우는 글자(w[0])만 적색으로 강조한다. 한 단어에 그 글자가 두 번 나오면(みみ·ぺらぺら·トマト) 둘 다 강조한다(사용자 2026-12-17)
const khl = (s, c) => {
  const t = String(s || '');
  if (!c || !t.includes(c)) return esc(t);
  const o = []; let i = 0;
  for (let j = t.indexOf(c); j >= 0; j = t.indexOf(c, i)) { o.push(esc(t.slice(i, j)), `<span class="khl">${esc(c)}</span>`); i = j + c.length; }
  return o.join('') + esc(t.slice(i));
};
// 왕초보 카드(2026-12-16): 앞면은 글자 하나만. 뒤집으면 한글 읽기 → 따라 쓰는 칸(획순 가이드 위에 손으로 쓰고, 지우개 토글로 지운다) → 연상 그림·문장·예시 단어 한 묶음
const kanaCard = w => {
  const m = kmemo(w[0]), pic = (m.match(/<img[^>]*>/) || [''])[0], txt = m.replace(/<img[^>]*>/, '').replace(/^<div class="kmn">|<\/div>$/g, '');
  const ex = w[3] ? `<button class="kex" data-say="${esc(w[3])}" data-key="${esc(w[3])}" aria-label="예시 단어 듣기"><b lang="ja">${khl(w[3], w[0])}</b><span>${escKo(w[4])}</span><i aria-hidden="true">🔊</i></button>` : `<p class="knone">${w[0] === 'を' || w[0] === 'ヲ' ? '「~을/를」 뜻의 조사로만 써요' : '단어에 잘 나오지 않는 글자예요'}</p>`;
  return `<div class="vfront kfront"><button class="vsayw" id="vsayw" aria-label="발음 듣기"><span class="vword kword" lang="ja" style="--n:${Math.max(1.15, [...w[0]].length)}">${w[0]}</span></button><button class="vflip kflip" id="vflip">공부하기</button></div>
  <div class="vbk kbk" id="vbk" hidden><button class="krd" id="krd" aria-label="발음 듣기"><b>${w[2]}</b><i aria-hidden="true">🔊</i></button>
    <div class="kpad" id="kpad" style="--k:${[...w[0]].length}"><div class="kguide" id="kguide" lang="ja"></div><canvas class="kink" id="kink"></canvas><button class="kers" id="kers">지우개</button></div>
    <div class="kinfo2">${pic}<div class="kit">${txt}${ex}</div></div></div>`;
};
// 따라 쓰는 칸: 캔버스에 손가락으로 자유롭게 쓴다. 지우개를 켜면 문지른 곳이 지워진다
function kpadInit(pad) {
  const cv = pad.querySelector('canvas'), er = pad.querySelector('.kers'), ctx = cv.getContext('2d');
  let last = null;
  const fitc = () => { const r = cv.getBoundingClientRect(), d = devicePixelRatio || 1; if (cv.width !== Math.round(r.width * d)) { cv.width = Math.round(r.width * d); cv.height = Math.round(r.height * d); } return r; };
  const P = (e, r) => [(e.clientX - r.left) * cv.width / r.width, (e.clientY - r.top) * cv.height / r.height];
  const line = (a, b) => {
        ctx.strokeStyle = getComputedStyle(pad).color; ctx.lineCap = ctx.lineJoin = 'round'; ctx.lineWidth = cv.height * .055;
    ctx.beginPath(); ctx.moveTo(a[0], a[1]); ctx.lineTo(b[0], b[1]); ctx.stroke();
  };
  cv.addEventListener('pointerdown', e => { e.preventDefault(); cv.setPointerCapture?.(e.pointerId); const r = fitc(); last = P(e, r); line(last, [last[0] + .01, last[1]]); });
  cv.addEventListener('pointermove', e => { if (!last) return; const q = P(e, cv.getBoundingClientRect()); line(last, q); last = q; });
  const up = () => { last = null; }; cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', up);
  // 지우개: 누르면 쓴 글씨가 한 번에 전부 지워진다(사용자 2026-12-16). 손가락으로 쓴 직후에는 click 이 오지 않는 기기가 있어(아이폰) 누르는 순간(pointerdown)에 지운다. click 은 키보드용
  const clear = () => { ctx.clearRect(0, 0, cv.width, cv.height); last = null; er.classList.remove('hit'); void er.offsetWidth; er.classList.add('hit'); };
  er.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); clear(); });
  er.onclick = e => { if (!e.detail) clear(); };
}
function vocab(l, ci) {
  document.body.classList.add('vmode');
  app.innerHTML = '<div class="vapp"><p class="note">단어를 불러오는 중…</p></div>';
  loadVocab(l, all => {
    const open = vOpen(l, all.length), locked = all.length - open, CH = vchFor(l, all.length), CE = vplay(CH, ci, open), KA = isK(l);
    if (!CE) return void location.replace(vhref(l));
    const rows = all.slice(CH[ci][0], CE), C = vchOf(l, ci);
    localStorage.setItem('vlast', `${l}-${ci}`);
    // 머리줄은 급수·회독과 '홈' 버튼만. 맞힘/틀림과 🔊·⚙ 은 카드 위 줄로, 보기 토글 4개와 정식 버전 안내는 ⚙ 설정 창 안에, 무료 표시는 진행 바 옆에 작게
    const freeTag = `<span class="vfreet">${CE < CH[ci][1] ? `무료 ${rows.length}개 · ` : ''}${vrangeL(l, CH[ci])}</span>`;
    app.innerHTML = `<div class="vapp l${l}${KA ? ' vkana-on' : ''}${!KA && /^[ab]$/.test(VD) ? ' vd vd' + VD : !KA && VD === 'c' ? ' vc' : !KA && VD === 'r' ? ' vc vr' + (/^s\d+$/.test(VRM) ? ' vrs' : '') : ''}${(KA ? KVT : VT).map(([k, , c]) => vOn(k) ? '' : ' ' + c).join('')}"><div class="vbar"><a class="vback" href="${vhref(l)}" aria-label="장 고르기">‹</a>${KA ? `<b>${vname(l)} ${ci + 1}장</b><span class="sp"></span><span class="kcnt" id="kcnt"></span><button class="vgear kgear" id="vgear" aria-label="보기 설정" aria-expanded="false">${VGEAR}</button>` : `<b>${vname(l)} ${ci + 1}장 <span id="vround"></span></b><span class="sp"></span><a class="vhomeb" href="#/vocab" aria-label="단어 회독 처음으로">홈</a>`}</div>
     <div class="vbox" id="vbox"></div>
     <div class="vsheet" id="vsheet" hidden><div class="vsin" role="dialog" aria-label="보기 설정">${vfontRow()}
      <div id="vtg">${(KA ? KVT : VT).map(([k, t]) => `<label class="sw vrow"><span>${t}</span><input type="checkbox" data-k="${k}"${vOn(k) ? ' checked' : ''}><i></i></label>`).join('')}</div>
      ${KA ? `<label class="sw vrow"><span>소리</span><input type="checkbox" id="ksnd"${vSnd() ? ' checked' : ''}><i></i></label>` : ''}
      ${locked ? `<p class="vfree">🔒 무료 체험 ${open}개 · 나머지 ${locked.toLocaleString()}개는 정식 버전${INAPP ? ' <button class="vfbuy" data-iap="buy">열기</button>' : ''}</p>` : ''}
      ${VLK_OK ? `<a class="vrow vlkrow" href="#/vocab/lock"><span>잠금화면에 단어 띄우기</span><svg viewBox="0 0 8 14" fill="none" aria-hidden="true"><path d="M1.5 1.5l5 5.5-5 5.5" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/></svg></a>` : ''}
      <p class="vsr" id="vsr"></p>
      <button class="btn main vsclose" id="vsclose">닫기</button></div></div></div>`;
    const sheet = document.getElementById('vsheet');
    // 공부 중에 '홈'을 누르면 한 번 묻는다: 기록은 답할 때마다 저장되니 그만둬도 괜찮다고 안심시키고, 계속하기를 기본으로
    app.querySelector(KA ? '.vback' : '.vhomeb').onclick = e => {
      if (!document.getElementById('vcard') || document.querySelector('.vpop')) return; // 카드가 없으면(잠긴 급수·완료 화면) 바로 나간다
      e.preventDefault();
      const h = head(), d = document.createElement('div'), prevKeys = vkeys;
      d.className = 'vsheet vpop'; d.innerHTML = `<div class="vsin vpin" role="dialog" aria-label="그만하기">
        <p class="vpt">${vname(l)} ${r}회독 · ${rows.length}개 중 ${h.seen}개 봤어요</p><h2>오늘은 그만하실 건가요?</h2>
        <p class="vpd">괜찮아요. 지금까지 공부한 기록은 전부 저장됩니다.<br>다음에 이어서 하면 돼요.</p>
        <button class="btn main" id="vqstay">계속 공부하기</button><button class="btn" id="vqgo">그만하기</button></div>`;
      app.querySelector('.vapp').append(d);
      const close = () => { d.remove(); vkeys = prevKeys; };
      vkeys = k => { if (k.key === 'Escape' || k.key === 'Enter') close(); };
      document.getElementById('vqstay').onclick = close;
      d.onclick = k => { if (k.target === d) close(); };
      document.getElementById('vqgo').onclick = () => { d.remove(); location.hash = KA ? vhref(l) : '#/vocab'; };
    };
    const openSheet = on => { sheet.hidden = !on; const g = document.getElementById('vgear'); if (g) g.setAttribute('aria-expanded', on); };
    document.getElementById('vsclose').onclick = () => openSheet(false);
    sheet.onclick = e => { if (e.target === sheet) openSheet(false); };
    // あ 토글: 히라가나(단어 읽기 + 예문 후리가나)를 켜고 끈다. 끄면 한자만 보고 읽기 연습. 앞면은 늘 한자만(퀴즈)
    document.getElementById('vtg').onchange = e => {
      const k = e.target.dataset.k; if (!k) return;
      const [, , c] = (KA ? KVT : VT).find(v => v[0] === k), on = e.target.checked;
      if (k === 'kstroke' && flipped) { const kw = document.getElementById('kguide'); if (on) kstrLoad(() => kstroke(kw, cur[0])); else kw.innerHTML = ''; }
      localStorage.setItem(k, on ? '1' : '0'); app.querySelector('.vapp').classList.toggle(c, !on); vfit();
    };
    document.getElementById('vfts').onclick = e => {
      const b = e.target.closest('[data-f]'); if (!b) return;
      localStorage.setItem('vfont', b.dataset.f); vFontSet(b.dataset.f); vfit();
      document.querySelectorAll('#vfts .vft').forEach(x => x.setAttribute('aria-pressed', x === b));
    };
    const box = document.getElementById('vbox');
    if (KA) document.getElementById('ksnd').onchange = e => { const on = e.target.checked; localStorage.setItem('vsnd', on ? '1' : '0'); if (!on) stopSay(); };
    {
      const sr = document.getElementById('vsr');
      sr.innerHTML = `<span>${ci + 1}장 ${vrangeL(l, CH[ci])} · 지금 <b>${C.d + 1}회독째</b>${C.d ? ` · ${C.d}회독 마침` : ''}</span> <button class="vreset" id="vreset">기록 지우기</button>`;
      const chapAsk = () => {
        // 기기 확인 창(confirm)은 미리보기(iframe)·일부 앱 화면에서 막혀 눌러도 아무 일이 없었다 → 화면 안 팝업으로 묻는다(2026-12-25)
        const d = document.createElement('div'), prevKeys = vkeys, close = () => { d.remove(); vkeys = prevKeys; };
        d.className = 'vsheet vpop';
        d.innerHTML = `<div class="vsin vpin" role="dialog" aria-label="장 기록 지우기 확인"><h2>${vname(l)} ${ci + 1}장 기록을 지울까요?</h2>
          <p class="vpd">1회독 첫 ${vunit(l)}부터 다시 시작해요.<br><b>지우면 되돌릴 수 없어요.</b></p>
          <button class="btn main" data-a="no">취소</button><button class="btn vdel" data-a="del">이 장 기록 지우기</button></div>`;
        vkeys = k => { if (k.key === 'Escape') close(); };
        d.onclick = e => {
          const t = e.target.closest('[data-a]'), act = e.target === d ? 'no' : t && t.dataset.a;
          if (act === 'no') return close();
          if (act !== 'del') return;
          close(); delete VCH[l + '-' + ci];
          // 이 장 단어의 '알아요' 기록도 지운다. 단, 공부한 적 있는 다른 장에도 들어 있는 단어는 그 장의 기록이라 남긴다
          const used = CH.map((c, i) => [c, vchPeek(l, i)]), kept = new Set(used.flatMap(([, r]) => r.s));
          rows.forEach((w, n) => { const at = CH[ci][0] + n, k = vkey(w); if (!kept.has(k) && !used.some(([c, r]) => r.d && at >= c[0] && at < c[1])) delete VS[k]; });
          saveVCH(); saveVS(); vocab(l, ci);
        };
        app.querySelector('.vapp').append(d);
      };
      // 설정 창의 '기록 지우기': 이 장만 / 이 급수만 / 전체 중에서 고른다
      document.getElementById('vreset').onclick = () => { openSheet(false); vResetAsk(l, all => { location.hash = all ? '#/vocab' : vhref(l); }, { name: `${vname(l)} ${ci + 1}장`, go: chapAsk }); };
    }
    if (!rows.length) {
      box.innerHTML = `<div class="card vend"><h2>🔒 N${l} 단어 ${locked.toLocaleString()}개</h2><p>정식 버전에서 열립니다.</p><p class="btns"><a class="btn main" href="#/vocab/n3">N3 무료 체험 ${VFREE[3]}개</a><a class="btn" href="#/vocab">급수 고르기</a></p>${iapButtons()}</div>`;
      return void (vkeys = null);
    }

    // 회독 순서: ① 이번 회독에서 아직 안 본 단어 (지난 회독에서 틀린 단어 먼저) → ② 이번 회독에서 틀린 단어만 다 맞힐 때까지 반복
    // 이 장의 이번 회독 기록(본·맞힘·몰라요)과 지난 회독에서 틀린 단어
    const r = C.d + 1, S = new Set(C.s), O = new Set(C.o), X = new Set(C.x), W = new Set(C.w);
    const saveC = () => { C.s = [...S]; C.o = [...O]; C.x = [...X]; saveVCH(); };
    let queue, phase, cur, flipped;
    const plan = () => {
      const first = rows.filter(w => !S.has(vkey(w)));
      if (first.length) { phase = 1; queue = [...first.filter(w => W.has(vkey(w))), ...first.filter(w => !W.has(vkey(w)))]; return; }
      phase = 2; queue = rows.filter(w => !O.has(vkey(w)));
    };
    const head = () => {
      const ok = rows.filter(w => O.has(vkey(w))).length, seen = rows.filter(w => S.has(vkey(w))).length, wrong = seen - ok;
      const rd = document.getElementById('vround'); if (rd) rd.textContent = `· ${r}회독째`;
      const sm = document.getElementById('vsum'); if (sm) sm.innerHTML = `<span class="ok" title="맞힌 단어">✓${ok}<small>/${rows.length}</small></span> <span class="no" title="몰라요">✗${wrong}</span>`;
      return { ok, seen, wrong };
    };
    const next = () => {
      if (!queue.length) { const was = phase; plan(); if (phase === 2 && was !== 2 && queue.length) return pop(); }
      const h = head();
      if (!queue.length) return end();
      cur = queue.shift(); flipped = false;
      const w = cur, s = VS[vkey(w)] || [], prevWrong = phase === 1 && W.has(vkey(w));
      const chip = phase === 2 ? '<span class="vst no">틀린 단어 다시</span>' : prevWrong ? '<span class="vst no">지난 회독에서 틀림</span>' : !s[1] ? `<span class="vst new">새 ${vunit(l)}</span>` : `<span class="vst">${s[1]}번 봄</span>`;
      if (KA) document.getElementById('kcnt').textContent = phase === 1 ? `${h.seen + 1} / ${rows.length}` : `다시 · 남은 ${h.wrong}`;
      box.innerHTML = KA ? `<div class="vprog kprog"><i class="bar"><i style="width:${Math.max(2, (phase === 1 ? h.seen : h.ok) / rows.length * 100)}%"></i></i></div>
      <div class="card vcard" id="vcard">
${kanaCard(w)}</div>
      <div class="vbtns"><button class="btn vno" id="vno">몰라요</button><button class="btn vyes" id="vyes">알아요</button></div>` : `<div class="vprog"><span>${phase === 1 ? `${h.seen + 1} / ${rows.length}` : `다시 · 남은 ${h.wrong}`}</span><i class="bar"><i style="width:${Math.max(2, (phase === 1 ? h.seen : h.ok) / rows.length * 100)}%"></i></i>${freeTag}</div>
      <div class="card vcard" id="vcard">
        <div class="vtop"><span class="vsum" id="vsum"></span>${chip}${KA || w[6] ? '' : '<span class="vst" title="JLPT 단어 목록에 없어, 들어간 한자의 급수로 정했습니다">급수 추정</span>'}<span class="sp"></span>${vSndBtn()}<button class="vgear" id="vgear" aria-label="보기 설정" aria-expanded="false">${VGEAR}</button></div>
${`        <div class="vfront"><button class="vsayw" id="vsayw" aria-label="발음 듣기"><span class="vread" lang="ja">${esc(w[1])}</span><span class="vword" lang="ja" style="--n:${VWN([...w[0]].length)};--len:${[...w[0]].length}">${esc(w[0])}</span></button><div class="vmean">${escKo(w[2])}</div>${w[4] && w[4].length ? `<span class="vfex" lang="ja" role="button" tabindex="0" aria-label="예문 듣기" data-say="${esc(kanaOf(w[4]))}" data-key="${esc(w[4].map(g => g[0]).join(''))}" style="--m:${Math.max(14, w[4].map(g => g[0]).join('').length)}">${jaSoft(w[4].map(g => g[0]).join(''))}</span>` : ''}<button class="vflip" id="vflip">눌러서 뜻 보기</button></div>
        <div class="vbk" id="vbk" hidden>
          <div class="vsec">${w[4] && w[4].length ? `<div class="vex"><p class="ja" lang="ja" style="--m:${Math.max(14, w[4].map(g => g[0]).join('').length)}">${vKn(jaSoften(w[4], ''))}<button class="spk vjspk" data-say="${esc(kanaOf(w[4]))}" data-key="${esc(w[4].map(g => g[0]).join(''))}" aria-label="문장 듣기">🔊</button></p><p class="kor">${escKo(w[5])}</p></div>` : ''}</div>
          ${vpics(w)}
        </div>`}</div>
      <div class="vbtns"><button class="btn vno" id="vno">몰라요</button><button class="btn vyes" id="vyes">알아요</button></div>`;
      head(); // 카드 안 맞힘/틀림(✓0/20 ✗0)을 채운다
      vfit(); // 앞면 예문을 두 줄에 고르게
      document.getElementById('vgear').onclick = () => openSheet(sheet.hidden);
      document.getElementById('vflip').onclick = () => { if (!swiped) flip(); };
      document.getElementById('vsayw').onclick = () => { if (swiped) return; KA ? ksay(cur) : vSay(cur[1], vWKey(cur[1])); };
      if (KA) { kpadInit(document.getElementById('kpad')); document.getElementById('krd').onclick = () => { if (swiped) return; ksay(cur); if (vOn('kstroke')) kstroke(document.getElementById('kguide'), cur[0]); }; }
      if (!KA) document.getElementById('vsnd').onclick = e => { // 소리 켜기/끄기
        const on = !vSnd(), t = e.currentTarget; localStorage.setItem('vsnd', on ? '1' : '0'); if (!on) stopSay();
        t.classList.toggle('off', !on); t.textContent = on ? '🔊' : '🔇'; t.setAttribute('aria-pressed', on); t.setAttribute('aria-label', `소리 ${on ? '끄기' : '켜기'}`);
      };
      swipe(document.getElementById('vcard'));
      document.getElementById('vno').onclick = () => answer(0);
      document.getElementById('vyes').onclick = () => answer(1);
      document.getElementById('vcard').onclick = e => {
        const b = e.target.closest('.spk,.vfex,.vex .ja,.kex'); if (b) { if (swiped) return; const s = b.dataset.say ? b : b.querySelector('.spk'); return s && vSay(s.dataset.say, s.dataset.key); } // 예문(앞면·뒷면)을 눌러도 문장 소리
        const t = e.target.closest('.vpk'); if (!t) return;
        box.querySelectorAll('.vpk').forEach(x => x.classList.toggle('on', x === t)); document.getElementById('vps').innerHTML = vstory(t.dataset.c); document.getElementById('vbig').src = t.querySelector('img').src; document.getElementById('vpt').innerHTML = `<span lang="ja">${t.dataset.c}</span> ${esc(vhun(t.dataset.c))}`; vfit();
      };
    };
    // 좌우 스와이프: 오른쪽 = 알아요, 왼쪽 = 몰라요. 카드가 손가락을 따라 기울고, 충분히 밀면 날아가며 넘어간다
    let swiped = false;
    const swipe = card => {
      let x0 = null, y0 = 0, dx = 0;
      card.addEventListener('pointerdown', e => { if (e.target.closest('.spk,.vpk,a,.vsnd,.vgear,.kex,.kpad') || e.button) return; x0 = e.clientX; y0 = e.clientY; dx = 0; swiped = false; card.style.transition = 'none'; });
      card.addEventListener('pointermove', e => {
        if (x0 === null) return; dx = e.clientX - x0;
        if (!swiped && Math.abs(dx) > 12 && Math.abs(dx) > Math.abs(e.clientY - y0)) { swiped = true; card.setPointerCapture?.(e.pointerId); }
        if (swiped) { card.style.transform = `translateX(${dx}px) rotate(${dx / 25}deg)`; card.dataset.sw = dx > 40 ? 'yes' : dx < -40 ? 'no' : ''; }
      });
      const up = () => {
        if (x0 === null) return; x0 = null; card.style.transition = '';
        if (swiped && Math.abs(dx) > 90) { card.style.transform = `translateX(${Math.sign(dx) * innerWidth}px) rotate(${Math.sign(dx) * 18}deg)`; setTimeout(() => answer(dx > 0 ? 1 : 0), 160); }
        else { card.style.transform = ''; card.dataset.sw = ''; }
        setTimeout(() => { swiped = false; }, 0); // 스와이프 끝의 click 이 뜻 보기로 번지지 않게
      };
      card.addEventListener('pointerup', up); card.addEventListener('pointercancel', up);
    };
    // 한 바퀴를 다 보면: 맞힘·모름을 보여 주고 '틀린 것만 다시' 또는 '처음부터 다시'를 고르게 한다
    const pop = () => {
      const h = head(); cur = null;
      box.innerHTML = '';
      const d = document.createElement('div'); d.className = 'vsheet vpop'; d.innerHTML = `<div class="vsin vpin" role="dialog" aria-label="${r}회독 한 바퀴 끝">
        <p class="vpt">${vname(l)} ${ci + 1}장 ${r}회독 · 한 바퀴 끝</p><h2>${rows.length}개 중 <b class="ok">${h.ok}개</b> 맞혔어요</h2>
        <p class="vpd">몰라요 <b class="no">${h.wrong}개</b>는 다 맞힐 때까지 다시 봐야 ${r}회독이 끝나요.${r > 1 ? `<br>지금까지 ${r - 1}회독을 마쳤어요.` : ''}</p>
        <button class="btn main" id="vpwrong">틀린 ${h.wrong}개만 다시 보기</button><button class="btn" id="vpall">처음부터 다시 공부하기</button></div>`;
      app.querySelector('.vapp').append(d);
      vkeys = e => { if (e.key === 'Enter') document.getElementById('vpwrong').click(); };
      document.getElementById('vpwrong').onclick = () => { d.remove(); vkeys = keys; next(); };
      document.getElementById('vpall').onclick = () => { d.remove(); vkeys = keys; restart(); };
    };
    // 이번 회독을 처음부터: 이번 회독에서 본 기록만 지운다(틀린 단어 표시는 남겨 다음 회독에서 먼저 나오게)
    const restart = () => { S.clear(); O.clear(); X.clear(); saveC(); queue = []; phase = 0; next(); };
    // 눌러서 뜻 보기 (카드 안 버튼, Space·Enter): 펼치면 버튼은 사라진다. 펼칠 때 단어 발음을 한 번 들려준다(소리가 켜져 있을 때)
    const flip = () => {
      if (!cur || flipped) return; flipped = true;
      document.getElementById('vbk').hidden = false;
      document.getElementById('vcard').classList.add('open');
      vfit();
      if (KA) kexAlign();
      KA ? ksay(cur) : vSay(cur[1], vWKey(cur[1]));
      if (KA && vOn('kstroke')) { const kw = document.getElementById('kguide'), c0 = cur[0]; kstrLoad(() => { if (cur && cur[0] === c0) kstroke(kw, c0); }); }
    };
    const answer = ok => {
      if (!cur) return;
      const k = vkey(cur), s = VS[k] || [];
      // 단어 기록 [마지막 대답, 본 횟수, 시각, 급수] + 이 장의 이번 회독 기록
      VS[k] = [ok, (s[1] || 0) + 1, Date.now(), l]; saveVS();
      S.add(k); if (ok) O.add(k); else X.add(k); saveC();
      cur = null; next();
    };
    const end = () => {
      vkeys = null;
      const wrong = rows.filter(w => X.has(vkey(w))), MAX = 6;
      head(); { const rd = document.getElementById('vround'); if (rd) rd.textContent = `· ${r}회독 완료`; } if (KA) document.getElementById('kcnt').textContent = `${r}회독 완료`;
      C.d = r; C.w = [...X]; S.clear(); O.clear(); X.clear(); saveC();
      const nx = vplay(CH, ci + 1, open) && CH[ci + 1];
      box.innerHTML = `<div class="card vend"><h2>🎉 ${ci + 1}장 ${r}회독 완료!</h2><p>${rows.length.toLocaleString()}개를 모두 맞혔어요.${wrong.length ? `<br>틀렸던 <b>${wrong.length}</b>개는 다음 회독에서 먼저 나옵니다.` : '<br>한 번도 틀리지 않았어요!'}</p>
        ${wrong.length ? `<ul class="vlist">${wrong.slice(0, MAX).map(w => `<li><b lang="ja">${esc(w[0])}</b> ${escKo(w[2])}</li>`).join('')}${wrong.length > MAX ? `<li class="more">외 ${wrong.length - MAX}개</li>` : ''}</ul>` : ''}
        ${!nx && locked ? `<p class="vfree">🔒 N${l} 나머지 ${locked.toLocaleString()}개는 정식 버전에서 이어집니다.</p>${iapButtons()}` : ''}
        <p class="btns vendb"><button class="btn${nx ? '' : ' main'}" id="vagain">이 장 한 번 더 (${r + 1}회독)</button>${nx ? `<a class="btn main" href="${vhref(l)}/${ci + 2}">다음 장 → ${ci + 2}장 ${vrangeL(l, nx)}</a>` : ''}${KA ? `<a class="btn" href="${vhref(l)}/test">확인 테스트</a>` : ''}<a class="btn" href="${vhref(l)}">장 목록</a></p></div>`;
      document.getElementById('vagain').onclick = () => vocab(l, ci);
    };
    const keys = vkeys = e => {
      if (!sheet.hidden) { if (e.key === 'Escape') openSheet(false); return; } // 설정 창이 열려 있으면 카드 키를 쉰다
      if (e.key === ' ' || e.key === 'Enter') { if (e.target.closest?.('a,button:not(#vflip)')) return; e.preventDefault(); flip(); }
      else if (e.key === 'ArrowLeft') answer(0);
      else if (e.key === 'ArrowRight') answer(1);
    };
    queue = []; next();
  });
}

const notFound = () => { app.innerHTML = '<h1>찾을 수 없습니다</h1><p><a href="#/">처음으로</a></p>'; };

// ---------- 라우터 ----------
// ---------- 잠금화면에 단어 띄우기 (#/vocab/lock, 사용자 2026-12-30) ----------
// 아이폰은 앱이 배경화면을 스스로 못 바꾼다. 그래서 ①여기서 배경 그림 한 장과 단어 그림(투명 PNG) 여러 장을 미리 만들어 앱 안에 저장하고
// ②아이폰 쪽 단축어 동작(app/ios/App/App/LockWord.swift)이 둘을 겹쳐 한 장을 돌려주면 ③단축어의 '배경화면 설정'이 잠금화면에 넣는다.
// 설정은 localStorage 'vlock' = { l 급수, x·y 단어 가운데 자리(0~1), s 크기, f 글씨체, c 글자 색, bg 'def'|'photo'|'solid', bc 단색, on 쓰는 중, t 마지막으로 만든 시각 }
// 고른 사진은 미리보기용 작은 그림만 localStorage 'vlockbg' 에, 원본 크기는 앱 안 파일(lockword/photo.jpg)에 둔다.
const VLK_DIR = 'lockword', VLK_N = 300, VLK_S = [.5, 1.8];
const VLK_COL = ['#ffffff', '#111111', '#ffd166', '#ff9f6b', '#ff8fa3', '#c9a7f5', '#9ad1ff', '#b8e6b0'];
const VLK_JF = { '': '"Hiragino Sans","Hiragino Kaku Gothic ProN","Yu Gothic","Noto Sans JP","KiraRareHan",sans-serif', exam: '"KiraExam","Hiragino Mincho ProN","KiraRareHan",serif', round: '"KiraRound","Hiragino Maru Gothic ProN","KiraRareHan",sans-serif' };
const VLK_KF = '"Pretendard Variable","Pretendard",-apple-system,"Apple SD Gothic Neo","Malgun Gothic","Noto Sans KR",sans-serif';
const VLK_DEF = { l: 0, x: .5, y: VLK_AND ? .8 : .62, /* 안드로이드(픽셀)는 알림이 없으면 큰 시계가 화면 가운데까지 내려와서 처음 자리를 더 아래로 둔다 */ s: 1, f: '', c: '#ffffff', bg: 'def', bc: '#334155', on: 0, t: 0 };
const vlkGet = () => { try { return Object.assign({}, VLK_DEF, JSON.parse(localStorage.getItem('vlock') || '{}')); } catch (e) { return Object.assign({}, VLK_DEF); } };
const vlkSet = c => { try { localStorage.setItem('vlock', JSON.stringify(c)); } catch (e) {} };
// 잠금화면 그림 크기(기기 픽셀). 미리보기(?app=1)는 아이폰 15 크기로 본다
const vlkScreen = () => { if (!INAPP) return [1179, 2556]; const d = window.devicePixelRatio || 1; return [Math.round(Math.min(screen.width, screen.height) * d), Math.round(Math.max(screen.width, screen.height) * d)]; };
const vlkPool = (l, all) => vPro() ? all : all.slice(0, VFREE[l] || 0);
const vlkDark = h => { const m = /^#?([0-9a-f]{6})$/i.exec(h || ''); if (!m) return false; const n = parseInt(m[1], 16); return (.299 * (n >> 16) + .587 * (n >> 8 & 255) + .114 * (n & 255)) / 255 < .45; };
const vlkFile = () => INAPP && CAP.registerPlugin ? (vlkFile.p || (vlkFile.p = CAP.registerPlugin('Filesystem'))) : null;
// 단어 한 덩이(읽기·단어·뜻)를 가운데 (cx, cy) 에 그린다. W = 그림 너비(px). dry 면 재기만 한다. [너비, 높이] 를 돌려준다
function vlkDraw(ctx, w, c, W, cx, cy, dry) {
  const word = w[0], read = w[1] && w[1] !== w[0] ? w[1] : '', mean = w[2] || '';
  const jf = VLK_JF[c.f] || VLK_JF[''], wt = c.f === 'exam' ? 600 : 700, maxW = W * .9;
  const mw = (font, t) => { ctx.font = font; return ctx.measureText(t).width; };
  let fs = W * .19 * c.s, ww = mw(`${wt} ${fs}px ${jf}`, word);
  if (ww > maxW) { fs *= maxW / ww; ww = maxW; }
  let rs = fs * .3, rw = read ? mw(`${wt} ${rs}px ${jf}`, read) : 0; // 읽기·뜻의 크기·굵기·간격은 앱 단어 카드 뒷면 비율(단어 56 · 읽기 17 · 뜻 23px)을 따른다
  if (rw > maxW) { rs *= maxW / rw; rw = maxW; }
  // 뜻이 길면 쉼표에서 두 줄로 나누고, 그래도 넘치면 글씨를 줄인다
  let ms = fs * .41, lines = mean ? [mean] : [];
  const kf = () => `800 ${ms}px ${VLK_KF}`;
  if (mean && mw(kf(), mean) > maxW) {
    const cut = [...mean.matchAll(/, /g)].map(m => m.index).sort((a, b) => Math.abs(a - mean.length / 2) - Math.abs(b - mean.length / 2))[0];
    if (cut !== undefined) lines = [mean.slice(0, cut + 1), mean.slice(cut + 2)];
    const big = Math.max(...lines.map(t => mw(kf(), t)));
    if (big > maxW) ms *= maxW / big;
  }
  const lw = lines.map(t => mw(kf(), t));
  const hr = read ? rs * 1.2 + fs * .085 : 0, hw = fs * 1.16, hm = ms * 1.42, top = lines.length ? fs * -.015 : 0; // 단어↔뜻 빈 곳 = 읽기↔단어와 같은 약 24% (사용자 2026-12-30 고름, 앱 카드 33% 는 떨어져 보인다고 함)
  const bw = Math.max(ww, rw, ...lw, 1), bh = hr + hw + top + hm * lines.length;
  if (dry) return [bw, bh];
  ctx.save();
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillStyle = c.c;
  ctx.shadowColor = vlkDark(c.c) ? 'rgba(255,255,255,.55)' : 'rgba(0,0,0,.45)'; ctx.shadowBlur = W * .014; ctx.shadowOffsetY = W * .003;
  let y = cy - bh / 2 + fs * .04; // 글자 덩이가 점선 칸 가운데에 오게
  // 글꼴마다 글자가 칸 안에서 놓이는 높이가 달라(명조는 낮게) 간격이 달라 보인다 → 기준 글자의 실제 잉크 위치를 재서 맞춘다
  const ink = t => { const m = ctx.measureText(t); return (m.actualBoundingBoxDescent - m.actualBoundingBoxAscent) / 2; };
  if (read) { ctx.font = `${wt} ${rs}px ${jf}`; if (c.f === 'exam') { // 시험지폰트는 두께가 하나뿐이라 읽기는 테두리를 덧그려 굵게 한다(사용자 2026-12-30)
    ctx.lineWidth = rs * .07; ctx.lineJoin = 'round'; ctx.strokeStyle = c.c; ctx.strokeText(read, cx, y + rs * .6 - ink('あいう')); } ctx.fillText(read, cx, y + rs * .6 - ink('あいう')); y += hr; }
  ctx.font = `${wt} ${fs}px ${jf}`; { const m = ctx.measureText('日本'), wy = y + fs * .019 + m.actualBoundingBoxAscent; ctx.fillText(word, cx, wy); y = wy + m.actualBoundingBoxDescent + fs * .135; } // 뜻 글자 위 끝이 단어 아래 끝에서 약 24% 떨어지게
  ctx.font = kf(); lines.forEach(t => { ctx.fillText(t, cx, y + hm / 2); y += hm; });
  ctx.restore();
  return [bw, bh];
}
// 배경: 기본(하늘·풀밭 빛깔, 사용자 2026-12-30 고름) · 단색 · 고른 사진(가득 차게 잘라 넣는다)
function vlkBg(ctx, W, H, c, img) {
  if (c.bg === 'photo' && img && img.width) {
    const k = Math.max(W / img.width, H / img.height), w = img.width * k, h = img.height * k;
    ctx.drawImage(img, (W - w) / 2, (H - h) / 2, w, h);
  } else if (c.bg === 'solid') { ctx.fillStyle = c.bc; ctx.fillRect(0, 0, W, H); }
  else {
    const g = ctx.createLinearGradient(W * .42, 0, W * .58, H);
    g.addColorStop(0, '#7fb2d9'); g.addColorStop(.45, '#cfe3ee'); g.addColorStop(.46, '#6f8f5a'); g.addColorStop(1, '#3f6b3c');
    ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
  }
}
// 단어가 시계를 가리지 않게, 화면 밖으로 나가지 않게 가운데 자리를 고친다
function vlkClamp(c, bw, bh, W, H) {
  const hx = Math.min(.5, bw / W / 2 + .05), y0 = .262 + bh / H / 2, y1 = .98 - bh / H / 2; // 막는 곳은 시계 자리(숫자 아래 끝 = 화면 높이의 약 26%)뿐, 아래는 막지 않는다(사용자 2026-12-30)
  c.x = Math.min(1 - hx, Math.max(hx, c.x)); c.y = y0 > y1 ? (y0 + y1) / 2 : Math.min(y1, Math.max(y0, c.y));
}
const vlkImg = src => new Promise(ok => { if (!src) return ok(null); const i = new Image(); i.onload = () => ok(i); i.onerror = () => ok(null); i.src = src; });
const vlkFonts = (c, w) => document.fonts && document.fonts.load ? Promise.all([document.fonts.load(`700 40px ${VLK_JF[c.f] || VLK_JF['']}`, w[0] + (w[1] || '')), document.fonts.load(`700 40px ${VLK_KF}`, w[2] || '가')]).catch(() => {}) : Promise.resolve();
// 실제 앱: 배경 한 장 + 단어 그림 n 장 + 설정 파일을 앱 안(Library/lockword)에 쓴다. rows = 그 급수에서 열려 있는 단어, big = 고른 사진(원본 크기 dataURL, 없으면 저장해 둔 파일을 읽는다)
async function vlkWrite(c, rows, big, tick) {
  const fsys = vlkFile(); if (!fsys) throw new Error('nofs');
  const [W, H] = vlkScreen(), wr = (name, data) => fsys.writeFile({ path: `${VLK_DIR}/${name}`, data, directory: 'LIBRARY', recursive: true });
  const b64 = u => u.slice(u.indexOf(',') + 1);
  const cv = document.createElement('canvas'), ctx = cv.getContext('2d');
  let img = null;
  if (c.bg === 'photo') {
    if (big) await wr('photo.jpg', b64(big));
    else { try { big = 'data:image/jpeg;base64,' + (await fsys.readFile({ path: `${VLK_DIR}/photo.jpg`, directory: 'LIBRARY' })).data; } catch (e) { big = ''; } }
    img = await vlkImg(big || localStorage.getItem('vlockbg'));
  }
  cv.width = W; cv.height = H; vlkBg(ctx, W, H, c, img);
  await wr('bg.jpg', b64(cv.toDataURL('image/jpeg', .92)));
  const pick = rows.map((r, i) => [Math.random(), i]).sort((a, b) => a[0] - b[0]).slice(0, VLK_N).map(x => rows[x[1]]);
  let far = 0; // 가장 큰 단어 덩이로 자리를 고쳐 둔다(어느 단어도 시계를 가리지 않게)
  for (let i = 0; i < pick.length; i++) {
    const w = pick[i]; await vlkFonts(c, w);
    const [bw, bh] = vlkDraw(ctx, w, c, W, 0, 0, true), pad = Math.ceil(W * .04);
    far = Math.max(far, bh);
    cv.width = Math.ceil(bw) + pad * 2; cv.height = Math.ceil(bh) + pad * 2;
    vlkDraw(ctx, w, c, W, cv.width / 2, cv.height / 2);
    await wr(`w${i}.png`, b64(cv.toDataURL('image/png')));
    if (tick && i % 5 === 4) tick(i + 1, pick.length);
  }
  const k = Object.assign({}, c); vlkClamp(k, 0, far, W, H);
  await wr('config.json', btoa(JSON.stringify({ w: W, h: H, cx: Math.round(k.x * W), cy: Math.round(k.y * H), n: pick.length })));
  c.on = 1; c.t = Date.now(); vlkSet(c);
  return pick.length;
}
// 앱을 켤 때: 쓰는 중이고 만든 지 하루쯤 지났으면 단어 묶음을 새로 뽑아 조용히 다시 만든다
function vlkRefresh() {
  const c = vlkGet(); if (!(INAPP && VLK_OK && c.on && c.l && Date.now() - c.t > 20 * 3600e3)) return;
  const go = rows => { const p = vlkPool(c.l, rows); if (p.length) vlkWrite(c, p, '').catch(() => {}); };
  if (VOC[c.l]) return go(VOC[c.l]);
  const old = window.VB; window.VB = (n, rows) => { VOC[n] = rows; if (n) vFixLevel(n, rows); };
  const s = document.createElement('script'); s.src = `data/vocab/n${c.l}.js?v=${V}`;
  s.onload = () => { s.remove(); if (old) window.VB = old; if (VOC[c.l]) go(VOC[c.l]); }; s.onerror = () => s.remove();
  document.body.appendChild(s);
}
// 잠금화면 위젯에 보여 줄 단어 목록을 앱 안(Library/lockword/widget.json)에 쓴다. 아이폰 쪽(WidgetBridge.swift)이 위젯과 같이 쓰는 폴더로 옮긴다
// l = 급수, rows = 그 급수에서 열려 있는 단어. 같은 급수·같은 구매 상태로는 하루에 한 번만 다시 뽑는다
function vlkWidget(l, rows, force) {
  const fsys = vlkFile(); if (!fsys || !rows || !rows.length) return;
  const tag = `${l}|${vPro() ? 1 : 0}|${rows.length}|${new Date().toDateString()}`;
  if (!force && localStorage.getItem('vwdg') === tag) return;
  const pick = rows.map((r, i) => [Math.random(), i]).sort((a, b) => a[0] - b[0]).slice(0, VLK_N).map(x => [rows[x[1]][0], rows[x[1]][1] || '', rows[x[1]][2] || '']);
  const json = JSON.stringify({ l, min: 30, words: pick });
  fsys.writeFile({ path: `${VLK_DIR}/widget.json`, data: btoa(unescape(encodeURIComponent(json))), directory: 'LIBRARY', recursive: true })
    .then(() => { try { localStorage.setItem('vwdg', tag); } catch (e) {} }).catch(() => {});
}
// 앱을 켤 때: 꾸미기에서 고른 급수(없으면 마지막에 공부한 급수, 그것도 없으면 N3)로 위젯 단어를 준비한다
function vlkWidgetBoot() {
  if (!(INAPP && VLK_OK) || VLK_AND) return;
  const c = vlkGet(), openL = l => vPro() || !!VFREE[l], L = vlastGet().l;
  const l = c.l && openL(c.l) ? c.l : L >= 1 && L <= 5 && openL(L) ? L : [3, 5, 4, 2, 1].find(openL) || 3;
  const go = rows => vlkWidget(l, vlkPool(l, rows));
  if (VOC[l]) return go(VOC[l]);
  const old = window.VB; window.VB = (n, rows) => { VOC[n] = rows; if (n) vFixLevel(n, rows); };
  const s = document.createElement('script'); s.src = `data/vocab/n${l}.js?v=${V}`;
  s.onload = () => { s.remove(); if (old) window.VB = old; if (VOC[l]) go(VOC[l]); }; s.onerror = () => s.remove();
  document.body.appendChild(s);
}
function vocabLock() {
  if (!VLK_OK) return void location.replace('#/vocab');
  document.body.classList.add('vmode');
  const c = vlkGet(), [SW, SH] = vlkScreen();
  const openL = l => vPro() || !!VFREE[l];
  if (!c.l || !openL(c.l)) { const L = vlastGet().l; c.l = L >= 1 && L <= 5 && openL(L) ? L : [3, 5, 4, 2, 1].find(openL) || 3; }
  let rows = null, sample = ['約束', 'やくそく', '약속'], img = null, big = '', box = [0, 0], busy = false;
  const chip = (k, v, t, on, x) => `<button type="button" class="vlkc${on ? ' on' : ''}" data-${k}="${v}"${x || ''}>${t}</button>`;
  app.innerHTML = `<div class="vapp vlk"><div class="vlktop"><div class="vbar"><a class="vback" href="${VLK_AND ? '#/vocab' : '#/vocab/lock'}" aria-label="${VLK_AND ? '급수 고르기' : '방식 고르기'}">‹</a><b>${VLK_AND ? '잠금화면에 단어 띄우기' : '배경화면으로 띄우기'}</b></div></div>
    <div class="vlkpv" id="vlkpv"><canvas id="vlkcv" aria-label="잠금화면 미리보기"></canvas></div>
    <p class="vlkhint" id="vlkhint">단어를 손가락으로 끌어서 옮겨요</p>
    <div class="vlkrows">
    <b class="vlkh">글자 크기</b><div class="vlksz"><span>가</span><input type="range" id="vlks" min="${VLK_S[0]}" max="${VLK_S[1]}" step="0.01" value="${c.s}" aria-label="글자 크기"><span>가</span></div>
    <b class="vlkh">배경</b><div class="vlkr" id="vlkbg">${chip('bg', 'def', '기본', c.bg === 'def')}<label class="vlkc${c.bg === 'photo' ? ' on' : ''}" data-bg="photo">내 사진<input type="file" id="vlkph" accept="image/*"></label><label class="vlkc${c.bg === 'solid' ? ' on' : ''}" data-bg="solid">단색<input type="color" id="vlkbc" value="${c.bc}"></label></div>
    <b class="vlkh">급수</b><div class="vlkr" id="vlkl">${[5, 4, 3, 2, 1].map(l => chip('l', l, (openL(l) ? '' : '🔒 ') + 'N' + l, c.l === l, openL(l) ? '' : ' data-lock="1"')).join('')}</div>
    <b class="vlkh">글꼴</b><div class="vlkr" id="vlkf">${VFT.map(([k, t]) => chip('f', k, `<i class="jf${k || 'base'}" lang="ja">日本</i> ${t}`, c.f === k)).join('')}</div>
    <b class="vlkh">글자 색</b><div class="vlkcol" id="vlkcol">${VLK_COL.map(h => `<button type="button" class="vlksw${c.c === h ? ' on' : ''}" data-c="${h}" style="background:${h}" aria-label="글자 색 ${h}"></button>`).join('')}<label class="vlksw vlkany${VLK_COL.includes(c.c) ? '' : ' on'}" aria-label="다른 색 고르기"><i>+</i><input type="color" id="vlkcc" value="${c.c}"></label></div>
    </div>
    <div class="vbtns one"><button class="btn main" id="vlkgo">잠금화면에 쓰기</button></div></div>`;
  const pv = document.getElementById('vlkpv'), cv = document.getElementById('vlkcv'), ctx = cv.getContext('2d'), hint = document.getElementById('vlkhint'), goB = document.getElementById('vlkgo');
  const say = t => { hint.textContent = t || '단어를 손가락으로 끌어서 옮겨요'; hint.classList.toggle('warn', !!t); };
  const rr = (x, y, w, h, r) => { ctx.beginPath(); ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r); ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath(); };
  let PW = 0, PH = 0;
  const paint = () => {
    if (!cv.isConnected || !PW) return;
    const W = cv.width, H = cv.height;
    ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.clearRect(0, 0, W, H);
    vlkBg(ctx, W, H, c, img);
    { // 시계 자리(진짜 잠금화면에서는 아이폰이 그린다)
      const d = new Date(), dark = c.bg === 'solid' && !vlkDark(c.bc);
      ctx.save(); ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillStyle = dark ? '#111' : '#fff'; if (!dark) { ctx.shadowColor = 'rgba(0,0,0,.3)'; ctx.shadowBlur = W * .012; }
      ctx.font = `600 ${W * .058}px ${VLK_KF}`; ctx.fillText(`${d.getMonth() + 1}월 ${d.getDate()}일 ${'일월화수목금토'[d.getDay()]}요일`, W / 2, H * .135);
      ctx.font = `700 ${W * .25}px ${VLK_KF}`; ctx.fillText(`${d.getHours() % 12 || 12}:${String(d.getMinutes()).padStart(2, '0')}`, W / 2, H * .215);
      ctx.restore();
    }
    box = vlkDraw(ctx, sample, c, W, 0, 0, true); vlkClamp(c, box[0], box[1], W, H);
    const cx = c.x * W, cy = c.y * H, p = W * .035;
    vlkDraw(ctx, sample, c, W, cx, cy);
    ctx.save(); ctx.lineWidth = Math.max(1, W * .006); ctx.strokeStyle = vlkDark(c.c) ? 'rgba(0,0,0,.6)' : 'rgba(255,255,255,.9)'; ctx.setLineDash([W * .022, W * .016]);
    rr(cx - box[0] / 2 - p, cy - box[1] / 2 - p, box[0] + p * 2, box[1] + p * 2, W * .04); ctx.stroke(); ctx.restore();
  };
  const fit = () => {
    if (!cv.isConnected) return removeEventListener('resize', fit);
    cv.style.width = cv.style.height = '0px';
    const h = Math.floor(pv.clientHeight), w = Math.floor(Math.min(pv.clientWidth, h * SW / SH)), d = Math.min(3, window.devicePixelRatio || 1);
    PH = Math.floor(w * SH / SW); PW = w; cv.style.width = PW + 'px'; cv.style.height = PH + 'px'; cv.width = Math.round(PW * d); cv.height = Math.round(PH * d);
    paint();
  };
  const redraw = () => vlkFonts(c, sample).then(paint);
  const save = () => vlkSet(c);
  const setLevel = l => { c.l = l; rows = null; loadVocab(l, all => { rows = vlkPool(l, all); if (rows.length) sample = rows[0]; redraw(); if (INAPP) vlkWidget(l, rows, true); }); };
  addEventListener('resize', fit); fit(); setLevel(c.l);
  if (c.bg === 'photo') vlkImg(localStorage.getItem('vlockbg')).then(i => { if (i) img = i; else c.bg = 'def'; marks(); paint(); });
  function marks() {
    document.querySelectorAll('#vlkbg .vlkc').forEach(b => b.classList.toggle('on', b.dataset.bg === c.bg));
    document.querySelectorAll('#vlkl .vlkc').forEach(b => b.classList.toggle('on', +b.dataset.l === c.l));
    document.querySelectorAll('#vlkf .vlkc').forEach(b => b.classList.toggle('on', b.dataset.f === c.f));
    document.querySelectorAll('#vlkcol .vlksw').forEach(b => b.classList.toggle('on', b.dataset.c ? b.dataset.c === c.c : !VLK_COL.includes(c.c)));
    const any = document.querySelector('#vlkcol .vlkany'); any.style.setProperty('--pick', VLK_COL.includes(c.c) ? '#fff' : c.c);
  }
  marks();
  // 끌어서 옮기기 · 두 손가락으로 크기 바꾸기
  const pts = new Map(); let pinch = 0;
  const at = e => { const r = cv.getBoundingClientRect(); return [(e.clientX - r.left) / r.width, (e.clientY - r.top) / r.height]; };
  cv.addEventListener('pointerdown', e => { cv.setPointerCapture(e.pointerId); pts.set(e.pointerId, at(e)); pinch = 0; say(''); e.preventDefault(); });
  cv.addEventListener('pointermove', e => {
    if (!pts.has(e.pointerId)) return;
    const was = pts.get(e.pointerId), now = at(e); pts.set(e.pointerId, now);
    if (pts.size === 1) { c.x += now[0] - was[0]; c.y += now[1] - was[1]; }
    else if (pts.size === 2) {
      const [a, b] = [...pts.values()], dist = Math.hypot((a[0] - b[0]) * PW, (a[1] - b[1]) * PH);
      if (pinch) { c.s = Math.min(VLK_S[1], Math.max(VLK_S[0], c.s * dist / pinch)); szB.value = c.s; szFill(); }
      pinch = dist;
    }
    paint();
  });
  const up = e => { if (pts.delete(e.pointerId)) { pinch = 0; save(); } };
  cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', up);
  const szB = document.getElementById('vlks'), szFill = () => szB.style.setProperty('--p', (c.s - VLK_S[0]) / (VLK_S[1] - VLK_S[0]) * 100 + '%');
  szB.oninput = e => { c.s = +e.target.value; szFill(); paint(); save(); }; szFill();
  document.getElementById('vlkbg').onclick = e => { const b = e.target.closest('button[data-bg]'); if (b) { c.bg = 'def'; marks(); paint(); save(); } };
  document.getElementById('vlkbc').oninput = e => { c.bc = e.target.value; c.bg = 'solid'; marks(); paint(); save(); };
  document.getElementById('vlkbc').onclick = () => { c.bg = 'solid'; marks(); paint(); save(); };
  document.getElementById('vlkph').onchange = e => {
    const f = e.target.files && e.target.files[0]; e.target.value = ''; if (!f) return;
    const u = URL.createObjectURL(f);
    vlkImg(u).then(i => {
      URL.revokeObjectURL(u); if (!i) return say('이 사진은 열 수 없어요. 다른 사진을 골라 주세요.');
      const t = document.createElement('canvas'), x = t.getContext('2d'), cc = { bg: 'photo' };
      t.width = SW; t.height = SH; vlkBg(x, SW, SH, cc, i); big = t.toDataURL('image/jpeg', .92);
      t.width = 360; t.height = Math.round(360 * SH / SW); vlkBg(x, t.width, t.height, cc, i);
      const small = t.toDataURL('image/jpeg', .8); try { localStorage.setItem('vlockbg', small); } catch (err) {}
      vlkImg(small).then(s => { img = s; c.bg = 'photo'; marks(); paint(); save(); });
    });
  };
  document.getElementById('vlkl').onclick = e => { const b = e.target.closest('[data-l]'); if (!b) return; if (b.dataset.lock) return say('이 급수는 정식 버전에서 열려요.'); say(''); setLevel(+b.dataset.l); marks(); save(); };
  document.getElementById('vlkf').onclick = e => { const b = e.target.closest('[data-f]'); if (!b) return; c.f = b.dataset.f; marks(); redraw(); save(); };
  document.getElementById('vlkcol').onclick = e => { const b = e.target.closest('button[data-c]'); if (!b) return; c.c = b.dataset.c; marks(); paint(); save(); };
  document.getElementById('vlkcc').oninput = e => { c.c = e.target.value; marks(); paint(); save(); };
  goB.onclick = () => {
    if (busy) return; if (!rows || !rows.length) return say('단어를 불러오는 중이에요. 잠시 뒤 다시 눌러 주세요.');
    save();
    if (!INAPP) return void (location.hash = '#/vocab/lock/guide'); // 미리보기: 파일은 만들지 않고 안내만 보여 준다
    busy = true; goB.disabled = true; goB.textContent = '단어 그림 만드는 중…';
    vlkWrite(c, rows, big, (i, n) => { goB.textContent = `단어 그림 만드는 중 ${i}/${n}`; })
      .then(() => { if (!VLK_AND) return; goB.textContent = '잠금화면에 넣는 중…'; const P = vlkAnd(); return P.apply({ restart: true }).then(() => P.schedule({ minutes: vlkEv(c) })); }) // 안드로이드: 바로 잠금화면에 넣고 자동으로 바뀌게 한다
      .then(() => { location.hash = '#/vocab/lock/guide'; })
      .catch(e => { busy = false; goB.disabled = false; goB.textContent = '잠금화면에 쓰기'; say(VLK_AND && e && e.code === 'NOT_ALLOWED' ? '이 휴대폰은 앱이 배경화면을 바꿀 수 없게 되어 있어요.' : '만들지 못했어요. 앱을 껐다 켠 뒤 다시 해 주세요.'); });
  };
}
// 방식 고르기 (#/vocab/lock): 위젯(쉬움) 또는 배경화면(크게 꾸미기). 사용자 2026-12-31 "위젯 혹은 배경화면 단축어 받기 중 선택할 수 있게"
function vocabLockPick() {
  if (!VLK_OK) return void location.replace('#/vocab');
  document.body.classList.add('vmode');
  const ph = k => `<span class="vlkph ${k}" aria-hidden="true"><i></i>${k === 'wd' ? '<u></u>' : '<b>単語</b>'}</span>`;
  const card = (k, href, t, tag, d) => `<a class="vlkpk" href="${href}">${ph(k)}<span class="vlkpt"><b>${t}</b><em>${tag}</em><span>${d}</span></span><svg viewBox="0 0 8 14" fill="none" aria-hidden="true"><path d="M1 1l6 6-6 6" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg></a>`;
  app.innerHTML = `<div class="vapp vlk vlkp"><div class="vlktop"><div class="vbar"><a class="vback" href="#/vocab" aria-label="급수 고르기">‹</a><b>잠금화면에 단어 띄우기</b></div></div>
    <p class="vlkgp">어떤 방식으로 띄울까요?</p>
    ${card('wd', '#/vocab/lock/widget', '위젯', '설정이 쉬워요', '쓰던 배경화면 그대로 두고<br>시계 아래에 작게 띄워요.')}
    ${card('wl', '#/vocab/lock/wall', '배경화면', '크게 꾸밀 수 있어요', '사진·글씨체·색·자리를 골라<br>크게 띄워요. 단축어 설정이 필요해요.')}
    <div class="vlkfill"></div></div>`;
}
// 위젯 넣는 법 (#/vocab/lock/widget). 급수를 고르면 위젯에 뜰 단어 묶음을 바꿔 쓴다
const VLKW = [
  ['잠금화면 배경을 꾹 누르기', '시계가 보이는 잠금화면에서<br>배경을 1~2초 꾹 누르고 있어요.<br>아래에 <b>사용자화</b>가 나오면 눌러요.'],
  ['‘잠금 화면’ 고르기', '시계 아래 <b>위젯 추가</b> 칸을 눌러요.'],
  ['‘키라키라’ 넣기', '목록에서 <b>키라키라</b>를 눌러 넣고<br>오른쪽 위 <b>완료</b>를 눌러요.'],
];
function vocabLockWidget() {
  if (!VLK_OK) return void location.replace('#/vocab');
  document.body.classList.add('vmode');
  const c = vlkGet(), openL = l => vPro() || !!VFREE[l];
  if (!c.l || !openL(c.l)) { const L = vlastGet().l; c.l = L >= 1 && L <= 5 && openL(L) ? L : [3, 5, 4, 2, 1].find(openL) || 3; }
  app.innerHTML = `<div class="vapp vlk vlkg vlkw"><div class="vlktop"><div class="vbar"><a class="vback" href="#/vocab/lock" aria-label="방식 고르기">‹</a><b>위젯으로 띄우기</b></div></div>
    <div class="vlkrows"><b class="vlkh">위젯에 띄울 급수</b><div class="vlkr" id="vlkl">${[5, 4, 3, 2, 1].map(l => `<button type="button" class="vlkc${c.l === l ? ' on' : ''}" data-l="${l}"${openL(l) ? '' : ' data-lock="1"'}>${openL(l) ? '' : '🔒 '}N${l}</button>`).join('')}</div></div>
    <p class="vlkhint" id="vlkhint">단어는 30분마다 다음 단어로 바뀌어요.</p>
    <ol class="vlkgl">${VLKW.map(([t, d], i) => `<li><i>${i + 1}</i><div><b>${t}</b><p>${d}</p></div></li>`).join('')}</ol>
    <p class="vlkgn">가운데에 두려면 <b>빈 칸</b>, <b>키라키라 단어</b>, <b>빈 칸</b><br>순서로 세 개를 넣어요.</p></div>`;
  const hint = document.getElementById('vlkhint'), say = (t, warn) => { hint.textContent = t || '단어는 30분마다 다음 단어로 바뀌어요.'; hint.classList.toggle('warn', !!warn); };
  const setLevel = l => { c.l = l; vlkSet(c); document.querySelectorAll('#vlkl .vlkc').forEach(b => b.classList.toggle('on', +b.dataset.l === l)); loadVocab(l, all => { if (INAPP) vlkWidget(l, vlkPool(l, all), true); }); };
  document.getElementById('vlkl').onclick = e => { const b = e.target.closest('[data-l]'); if (!b) return; if (b.dataset.lock) return say('이 급수는 정식 버전에서 열려요.', 1); say(''); setLevel(+b.dataset.l); };
  setLevel(c.l);
  { const g = app.querySelector('.vlkgl'); if (g.scrollHeight > g.clientHeight + 1) g.classList.add('t1'); }
  // 아이폰 쪽(WidgetBridge.swift)이 적어 둔 연결 여부를 읽어 알려 준다
  const fsys = INAPP && vlkFile();
  if (fsys && fsys.readFile) fsys.readFile({ path: `${VLK_DIR}/widget-status.json`, directory: 'LIBRARY' }).then(r => {
    let ok; try { ok = JSON.parse(typeof r.data === 'string' ? atob(r.data) : '{}').ok; } catch (e) { return; }
    if (!hint.isConnected || hint.classList.contains('warn')) return;
    if (ok === true) hint.textContent = '✓ 위젯 준비됨 · 30분마다 다음 단어로 바뀌어요.';
    else if (ok === false) { hint.textContent = '위젯에 급수가 전달되지 않고 있어요.'; hint.classList.add('warn'); }
  }).catch(() => {});
}
// 처음 한 번 하는 단축어 설정 안내 (#/vocab/lock/guide)
// 나눠 주는 단축어(단어 배경화면 만들기 + 배경화면 사진 설정). 단축어를 고쳐서 다시 공유하면 이 주소도 바꾼다
const VLK_SC = 'https://www.icloud.com/shortcuts/731e1d8d681848718e0c91570692bb00';
const VLKG = [
  ['단축어 받기', '아래 <b>단축어 받기</b>를 눌러요.<br>열리면 파란 <b>단축어 추가</b>를 눌러요.'],
  ['자동화 만들기', '단축어 앱 하단 중앙 <b>자동화</b>를 누르고<br><b>새로운 자동화</b>나 오른쪽 위 <b>+</b>를 눌러요.<br><b>특정 시간</b>을 고르고 시각을 정해요.<br>그 아래 <b>즉시 실행</b>을 고른 뒤<br>오른쪽 위 <b>다음</b>을 눌러요.'],
  ['받은 단축어 고르기', '목록에서 <b>키라키라 잠금화면</b>을 눌러요.<br>자동화에 한 줄이 생기면 된 거예요.'],
  ['바로 적용하기', '<b>보관함</b>의 <b>키라키라 잠금화면</b>을 눌러요.<br>묻는 창이 뜨면 <b>허용</b>을 눌러요.'],
];
// 안드로이드 쪽 창구(LockWordPlugin.java)와 바뀌는 간격(분)
const vlkAnd = () => vlkAnd.p || (vlkAnd.p = CAP.registerPlugin('LockWord'));
const VLK_EV = [[30, '30분'], [60, '1시간'], [180, '3시간'], [1440, '하루']];
const vlkEv = c => VLK_EV.some(e => e[0] === c.ev) ? c.ev : 60;
// 안드로이드: 잠금화면에 넣은 뒤 화면 (#/vocab/lock/guide). 간격 고르기, 지금 다음 단어로, 그만 바꾸기
function vocabLockDone() {
  const c = vlkGet(); let busy = false;
  app.innerHTML = `<div class="vapp vlk vlkg vlkd"><div class="vlktop"><div class="vbar"><a class="vback" href="#/vocab/lock/wall" aria-label="꾸미기로">‹</a><b>잠금화면에 띄웠어요</b></div></div>
    <div class="vlkgt"><p class="vlkgp">화면을 껐다 켜면 단어가 보여요.<br>단어는 정한 간격마다 바뀌어요.</p><img src="img/kira-mascot.webp?v=${V}" alt=""></div>
    <div class="vlkrows"><b class="vlkh">단어가 바뀌는 간격</b><div class="vlkr" id="vlkev">${VLK_EV.map(([m, t]) => `<button type="button" class="vlkc${vlkEv(c) === m ? ' on' : ''}" data-m="${m}">${t}</button>`).join('')}</div></div>
    <p class="vlkhint" id="vlkhint"></p>
    <div class="vlkfill"></div>
    <p class="vlkgn">원래 배경으로 돌아가려면 <b>그만 바꾸기</b>를 누른 뒤<br>휴대폰 설정에서 배경화면을 다시 골라요.</p>
    <div class="vbtns"><button class="btn" id="vlkoff">그만 바꾸기</button><button class="btn main" id="vlknow">다음 단어로</button></div></div>`;
  const hint = document.getElementById('vlkhint'), say = (t, bad) => { hint.textContent = t; hint.classList.toggle('warn', !!bad); };
  const run = (f, ok) => { if (busy) return; if (!INAPP) return say(ok); busy = true; f(vlkAnd()).then(() => say(ok), () => say('바꾸지 못했어요. 꾸미기 화면에서 다시 해 주세요.', 1)).then(() => { busy = false; }); };
  document.getElementById('vlkev').onclick = e => {
    const b = e.target.closest('[data-m]'); if (!b) return; c.ev = +b.dataset.m; c.on = 1; vlkSet(c);
    [...b.parentNode.children].forEach(x => x.classList.toggle('on', x === b));
    run(P => P.schedule({ minutes: c.ev }), `${b.textContent}마다 다음 단어로 바뀌어요.`);
  };
  document.getElementById('vlknow').onclick = () => run(P => P.apply({}), '다음 단어로 바꿨어요.');
  document.getElementById('vlkoff').onclick = () => { c.on = 0; vlkSet(c); run(P => P.cancel(), '이제 단어가 바뀌지 않아요.'); };
}
function vocabLockGuide() {
  if (!VLK_OK) return void location.replace('#/vocab');
  document.body.classList.add('vmode');
  if (VLK_AND) return vocabLockDone();
  app.innerHTML = `<div class="vapp vlk vlkg"><div class="vlktop"><div class="vbar"><a class="vback" href="#/vocab/lock/wall" aria-label="꾸미기로">‹</a><b>자동으로 바뀌게 하기</b></div></div>
    <div class="vlkgt"><p class="vlkgp">처음 한 번만 설정해 두면<br>정한 시각마다 단어가 바뀌어요.</p><img src="img/kira-mascot.webp?v=${V}" alt=""></div>
    <ol class="vlkgl">${VLKG.map(([t, d], i) => `<li><i>${i + 1}</i><div><b>${t}</b><p>${d}</p></div></li>`).join('')}</ol>
    <p class="vlkgn">하루에 여러 번 바뀌게 하려면<br>자동화를 다른 시각으로 하나 더 추가해요.</p>
    <div class="vbtns one"><button class="btn main" id="vlkopen">단축어 받기</button></div></div>`;
  document.getElementById('vlkopen').onclick = () => { if (!INAPP) return alert('실제 앱에서는 단축어 받는 화면이 열려요.'); if (!window.open(VLK_SC, '_blank')) location.href = VLK_SC; };
  { // 작은 화면에서 넘치면 설명 글씨를 한 단계 줄인다
    const g = app.querySelector('.vlkgl'), fit = () => { if (!g.isConnected) return; g.classList.remove('t1'); if (g.scrollHeight > g.clientHeight + 1) g.classList.add('t1'); };
    fit(); if (document.fonts && document.fonts.ready) document.fonts.ready.then(fit); // 글꼴이 늦게 뜨면 다시 잰다
  }
}
function route() {
  const [p, qs] = decodeURIComponent(location.hash.slice(2)).split('?'), [a, b, c, d] = p.split('/'), q = new URLSearchParams(qs);
  document.body.classList.toggle('home', !a); document.body.classList.remove('vmode'); vkeys = null;
  document.querySelectorAll('nav a').forEach(x => x.toggleAttribute('aria-current', x.getAttribute('href') === '#/' + a));
  const lv = s => /^n[1-5]$/.test(s || '') ? +s[1] : 0;
  if (!a) home();
  else if (lv(a)) level(lv(a), q);
  else if (a === 'k') kanji(b);
  else if (a === 'parts') partsIndex();
  else if (a === 'part' && b) part(b);
  else if (a === 'search') search(b || '');
  else if (a === 'test') test(lv(b));
  else if (a === 'vocab' && !(INAPP || PREVIEW)) return void location.replace('#/'); // 단어 회독은 앱 전용: 웹사이트에서는 첫 화면으로 보낸다 (?app=1 미리보기는 허용)
  else if (a === 'vocab') { const kn = b === 'hira' ? 'h' : b === 'kata' ? 'k' : 0, g = kn || lv(b); b === 'start' ? vocabCover() : b === 'guide' ? vocabGuide() : b === 'lock' ? (c === 'guide' ? vocabLockGuide() : c === 'wall' ? vocabLock() : c === 'widget' && !VLK_AND ? vocabLockWidget() : VLK_AND ? vocabLock() : vocabLockPick()) : kn && c === 'chart' ? kanaChart(kn) : kn && c === 'test' ? kanaTest(kn) : kn && c === 'write' ? kanaWrite(kn, (+d || 1) - 1) : g ? (+c ? vocab(g, +c - 1) : vocabChapters(g)) : vocabHome(); }
  else if (a === 'random') return void location.replace('#/k/' + K[Math.random() * K.length | 0][0]);
  else if (a === 'guide') guide();
  else notFound();
  scrollTo(0, 0);
}
document.getElementById('search').onsubmit = e => { e.preventDefault(); location.hash = '#/search/' + encodeURIComponent(document.getElementById('q').value); };
addEventListener('keydown', e => { if (e.key === '/' && !/INPUT|TEXTAREA/.test(document.activeElement.tagName)) { e.preventDefault(); document.getElementById('q').focus(); } });
if (INAPP || PREVIEW) {
  // 앱(또는 ?app=1 미리보기): 첫 화면은 단어 회독, 소개·약관 같은 웹 페이지 링크는 웹사이트로(앱 밖 브라우저에서 열림), 사이트맵은 숨긴다
  document.body.classList.add('inapp'); if (INAPP) document.body.classList.add('native'); else if (navigator.standalone || (window.matchMedia && matchMedia('(display-mode: standalone)').matches)) document.body.classList.add('standalone'); // 홈 화면에 추가해 전체 화면으로 연 경우: 상태바 밑에서 바로 시작(실제 앱과 같은 자리) // .native = 실제 앱: 상태바 밑까지 그리므로 위 최소 여백이 필요하다
  document.querySelectorAll('.fnav a').forEach(a => a.getAttribute('href') === '/sitemap.xml' ? a.remove() : (a.href = 'https://kirakiranihongo.com' + a.getAttribute('href')));
  if (!location.hash || location.hash === '#/') location.replace('#/vocab/start'); // 앱을 켜면 대문부터
  if (INAPP) setTimeout(vlkWidgetBoot, 7000); // 잠금화면 위젯에 보여 줄 단어를 준비한다
  if (INAPP) setTimeout(vlkRefresh, 5000); // 잠금화면 단어 묶음을 하루에 한 번쯤 새로 뽑는다
  if (INAPP) iapInit(); // 스토어 결제(RevenueCat)는 실제 앱에서만
}
addEventListener('hashchange', route); route();

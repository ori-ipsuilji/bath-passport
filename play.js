// 놀이: 사우나 타이머, 탕 체질 테스트, 목욕 후 한 잔 도감, 목욕 달력, 레벨. 움직임 효과도 여기 있습니다.
const root = document.documentElement, still = () => root.classList.contains('still');
const osStill = matchMedia('(prefers-reduced-motion:reduce)').matches;
const motionSaved = () => { try { return localStorage.getItem('bath-motion') } catch { return null } };
root.classList.toggle('still', motionSaved() ? motionSaved() === 'off' : osStill);
function setMotion(on) { root.classList.toggle('still', !on); try { localStorage.setItem('bath-motion', on ? 'on' : 'off') } catch { } render(); if (on) { curtain(); toast('움직임을 켰어요') } }

/* 목욕 달력 */
const DAYS = [
  { m: 1, d: 2, t: '새해 첫 탕', s: '일본 목욕탕은 1월 2일에 아침부터 여는 곳이 많아요.', i: 'fuji', c: '#2459b8' },
  { m: 3, d: 7, t: '사우나의 날', s: '일본어로 3은 사, 7은 나. 그래서 3월 7일이에요.', i: 'stove', c: '#8a3b12' },
  { m: 4, d: 26, t: '좋은 목욕의 날', s: '4·2·6을 일본어로 읽으면 “좋은 목욕”이 돼요.', i: 'bubble', c: '#8b3f93' },
  { m: 5, d: 5, t: '창포탕', s: '창포 잎을 띄운 탕에 들어가며 건강을 빌어요.', i: 'leaf', c: '#1c7a57' },
  { m: 10, d: 10, t: '센토의 날', s: '10·10을 “센토”로 읽어요. 일본 목욕탕에서 행사를 자주 해요.', i: 'bucket', c: '#0f7c86' },
  { m: 11, d: 26, t: '더 좋은 목욕의 날', s: '11·26도 “좋은 목욕”으로 읽어요. 탕이 제일 반가운 계절이에요.', i: 'steam', c: '#c2571a' },
  { m: 12, d: 0, t: '동지 유자탕', s: '밤이 제일 긴 날, 유자를 띄운 탕에서 몸을 데워요.', i: 'yuzu', c: '#e2452f' }
];
MOTIF.yuzu = `<circle cx="30" cy="35" r="22"/><path d="M30 14Q34 2 52 4 48 18 30 14Z"/><path ${LW} d="M17 32q3-9 12-11"/>`;
MOTIF.timer = `<circle cx="30" cy="34" r="22"/><path d="M24 2h12v7H24z"/><path ${LW} d="M30 34V21M30 34l9 6"/>`;
function nextDays() {
  const now = new Date(today() + 'T00:00'), y = now.getFullYear(), out = [];
  for (const e of DAYS) for (const Y of [y, y + 1]) { const at = new Date(Y, e.m - 1, e.d || (Y % 4 ? 22 : 21)); if (at >= now) { out.push({ ...e, at, left: Math.round((at - now) / 864e5) }); break } }
  return out.sort((a, b) => a.at - b.at);
}
const calendar = () => `<section class="cal rv"><h2>다가오는 목욕 날</h2><div class="cgrid">${nextDays().slice(0, 4).map((e, i) => `<article style="--c:${e.c}" class="${i ? '' : 'first'}"><i>${stampArt(e.t, e.i, '', 1)}</i><div><strong>${e.left ? 'D-' + e.left : '오늘!'}</strong><h3>${e.t}</h3><small>${e.at.getMonth() + 1}월 ${e.at.getDate()}일</small><p>${e.s}</p></div></article>`).join('')}</div></section>`;

/* 도장이 굴러가는 띠 */
function belt() {
  const l = Object.values(spot), k = hash(today()), pick = Array.from({ length: 16 }, (_, i) => l[(k + i * 37) % l.length]), all = rallies();
  const one = h => pick.map(s => `<button data-spot="${s.id}" ${h ? 'tabindex="-1" aria-hidden="true"' : `aria-label="${esc(s.n)}"`} style="color:${all.find(r => r.spots.includes(s))?.c}">${stampArt(s.n, motifOf(s), '')}</button>`).join('');
  return `<div class="belt"><div>${one()}${one(1)}</div></div>`;
}

/* 레벨 */
const LEVELS = [[0, '구경꾼'], [1, '초보 손님'], [5, '동네 단골'], [10, '냉탕 용사'], [20, '온천 여행가'], [35, '유자탕 지기'], [60, '목욕탕 주인'], [100, '목욕 신선']];
function level(n) { let i = LEVELS.length - 1; while (LEVELS[i][0] > n) i--; const nx = LEVELS[i + 1]; return { i, t: LEVELS[i][1], nx, p: nx ? (n - LEVELS[i][0]) / (nx[0] - LEVELS[i][0]) : 1 } }
const levelBar = n => { const l = level(n); return `<div class="lv"><b>Lv.${l.i + 1} ${l.t}</b><span><i style="width:${Math.max(4, l.p * 100)}%"></i></span><small>${l.nx ? `${l.nx[0] - n}번 더 담그면 ${l.nx[1]}` : '더 오를 곳이 없어요'}</small></div>` };

/* 목욕 후 한 잔 */
const DRINKS = [['바나나우유', '#ffe07a', 'jar'], ['식혜', '#f3e2bd', 'bowl'], ['커피우유', '#b98558', 'bottle'], ['흰 우유', '#fdfdf8', 'bottle'], ['과일우유', '#ffb3a0', 'bottle'], ['라무네', '#a8e6f2', 'ramune'], ['생맥주', '#f7b733', 'mug'], ['수정과', '#a0461f', 'bowl'], ['매실차', '#b9cf5a', 'glass'], ['이온 음료', '#d4ecf7', 'glass'], ['오로포', '#f5d327', 'mug'], ['아이스 아메리카노', '#4a2a1a', 'glass'],
  ['온천 달걀', '#f6e7b8', 'egg', '일본'], ['버블티', '#c79a6b', 'glass', '대만'], ['사우나 소시지', '#c0563b', 'sausage', '핀란드'], ['롱 드링크', '#f2e27a', 'glass', '핀란드'], ['시나몬 번', '#c98246', 'bun', '스웨덴'], ['브라운 치즈 와플', '#d9a05b', 'bun', '노르웨이'], ['스키르', '#f4f1ea', 'bowl', '아이슬란드'],
  ['사과 탄산수', '#f5c84c', 'glass', '독일'], ['멜랑게 커피', '#b98558', 'cup', '오스트리아'], ['온천 와플', '#e9c78a', 'bun', '체코'], ['랑고시', '#e9b45f', 'bun', '헝가리'], ['젤라토', '#f7c6d0', 'cone', '이탈리아'], ['홍차', '#a0461f', 'cup', '영국'],
  ['차이', '#b8411f', 'tulip', '튀르키예'], ['추르치헬라', '#8b2f4a', 'sausage', '조지아'], ['민트 티', '#7fae5a', 'tulip', '모로코'], ['루트 비어', '#6b3a1e', 'mug', '미국'], ['메이플 쿠키', '#d98a2b', 'bun', '캐나다'], ['L&P 탄산음료', '#e8c840', 'bottle', '뉴질랜드']];
const SHAPE = {
  jar: 'M28 22h44q8 14 8 34t-8 40H28q-8-20-8-40t8-34Z', bottle: 'M38 12h24v16q12 8 12 24v38q0 8-8 8H34q-8 0-8-8V52q0-16 12-24Z', ramune: 'M40 10h20v20l-5 8q16 8 16 24v28q0 8-8 8H37q-8 0-8-8V62q0-16 16-24l-5-8Z',
  bowl: 'M12 42h76q0 46-28 54H40Q12 88 12 42Z', tulip: 'M34 12h32q-2 16-9 26 11 10 11 28 0 20-9 32H41q-9-12-9-32 0-18 11-28-7-10-9-26Z', cone: 'M28 44a22 22 0 0 1 44 0L50 102Z', egg: 'M50 10c20 0 34 32 34 54S70 100 50 100 16 86 16 64 30 10 50 10Z', cup: 'M16 40h62v26q0 30-31 30T16 66Z', bun: 'M10 72q0-44 40-44t40 44q0 22-40 22T10 72Z', sausage: 'M18 80q-10-10 2-20l50-42q10-8 18 2t-4 20L36 82q-8 8-18-2Z', mug: 'M24 22h46v68q0 8-8 8H32q-8 0-8-8Z', glass: 'M24 18h52l-7 72q-1 8-8 8H39q-7 0-8-8Z'
};
function drinkArt([n, c, k], i) {
  return `<svg viewBox="0 0 100 110" aria-hidden="true"><defs><clipPath id="dk${i}"><path d="${SHAPE[k]}"/></clipPath></defs>${k === 'mug' ? '<path fill="none" stroke="#1c2a4a" stroke-width="7" d="M70 38h10q8 0 8 8v18q0 8-8 8H70"/>' : k === 'cup' ? '<path fill="none" stroke="#1c2a4a" stroke-width="6" d="M76 46h6q8 0 8 8t-8 8h-8"/>' : ''}<path fill="#fff" d="${SHAPE[k]}"/><g clip-path="url(#dk${i})"><g class="liq"><path fill="${c}" d="M-20 ${k === 'bowl' ? 52 : 40}q15-7 30 0t30 0 30 0 30 0 30 0v80h-150z"/>${n === '생맥주' ? '<path fill="#fff" d="M0 30h100v16H0z"/>' : ''}${k === 'ramune' || k === 'mug' ? '<circle class="fizz" cx="42" cy="88" r="3" fill="#fff"/><circle class="fizz" style="animation-delay:-.8s" cx="56" cy="90" r="2.500" fill="#fff"/><circle class="fizz" style="animation-delay:-1.500s" cx="50" cy="84" r="2" fill="#fff"/>' : ''}${k === 'glass' ? '<g fill="#fff" opacity=".65"><rect x="36" y="46" width="14" height="14" rx="3" transform="rotate(14 43 53)"/><rect x="52" y="54" width="13" height="13" rx="3" transform="rotate(-18 58 60)"/></g>' : ''}</g></g><path fill="none" stroke="#1c2a4a" stroke-width="5" stroke-linejoin="round" d="${SHAPE[k]}"/></svg>`;
}

/* 체질 테스트 */
const QUIZ = [
  ['여행 첫날 저녁, 뭐부터 해요?', [['동네 골목을 어슬렁거려요', 0], ['땀부터 쫙 빼요', 1], ['바닥에 눕고 봐요', 2], ['창밖 풍경을 봐요', 3]]],
  ['탕 안에서 나는', [['옆 사람 이야기를 들어요', 0], ['시계를 봐요', 1], ['꾸벅꾸벅 졸아요', 2], ['산이나 바다를 봐요', 3]]],
  ['가방에 꼭 챙기는 건?', [['동전 지갑', 0], ['사우나 모자', 1], ['만화책이나 충전기', 2], ['카메라', 3]]],
  ['나와서 마시는 한 잔은?', [['병우유', 0], ['시원한 이온 음료', 1], ['살얼음 식혜', 2], ['여관에서 내 준 차', 3]]],
  ['하루가 더 생기면?', [['안 가 본 역에 내려요', 0], ['한 세트 더 해요', 1], ['자던 자리에서 더 자요', 2], ['더 깊은 산으로 들어가요', 3]]]
];
const TYPE4 = [
  { t: '골목 센토형', s: '굴뚝이 보이면 일단 걸어가는 사람. 작은 탕의 주인과 나누는 한마디가 여행의 하이라이트예요.', r: ['tokyo', 'kansai'], m: 'bucket' },
  { t: '냉탕 직행형', s: '뜨겁고 차가운 사이에서 머리가 맑아지는 사람. 쉬는 의자 자리만 좋으면 하루가 완벽해요.', r: ['sauna', 'kyushu'], m: 'drop' },
  { t: '찜질방 눕기형', s: '여행의 목적이 휴식인 사람. 밥, 낮잠, 만화책이 한 건물에 있으면 나갈 이유가 없어요.', r: ['jjim', 'korea'], m: 'egg' },
  { t: '산속 노천형', s: '멀어도 풍경이 좋으면 가는 사람. 기차를 세 번 갈아타도 김 나는 탕 하나면 괜찮아요.', r: ['north', 'japan'], m: 'mountain' }
];
let quiz = { i: -1, a: [] };
function quizView() {
  if (quiz.i < 0) return `<h2>나는 어떤 탕 체질?</h2><p>다섯 가지만 고르면 나한테 맞는 랠리를 골라 줘요.</p><div class="qface">${TYPE4.map((t, i) => `<i style="--i:${i}">${stampArt(t.t, t.m, '', 1)}</i>`).join('')}</div><button class="main" data-q="start">시작하기</button>`;
  if (quiz.i < QUIZ.length) { const [q, o] = QUIZ[quiz.i]; return `<div class="qbar">${QUIZ.map((_, i) => `<b class="${i <= quiz.i ? 'on' : ''}"></b>`).join('')}</div><h2 class="slide">${q}</h2><div class="qopt slide">${o.map(([t, v]) => `<button data-q="${v}">${t}</button>`).join('')}</div>` }
  const c = [0, 0, 0, 0]; quiz.a.forEach(v => c[v]++); const k = c.indexOf(Math.max(...c)), t = TYPE4[k];
  return `<div class="qres"><i class="thud">${stampArt(t.t, t.m, '')}</i><div><h2>${t.t}</h2><p>${t.s}</p><div class="row">${t.r.map(id => `<a class="btn main" href="#/r/${id}">${esc(RALLIES.find(r => r.id === id).t)}</a>`).join('')}<button data-q="start">다시 하기</button></div></div></div>`;
}

/* 사우나 타이머. 끝나는 시각으로 계산해서 다른 화면에 다녀와도 맞습니다. */
const PH = { s: ['사우나', '#e2452f', '아래 칸부터 천천히. 답답하면 바로 나와요.'], c: ['냉탕', '#1f6fc4', '땀을 씻고 천천히. 발만 담가도 돼요.'], r: ['쉬기', '#1c7a57', '물 한 모금 마시고 기대앉아요.'] };
const set = { s: 8, c: 1, r: 7, n: 3 };
let T = null, tick, lock;
const mmss = s => Math.floor(s / 60) + ':' + String(Math.floor(s % 60)).padStart(2, '0');
const leftOf = () => Math.max(0, T.paused ?? (T.end - Date.now()) / 1000);
function scene(k) {
  const bg = { s: '#f29a52', c: '#9fd8f2', r: '#c8ecd2', i: '#bfe6e1' }[k], w = { s: '#8a3b12', c: '#1f6fc4', r: '#1c7a57', i: '#23a3a9' }[k];
  return `<svg class="tscene ph-${k}" viewBox="0 0 360 220" preserveAspectRatio="xMidYMid slice" aria-hidden="true"><path fill="${bg}" d="M0 0h360v220H0z"/>${k === 's' ? '<g fill="#c2571a" opacity=".5"><path d="M0 20h360v30H0zM0 60h360v30H0zM0 100h360v30H0z"/></g>' : ''}${k === 'r' ? `<g class="driftg">${cloud(40, 24, .9)}${cloud(240, 40, 1)}</g><g class="sway">${pine(318, 170, 1.4, '#1c7a57')}</g>` : ''}<g class="who">${capy(180, 112, .9, k === 'r' ? 'yuzu' : 'towel')}</g><path fill="${w}" d="M0 172q30-9 60 0t60 0 60 0 60 0 60 0 60 0v50H0z"/>${k === 's' ? `<g class="sweat" fill="#d4f1ff"><path d="M96 70q7 10 0 14-7-4 0-14z"/><path style="animation-delay:-.7s" d="M228 62q7 10 0 14-7-4 0-14z"/></g>${puff(60, 160, .9)}${puff(300, 156, 1)}${puff(262, 170, .7)}` : ''}${k === 'c' ? '<g fill="#e8f8ff" class="ice"><rect x="40" y="160" width="34" height="30" rx="6" transform="rotate(-12 57 175)"/><rect x="286" y="164" width="30" height="28" rx="6" transform="rotate(14 300 178)"/></g>' : ''}${k === 'i' ? yuzu(60, 178, 14) + yuzu(312, 182, 14) : ''}</svg>`;
}
function timerView() {
  if (!T) return `${scene('i')}<div class="tbody"><h2>사우나 타이머</h2><p>사우나, 냉탕, 쉬기를 차례로 알려 줘요.</p><div class="dials">${[['s', '사우나', [5, 6, 8, 10]], ['c', '냉탕', [.5, 1, 1.5, 2]], ['r', '쉬기', [5, 7, 10, 15]], ['n', '세트', [1, 2, 3, 4]]].map(([k, t, o]) => `<div role="group" aria-label="${t}"><span>${t}</span>${o.map(v => `<button data-set="${k}:${v}" aria-pressed="${set[k] === v}">${k === 'n' ? v : v < 1 ? '30초' : v + '분'}</button>`).join('')}</div>`).join('')}</div><button class="main" data-t="go">시작</button><p class="fine">술을 마셨거나 몸이 안 좋은 날은 쉬어요. 휴대폰은 탕 안에 들고 들어가지 않아요.</p></div>`;
  const p = T.plan[T.i], f = PH[p.k];
  return `${scene(p.k)}<div class="tbody on" style="--c:${f[1]}"><h2>${f[0]} <small>${Math.floor(T.i / 3) + 1}/${set.n} 세트</small></h2><strong id="tm" role="timer">${mmss(Math.ceil(leftOf()))}</strong><div class="tbar"><i id="tb"></i></div><p>${f[2]}</p><div class="row"><button class="main" data-t="pause">${T.paused != null ? '이어서' : '잠깐 멈춤'}</button><button data-t="next">다음으로</button><button class="quiet" data-t="stop">그만하기</button></div></div>`;
}
let ac; function beep() { try { [0, .22, .44].forEach((t, i) => { const o = ac.createOscillator(), g = ac.createGain(); o.frequency.value = [660, 880, 1100][i]; g.gain.setValueAtTime(.18, ac.currentTime + t); g.gain.exponentialRampToValueAtTime(.001, ac.currentTime + t + .2); o.connect(g).connect(ac.destination); o.start(ac.currentTime + t); o.stop(ac.currentTime + t + .22) }) } catch { } try { navigator.vibrate?.([200, 100, 200]) } catch { } }
const wake = async () => { try { lock = await navigator.wakeLock?.request('screen') } catch { } };
document.addEventListener('visibilitychange', () => { if (T && !document.hidden) wake() });
function drawTimer() { const e = $('#timer'); if (e) e.innerHTML = timerView(); pill() }
function pill() { const e = $('#pill'); e.hidden = !T || route()[0] === 'play'; if (T) { e.style.setProperty('--c', PH[T.plan[T.i].k][1]); e.textContent = PH[T.plan[T.i].k][0] + ' ' + mmss(Math.ceil(leftOf())) } }
function step(extra = 0) { if (++T.i >= T.plan.length) return stopT(true); T.end = Date.now() - extra * 1000 + T.plan[T.i].s * 1000; T.paused = null }
function stopT(done) { clearInterval(tick); T = null; lock?.release?.().catch(() => { }); lock = null; drawTimer(); if (done) { beep(); confetti(70); toast('오늘 사우나 끝! 물 한 잔 마셔요') } }
function onTick() {
  if (!T) return; let moved = false;
  while (T && T.paused == null && Date.now() >= T.end) { const over = (Date.now() - T.end) / 1000; moved = true; step(over) }
  if (!T) return; if (moved) { beep(); toast(PH[T.plan[T.i].k][0] + ' 시간이에요'); return drawTimer() }
  const l = leftOf(); if ($('#tm')) { $('#tm').textContent = mmss(Math.ceil(l)); $('#tb').style.width = 100 - l / T.plan[T.i].s * 100 + '%' } pill();
}
function timerDo(k) {
  if (k === 'go') { try { ac ||= new AudioContext(); ac.resume() } catch { } const plan = []; for (let i = 0; i < set.n; i++) for (const p of ['s', 'c', 'r']) plan.push({ k: p, s: set[p] * 60 }); T = { plan, i: 0, end: Date.now() + plan[0].s * 1000, paused: null }; clearInterval(tick); tick = setInterval(onTick, 250); wake() }
  else if (!T) return; else if (k === 'pause') { if (T.paused != null) { T.end = Date.now() + T.paused * 1000; T.paused = null } else T.paused = leftOf() }
  else if (k === 'next') { step(); if (!T) return } else if (k === 'stop') return stopT();
  drawTimer();
}

function playView() {
  const d = mine.drinks, kinds = DRINKS.filter((_, i) => d[i]).length;
  return `<div class="wrap"><h1 class="ptitle">탕 옆에서 놀기</h1><section class="timer rv" id="timer">${timerView()}</section><section class="quiz rv" id="quiz">${quizView()}</section>
<section class="rv"><div class="head"><div><h2>목욕 후 한 잔·한 입 도감</h2><p>먹고 마신 걸 눌러요. 누를 때마다 하나씩 쌓여요. 나라마다 목욕 뒤에 즐기는 것도 담았어요.</p></div><strong class="cnt">${kinds}/${DRINKS.length}</strong></div><div class="dgrid">${DRINKS.map((x, i) => `<div class="drink ${d[i] ? 'got' : ''}"><button data-drink="${i}" aria-label="${x[0]} 하나 더하기">${drinkArt(x, i)}<b>${x[0]}</b><small>${x[3] ? x[3] + ' · ' : ''}${d[i] ? d[i] + (x[3] ? '번' : '잔') : '아직'}</small></button>${d[i] ? `<button class="minus" data-undrink="${i}" aria-label="${x[0]} 하나 빼기">−</button>` : ''}</div>`).join('')}</div></section></div>`;
}

/* 움직임 */
const COL = ['#e2452f', '#ffcf3f', '#2459b8', '#1c7a57', '#fff', '#8b3f93'];
function confetti(n = 60) {
  if (still()) return; const b = document.createElement('div'); b.className = 'conf'; b.setAttribute('aria-hidden', 'true');
  b.innerHTML = Array.from({ length: n }, (_, i) => `<i style="left:${Math.random() * 100}%;background:${COL[i % 6]};--x:${(Math.random() * 240 - 120).toFixed()}px;--r:${(Math.random() * 1400 - 700).toFixed()}deg;animation-delay:${(Math.random() * .5).toFixed(2)}s;animation-duration:${(1.8 + Math.random() * 1.6).toFixed(2)}s;${i % 3 ? '' : 'border-radius:50%'}"></i>`).join('');
  ($('#dlg').open ? $('#dlg') : document.body).append(b); setTimeout(() => b.remove(), 4200);
}
const splat = () => `<div class="splat" aria-hidden="true">${Array.from({ length: 18 }, (_, i) => { const a = i / 18 * 6.283 + Math.random() * .3, r = 130 + Math.random() * 90; return `<i style="--x:${(Math.cos(a) * r).toFixed()}px;--y:${(Math.sin(a) * r).toFixed()}px;--s:${(8 + Math.random() * 18).toFixed()}px"></i>` }).join('')}</div>`;
function curtain() {
  if (still() || $('.curtain')) return; const c = document.createElement('div'); c.className = 'curtain'; c.setAttribute('aria-hidden', 'true');
  c.innerHTML = [...'목욕여권'].map((x, i) => `<i style="--i:${i}">${x}</i>`).join(''); document.body.append(c); setTimeout(() => c.remove(), 2100);
}
function season() {
  const m = new Date().getMonth() + 1, k = m > 11 || m < 3 ? 'snow' : m < 6 ? 'petal' : m > 8 ? 'maple' : 'fire';
  return `<div class="fall ${k}" aria-hidden="true">${Array.from({ length: 26 }, (_, i) => `<i style="left:${(i * 61) % 100}%;--s:${5 + (i * 7) % 8}px;animation-duration:${7 + (i * 5) % 8}s;animation-delay:-${(i * 3.7) % 14}s"></i>`).join('')}</div>`;
}
let io;
function enter() {
  io?.disconnect(); const app = $('#app'); app.classList.toggle('fresh', !still()); if (still()) return;
  io = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target) } }), { rootMargin: '0px 0px -6% 0px' });
  $$('.rv', app).forEach(e => io.observe(e));
  $$('.score dd', app).forEach(e => { const t = e.firstChild, n = +t?.nodeValue; if (!n) return; const t0 = performance.now(); (function f(x) { const p = Math.min(1, (x - t0) / 900); t.nodeValue = Math.round(n * (1 - (1 - p) ** 3)); if (p < 1) requestAnimationFrame(f) })(t0) });
}
const SAY = ['아, 좋다', '냉탕은 아직이요', '유자 하나 더 없나요?', '등 밀어 줄까요?', '물 온도 딱이네', '오늘은 여기서 쉴래요', '우유는 내가 살게요'];
function heroTap(e) {
  const c = e.target.closest('.cap'), y = e.target.closest('.bob'), sun = e.target.closest('.sunb');
  if (sun) return DO.night();
  if (y) { y.classList.remove('splash'); void y.getBoundingClientRect(); y.classList.add('splash'); return }
  if (!c) return; const box = c.getBoundingClientRect(), h = $('.hero'), o = h.getBoundingClientRect(); $('.say')?.remove();
  const s = document.createElement('div'); s.className = 'say'; s.textContent = SAY[Math.floor(Math.random() * SAY.length)]; s.style.left = Math.min(o.width - 90, Math.max(90, box.left - o.left + box.width * .4)) + 'px'; s.style.top = box.top - o.top - 12 + 'px'; h.append(s); setTimeout(() => s.remove(), 2400);
  c.classList.remove('hop'); void c.getBoundingClientRect(); c.classList.add('hop');
}
let spinning; function spinPick() {
  const ids = pickIds(), n = ids.length; todayPick = n > 1 ? (todayPick + 1 + Math.floor(Math.random() * (n - 1))) % n : 0;
  if (still()) return render(); if (spinning) return; spinning = true; let i = 0; const all = rallies();
  (function go() {
    const box = $('#today'); if (!box) { spinning = false; return } const last = i === 15, s = spot[ids[last ? todayPick : Math.floor(Math.random() * n)]], st = $('.tstamp', box);
    if (last) { spinning = false; const t = document.createElement('div'); t.innerHTML = homeView(); const nw = $('#today', t); nw.classList.add('in', 'hit'); box.replaceWith(nw); return }
    st.style.color = all.find(r => r.spots.includes(s)).c; st.innerHTML = stampArt(s.n, motifOf(s), '?'); $('h3', box).textContent = s.n; st.classList.toggle('flip'); setTimeout(go, 55 + i * i * 1.6); i++;
  })();
}
document.addEventListener('click', e => {
  if (e.target.closest('.heroart')) heroTap(e);
  const b = e.target.closest('button'), d = b?.dataset; if (!d) return;
  if (d.pickc) { pickC = d.pickc; try { localStorage.setItem('bath-pickc', JSON.stringify(pickC)) } catch { } $$('[data-pickc]').forEach(x => x.setAttribute('aria-pressed', x.dataset.pickc === pickC)); spinPick() }
  else if (d.set) { const [k, v] = d.set.split(':'); set[k] = +v; drawTimer(); $(`[data-set="${d.set}"]`).focus({ preventScroll: true }) }
  else if (d.t) timerDo(d.t);
  else if (d.q) { if (d.q === 'start') quiz = { i: 0, a: [] }; else { quiz.a.push(+d.q); quiz.i++ } $('#quiz').innerHTML = quizView(); $('#quiz button, #quiz a')?.focus({ preventScroll: true }); if (quiz.i === QUIZ.length) confetti(50) }
  else if (d.drink || d.undrink) {
    const i = d.drink ?? d.undrink, first = !mine.drinks[i]; mine.drinks[i] = Math.max(0, (mine.drinks[i] || 0) + (d.drink ? 1 : -1)); if (!mine.drinks[i]) delete mine.drinks[i]; keep(); render();
    const el = $(`[data-drink="${i}"]`); el.focus({ preventScroll: true }); if (d.drink) { el.classList.add('gulp'); if (first && DRINKS.every((_, j) => mine.drinks[j])) { confetti(90); toast('도감을 다 모았어요!') } }
  }
});

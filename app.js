'use strict';
const $ = (s, e = document) => e.querySelector(s), $$ = (s, e = document) => [...e.querySelectorAll(s)];
function esc(s) { return String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]) }
const TYPES = ['목욕탕', '사우나', '찜질방', '온천'];
const norm = s => String(s || '').toLowerCase().replace(/[\s;；·]/g, '');
const keyOf = (c, n, a) => JSON.stringify([c, norm(n), norm(a)]);
const toXY = (lat, lon) => [(lon - 122) * 30, (46 - lat) * 37];      // 예전 기록과 같은 좌표 형식
const toLL = xy => xy ? [46 - xy[1] / 37, 122 + xy[0] / 30] : null;
const km = (a, b) => { if (!a || !b) return 1e9; const r = Math.PI / 180, x = (b[1] - a[1]) * r * Math.cos((a[0] + b[0]) / 2 * r), y = (b[0] - a[0]) * r; return Math.hypot(x, y) * 6371 };
const today = () => new Date(Date.now() - new Date().getTimezoneOffset() * 6e4).toISOString().slice(0, 10);
const dot = d => d.slice(2).replace(/-/g, '.');

/* 저장. 방문 기록은 예전 사이트와 같은 자리(IndexedDB)에 그대로 둡니다. */
let db, rows = [], osm = [];
const wishes = new Set(readLocal('bath-wishes-1', []));

const mine = Object.assign({ custom: [], bingo: [], pack: [], drinks: {}, places: [] }, readLocal('bath-v2', {}));
mine.pack = packFix(mine.pack);
function packFix(l) { return [...new Set((l || []).map(x => Number.isInteger(x) ? PACK_OLD[x] : x).filter(x => typeof x === 'string' && x.length < 60))] }
function readLocal(k, d) { try { return JSON.parse(localStorage.getItem(k)) || d } catch { return d } }
function keep() { try { localStorage.setItem('bath-v2', JSON.stringify(mine)); localStorage.setItem('bath-wishes-1', JSON.stringify([...wishes])) } catch { toast('저장 공간이 없어서 저장하지 못했어요') } }
async function openDB() {
  db = await new Promise((ok, no) => { const r = indexedDB.open('bath-passport-album', 1); r.onupgradeneeded = () => r.result.createObjectStore('journal'); r.onsuccess = () => ok(r.result); r.onerror = () => no(r.error) });
  const got = await new Promise((ok, no) => { const r = db.transaction('journal').objectStore('journal').get('visits'); r.onsuccess = () => ok(r.result); r.onerror = () => no(r.error) });
  rows = got || readLocal('bath-pass-v1', []);
}
async function commit(next) {
  if (!db) { toast('이 브라우저의 저장 공간을 열 수 없어요. 시크릿 창이면 일반 창에서 열어 주세요'); return false }
  try { await new Promise((ok, no) => { const t = db.transaction('journal', 'readwrite'); t.oncomplete = ok; t.onabort = t.onerror = () => no(t.error); t.objectStore('journal').put(next, 'visits') }); rows = next; return true }
  catch { toast('저장하지 못했어요. 브라우저 저장 공간을 확인해 주세요'); return false }
}

/* 장소와 랠리 */
const ALIAS = { dongnae: ['허심청'], onyang: ['온양관광'], cheoksan: ['척산'], arima: ['아리마', '有馬'], hakone: ['하코네', '箱根'], beppu: ['벳푸', '別府'], dogojp: ['道後温泉'], yuseong: ['유성온천'] };
const spot = {};
for (const [id, s] of Object.entries(SPOTS)) spot[id] = { id, n: s[0], j: s[1], a: s[2], c: s[3], t: s[4], m: s[5], note: s[6], km: s[7], ll: [s[8], s[9]], men: MEN_ONLY.includes(id), women: WOMEN_ONLY.includes(id) };
let sex = readLocal('bath-sex', ''); if (!['', 'f', 'm'].includes(sex)) sex = '';
const forMe = i => sex === 'f' && SWAP_F[i] ? SWAP_F[i] : i;
const canGo = s => !(sex === 'f' && s.men) && !(sex === 'm' && s.women);
const clean = n => n.split(/[;；]/).pop().trim() || n;
const fromOsm = p => ({ id: 'o' + keyOf(p[0] ? '일본' : '한국', p[1], p[2]), n: clean(p[1]), j: p[1], a: p[2], c: p[0] ? '일본' : '한국', t: p[3], ll: [p[5], p[4]], alias: p[6] || '', osm: 1 });
const fromVisit = v => ({ id: v.sid || 'v' + keyOf(v.c, v.p, v.a), n: v.p, a: v.a, c: v.c, t: Math.max(0, TYPES.indexOf(v.t)), ll: toLL(v.xy), osm: v.osm });
const wishKey = s => keyOf(s.c, s.n, s.a);
const motifOf = s => s.m || KINDMOTIF[s.t] || 'steam';
const placeOfVisit = v => spot[v.sid] || mine.places.find(p => p.id === v.sid) || fromVisit(v);
const ALLC = [...COUNTRIES, '그 밖의 나라'];
function hits(v, s) {
  if (v.sid === s.id) return true;
  if (v.c !== s.c) return false;
  const ll = toLL(v.xy), p = norm(v.p), same = p === norm(s.n) || p.includes(norm(s.j || s.n)) || p.includes(norm(s.n));
  if (ll && s.ll) { const d = km(ll, s.ll); return s.km ? d <= s.km : same && d < 1.5 }
  return same || (ALIAS[s.id] || []).some(k => (p + norm(v.a)).includes(norm(k)));
}
const visitsOf = s => rows.filter(v => hits(v, s)).sort((a, b) => b.d.localeCompare(a.d));
const rallies = () => [...RALLIES.map(r => ({ ...r, spots: r.list.map(i => spot[forMe(i)]), swapped: sex === 'f' && r.list.some(i => SWAP_F[i]), menIn: r.list.some(i => spot[i].men) })), ...mine.custom.map(r => ({ ...r, own: 1, cover: r.cover || 'mine', k: '내 랠리', s: '내가 만든 랠리' }))];
const doneOf = r => r.spots.filter(s => rows.some(v => hits(v, s))).length;
const colorOf = v => (rallies().find(r => r.spots.some(s => hits(v, s))) || {}).c || ['#2459b8', '#8a3b12', '#c2571a', '#0f7c86'][Math.max(0, TYPES.indexOf(v.t))];
const gmap = s => 'https://www.google.com/maps/search/?api=1&query=' + encodeURIComponent(s.id in spot || !s.ll ? (s.j || s.n) + ' ' + (s.id in spot ? s.a.split(' ')[0] : s.a) : s.ll.join(','));
const tilt = s => (hash(s) % 17) - 8;

/* 화면 틀 */
const TABS = [['', '랠리', 'stamp'], ['book', '도장첩', 'book'], ['find', '찾기', 'find'], ['play', '놀이', 'play'], ['read', '읽을거리', 'read']];
let region = '전체', map, picks = {}, find = { q: '', c: '전체', t: -1, w: 0 }, todayPick = hash(today());
let pickC = readLocal('bath-pickc', '전체'); if (!['전체', ...COUNTRIES].includes(pickC)) pickC = '전체';
const pickIds = () => { const a = Object.keys(spot), f = a.filter(id => (pickC === '전체' || spot[id].c === pickC) && canGo(spot[id])); return f.length ? f : a };
const route = () => decodeURIComponent(location.hash.replace(/^#\/?/, '')).split('/');
let readC = readLocal('bath-readc', '일본'); if (!COUNTRIES.includes(readC)) readC = '일본';
let night = null, newYuzu = false, justId = '';
const isNight = () => night ?? (new Date().getHours() >= 18 || new Date().getHours() < 6);
function render(top) {
  const [p, id] = route(); if (map) { map.remove(); map = null }
  const tab = p === 'r' ? '' : p;
  $('#nav').innerHTML = TABS.map(([h, t, i]) => `<a href="#/${h}" ${h === tab ? 'aria-current="page"' : ''}>${icon(i)}${t}</a>`).join('');
  $('#app').innerHTML = p === 'r' ? rallyView(id) : p === 'book' ? bookView() : p === 'find' ? findView() : p === 'play' ? playView() : p === 'read' ? readView() : homeView();
  document.body.dataset.page = p || 'home'; document.body.classList.toggle('night', !p && isNight()); $('#motion').textContent = still() ? '움직임 켜기' : '움직임 끄기';
  if (!p) newYuzu = false;
  if (top) enter(); else $('#app').classList.remove('fresh'); pill();
  if (p === 'r') rallyMap(id); if (p === 'find') findMap(); if (p === 'book') worldMap();
  if (top) scrollTo(0, 0);
}
addEventListener('hashchange', () => render(true));
let tt; function toast(s) { const e = $('#toast'); e.textContent = s; e.className = 'on'; clearTimeout(tt); tt = setTimeout(() => e.className = '', 3200) }

function card(r) {
  const d = doneOf(r), n = r.spots.length;
  return `<a class="rcard rv" href="#/r/${esc(r.id)}" style="--c:${r.c}">${cover(r.cover)}<div><small>${esc(r.k)}</small><h3>${esc(r.t)}</h3><p>${esc(r.s)}</p><div class="prog" role="img" aria-label="${n}칸 중 ${d}칸"><i>${r.spots.map(s => `<b class="${rows.some(v => hits(v, s)) ? 'on' : ''}"></b>`).join('')}</i><strong>${d}/${n}</strong></div></div>${n && d === n ? '<em>완주</em>' : ''}</a>`;
}
function homeView() {
  const all = rallies(), list = all.filter(r => region === '전체' || (region === '내 랠리' ? r.own : r.k.includes(region)));
  const active = all.filter(r => { const d = doneOf(r); return d && d < r.spots.length }).sort((a, b) => doneOf(b) / b.spots.length - doneOf(a) / a.spots.length)[0];
  const ids = pickIds(), t = spot[ids[todayPick % ids.length]], r0 = all.find(r => r.spots.includes(t));
  const won = all.filter(r => r.spots.length && doneOf(r) === r.spots.length).length;
  const bingo = new Set(mine.bingo), lines = bingoLines(bingo);
  return `<section class="hero">${heroArt(rows.length, newYuzu)}${season()}<div class="wrap"><h1>오늘은<br>어디서 담글까?</h1><p>혼자 다니는 목욕 여행 스탬프랠리.<br>다녀온 탕마다 도장을 찍고 한 판씩 채워요.</p><div class="row"><button class="main" data-do="stampNew">${icon('stamp')}도장 찍기</button><button data-do="today">${icon('dice')}아무 데나 뽑기</button><button data-do="night" class="nt" aria-label="${isNight() ? '낮으로 바꾸기' : '밤으로 바꾸기'}">${icon('night')}</button></div>${still() && !motionSaved() ? '<button class="wakeup" data-do="motion">지금은 그림이 멈춰 있어요. <b>움직임 켜기</b></button>' : ''}</div></section>
<div class="wrap"><dl class="score"><div><dt>찍은 도장</dt><dd>${rows.length}</dd></div><div><dt>완주한 랠리</dt><dd>${won}<small>/${all.length}</small></dd></div><div><dt>탕에 띄운 유자</dt><dd>${Math.min(rows.length, 18)}<small>도장 하나에 하나씩</small></dd></div></dl>
${active ? `<a class="cont" href="#/r/${esc(active.id)}" style="--c:${active.c}"><span>이어서 채우기</span><b>${esc(active.t)}</b><i>${active.spots.length - doneOf(active)}칸 남았어요</i></a>` : ''}
<section><div class="head"><h2>어느 판부터 채울까?</h2><div class="chips">${['전체', '세계', ...COUNTRIES, '내 랠리'].map(x => `<button data-region="${x}" aria-pressed="${x === region}">${x}</button>`).join('')}</div></div>
<div class="sexpick" role="group" aria-label="들어가는 탕"><span>어느 탕에 들어가요?</span>${[['f', '여탕'], ['m', '남탕'], ['', '안 고를래요']].map(([k, t]) => `<button data-sex="${k}" aria-pressed="${sex === k}">${t}</button>`).join('')}<small>${sex === 'f' ? '남성 전용인 곳은 여성도 갈 수 있는 곳으로 바꿔서 보여 줘요.' : sex === 'm' ? '모든 곳을 그대로 보여 줘요.' : '여탕을 고르면 남성 전용인 곳을 빼고 보여 줘요.'}</small></div>
<div class="rgrid">${list.map(card).join('')}<button class="rcard make rv" data-do="makeRally">${cover('mine')}<div><h3>내 랠리 만들기</h3><p>이름을 짓고 가고 싶은 탕을 담으면<br>나만의 도장판이 나와요.</p></div></button></div></section></div>${belt()}<div class="wrap">
<section class="today rv" id="today"><div class="tstamp" style="color:${r0.c}">${stampArt(t.n, motifOf(t), '?')}</div><div><h2>오늘 뽑은 한 탕</h2><div class="chips pickc" role="group" aria-label="뽑을 나라">${['전체', ...COUNTRIES].map(x => `<button data-pickc="${x}" aria-pressed="${x === pickC}">${x}</button>`).join('')}</div><h3>${esc(t.n)}</h3><p class="where">${esc(t.a)} · ${TYPES[t.t]}</p><p>${esc(t.note)}</p><div class="row"><button class="main" data-spot="${t.id}">자세히 보기</button><button data-do="reroll">${icon('dice')}다시 뽑기</button></div></div></section>
${calendar()}<section class="bingo rv"><div><h2>혼자 목욕 빙고</h2><p>장소와 상관없이, 해 본 일을 눌러요.</p><strong>${lines}줄</strong><p>${bingo.size}칸 채웠어요</p></div><div class="bgrid">${BINGO.map((b, i) => `<button data-bingo="${i}" aria-pressed="${bingo.has(i)}"><span>${b}</span>${bingo.has(i) ? `<i style="rotate:${tilt(b)}deg">${stampArt('해냈다', ['plum', 'milk', 'drop', 'egg'][i % 4], '', 1)}</i>` : ''}</button>`).join('')}</div></section></div>`;
}
function bingoLines(s) { let n = 0; for (let i = 0; i < 4; i++) { n += [0, 1, 2, 3].every(j => s.has(i * 4 + j)); n += [0, 1, 2, 3].every(j => s.has(j * 4 + i)) } n += [0, 5, 10, 15].every(i => s.has(i)); n += [3, 6, 9, 12].every(i => s.has(i)); return n }

function slot(s, i) {
  const v = visitsOf(s);
  return `<button style="--i:${i}" class="slot ${v[0] ? 'on' : ''}" data-spot="${esc(s.id)}"><span class="hole">${v[0] ? `<i style="rotate:${tilt(s.n)}deg">${stampArt(s.n, motifOf(s), dot(v[0].d))}</i>` : `<b>${i + 1}</b>`}</span><strong>${esc(s.n)}</strong><small>${v.length > 1 ? v.length + '번 갔어요' : esc(s.a)}</small></button>`;
}
function rallyView(id) {
  const r = rallies().find(r => r.id === id); if (!r) return '<div class="wrap none"><h2>없는 랠리예요</h2><a class="btn main" href="#/">랠리 보러 가기</a></div>';
  const d = doneOf(r), n = r.spots.length, next = r.spots.find(s => !visitsOf(s).length && canGo(s));
  return `<section class="rtop" style="--c:${r.c}">${cover(r.cover)}<div class="wrap"><a class="btn" href="#/">${icon('back')}랠리 목록</a><div><h1>${esc(r.t)}</h1><p>${esc(r.s)}</p></div></div></section>
<div class="wrap" style="--c:${r.c}"><div class="sheet"><header><strong>${d}<small>/${n}</small></strong><p>${!n ? '아직 담은 곳이 없어요' : d === n ? `완주했어요! 칭호 <b>${esc(r.gift || r.t + ' 완주자')}</b>` : d ? `${n - d}칸 남았어요. 다 채우면 칭호 <b>${esc(r.gift || r.t + ' 완주자')}</b>` : '빈칸을 누르면 어떤 곳인지 볼 수 있어요'}</p>${r.own ? `<button data-edit="${esc(r.id)}">랠리 고치기</button>` : ''}</header><div class="slots" style="--n:${n === 7 ? 7 : n === 8 || n === 4 ? 4 : 6}">${r.spots.map(slot).join('')}</div></div>
${r.swapped ? '<p class="notice">남성 전용인 칸은 여성도 갈 수 있는 곳으로 바꿨어요. 원래 칸을 보려면 첫 화면에서 탕 고르기를 바꿔요.</p>' : r.menIn && sex !== 'm' ? '<p class="notice">남성 전용인 곳이 들어 있어요. 첫 화면에서 <b>여탕</b>을 고르면 여성도 갈 수 있는 곳으로 바뀌어요.</p>' : ''}
${!r.own ? `<div class="row mid"><button data-copy="${esc(r.id)}">${icon('plus')}이 랠리를 내 랠리로 가져와 칸 바꾸기</button></div>` : ''}
${next ? `<button class="next" data-spot="${esc(next.id)}"><span>다음은 여기 어때요?</span><b>${esc(next.n)}</b><i>${esc(next.note || next.a)}</i></button>` : ''}
${n ? '<div id="map" class="rmap"></div>' : ''}<p class="fine">마을 단위 칸은 그 동네 어느 탕에 가도 찍혀요. 쉬는 날이나 폐업이 있을 수 있으니 가기 전에 영업 여부를 꼭 확인해요.</p></div>`;
}
function baseMap(el) {
  if (!window.L) { $(el).innerHTML = '<p>지도를 불러오지 못했어요.</p>'; return }
  map = L.map($(el), { preferCanvas: true, scrollWheelZoom: false, zoomSnap: .5 });
  L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', { maxZoom: 18, attribution: '© <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>' }).addTo(map);
  return map;
}
function rallyMap(id) {
  const r = rallies().find(r => r.id === id); if (!r || !r.spots.some(s => s.ll) || !baseMap('#map')) return;
  r.spots.forEach((s, i) => s.ll && L.marker(s.ll, { title: s.n, alt: s.n, icon: L.divIcon({ className: '', iconSize: [34, 34], html: `<b class="mk ${visitsOf(s).length ? 'on' : ''}" style="--c:${r.c}">${i + 1}</b>` }) }).addTo(map).on('click', () => place(s)));
  map.fitBounds(r.spots.filter(s => s.ll).map(s => s.ll), { padding: [40, 40], maxZoom: 15 });
}

function bookView() {
  const by = {}; rows.map((v, i) => [v, i]).sort((a, b) => b[0].d.localeCompare(a[0].d)).forEach(x => (by[x[0].d.slice(0, 4)] ||= []).push(x));
  const all = rallies(), won = all.filter(r => r.spots.length && doneOf(r) === r.spots.length), n = k => rows.filter(v => v.t === k).length;
  const uniq = new Set(rows.map(v => keyOf(v.c, v.p, v.a))).size, byC = COUNTRIES.map(c => [c, rows.filter(v => v.c === c).length]).filter(([c, k], i) => i < 2 || k);
  if (!rows.length) return `<div class="wrap"><div class="none"><div class="blank">${['plum', 'steam', 'milk'].map((m, i) => `<i style="color:${['#e2452f', '#2459b8', '#1c7a57'][i]};rotate:${[-9, 5, 11][i]}deg">${stampArt(['첫 탕', '단골', '완주'][i], m, '')}</i>`).join('')}</div><h1>도장첩이 아직 비어 있어요</h1><p>예전에 다녀온 곳도 날짜를 바꿔서 찍을 수 있어요.</p><button class="main" data-do="stampNew">${icon('stamp')}첫 도장 찍기</button></div></div>`;
  return `<div class="wrap"><section class="pass"><div><h1>내 도장첩</h1><p>${uniq}곳에서 ${rows.length}번 담갔어요</p></div>${levelBar(rows.length)}<dl>${[...byC, ...TYPES.map(t => [t, n(t)])].map(([a, b]) => `<div><dt>${a}</dt><dd>${b}</dd></div>`).join('')}</dl></section>
<section class="nations rv"><div class="head"><div><h2>나라 도장</h2><p class="fine">다녀온 나라는 도장이 찍히고 지도에 색이 칠해져요.</p></div><strong class="cnt">${COUNTRIES.filter(c => rows.some(v => v.c === c)).length}/${COUNTRIES.length}</strong></div><div id="wmap" class="wmap"></div><div class="ngrid">${COUNTRIES.map(c => { const k = rows.filter(v => v.c === c).length, [m, col] = NATION[c]; return `<button class="nat ${k ? 'on' : ''}" data-region-go="${c}" style="color:${k ? col : '#c5ced8'}"><i style="rotate:${tilt(c)}deg">${stampArt(c, m, k ? k + '번' : '', !k)}</i><b>${c}</b><small>${k ? k + '번 담갔어요' : '아직'}</small></button>` }).join('')}</div></section>
${won.length ? `<section><h2>모은 칭호</h2><ul class="titles">${won.map(r => `<li style="--c:${r.c}">${esc(r.gift || r.t + ' 완주자')}<small>${esc(r.t)}</small></li>`).join('')}</ul></section>` : ''}
${Object.keys(by).sort().reverse().map(y => `<section><h2>${y}년 <small>${by[y].length}번</small></h2><div class="pages">${by[y].map(([v, i]) => `<button class="vis rv" data-visit="${i}">${v.photo ? `<img src="${esc(v.photo)}" alt="" loading="lazy">` : ''}<i style="color:${colorOf(v)};rotate:${tilt(v.p + v.d)}deg">${stampArt(clean(v.p), motifOf(placeOfVisit(v)), dot(v.d))}</i><strong>${esc(v.p)}</strong><small>${esc(v.a)}</small>${v.m ? `<span>${esc(v.m)}</span>` : ''}</button>`).join('')}</div></section>`).join('')}<div class="row mid"><button class="main" data-do="stampNew">${icon('stamp')}도장 찍기</button></div></div>`;
}

function worldMap() {
  if (!$('#wmap') || !baseMap('#wmap')) return;
  map.setView([30, 40], 1.5);
  COUNTRIES.forEach(c => { const p = middle(c), k = rows.filter(v => v.c === c).length; if (!p) return; L.circleMarker(p, { radius: k ? 15 : 9, weight: 3, color: '#fff', fillColor: k ? NATION[c][1] : '#9aa7b8', fillOpacity: k ? .95 : .55 }).bindTooltip(`${c} ${k ? k + '번' : '아직'}`).on('click', () => { region = c; location.hash = '#/' }).addTo(map) });
  rows.forEach(v => { const ll = toLL(v.xy); if (ll) L.circleMarker(ll, { radius: 4, weight: 1, color: '#fff', fillColor: '#1c2a4a', fillOpacity: 1 }).addTo(map) });
}

/* 찾기 */
let found = [];
const allPlaces = () => [...Object.values(spot), ...mine.places, ...osm];
function search(q, f = {}) {
  const k = norm(q);
  return allPlaces().filter(s => (!f.c || f.c === '전체' || s.c === f.c) && (f.t == null || f.t < 0 || s.t === f.t) && (!f.w || wishes.has(wishKey(s))) && (!k || norm(s.n + (s.j || '') + s.a + (s.alias || '')).includes(k)));
}
function findView() {
  return `<div class="wrap"><h1 class="ptitle">어디에 탕이 있을까?</h1><div class="finder"><label class="q">${icon('find')}<input id="fq" type="search" placeholder="도시나 이름 (부산, 교토, 草津)" aria-label="도시나 이름" value="${esc(find.q)}"></label><div class="chips">${['전체', ...COUNTRIES].map(x => `<button data-fc="${x}" aria-pressed="${find.c === x}">${x}</button>`).join('')}<span></span>${TYPES.map((x, i) => `<button data-ft="${i}" aria-pressed="${find.t === i}">${x}</button>`).join('')}<span></span><button data-fw aria-pressed="${!!find.w}">가고 싶은 곳</button></div></div><div class="split"><div id="map"></div><div><p id="cnt" class="fine" role="status"></p><ul id="res"></ul></div></div><div class="row mid"><button class="main" data-do="addPlace">${icon('plus')}지도에 없는 곳 추가하기</button></div><p class="fine">지도에 등록된 자료라서 종류와 지역은 추정이에요. 없는 곳은 직접 추가하면 지도와 목록에 같이 나와요.</p></div>`;
}
let layer;
function findMap() {
  if (baseMap('#map')) { map.setView([36, 132.5], 5); map.scrollWheelZoom.enable(); layer = L.layerGroup().addTo(map); map.on('moveend', listFound) }
  drawFound();
}
function drawFound(fit) {
  found = search(find.q, find);
  if (map) {
    layer.clearLayers();
    found.filter(s => s.mine && s.ll).forEach(s => L.marker(s.ll, { title: s.n, alt: s.n, zIndexOffset: 500, icon: L.divIcon({ className: '', iconSize: [36, 36], html: `<b class="mk mine" style="--c:#8b3f93"><svg viewBox="0 0 60 60" fill="currentColor" aria-hidden="true">${MOTIF[motifOf(s)]}</svg></b>` }) }).on('click', () => place(s)).addTo(layer));
    found.filter(s => !s.mine).forEach(s => { const on = rows.length && s.id in spot && visitsOf(s).length; L.circleMarker(s.ll, { radius: s.id in spot ? 8 : 4, weight: s.id in spot ? 3 : 1, color: s.id in spot ? '#1c2a4a' : '#fff', fillColor: on ? '#1c7a57' : s.id in spot ? '#ffcf3f' : ['#2459b8', '#8a3b12', '#c2571a', '#e2452f'][s.t], fillOpacity: .95 }).on('click', () => place(s)).addTo(layer) });
    if (fit && found.some(s => s.ll)) map.fitBounds(found.filter(s => s.ll).map(s => s.ll), { maxZoom: 13, padding: [30, 30], animate: false });
  }
  listFound();
}
function listFound() {
  if (!$('#res')) return;
  let l = found; if (map) { const b = map.getBounds(), c = map.getCenter(); l = found.filter(s => !s.ll ? s.mine : b.contains(s.ll)).sort((x, y) => (!!y.mine - !!x.mine) || (y.id in spot) - (x.id in spot) || km([c.lat, c.lng], x.ll) - km([c.lat, c.lng], y.ll)) }
  $('#cnt').textContent = found.length ? `지도에 보이는 곳 ${l.length.toLocaleString()}곳${l.length > 40 ? ' 중 40곳' : ''}` : find.w ? '아직 담은 곳이 없어요. 장소에서 하트를 눌러 담아요.' : '찾는 곳이 없어요. 다른 이름으로 찾아봐요.';
  $('#res').innerHTML = l.slice(0, 40).map(row).join(''); l.slice(0, 40).forEach(s => picks[s.id] = s);
}
const row = s => `<li><button class="prow" data-spot="${esc(s.id)}"><svg class="mi" viewBox="0 0 60 60" style="color:${s.mine ? '#8b3f93' : s.id in spot ? '#e2452f' : '#5a6b85'}" fill="currentColor" aria-hidden="true">${MOTIF[motifOf(s)]}</svg><span><b>${esc(s.n)}</b><small>${esc(s.a)} · ${TYPES[s.t]}${s.id in spot ? ' · 랠리' : ''}${s.mine ? ' · 내가 추가한 곳' : ''}</small></span></button></li>`;

function readView() {
  return `<div class="wrap"><h1 class="ptitle">담그기 전에 읽어요</h1>${GUIDES.map((g, i) => `<article class="guide rv ${g.dark ? 'dark' : ''}" style="--c:${g.c}"><div><h2>${g.t}</h2>${cover(g.cover)}</div><dl>${g.b.map(([a, b]) => `<div><dt>${a}</dt><dd>${b}</dd></div>`).join('')}</dl></article>`).join('')}
<section class="rv"><h2>어느 나라로 가요?</h2><p class="fine">고른 나라에 맞춰 목욕 가방과 말 한마디가 바뀌어요.</p><div class="chips readc">${COUNTRIES.map(x => `<button data-readc="${x}" aria-pressed="${x === readC}">${x}</button>`).join('')}</div></section>
<div class="two"><section class="box"><h2>${readC} 목욕 가방</h2><p>챙긴 것부터 눌러요.</p><div class="pack">${[...PACK, ...(PACK_C[readC] || [])].map(p => `<button data-pack="${esc(p)}" aria-pressed="${mine.pack.includes(p)}"><i>${icon('check')}</i>${esc(p)}</button>`).join('')}</div><button class="quiet" data-do="unpack">다시 싸기</button></section>${(() => { const L = LANG_OF(readC); return L ? `<section class="box ink"><h2>탕에서 쓰는 ${L[0]}</h2><ul class="words">${L[2].map(w => `<li><b>${w[0]}</b><span lang="${L[1]}">${w[1]}</span><small>${w[2]}</small></li>`).join('')}</ul></section>` : '<section class="box ink"><h2>한국은 말 걱정 없어요</h2><p>“세신 받을게요” 한마디면 충분해요. 동네 목욕탕은 현금을 챙기면 편해요.</p></section>' })()}</div></div>`;
}

/* 창 */
const dlg = $('#dlg');
function open(html, c = '#1c2a4a', cls = '') { dlg.className = cls; dlg.style.setProperty('--c', c); dlg.innerHTML = `<button class="ico close" data-do="close" aria-label="닫기">${icon('x')}</button>` + html; if (!dlg.open) dlg.showModal(); dlg.scrollTop = 0 }
dlg.addEventListener('click', e => { if (e.target === dlg && !$('form', dlg)) dlg.close() });
function getSpot(id) { return spot[id] || picks[id] || mine.places.find(s => s.id === id) || osm.find(s => s.id === id) || mine.custom.flatMap(r => r.spots).find(s => s.id === id) }
let cur;
function place(s) {
  cur = s; picks[s.id] = s; const v = visitsOf(s), rs = rallies().filter(r => r.spots.some(x => x.id === s.id)), c = rs[0]?.c || '#1c2a4a', w = wishes.has(wishKey(s));
  open(`<div class="ptop"><i style="rotate:${tilt(s.n)}deg">${stampArt(s.n, motifOf(s), v[0] ? dot(v[0].d) : '')}</i></div><div class="pad"><h2>${esc(s.n)}</h2><p class="where">${s.j && s.j !== s.n ? `<span lang="ja">${esc(s.j)}</span> · ` : ''}${esc(s.a)} · ${TYPES[s.t]}</p>${s.men ? '<p class="warn">남성 전용이에요</p>' : s.women ? '<p class="warn">여성 전용이에요</p>' : ''}${s.note ? `<p class="note">${esc(s.note)}</p>` : ''}${rs.length ? `<p class="tags">${rs.map(r => `<a href="#/r/${esc(r.id)}" data-do="close" style="--c:${r.c}">${esc(r.t)}</a>`).join('')}</p>` : ''}
<div class="row"><button class="main" data-do="stampHere">${icon('stamp')}${v.length ? '또 다녀왔어요' : '다녀왔어요'}</button><button data-do="wish" aria-pressed="${w}" class="wish">${icon('heart')}${w ? '담아 뒀어요' : '가고 싶어요'}</button><a class="btn" href="${gmap(s)}" target="_blank" rel="noopener">${icon('map')}구글 지도</a>${s.mine ? '<button data-do="editPlace">내 장소 고치기</button>' : ''}</div>
${v.length ? `<h3>다녀온 날</h3><ul class="log">${v.map(x => `<li><button data-visit="${rows.indexOf(x)}"><b>${dot(x.d)}</b><span>${esc(norm(x.p) === norm(s.n) ? x.m || '메모 없음' : x.p)}</span></button></li>`).join('')}</ul>` : ''}</div>`, c);
}
function pickPlace() {
  open(`<div class="pad"><h2>어디 다녀왔어요?</h2><label class="q">${icon('find')}<input id="pq" type="search" placeholder="이름이나 도시" aria-label="이름이나 도시"></label><ul id="pres"></ul></div>`);
  const go = () => {
    const q = $('#pq').value.trim(), l = q ? search(q).slice(0, 30) : Object.values(spot).filter(s => wishes.has(wishKey(s))).concat(Object.values(spot).filter(s => !wishes.has(wishKey(s)))).slice(0, 12);
    l.forEach(s => picks[s.id] = s);
    $('#pres').innerHTML = (q ? `<li><button class="prow own" data-do="stampOwn">${icon('plus')}<span><b>“${esc(q)}” 직접 추가하기</b><small>목록에 없으면 내 장소로 만들고 도장을 찍어요</small></span></button></li>` : '') + l.map(s => row(s).replace('data-spot', 'data-log')).join('');
  };
  $('#pq').oninput = go; go(); $('#pq').focus();
}
let photo = '', busy = 0;
function logForm(s, i = -1) {
  const v = i >= 0 ? rows[i] : {}; cur = s; photo = v.photo || ''; busy = 0;
  const own = i >= 0 || !s.n || !s.a, t = i >= 0 ? TYPES.indexOf(v.t) : s.t ?? 0;
  open(`<form class="pad log" id="lf"><h2>${i >= 0 ? '기록 고치기' : esc(s.n || '도장 찍기')}</h2>${own ? `<label>이름<input name="p" required maxlength="60" value="${esc(v.p || s.n || '')}"></label><label>지역<input name="a" required maxlength="40" placeholder="부산, 교토" value="${esc(v.a || s.a || '')}"></label><div class="pair"><label>나라<select name="c">${ALLC.map(x => `<option ${x === (v.c || s.c) ? 'selected' : ''}>${x}</option>`).join('')}</select></label><label>종류<select name="t">${TYPES.map((x, j) => `<option ${j === t ? 'selected' : ''}>${x}</option>`).join('')}</select></label></div>` : ''}
<label>언제<input type="date" name="d" required max="${today()}" value="${v.d || today()}"></label>
<label>한 줄 남기기<textarea name="m" rows="3" maxlength="500" placeholder="물이 어땠는지, 나와서 뭘 마셨는지">${esc(v.m || '')}</textarea></label>
<div class="photo" id="ph"></div><input type="file" id="pf" accept="image/*" hidden>
<div class="row"><button class="main" type="submit">${icon('stamp')}${i >= 0 ? '저장' : '도장 꾹'}</button>${i >= 0 ? '<button type="button" class="quiet bad" data-do="del">기록 지우기</button>' : ''}</div></form>`);
  const ph = () => $('#ph').innerHTML = photo ? `<img src="${esc(photo)}" alt="고른 사진"><button type="button" data-do="nophoto">사진 빼기</button>` : `<button type="button" data-do="photo">${icon('cam')}사진 넣기</button>`;
  ph(); dlg.ph = ph; dlg.idx = i;
  $('#pf').onchange = async e => { const f = e.target.files[0]; if (!f) return; busy = 1; try { const u = await shrink(f); if ($('#ph')) { photo = u; ph() } } catch { toast('이 사진은 읽을 수 없어요. JPG나 PNG로 골라 주세요') } busy = 0; e.target.value = '' };
  $('#lf').onsubmit = async e => {
    e.preventDefault(); if (busy) return toast('사진을 준비하고 있어요. 잠깐만요'); const f = new FormData(e.target), g = (k, d) => f.has(k) ? f.get(k).trim() : d;
    const n = { ...v, p: g('p', s.n), a: g('a', s.a), c: g('c', s.c), t: g('t', TYPES[s.t]), d: f.get('d'), m: f.get('m').trim(), photo, tags: v.tags || [] };
    if (!n.p || !n.a) return toast('이름과 지역을 적어 주세요');
    if (i < 0) { n.xy = s.ll ? toXY(...s.ll) : null; n.osm = !!s.osm; if (s.id) n.sid = s.id }
    const before = rallies().map(doneOf), next = rows.slice(); i < 0 ? next.unshift(n) : next[i] = n;
    const b = $('button[type=submit]', e.target); b.disabled = true; if (!await commit(next)) { b.disabled = false; return }
    render(); if (i >= 0) { visit(i); return toast('저장했어요') }
    newYuzu = true; justId = n.sid || ''; press(n, rallies().map((r, j) => ({ r, was: before[j], now: doneOf(r) })).filter(x => x.now > x.was));
  };
}
async function shrink(f) { const im = await createImageBitmap(f), k = Math.min(1, 1200 / Math.max(im.width, im.height)), c = document.createElement('canvas'); c.width = Math.round(im.width * k); c.height = Math.round(im.height * k); c.getContext('2d').drawImage(im, 0, 0, c.width, c.height); im.close(); return c.toDataURL('image/jpeg', .82) }
function press(v, got) {
  const s = placeOfVisit(v), full = got.filter(x => x.now === x.r.spots.length);
  open(`<div class="press"><div class="paper"><i style="--r:${tilt(v.p)}deg">${stampArt(clean(v.p), motifOf(s), dot(v.d))}</i></div>${splat()}<svg class="tool" viewBox="0 0 160 190" aria-hidden="true"><path fill="#8a4a22" d="M56 30a24 24 0 0 1 48 0c0 24-14 36-10 74H66c4-38-10-50-10-74Z"/><path fill="#c98246" d="M66 22q4-10 14-10" /><path fill="#a65f2e" d="M14 104h132v44H14z"/><path fill="var(--c)" d="M20 148h120v18H20z"/></svg></div><div class="pad center"><h2>${full.length ? '한 판 다 채웠어요!' : '도장 꾹!'}</h2>${full.map(x => `<p>새 칭호 <b>${esc(x.r.gift || x.r.t + ' 완주자')}</b></p>`).join('')}${got.map(x => `<p><b>${esc(x.r.t)}</b> ${x.now}/${x.r.spots.length}</p>`).join('') || '<p>도장첩에 들어갔어요.</p>'}<div class="row mid"><button class="main" data-do="close">좋아요</button><button data-visit="${rows.indexOf(v)}">기록 보기</button></div></div>`, colorOf(v), full.length ? 'full' : '');
  if (full.length) setTimeout(() => confetti(110), 700);
}
function visit(i) {
  const v = rows[i]; if (!v) return; cur = placeOfVisit(v); dlg.idx = i;
  open(`<div class="ptop ${v.photo ? 'ph' : ''}">${v.photo ? `<img src="${esc(v.photo)}" alt="${esc(v.p)}에서 남긴 사진">` : ''}<i style="rotate:${tilt(v.p + v.d)}deg">${stampArt(clean(v.p), motifOf(cur), dot(v.d))}</i></div><div class="pad"><h2>${esc(v.p)}</h2><p class="where">${esc(v.a)} · ${esc(v.t)} · ${dot(v.d)}</p>${v.m ? `<p class="note">${esc(v.m)}</p>` : ''}${v.tags?.length ? `<p class="where">${v.tags.map(t => '#' + esc(t)).join(' ')}</p>` : ''}<div class="row"><button class="main" data-do="card">엽서 이미지로 저장</button><button data-do="edit">고치기</button><button data-do="again">또 다녀왔어요</button></div></div>`, colorOf(v));
}
async function postcard(v) {
  await document.fonts.load('80px "Bagel Fat One"', v.p + '목욕여권'); const c = document.createElement('canvas'); c.width = 1080; c.height = 1350; const g = c.getContext('2d'), col = colorOf(v);
  const img = s => new Promise((ok, no) => { const i = new Image; i.onload = () => ok(i); i.onerror = no; i.src = s });
  const svg = (s, w, h, k) => img('data:image/svg+xml,' + encodeURIComponent(s.replace('<svg', `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" color="${k}"`)));
  g.fillStyle = col; g.fillRect(0, 0, 1080, 1350); g.fillStyle = '#fff'; g.beginPath(); g.roundRect(50, 50, 980, 1250, 44); g.fill();
  const r = rallies().find(r => r.spots.some(s => hits(v, s))), im = v.photo ? await img(v.photo) : await svg(cover(r?.cover || 'mine'), 1440, 640, col);
  g.save(); g.beginPath(); g.roundRect(80, 80, 920, 690, 28); g.clip(); const k = Math.max(920 / im.width, 690 / im.height); g.drawImage(im, 540 - im.width * k / 2, 425 - im.height * k / 2, im.width * k, im.height * k); g.restore();
  const st = await svg(stampArt(v.p, motifOf(placeOfVisit(v)), '', 1), 300, 300, col); g.save(); g.translate(850, 770); g.rotate(.16); g.drawImage(st, -150, -150, 300, 300); g.restore();
  g.fillStyle = '#1c2a4a'; let f = 84; do g.font = `${f}px "Bagel Fat One"`; while (g.measureText(v.p).width > 880 && (f -= 4) > 30); g.fillText(v.p, 90, 980); g.font = '600 34px "Pretendard Variable",sans-serif'; g.fillStyle = '#5a6b85'; g.fillText(`${v.a} · ${v.t} · ${dot(v.d)}`, 90, 1040);
  g.fillStyle = '#1c2a4a'; g.font = '500 36px "Pretendard Variable",sans-serif'; let y = 1108, line = ''; const out = []; for (const ch of v.m || '') { if (ch === '\n' || g.measureText(line + ch).width > 880) { out.push(line); line = ch === '\n' ? '' : ch } else line += ch } out.push(line); out.slice(0, 3).forEach((l, i) => g.fillText(i === 2 && out.length > 3 ? l.slice(0, -1) + '…' : l, 90, y + i * 52));
  const a = document.createElement('a'); a.href = c.toDataURL('image/png'); a.download = `목욕여권-${v.d}.png`; a.click();
}

/* 지도에 없는 내 장소 */
const MNAME = { steam: '김', gate: '문', foot: '발', crane: '학', train: '기차', egg: '달걀', mountain: '산', leaf: '잎', pine: '소나무', lantern: '등불', wave: '파도', sunset: '노을', bucket: '바가지', cloud: '구름', milk: '우유병', bubble: '거품', fire: '불', moon: '달', tower: '탑', fuji: '눈 덮인 산', carp: '잉어', whale: '고래', drop: '물방울', stove: '사우나 난로', snow: '눈송이', demon: '도깨비', paddle: '나무 주걱', frog: '개구리', willow: '버드나무', gourd: '표주박', plum: '매화', sand: '모래찜질', yuzu: '유자', timer: '모래시계' };
const middle = c => { const l = Object.values(spot).filter(s => s.c === c); return l.length ? [l.reduce((a, s) => a + s.ll[0], 0) / l.length, l.reduce((a, s) => a + s.ll[1], 0) / l.length] : null };
let pmap;
function placeForm(o = {}, stamp) {
  const e = mine.places.find(p => p.id === o.id); let ll = e ? e.ll : null; const m = e ? e.m : 'steam', c0 = e ? e.c : find.c !== '전체' ? find.c : '한국';
  dlg.pid = e?.id;
  open(`<form class="pad log" id="plf"><h2>${e ? '내 장소 고치기' : '지도에 없는 곳 추가'}</h2><p class="fine">여기서 만든 곳은 찾기 지도와 목록에 나오고, 도장을 찍거나 내 랠리에 담을 수 있어요.</p>
<label>이름<input name="n" required maxlength="60" value="${esc(o.n || '')}"></label><label>지역<input name="a" required maxlength="40" placeholder="도시나 동네" value="${esc(e?.a || '')}"></label>
<div class="pair"><label>나라<select name="c">${ALLC.map(x => `<option ${x === c0 ? 'selected' : ''}>${x}</option>`).join('')}</select></label><label>종류<select name="t">${TYPES.map((x, j) => `<option value="${j}" ${j === (e?.t ?? 0) ? 'selected' : ''}>${x}</option>`).join('')}</select></label></div>
<fieldset class="icons"><legend>도장 그림 고르기</legend>${Object.keys(MOTIF).map(k => `<label title="${MNAME[k] || ''}"><input type="radio" name="m" value="${k}" ${k === m ? 'checked' : ''} aria-label="${MNAME[k] || k}"><svg viewBox="0 0 60 60" fill="currentColor" aria-hidden="true">${MOTIF[k]}</svg></label>`).join('')}</fieldset>
<div class="ipre" id="ipre"></div>
<fieldset class="where"><legend>위치</legend><p class="fine" id="llt"></p><div id="pmap" class="pmap"></div><div class="row"><button type="button" data-do="here">${icon('map')}지금 있는 곳</button><button type="button" class="quiet" data-do="noll">위치 빼기</button></div></fieldset>
<label>한마디<textarea name="note" rows="2" maxlength="200" placeholder="어떤 곳인지 짧게">${esc(e?.note || '')}</textarea></label>
<div class="row"><button class="main" type="submit">${stamp ? icon('stamp') + '저장하고 도장 찍기' : '저장'}</button>${e ? '<button type="button" class="quiet bad" data-do="delPlace">장소 지우기</button>' : ''}</div></form>`, '#8b3f93');
  const f = $('#plf'), pre = () => { const k = f.m.value; $('#ipre').innerHTML = `<i>${stampArt(f.n.value.trim() || '내 장소', k, '', 1)}</i><span>고른 그림: <b>${MNAME[k] || k}</b></span>` };
  f.oninput = e => { if (e.target.name === 'n' || e.target.name === 'm') pre() }; f.onchange = e => { if (e.target.name === 'm') pre(); if (e.target.name === 'c' && !ll && pmap) { const p = middle(f.c.value); pmap.setView(p || [30, 20], p ? 5 : 2) } }; pre();
  let mk;
  dlg.setLL = (p, z) => { ll = p; $('#llt').textContent = ll ? '핀을 꽂았어요. 옮기려면 지도의 다른 곳을 눌러요.' : '지도를 눌러 위치를 정해요. 몰라도 괜찮아요.'; if (!pmap) return; if (mk) { mk.remove(); mk = null } if (ll) { mk = L.marker(ll, { icon: L.divIcon({ className: '', iconSize: [36, 36], html: `<b class="mk mine on" style="--c:#8b3f93"><svg viewBox="0 0 60 60" fill="currentColor" aria-hidden="true">${MOTIF[f.m.value]}</svg></b>` }) }).addTo(pmap); if (z) pmap.setView(ll, z) } };
  if (window.L) {
    pmap = L.map($('#pmap'), { scrollWheelZoom: false, zoomSnap: .5 }); L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', { maxZoom: 18, attribution: '© <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>' }).addTo(pmap);
    const p = ll || middle(c0); pmap.setView(p || [30, 20], ll ? 14 : p ? 5 : 2); pmap.on('click', e => dlg.setLL([+e.latlng.lat.toFixed(5), +e.latlng.lng.toFixed(5)])); setTimeout(() => pmap?.invalidateSize(), 120);
  } else $('#pmap').innerHTML = '<p class="fine">지도를 불러오지 못했어요. 위치 없이 저장해도 돼요.</p>';
  dlg.setLL(ll);
  f.onsubmit = ev => {
    ev.preventDefault(); const g = k => f[k].value.trim();
    const p = { id: e?.id || 'mp' + Date.now().toString(36), n: g('n'), a: g('a'), c: f.c.value, t: +f.t.value, m: f.m.value, ll, note: g('note'), mine: 1 };
    if (!p.n || !p.a) return toast('이름과 지역을 적어 주세요');
    const i = mine.places.findIndex(x => x.id === p.id); i < 0 ? mine.places.push(p) : mine.places[i] = p; keep();
    if (stamp) logForm(p); else { dlg.close(); render(); place(p) } toast(e ? '고쳤어요' : '내 장소를 만들었어요');
  };
}

/* 내 랠리 */
const INKS = ['#e2452f', '#c2571a', '#1c7a57', '#0f7c86', '#2459b8', '#8b3f93'];
let draft;
function makeRally(id) {
  const o = mine.custom.find(r => r.id === id); draft = o ? structuredClone(o) : { id: 'my' + Date.now().toString(36), t: '', c: INKS[mine.custom.length % 6], spots: [] };
  open(`<form class="pad" id="rf"><h2>${o ? '랠리 고치기' : '내 랠리 만들기'}</h2><label>랠리 이름<input name="t" required maxlength="24" placeholder="2027 겨울 온천 여행" value="${esc(draft.t)}"></label><fieldset><legend>도장 색</legend>${INKS.map((c, i) => `<label class="sw" style="--k:${c}"><input type="radio" name="c" value="${c}" ${c === draft.c ? 'checked' : ''} aria-label="색 ${i + 1}"></label>`).join('')}</fieldset><div id="dl"></div><label class="q">${icon('find')}<input id="rq" type="search" placeholder="담을 탕 찾기" aria-label="담을 탕 찾기"></label><ul id="rres"></ul><div class="row"><button class="main" type="submit">${o ? '저장' : '도장판 만들기'}</button>${o ? '<button type="button" class="quiet bad" data-do="delRally">랠리 지우기</button>' : ''}</div></form>`);
  const list = () => $('#dl').innerHTML = draft.spots.length ? `<p class="fine">${draft.spots.length}칸 담았어요</p><ul class="dl">${draft.spots.map((s, i) => `<li>${esc(s.n)}<button type="button" class="ico" data-drop="${i}" aria-label="${esc(s.n)} 빼기">${icon('x')}</button></li>`).join('')}</ul>` : '<p class="fine">아래에서 가고 싶은 탕을 찾아 담아요.</p>';
  const go = () => { const q = $('#rq').value.trim(), l = (q ? search(q) : allPlaces().filter(s => wishes.has(wishKey(s)))).filter(s => !draft.spots.some(x => x.id === s.id)).slice(0, 12); l.forEach(s => picks[s.id] = s); $('#rres').innerHTML = l.map(s => row(s).replace('data-spot="', 'type="button" data-add="')).join('') || (q ? '<li class="fine">찾는 곳이 없어요.</li>' : '') };
  dlg.redraw = () => { list(); go() }; $('#rq').oninput = go; $('#rq').onkeydown = e => { if (e.key === 'Enter') e.preventDefault() }; dlg.redraw();
  $('#rf').onsubmit = e => { e.preventDefault(); if (!draft.spots.length) return toast('탕을 한 곳 이상 담아 주세요'); const f = new FormData(e.target); draft.t = f.get('t').trim(); if (!draft.t) return; draft.c = f.get('c'); const i = mine.custom.findIndex(r => r.id === draft.id); i < 0 ? mine.custom.push(draft) : mine.custom[i] = draft; keep(); dlg.close(); if (route()[1] === draft.id) render(); else location.hash = '#/r/' + draft.id };
}

dlg.addEventListener('close', () => { if (dlg.open) return; if (pmap) { pmap.remove(); pmap = null } dlg.setLL = null; dlg.innerHTML = ''; if (newYuzu && !route()[0]) { scrollTo({ top: 0, behavior: still() ? 'auto' : 'smooth' }); render() } if (!justId) return; const e = $(`.slot[data-spot="${CSS.escape(justId)}"]`); justId = ''; if (e) { e.classList.add('just'); e.scrollIntoView({ block: 'center', behavior: still() ? 'auto' : 'smooth' }) } });

/* 누르기 */
const DO = {
  close: () => dlg.close(), stampNew: pickPlace, stampHere: () => logForm(cur), again: () => logForm(cur), stampOwn: () => placeForm({ n: $('#pq').value.trim() }, true), addPlace: () => placeForm({ n: find.q }), editPlace: () => placeForm(cur),
  here: () => { if (!navigator.geolocation) return toast('이 브라우저는 위치를 알 수 없어요'); toast('위치를 찾고 있어요'); navigator.geolocation.getCurrentPosition(p => dlg.setLL?.([+p.coords.latitude.toFixed(5), +p.coords.longitude.toFixed(5)], 15), () => toast('위치를 알 수 없어요. 지도를 직접 눌러 주세요'), { timeout: 10000 }) },
  noll: () => dlg.setLL?.(null),
  delPlace: () => { if (!confirm('이 장소를 지울까요? 찍은 도장은 도장첩에 남아요.')) return; mine.places = mine.places.filter(p => p.id !== dlg.pid); keep(); dlg.close(); render(); toast('지웠어요') },
  today: () => { spinPick(); $('#today').classList.add('in'); $('#today').scrollIntoView({ behavior: still() ? 'auto' : 'smooth', block: 'center' }) },
  night: () => { night = !isNight(); render() }, motion: () => setMotion(still()),
  reroll: () => spinPick(), makeRally: () => makeRally(),
  wish: () => { const k = wishKey(cur); wishes.has(k) ? wishes.delete(k) : wishes.add(k); keep(); place(cur); if (route()[0] === 'find' && find.w) drawFound() },
  photo: () => $('#pf').click(), nophoto: () => { photo = ''; dlg.ph() }, edit: () => logForm(cur, dlg.idx), card: () => postcard(rows[dlg.idx]).catch(() => toast('이미지를 만들지 못했어요')),
  del: async () => { if (confirm('이 기록을 지울까요? 되돌릴 수 없어요.') && await commit(rows.filter((_, i) => i !== dlg.idx))) { dlg.close(); render(); toast('지웠어요') } },
  delRally: () => { if (confirm('이 랠리를 지울까요? 찍은 도장은 도장첩에 남아요.')) { mine.custom = mine.custom.filter(r => r.id !== draft.id); keep(); dlg.close(); location.hash = '#/' } },
  unpack: () => { mine.pack = []; keep(); render() }, backup: () => { const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([JSON.stringify({ rows, wishes: [...wishes], v2: mine })], { type: 'application/json' })); a.download = `목욕여권-백업-${today()}.json`; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 5e3) }, restore: () => $('#bk').click()
};
const flip = (l, i) => { const k = l.indexOf(i); k < 0 ? l.push(i) : l.splice(k, 1); keep() };
document.addEventListener('click', e => {
  const b = e.target.closest('button,a'); if (!b) return; const d = b.dataset;
  if (d.do) DO[d.do]?.();
  else if (d.spot) { const s = getSpot(d.spot); if (s) place(s) }
  else if (d.log) logForm(getSpot(d.log)); else if (d.visit) visit(+d.visit); else if (d.edit) makeRally(d.edit);
  else if (d.region) { region = d.region; render() }
  else if (d.regionGo) { region = d.regionGo; location.hash = '#/'; setTimeout(() => $('.rgrid')?.scrollIntoView({ block: 'start' }), 80) }
  else if ('sex' in d) { sex = d.sex; try { localStorage.setItem('bath-sex', JSON.stringify(sex)) } catch { } render(); $(`[data-sex="${sex}"]`)?.focus({ preventScroll: true }); toast(sex === 'f' ? '여탕 기준으로 바꿨어요' : sex === 'm' ? '남탕 기준으로 바꿨어요' : '고르지 않음으로 바꿨어요') }
  else if (d.copy) { const r = rallies().find(x => x.id === d.copy); if (r) { const id = 'my' + Date.now().toString(36); mine.custom.push({ id, t: r.t.slice(0, 20) + ' 내 판', c: INKS[mine.custom.length % 6], cover: r.cover, spots: r.spots.map(({ id, n, j, a, c, t, ll, m, note, km, osm }) => ({ id, n, j, a, c, t, ll, m, note, km, osm })) }); keep(); location.hash = '#/r/' + id; setTimeout(() => makeRally(id), 50) } }
  else if (d.bingo) { const a = bingoLines(new Set(mine.bingo)); flip(mine.bingo, +d.bingo); render(); if (bingoLines(new Set(mine.bingo)) > a) { toast('빙고 한 줄!'); confetti(60) } $(`[data-bingo="${d.bingo}"]`).focus({ preventScroll: true }) }
  else if (d.pack) { flip(mine.pack, d.pack); render(); $(`[data-pack="${CSS.escape(d.pack)}"]`)?.focus({ preventScroll: true }) }
  else if (d.readc) { readC = d.readc; try { localStorage.setItem('bath-readc', JSON.stringify(readC)) } catch { } render(); $(`[data-readc="${readC}"]`)?.focus({ preventScroll: true }) }
  else if (d.add) { const { id, n, j, a, c, t, ll, m, note, km, osm } = getSpot(d.add); draft.spots.push({ id, n, j, a, c, t, ll, m, note, km, osm }); dlg.redraw() }
  else if (d.drop) { draft.spots.splice(+d.drop, 1); dlg.redraw() }
  else if (d.fc || d.ft || 'fw' in d) { if (d.fc) find.c = d.fc; else if (d.ft) find.t = find.t === +d.ft ? -1 : +d.ft; else find.w = !find.w; $$('[data-fc]').forEach(x => x.setAttribute('aria-pressed', x.dataset.fc === find.c)); $$('[data-ft]').forEach(x => x.setAttribute('aria-pressed', +x.dataset.ft === find.t)); $('[data-fw]').setAttribute('aria-pressed', !!find.w); drawFound(true) }
});
let ft; document.addEventListener('input', e => { if (e.target.id === 'fq') { find.q = e.target.value; clearTimeout(ft); ft = setTimeout(() => drawFound(true), 250) } });
$('#bk').onchange = async e => {
  try {
    const o = JSON.parse(await e.target.files[0].text()), r = Array.isArray(o) ? o : o.rows;
    if (!Array.isArray(r) || !r.every(v => v && ALLC.includes(v.c) && TYPES.includes(v.t) && [v.p, v.a].every(x => typeof x === 'string') && /^\d{4}-\d\d-\d\d$/.test(v.d) && (!v.photo || /^data:image\/jpeg;base64,[\w+/=]+$/.test(v.photo)))) throw 0;
    const okSpot = s => s && typeof s.id === 'string' && typeof s.n === 'string' && TYPES[s.t];
    if (confirm(`지금 기록 ${rows.length}건을 백업 파일의 ${r.length}건으로 바꿀까요?`) && await commit(r)) {
      if (Array.isArray(o.wishes)) { wishes.clear(); o.wishes.filter(w => typeof w === 'string').forEach(w => wishes.add(w)) }
      if (o.v2) { mine.custom = (o.v2.custom || []).filter(c => /^my\w+$/.test(c.id) && INKS.includes(c.c) && typeof c.t === 'string' && Array.isArray(c.spots) && c.spots.every(okSpot)).map(c => ({ ...c, cover: COVERS[c.cover] ? c.cover : undefined })); mine.bingo = (o.v2.bingo || []).filter(Number.isInteger); mine.pack = packFix(o.v2.pack); mine.places = (o.v2.places || []).filter(p => p && /^mp\w+$/.test(p.id) && typeof p.n === 'string' && typeof p.a === 'string' && ALLC.includes(p.c) && TYPES[p.t] && MOTIF[p.m] && (p.ll === null || (Array.isArray(p.ll) && p.ll.length === 2 && p.ll.every(Number.isFinite)))).map(({ id, n, a, c, t, m, ll, note }) => ({ id, n, a, c, t, m, ll, note: typeof note === 'string' ? note.slice(0, 200) : '', mine: 1 })); mine.drinks = Object.fromEntries(Object.entries(o.v2.drinks || {}).filter(([k, v]) => DRINKS[k] && Number.isInteger(v) && v > 0)) }
      keep(); render(); toast('백업을 불러왔어요');
    }
  } catch { toast('목욕여권 백업 파일이 아니에요') } e.target.value = '';
};
(async () => {
  try { await openDB() } catch { rows = readLocal('bath-pass-v1', []) } render(true); let seen; try { seen = sessionStorage.getItem('noren'); sessionStorage.setItem('noren', 1) } catch { } if (!seen) curtain();
  try { osm = (await (await fetch('places.json')).json()).map(fromOsm).filter(s => !Object.values(spot).some(x => !x.km && x.c === s.c && km(x.ll, s.ll) < .06)); if (route()[0] === 'find') drawFound() } catch { toast('전체 탕 목록을 불러오지 못했어요') }
})();

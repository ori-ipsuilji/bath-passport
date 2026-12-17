
const key='bath-pass-v1',countries=['전체','한국','일본'],types=['목욕탕','사우나','찜질방','온천'],norm=s=>s.toLowerCase().replace(/\s/g,''),group=r=>JSON.stringify([r.c,norm(r.p),norm(r.a)])
let rows=JSON.parse(localStorage.getItem(key)||'[]'),filter='전체',index=-1
const catalog=['서울|숲속한방랜드|2','서울|스파렉스 동대문|2','부산|스파랜드 센텀시티|2','부산|허심청|3','아산|온양관광호텔 대온천탕|3','대구|엘리바덴 신월성점|2','하남|아쿠아필드 하남|2','고양|아쿠아필드 고양|2','속초|척산온천휴양촌|3','대전|유성온천 불가마사우나|1','도쿄 東京|고가네유 黄金湯|0','도쿄 東京|사우나 호쿠오 サウナ北欧|1','도쿄 東京|스파 라쿠아 スパ ラクーア|3','오사카 大阪|스파월드 スパワールド|3','오사카 大阪|소라니와 온천 空庭温泉|3','교토 京都|후나오카 온천 船岡温泉|0','마쓰야마 松山|도고 온천 본관 道後温泉本館|3','벳푸 別府|다케가와라 온천 竹瓦温泉|3','후쿠오카 福岡|나미하노유 波葉の湯|3','삿포로 札幌|호헤이쿄 온천 豊平峡温泉|3','고베 神戸|아리마 온천 킨노유 金の湯|3','하코네 箱根|텐잔 天山|3'].map((s,i)=>{let [a,p,t]=s.split('|');return {a,p,t:types[t],c:countries[i<10?1:2]}})
function btn(parent,label,fn,cls=''){let b=document.createElement('button');b.textContent=label;b.onclick=fn;b.className=cls;parent.append(b);return b}
const motion=()=>matchMedia('(prefers-reduced-motion: reduce)').matches?'instant':'smooth'
function miniature(){
 let on=scene.classList.toggle('tiny')
 mini.textContent=on?'풍경 보기':'나의 마을'
 if(on)speak(rows.length?'작은 집을 눌러 추억을 열어 봐!':'첫 도장을 찍으면 집이 생겨요')
}
function toggleTime(){document.body.classList.toggle('night');light.textContent=document.body.classList.contains('night')?'낮 보기':'밤 보기'}
if(new Date().getHours()>=19||new Date().getHours()<6)toggleTime()
function openPass(){navigate(0);if(motion()==='instant')return;if(!rows.length)return;let cover=document.createElement('div');cover.id='cover';cover.innerHTML='♨︎ 목욕여권 <small>BATH PASSPORT</small>';journal.append(cover);setTimeout(()=>cover.remove(),1150)}
function town(){
let unique=[...new Map(rows.map(r=>[group(r),r])).values()]
progressText.textContent=unique.length?unique.length+'곳 수집 · '+rows.length+'회 방문':'첫 도장으로 마을을 키워 봐요'
homes.replaceChildren()
unique.slice(0,8).forEach((r,i)=>{
let el=document.createElementNS('http://www.w3.org/2000/svg','g')
el.innerHTML='<use href="#hut" x="0"/>'
el.firstChild.setAttribute('transform','translate('+(659-i*74)+' '+(458+i%3*4)+') scale('+(i%2?.56:.64)+')')
el.style.color=['#dc4731','#215579','#e59828','#924d69'][types.indexOf(r.t)]
el.setAttribute('tabindex',0);el.setAttribute('role','button');el.setAttribute('aria-label',r.p)
el.onclick=()=>show(r);el.onkeydown=e=>{if(e.key==='Enter')show(r)}
homes.append(el)
})
}

function render(){hubUpdate();town();
filters.replaceChildren();countries.forEach(c=>btn(filters,c,()=>{filter=c;page=0;render()},filter===c?'on':''))
count.textContent=new Set(rows.map(group)).size;total.textContent=rows.length
grid.replaceChildren()
let list=rows.filter(fits).sort((a,b)=>b.d.localeCompare(a.d))
let keys=[...new Set(list.map(group))];draw(keys);blank.hidden=!!rows.length;journal.hidden=!rows.length;passSearch.hidden=!rows.length;for(let r of keys.slice(page*8,page*8+8)){
let v=list.find(x=>group(x)===r),b=btn(grid,'',()=>show(v),'slot')
b.innerHTML=inkSeal(v)+'<b></b><span></span>';b.children[1].textContent=v.p;b.lastChild.textContent=v.a+' · '+v.d.replaceAll('-','.')
}
if(grid.children.length<8)btn(grid,'',start,'slot first').innerHTML='<span class=ring>＋</span>방문 기록 추가'
while(grid.children.length<8||grid.children.length%4){let d=document.createElement('div');d.className='slot';d.innerHTML='<span class=ring>♨︎</span>';grid.append(d)}
}
function panel(title,active){box.className='';heading.textContent=title;for(let v of [searcher,entry,historyList])v.hidden=v!==active;if(!box.open)box.showModal();box.scrollTop=0}
const historyList=document.getElementById('history')
let page=0,pending=null,picking=false,z=1,x=0,y=0,drag=null,timer
const cities='서울:149:312 부산:213:401 아산:150:343 대구:198:374 하남:156:313 고양:144:308 속초:198:289 대전:161:357 도쿄:531:382 오사카:405:418 교토:413:404 마쓰야마:323:450 벳푸:284:467 후쿠오카:252:459 삿포로:580:109 고베:396:416 하코네:511:396 제주:135:463 인천:140:314 강릉:207:304 광주:146:402 전주:154:378 울산:219:391 나고야:447:402 히로시마:344:430 센다이:566:284'.split(' ').map(s=>{let [n,a,b]=s.split(':');return [n,+a,+b]})
function draw(keys){
pager.replaceChildren()
let max=Math.max(1,Math.ceil(keys.length/8));page=Math.min(page,max-1)
if(max>1){btn(pager,'‹',()=>{page--;render()}).disabled=!page;pager.append((page+1)+' / '+max);btn(pager,'›',()=>{page++;render()}).disabled=page===max-1}
queueMicrotask(()=>Array.from(grid.children).forEach((e,i)=>{e.dataset.no=String(8*page+i+1).padStart(2,'0');e.style.animationDelay=i*45+'ms'}))
plot()
}
function plot(){
sea.setAttribute('viewBox',[x,y,780/z,580/z].join(' '))
pins.replaceChildren()
legend.innerHTML=picking?'위치를 눌러 선택하세요':'<b>♨︎ 방문</b> ○ 도시'
if(picking){btn(legend,'취소',()=>finishPick());return}
let points=new Map()
function add(a,b,label,v){
let u=(a-x)*z/780,w=(b-y)*z/580
if(u<0||u>1||w<0||w>1)return
let el=btn(pins,v?'♨︎':'',()=>{if(v){if(v.length===1)show(v[0]);else{panel(label,historyList);historyList.replaceChildren();v.forEach(r=>btn(historyList,r.p,()=>show(r)))}}else{start();country.value=a<230?'한국':'일본';query.value=label;lookup()}},v?'visited':'')
el.style.left=u*100+'%';el.style.top=w*100+'%';el.title=label;el.setAttribute('aria-label',label)
let s=document.createElement('span');s.textContent=label;if(u>.79||label==='서울'||label==='후쿠오카'){s.style.left='auto';s.style.right='104%'}el.append(s)
}
for(let r of rows){
if(view!==2&&filter!=='전체'&&filter!==r.c)continue
let match=cities.find(([n])=>r.a.includes(n)),pos=Array.isArray(r.xy)&&r.xy.length===2&&r.xy.every(Number.isFinite)?r.xy:match?.slice(1)
if(!pos)continue
let k=pos.join();if(!points.has(k))points.set(k,{pos,label:match?.[0]||r.a,items:new Map()});points.get(k).items.set(group(r),r)
}
for(let [n,a,b] of cities)if((['서울','부산','도쿄','오사카','후쿠오카','삿포로'].includes(n)||z>=2.5&&catalog.some(r=>r.a.startsWith(n)))&&!points.has([a,b].join()))add(a,b,n)
for(let {pos,label,items} of points.values())add(...pos,label,[...items.values()])
}
function clampMap(){x=Math.min(780-780/z,Math.max(0,x));y=Math.min(580-580/z,Math.max(0,y));plot()}
function zoom(f){let old=z;z=Math.min(12,Math.max(1,z*f));x+=390/old-390/z;y+=290/old-290/z;clampMap()}
function resetMap(){x=y=0;z=1;plot()}
sea.onpointerdown=e=>{sea.setPointerCapture(e.pointerId);drag=[e.clientX,e.clientY,x,y]}
sea.onpointermove=e=>{if(!drag)return;x=drag[2]-(e.clientX-drag[0])*780/atlas.clientWidth/z;y=drag[3]-(e.clientY-drag[1])*580/atlas.clientHeight/z;clampMap()}
sea.onpointercancel=()=>drag=null
sea.onpointerup=e=>{if(drag&&picking&&Math.hypot(e.clientX-drag[0],e.clientY-drag[1])<6){let b=sea.getBoundingClientRect();osmPin=false;pending=[x+(e.clientX-b.left)*780/b.width/z,y+(e.clientY-b.top)*580/b.height/z];loc.textContent='위치 변경 · 핀 지정됨';finishPick()}drag=null}
function choose(){box.close();navigate(2,false);picking=true;plot();atlas.scrollIntoView({block:'center'})}
if(matchMedia('(prefers-reduced-motion: reduce)').matches)sea.pauseAnimations()

let view=0,category='',tag='',region='전체',savedOnly=false,searchTerm='',selectedTags=[],weatherTimer,bubbleTimer,previousAwards=[]
const favKey='bath-wishes-1',wishes=new Set(JSON.parse(localStorage.getItem(favKey)||'[]'))
const vibes=['노천탕','냉탕','건식 사우나','습식 사우나','불가마','세신','휴게실','혼자 쉬기','풍경 맛집','다시 갈래']
const iconPaths=['M5 3h15v18H5Q2 21 2 18V6Q2 3 5 3M6 3v18M10 11h6M13 8v6','M3 10a8 8 0 1 0 16 0 8 8 0 1 0-16 0M17 16l5 6M8 10h6M11 7v6','M3 4l6-2 6 3 6-2v17l-6 2-6-3-6 2ZM9 2v17M15 5v17','M12 2l3 6 7 1-5 5 1 7-6-3-6 3 1-7-5-5 7-1Z']
const palette=['#c7e9ec','#ffdaaf','#f8ccd0','#d9d8fb']
function emblem(i){
let steam='<g class="rising" fill="none" stroke="#fff" stroke-width="5" stroke-linecap="round"><path d="M38 31q-9-6 0-15M55 25q-9-6 0-16M72 31q-9-6 0-15"/></g>'
let drawings=[
'<path fill="#347f99" d="M14 55h87L89 86H27Z"/><path d="M30 83v9m55-9v9" stroke="#25556b" stroke-width="6"/><ellipse cx="57" cy="54" rx="46" ry="10" fill="#fafff6"/><ellipse cx="57" cy="55" rx="38" ry="6" fill="#69c6d7"/><circle cx="44" cy="43" r="11" fill="#ffbe24"/><path fill="#ffbe24" d="M40 47l26-5q0 16-23 12Z"/><circle cx="40" cy="40" r="2"/><path fill="#e45229" d="M36 42l-9 4 10 2Z"/>',
'<path fill="#ab5833" d="M24 48h70L87 90H31Z"/><path stroke="#f6ad53" stroke-width="7" d="M34 50l4 36m13-36 1 36m15-36-1 36m15-36-3 36"/><path stroke="#593c35" stroke-width="5" d="M24 60h69M29 80h60"/><path d="M43 47L95 14" stroke="#964122" stroke-width="8" stroke-linecap="round"/><ellipse cx="57" cy="45" rx="36" ry="8" fill="#633e32"/>',
'<path fill="#ce6654" d="M9 86Q9 33 55 33t46 53Z"/><path fill="#7d4144" d="M31 86q0-33 24-33t24 33Z"/><path fill="#ffbb3d" d="M47 86q-9-9 7-24 1 10 10 11l-1 13Z"/><path stroke="#ffe3b0" stroke-width="5" d="M9 86h94M32 47h45"/>',
'<path fill="#747aa5" d="M5 74l21-33 24 26 20-34 36 41Z"/><ellipse cx="55" cy="73" rx="51" ry="18" fill="#494f73"/><ellipse cx="55" cy="69" rx="46" ry="13" fill="#73d6dc"/><path stroke="#fafffc" stroke-width="4" d="M23 69h25m8 6h24"/>']
return '<svg aria-hidden="true" viewBox="0 0 110 100">'+steam+drawings[i]+'</svg>'
}
function navigate(n,scroll=true){if(picking&&n!==2)picking=false;
view=n;page=0
if(n>=2)category=''
book.hidden=n!==0;explore.hidden=n!==1;atlasWrapper.hidden=n!==2;missions.hidden=n!==3;cats.hidden=n>=2;chapters.hidden=cats.hidden
Array.from(dock.children).forEach((b,i)=>b.classList.toggle('on',n===i))
render()
if(scroll)hub.scrollIntoView({behavior:motion()})
}
function setupHub(){
;['내 여권','여행지 찾기','여행 지도','미션'].forEach((label,i)=>{
let b=btn(dock,'',()=>i===0?openPass():navigate(i))
b.innerHTML='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round" stroke-linecap="round"><path d="'+iconPaths[i]+'"/></svg>'+label
})
dock.firstChild.className='on'
duck.setAttribute('role','button');duck.setAttribute('tabindex',0);duck.setAttribute('aria-label','오리와 놀기')
duck.onclick=()=>{let r=(scene.classList.contains('tiny')?duck:document.querySelector('.bird')).getBoundingClientRect();scatter(r.left+r.width/2,r.top,true);speak(['오늘도 뽀송뽀송!','다음엔 노천탕 어때?','꽥! 물 온도 딱 좋아!'][Math.floor(Math.random()*3)])}
duck.onkeydown=e=>{if(e.key==='Enter')duck.onclick()}
}
function fits(r){return (!category||r.t===category)&&(!tag||r.tags?.includes(tag))&&(!searchTerm||norm(r.p+r.a+r.m).includes(searchTerm))&&(filter==='전체'||filter===r.c)}
function chips(where,values,active,fn){
where.replaceChildren()
values.forEach(v=>{let b=btn(where,v,()=>fn(v),active(v)?'on':'');b.type='button';b.setAttribute('aria-pressed',active(v))})
}
function setTags(){chips(choices,vibes,t=>selectedTags.includes(t),t=>{selectedTags=selectedTags.includes(t)?selectedTags.filter(a=>a!==t):[...selectedTags,t];setTags();preview()})}
function hubUpdate(){
cats.replaceChildren()
types.forEach((t,i)=>{
let b=btn(cats,'',()=>{category=category===t?'':t;page=0;render()},category===t?'selected':'')
b.style.background=palette[i]
let num=new Set(rows.filter(r=>r.t===t).map(group)).size
b.innerHTML=landscape(i)+'<div><b>'+t+'</b><span>'+num+'곳 수집</span></div>'
b.setAttribute('aria-pressed',category===t)
})
let all=vibes.filter(t=>rows.some(r=>r.tags?.includes(t)))
if(!all.includes(tag))tag=''
chips(tags,all,t=>tag===t,t=>{tag=tag===t?'':t;page=0;render()})
if(view===1)destinations()
if(view===3)badges()
let active=category||tag||searchTerm||filter!=='전체'
miniStatus.hidden=!active
miniStatus.textContent=active?'검색 결과 '+new Set(rows.filter(fits).map(group)).size+'곳 · 필터 초기화':''
}
function clearPass(){category=tag=searchTerm=passSearch.value='';filter='전체';page=0;render()}
function heart(parent,r){
let b=btn(parent,'',()=>{let k=group(r);if(wishes.has(k))wishes.delete(k);else wishes.add(k);localStorage.setItem(favKey,JSON.stringify([...wishes]));paint();destinations()},'heart')
function paint(){let on=wishes.has(group(r));b.textContent=on?'♥':'♡';b.setAttribute('aria-label',r.p+(on?' 찜 해제':' 찜하기'))}paint()
}
function goals(){
let n=new Set(rows.map(group)).size
return [['첫 목욕',n,1,'새 장소 한 곳','비눗방울'],['단골손님',rows.length-n,1,'한 번 더 방문','여우비'],['탕 탐험가',n,3,'세 곳 수집','벚꽃비'],['바다 건너',new Set(rows.map(r=>r.c)).size,2,'한국과 일본 방문','별빛 축제'],['취향 수집가',new Set(rows.map(r=>r.t)).size,4,'네 종류 모두 방문','오색 꽃비'],['목욕 달인',n,10,'열 곳 수집','불꽃놀이']]
}
function achieved(){return goals().map(([a,n,m])=>n>=m)}
function badges(){
awards.replaceChildren()
goals().forEach(([a,n,m,d,e],i)=>{
let b=btn(awards,'',()=>playScene(i),'quest'+(n>=m?' done':''))
b.disabled=n<m;b.innerHTML='<b>'+a+'</b>'+d+'<p>'+Math.min(n,m)+' / '+m+' · '+e+'</p><progress value="'+n+'" max="'+m+'"></progress>'
})
}
function speak(t){whisper.hidden=false;whisper.textContent=t;clearTimeout(bubbleTimer);bubbleTimer=setTimeout(()=>whisper.hidden=true,2700)}
function scatter(x,y,water=false){
if(motion()==='instant')return
for(let i=0;i<34;i++){let dot=document.createElement('i'),a=Math.random()*Math.PI*2,d=55+Math.random()*175
dot.style.cssText='left:'+x+'px;top:'+y+'px;--dx:'+Math.cos(a)*d+'px;--dy:'+(water?-Math.abs(Math.sin(a)*d):Math.sin(a)*d)+'px;background:'+(water?'#f5ffff':['#ec6144','#ffd455','#f8cce2','#58bfb9'][i%4])+';border-radius:'+(water?'50%':'2px')
confetti.append(dot);setTimeout(()=>dot.remove(),1250)}
}
function playScene(i=achieved().lastIndexOf(true)){
window.scrollTo(0,0);clearTimeout(weatherTimer);weather.replaceChildren()
if(i<0){duck.onclick();return}
speak(goals()[i][4]+' · '+goals()[i][0])
if(motion()==='instant')return
if(i===5){for(let j=0;j<5;j++)setTimeout(()=>scatter(innerWidth*(.2+.6*Math.random()),150+Math.random()*200),j*450);return}
for(let j=0;j<44;j++){
let fl=document.createElement('i');fl.className=i===1?'petal rain':i===0?'petal bubble':'petal';fl.style.left=Math.random()*115+'%';fl.style.animationDuration=(i===1?1:4+Math.random()*4)+'s';fl.style.animationDelay=-Math.random()*6+'s'
if(i===0)fl.style.cssText+=';border:2px solid white;background:#ffffff45;border-radius:50%;width:19px;height:19px'
if(i===3){fl.textContent='✦';fl.style.cssText+=';color:#ffed80;background:none;font-size:25px'}
if(i===4)fl.style.background=['#ffa4aa','#ffd851','#b998ff'][j%3]
weather.append(fl)
}
weatherTimer=setTimeout(()=>weather.replaceChildren(),7200)
}
setupHub()

inn.setAttribute('role','button');inn.setAttribute('tabindex','0');inn.setAttribute('aria-label','목욕탕에서 도장 찍기');inn.onclick=()=>start();inn.onkeydown=e=>{if(e.key==='Enter')start()}

initEditor();initStorage();loadPlaces();welcomeArt.innerHTML=landscape(0);
let osmPin=false,plan={country:'전체',city:'',mood:3},lastTrip='',photo='',sessionNo=0,priorView=0,stepNo=0,uploading=false,saveBusy=false
const moods=[
 ['동네 산책','골목을 걷고 가볍게 목욕',0,'목욕탕에 들렀다 나와서 동네 골목을 한 바퀴 걸어 봐. 마음에 드는 간판도 한 장 남겨 볼까?'],
 ['개운하게','사우나에서 기분 전환',1,'사우나를 골랐어. 휴식까지 여유롭게 마치고 근처 카페에서 오늘 들은 노래를 기록해 봐.'],
 ['하루 푹','찜질방에서 느긋한 시간',2,'오늘은 찜질방을 중심으로 일정을 비워 두자. 쉬는 시간에 먹은 간식을 여행 엽서에 남겨 봐.'],
 ['여행 기분','온천을 목적지로 떠나기',3,'온천을 중심으로 반나절을 보내는 코스야. 돌아오는 길에 만난 풍경 한 장으로 엽서를 만들어 봐.']
]
const placeRecords=()=>[...new Map([...catalog,...rows].map(v=>[group(v),v])).values()]
function make(tag,parent,label='',cls=''){let el=document.createElement(tag);el.className=cls;el.textContent=label;parent.append(el);return el}
function mapLink(el,v,label='구글 지도에서 위치·운영 정보 확인'){
 let a=make('a',el,label,'mapsLink');a.href='https://www.google.com/maps/search/?api=1&query='+encodeURIComponent(v.osm&&v.xy?(46-v.xy[1]/37).toFixed(5)+','+(122+v.xy[0]/30).toFixed(5):v.c+' '+v.a+' '+v.p);a.target='_blank';a.rel='noopener'
}
function tripPanel(title){
 sessionNo++;panel(title,historyList);historyList.replaceChildren();box.className='wide'
 return make('div',historyList,'','spread')
}
function drawTrip(){
 plan={country:view===1?region:'전체',mood:category?types.indexOf(category):3,city:view===1?findPlace.value.trim():''}
 prepare()
}
function prepare(){
 let wrap=tripPanel('어디 갈까?'),left=make('div',wrap,'','visual'),right=make('div',wrap,'','questions')
 make('small',right,'01   /   02      나만의 목욕 여행')
 make('h2',right,'오늘은 어떤 기분이야?')
 let moodsBox=make('div',right,'','moodGrid')
 moods.forEach(([title,sub],i)=>{
 let b=btn(moodsBox,'',()=>{plan.mood=i;update()})
 b.innerHTML=landscape(i);make('b',b,title);make('span',b,sub)
 })
 let area=make('div',right,'','pills')
 chips(area,countries,x=>x===plan.country,x=>{plan.country=x;update()})
 let input=make('input',right);input.placeholder='가고 싶은 도시나 시설 (선택)';input.value=plan.city;input.oninput=()=>{plan.city=input.value.trim();update()}
 let note=make('p',right),go=btn(right,'여행표 뽑기',()=>{let list=candidates();if(list.length)issue(list)},'primary')
 function update(){
 Array.from(moodsBox.children).forEach((b,i)=>b.setAttribute('aria-pressed',i===plan.mood))
 Array.from(area.children).forEach(b=>{b.classList.toggle('on',plan.country===b.textContent);b.setAttribute('aria-pressed',plan.country===b.textContent)})
 let i=plan.mood;left.innerHTML=landscape(i);make('small',left,'BATH EXPRESS   /   '+types[i]);make('h2',left,moods[i][0]);make('p',left,moods[i][3])
 let list=candidates();note.textContent=list.length?list.length.toLocaleString('ko-KR')+'곳 중 처음 가는 곳을 우선해요.':'일치하는 곳이 없어요. 지역을 비우거나 다른 기분을 골라 봐요.';go.disabled=!list.length
 }
 update()
}
function matchPlace(r,q){return norm(r.a+r.p+r.t+(r.alias||'')).includes(norm(q))}
function candidates(){return catalog.filter(r=>(plan.country==='전체'||r.c===plan.country)&&types.indexOf(r.t)===plan.mood&&matchPlace(r,plan.city)&&(!(view===1&&savedOnly)||wishes.has(group(r))))}
function issue(list){
 let fresh=list.filter(r=>!rows.some(v=>group(r)===group(v))),pool=fresh.length?fresh:list
 let left=pool.filter(r=>group(r)!==lastTrip);if(left.length)pool=left
 let r=pool[Math.floor(Math.random()*pool.length)];lastTrip=group(r)
 let wrap=tripPanel('여행표 발권 중'),id=sessionNo
 wrap.className='printing';wrap.innerHTML='<div class="rail"> <span>♨︎</span></div><h2>목욕 급행이 출발해요</h2>'
 setTimeout(()=>{if(box.open&&id===sessionNo)ticket(r,list)},motion()==='instant'?0:850)
}
function ticket(r,list=null){
 let wrap=tripPanel(list?'나의 목욕 여행표':'여행지 미리보기'),left=make('div',wrap,'','visual coupon'),right=make('div',wrap,'','questions')
 let i=types.indexOf(r.t)
 left.innerHTML=landscape(i,hashPlace(r));make('small',left,'BATH EXPRESS     •     '+(r.c==='한국'?'KR':'JP')+'   '+String(hashPlace(r)%10000).padStart(4,'0'))
 make('h2',left,r.p);make('p',left,r.c+'   /   '+r.a+'   /   '+r.t);make('div',left,'','barcode')
 make('small',right,list?'02   /   02     오늘의 행선지':'TRAVEL NOTE')
 make('h2',right,['골목 끝 작은 목욕 여행','오늘은 사우나로','느긋한 찜질방 나들이','온천으로 떠나는 날'][i])
 make('p',right,moods[i][3]);if(r.osm){let y=46-r.xy[1]/37,x=122+r.xy[0]/30;let label=(r.alias||'').match(/[A-Za-z][ A-Za-z.’'-]{3,}/)?.[0];make('p',right,(label?label.trim()+' · ':'')+y.toFixed(3)+'° N   '+x.toFixed(3)+'° E','hint');make('p',right,'지도에 등록된 위치예요. 권역과 시설 종류는 추정값이니 방문 전에 확인해 주세요.','hint')}
 let visits=rows.filter(v=>group(v)===group(r))
 make('p',right,visits.length?'지금까지 '+visits.length+'번 다녀온 곳이에요.':'여권에 아직 없는 새 행선지예요.','hint')
 let h=btn(right,'',()=>{let k=group(r);wishes.has(k)?wishes.delete(k):wishes.add(k);localStorage.setItem(favKey,JSON.stringify([...wishes]));paint();destinations()},'primary')
 function paint(){h.textContent=wishes.has(group(r))?'♥  찜한 여행지에서 빼기':'♡  다음 여행으로 찜하기'}paint()
 mapLink(right,r)
 let actions=make('div',right,'','pills')
 if(list){btn(actions,'조건 바꾸기',prepare);if(list.length>1)btn(actions,'다시 뽑기',()=>issue(list))}
 btn(actions,'다녀왔어요',()=>edit(r))
 if(visits.length)btn(actions,'기록 보기',()=>show(visits[0]))
}
function options(){return catalog.filter(r=>(!category||r.t===category)&&(region==='전체'||region===r.c)&&(!savedOnly||wishes.has(group(r)))&&matchPlace(r,findPlace.value))}
function destinations(){
 chips(regions,[...countries,'찜한 곳 '+wishes.size],v=>countries.includes(v)?v===region:savedOnly,v=>{if(countries.includes(v))region=v;else savedOnly=!savedOnly;destinations()})
 deck.replaceChildren()
 let all=options(),limit=12
 function more(){
 deck.replaceChildren()
 for(let r of all.slice(0,limit)){
 let item=make('div',deck,'','dest')
 let b=btn(item,'',()=>ticket(r));b.innerHTML=landscape(types.indexOf(r.t),hashPlace(r))
 make('span',b,r.a+' · '+r.t+(rows.some(x=>group(x)===group(r))?' · 방문 완료':''));make('b',b,r.p);heart(item,r)
 }
 if(all.length>limit)btn(deck,'다음 여행지 더 보기 ('+(all.length-limit)+')',()=>{limit+=12;more()},'more')
 if(!all.length){make('p',deck,'조건에 맞는 여행지가 없어요.');btn(deck,'조건 초기화',()=>{region='전체';savedOnly=false;category=findPlace.value='';render()});btn(deck,'직접 등록',()=>{start();query.value=findPlace.value;lookup()})}
 }
 more()
}
function lookup(){
 hits.replaceChildren()
 let list=placeRecords().filter(v=>v.c===country.value&&matchPlace(v,query.value)),n=0
 function add(){
 for(let v of list.slice(n,n+25)){
 let b=btn(hits,'',()=>edit(v));b.innerHTML=landscape(types.indexOf(v.t));make('b',b,v.p);make('span',b,v.a+' · '+v.t)
 }
 n+=25;if(n<list.length){let b=btn(hits,'더 보기 ('+(list.length-n)+')',()=>{b.remove();add()})}
 }
 add();hits.scrollTop=0
 if(!list.length)hits.textContent='목록에 없어요. 직접 입력해서 기록할 수 있어요.'
 maps.href='https://www.google.com/maps/search/?api=1&query='+encodeURIComponent(country.value+' '+(query.value.trim()||'목욕탕'))
}
function start(){
 picking=false;plot();pending=null;country.value=filter==='일본'||(view===1&&region==='일본')?'일본':'한국';query.value='';panel('어디 다녀왔어?',searcher);lookup()
}
function edit(v={},i=-1){
 sessionNo++;uploading=false;photo=i<0?'':v.photo||'';photoInput.value='';osmPin=!!v.osm;pending=v.xy||null;index=i;priorView=view
 panel(i<0?'목욕 여행 기록':'기록 수정',entry);box.className='wide'
 nation.value=v.c||country.value;place.value=v.p||query.value;city.value=v.a||''
 selectedTags=i>=0&&Array.isArray(v.tags)?[...v.tags]:[];kind.value=v.t||category||types[0]
 day.max=new Date(Date.now()-new Date().getTimezoneOffset()*60000).toISOString().slice(0,10);day.value=i<0?day.max:v.d;memo.value=i<0?'':v.m
 document.getElementById('remove').hidden=i<0;loc.textContent=pending?'지도 핀 변경':'지도에서 위치 지정 (선택)'
 setTags();step(v.a?1:0)
}
function draft(){return {osm:osmPin,tags:selectedTags,photo,xy:pending,p:place.value.trim(),a:city.value.trim(),c:nation.value,t:kind.value,d:day.value,m:memo.value.trim()}}
function preview(){
 let r=draft();proof.innerHTML=picture(r);make('small',proof,'MY BATH JOURNAL   /   '+(r.c==='한국'?'KR':'JP'))
 make('h2',proof,r.p||'오늘의 목욕');make('p',proof,[r.a,r.t,r.d].filter(Boolean).join(' · '))
 if(r.tags.length)make('p',proof,r.tags.map(t=>'#'+t).join('  '),'hint')
 if(r.m)make('p',proof,r.m,'quote')
 photoLabel.textContent=uploading?'사진 준비 중…':photo?'사진 바꾸기':'＋ 여행 사진 추가';dropPhoto.hidden=!photo
 nextStep.disabled=save.disabled=uploading||saveBusy
}
function step(n){
 stepNo=n;[detailsPane,datePane,notePane].forEach((pane,i)=>pane.hidden=i!==n)
 stageText.textContent=['장소 확인','언제 다녀왔어?','어떤 기억을 남길까?'][n];stageNum.textContent=(n+1)+'  /  3'
 save.hidden=n!==2;nextStep.hidden=n===2;prevStep.textContent=n===0?'장소 찾기':n===1?'장소 수정':'이전';save.textContent=index<0?'도장 찍기':'수정 저장'
 preview();box.scrollTop=0
}
function advance(){
 if(!place.value.trim()||!city.value.trim()){step(0);(!place.value.trim()?place:city).focus();return}
 if(stepNo===1&&!day.reportValidity())return
 step(Math.min(2,stepNo+1))
}
function show(v){
 let wrap=tripPanel('나의 여행 엽서'),left=make('div',wrap,'','visual memory'),right=make('div',wrap,'','questions')
 left.innerHTML=picture(v)+inkSeal(v);make('small',left,v.c+'   /   '+v.a+'   /   '+v.t)
 make('h2',left,v.p);make('p',left,v.d);if(v.tags?.length)make('p',left,v.tags.map(t=>'#'+t).join('  '),'hint');if(v.m)make('p',left,v.m,'quote')
 let visits=rows.filter(r=>group(r)===group(v)).sort((a,b)=>b.d.localeCompare(a.d))
 make('small',right,'VISIT LOG');make('h2',right,'이곳에 '+visits.length+'번 왔어요')
 let lines=make('div',right,'','pills')
 visits.forEach((r,i)=>btn(lines,r.d+' · '+(visits.length-i)+'회',()=>show(r),v===r?'on':''))
 btn(right,'엽서 이미지 만들기',async()=>{try{let image=await shareCard(v);if(!box.open||!wrap.isConnected)return;let preview=tripPanel('엽서 저장');let img=make('img',preview,'','exportPreview');img.src=image;img.alt='완성된 목욕 여행 엽서';let actions=make('div',preview,'','questions');make('small',actions,'1080 × 1350   /   PNG');make('h2',actions,'오늘의 목욕을 한 장에');make('p',actions,'사진과 후기에서 공개하고 싶지 않은 내용이 있는지 확인해 주세요.');let a=make('a',actions,'PNG 다운로드','primary downloadCard');a.href=image;a.download='목욕여권-'+v.d+'.png';btn(actions,'엽서로 돌아가기',()=>show(v))}catch{alert('이미지를 만들 수 없어요. 사진을 확인해 주세요.')}},'primary')
 make('p',right,'사진과 후기가 포함된 4:5 이미지로 저장해요.','hint')
 let tools=make('div',right,'','pills')
 btn(tools,'＋ 재방문',()=>edit(v));btn(tools,'기록 수정',()=>edit(v,rows.indexOf(v)));mapLink(right,v)
}
function initEditor(){
 entry.oninput=preview;entry.onsubmit=e=>{e.preventDefault();if(stepNo<2)advance();else saveVisit()}
 photoInput.onchange=async()=>{
 let f=photoInput.files[0];if(!f)return
 let id=++sessionNo;uploading=true;preview()
 try{let next=await photoData(f);if(id===sessionNo)photo=next}catch{alert('사진을 읽지 못했어요. JPG나 PNG 사진을 선택해 주세요.')}
 finally{if(id===sessionNo){uploading=false;preview()}}
 }
 dropPhoto.onclick=()=>{photo='';photoInput.value='';preview()}
 document.getElementById('remove').onclick=()=>confirm('이 방문 기록을 삭제할까요?')&&commit(rows.filter((_,i)=>i!==index))
}
function finishPick(){picking=false;plot();navigate(priorView,false);box.showModal();loc.textContent=pending?'지도 핀 변경':'지도에서 위치 지정 (선택)'}
async function saveVisit(){
 if(saveBusy||uploading)return
 let v=draft(),next=rows.slice(),newRow=index<0
 if(!v.p||!v.a){step(0);return}
 if(!v.d||!day.checkValidity()){step(1);return}
 if(newRow)next.unshift(v);else next[index]=v
 let fresh=!rows.some(r=>group(r)===group(v)),before=achieved()
 if(!await commit(next))return
 if(!newRow){show(v);return}
 news.textContent=fresh?'새로운 목욕탕이 문을 열었어요!':'다시 만난 목욕탕이에요'
 navigate(0,false);window.scrollTo(0,0);celebrate(v)
 let won=achieved().findLastIndex((a,i)=>a&&!before[i])
 setTimeout(()=>{scatter(innerWidth/2,innerHeight*.46);if(won>=0)setTimeout(()=>{if(!box.open&&scrollY<120)playScene(won)},1350)},680)
 if(fresh&&!scene.classList.contains('tiny'))setTimeout(()=>{if(!box.open&&scrollY<100)speak('나의 마을에 작은 집이 생겼어요')},4850);if(fresh&&homes.firstChild)homes.firstChild.style.animationDelay='1.8s'
}
function celebrate(v){
 resetMap();stamped.textContent=v.p;seal.innerHTML=inkSeal(v);press.hidden=false;clearTimeout(timer);timer=setTimeout(()=>press.hidden=true,2090)
}


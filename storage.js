let archiveDB,archiveReady=false
async function loadBook(){
 try{
 archiveDB=await new Promise((resolve,reject)=>{
 let open=indexedDB.open('bath-passport-album',1)
 open.onupgradeneeded=()=>open.result.createObjectStore('journal')
 open.onsuccess=()=>resolve(open.result);open.onerror=()=>reject(open.error)
 })
 let last=await new Promise((resolve,reject)=>{let req=archiveDB.transaction('journal').objectStore('journal').get('visits');req.onsuccess=()=>resolve(req.result);req.onerror=()=>reject(req.error)})
 if(last)rows=last
 archiveReady=true
 }catch{alert('브라우저의 사진 저장소를 열 수 없어요. 저장을 위해 이 사이트의 저장 공간을 허용해 주세요.')}
 render()
}
async function commit(next){
 if(!archiveReady||saveBusy)return false
 saveBusy=true;save.disabled=true
 try{
 await new Promise((resolve,reject)=>{
 let t=archiveDB.transaction('journal','readwrite');t.oncomplete=resolve;t.onabort=reject;t.objectStore('journal').put(next,'visits')
 })
 }catch{alert('저장하지 못했어요. 브라우저 저장 공간을 확인해 주세요.');return false}
 finally{saveBusy=false;save.disabled=false}
 category=tag=searchTerm=passSearch.value='';page=0;rows=next;filter='전체';box.close();render();return true
}
function backup(){
 if(archiveReady)saveFile(new Blob([JSON.stringify({rows,wishes:[...wishes]})],{type:'application/json'}),'목욕여권-백업.json')
}
function initStorage(){
 file.onchange=async()=>{
 try{
 let obj=JSON.parse(await file.files[0].text()),data=Array.isArray(obj)?obj:obj.rows
 if(!Array.isArray(data)||!data.every(r=>countries.slice(1).includes(r.c)&&types.includes(r.t)&&[r.p,r.a,r.m,r.d].every(x=>typeof x==='string')&&/^\d{4}-\d\d-\d\d$/.test(r.d)&&(!r.tags||Array.isArray(r.tags)&&r.tags.every(t=>typeof t==='string'))&&(!r.photo||typeof r.photo==='string'&&r.photo.startsWith('data:image/jpeg;base64,'))))throw Error()
 if(confirm('현재 기록을 백업 파일의 '+data.length+'건으로 교체할까요?')&&await commit(data)&&Array.isArray(obj.wishes)){wishes.clear();obj.wishes.filter(w=>typeof w==='string').forEach(w=>wishes.add(w));localStorage.setItem(favKey,JSON.stringify([...wishes]));render()}
 }catch{alert('백업 파일을 확인해 주세요.')}file.value=''
 }
 loadBook()
}
async function loadPlaces(){
 try{
 let response=await fetch('places.json'),data=await response.json()
 let list=data.map(([c,p,a,i,x,y,alias])=>({c:countries[c+1],p,a,t:types[i],xy:[(x-122)*30,(46-y)*37],alias,osm:true}))
 let unique=new Map(catalog.map(v=>[group(v),v]))
 for(let v of list){let key=group(v);if(unique.has(key))v.a+=' · '+String(Math.round(v.xy[0]*100))+'-'+String(Math.round(v.xy[1]*100));unique.set(group(v),v)}
 catalog.splice(0,catalog.length,...unique.values())
 sourceLabel.textContent='한국·일본 '+catalog.length.toLocaleString('ko-KR')+'개 항목 · 권역과 종류는 추정값이에요. 방문 전 영업 정보를 확인하세요.'
 if(view===1)destinations();if(box.open&&!searcher.hidden)lookup()
 }catch{sourceLabel.textContent='지도 목록을 불러오지 못해 기본 시설 22곳만 표시해요.'}
}

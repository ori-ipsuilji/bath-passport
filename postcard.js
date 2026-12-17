/* Original postcard illustrations and ink seals. All uploads stay on device. */

const scenes=['sento.jpg','sauna.jpg','jjim.jpg','onsen.jpg']
function landscape(i){return '<img alt="" class="panorama" src="'+scenes[i]+'">'}
function hashPlace(v){return Array.from(group(v)).reduce((x,c)=>(Math.imul(x,31)+c.codePointAt(0))>>>0,0)}
function esc(s){return String(s).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;')}
function inkSeal(v){
 let h=hashPlace(v),i=types.indexOf(v.t),a=['#bc4736','#245a83','#a34b25','#23675e'][i],o=h%3,p=v.p.split(' ')[0].slice(0,9),cityName=v.a.split(' ')[0].slice(0,9)
 let frame=o===0?'<circle cx="80" cy="80" r="74"/><circle cx="80" cy="80" r="68" stroke-width="1.6"/>':o===1?'<rect x="9" y="10" width="142" height="140" rx="29"/><rect x="15" y="16" width="130" height="128" rx="24" stroke-width="1.5"/>':'<path d="M80 4 146 33V125L80 156 14 125V33Z"/><path stroke-width="1.5" d="M80 11 140 38V121L80 149 20 121V38Z"/>'
 let pic=['M41 79H119L109 99H51ZM51 99V104M109 99v5M56 68h48','M43 63H117L108 102H52ZM48 75h64M50 92h60M71 62l31-17','M37 101Q37 53 80 53T123 101ZM60 101Q60 76 80 76T100 101ZM50 70H110','M34 82L61 57 75 72 96 51 127 82M43 88Q80 75 116 88T43 88M51 100H108'][i]
 return '<svg class="sealArt" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 160 160" style="color:'+a+';rotate:'+(h%19-9)+'deg" aria-hidden="true"><g fill="none" stroke="'+a+'" stroke-width="4.5" stroke-linejoin="round" stroke-linecap="round">'+frame+'<path d="'+pic+'"/>'+(i===0?'<path d="M62 60q-8-7 0-14m17 14q-8-7 0-14m17 14q-8-7 0-14"/>':'')+'</g><g font-family="sans-serif" font-weight="900" fill="'+a+'" text-anchor="middle"><text x="80" y="37" font-size="'+Math.min(16,83/cityName.length)+'">'+esc(cityName)+'</text><text x="80" y="120" font-size="'+Math.min(15,100/p.length)+'">'+esc(p)+'</text><text x="80" y="134" font-size="10">'+esc(v.d.replaceAll('-','.'))+'</text></g></svg>'
}
function picture(v){
 let id=typeof v.photo==='string'?v.photo:''
 return /^data:image\/jpeg;base64,[A-Za-z0-9+/=]+$/.test(id)?'<img class="panorama" alt="여행 사진" src="'+id+'">':landscape(types.indexOf(v.t),hashPlace(v))
}
async function photoData(file){
 const image=await createImageBitmap(file),c=document.createElement('canvas'),s=Math.min(1,1080/image.width,1080/image.height)
 c.width=Math.round(image.width*s);c.height=Math.round(image.height*s)
 c.getContext('2d').drawImage(image,0,0,c.width,c.height);image.close()
 return c.toDataURL('image/jpeg',.8)
}
function saveFile(blob,name){
 let link=document.createElement('a');link.href=URL.createObjectURL(blob);link.download=name;link.click();setTimeout(()=>URL.revokeObjectURL(link.href),30000)
}
async function shareCard(v){
 let c=document.createElement('canvas');c.width=1080;c.height=1350
 let ctx=c.getContext('2d')
 ctx.fillStyle='#fff7e6';ctx.fillRect(0,0,1080,1350)
 async function paint(src,x,y,w,h){
 let img=new Image();img.src=src.startsWith('<')?'data:image/svg+xml;charset=utf-8,'+encodeURIComponent(src.replace('<svg ','<svg width="'+w+'" height="'+h+'" ')):src
 await img.decode()
 let scale=Math.max(w/img.width,h/img.height)
 ctx.save();ctx.beginPath();ctx.rect(x,y,w,h);ctx.clip();ctx.drawImage(img,x+(w-img.width*scale)/2,y+(h-img.height*scale)/2,img.width*scale,img.height*scale);ctx.restore()
 }
 await document.fonts.ready
 await paint(v.photo||scenes[types.indexOf(v.t)],54,152,972,551)
 ctx.fillStyle='#173449';ctx.font='54px Title';ctx.fillText('목욕여권',54,101);ctx.font='bold 30px sans-serif';ctx.fillText('B A T H   P A S S P O R T',612,95)
 ctx.font='bold 31px sans-serif';ctx.fillText(v.c+'   /   '+v.a+'   /   '+v.t,58,790,960)
 ctx.font='74px Title';ctx.fillText(v.p,54,895,960)
 ctx.fillStyle='#bf4832';ctx.font='bold 38px monospace';ctx.fillText(v.d,58,993)
 ctx.fillStyle='#344f58';ctx.font='bold 31px sans-serif'
 let lines=[''];for(let ch of v.m||''){let line=lines.length-1;if(ch==='\n'||ctx.measureText(lines[line]+ch).width>618)lines.push(ch==='\n'?'':ch);else lines[line]+=ch}
 lines.slice(0,4).forEach((s,i)=>ctx.fillText(s+(i===3&&lines.length>4?'…':''),58,1060+i*47,627))
 ctx.fillText((v.tags||[]).slice(0,3).map(t=>'#'+t).join('  '),58,1286,620)
 await paint(inkSeal(v),696,966,324,324)
 return c.toDataURL('image/png')
}

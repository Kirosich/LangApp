/* Private offline score packs: original user-provided page pictures only.
   No score bytes leave this browser, are added to telemetry, or enter progress JSON. */
(function(){
 'use strict';
 const MAX=130*1024*1024,SCHEMA='guitarism-private-score-pack-v1';
 let generation=0,urls=[],cached=null,cachedScope=null,query='',zoom=false,pending=null;
 const el=(tag,text,cls)=>{const node=document.createElement(tag);if(text!==undefined)node.textContent=text;if(cls)node.className=cls;return node;};
 const makeLink=(text,href,cls)=>{const node=el('a',text,cls);node.href=href;return node;};
 const makeButton=(text,fn,cls='btn ghost mini')=>{const node=el('button',text,cls);node.type='button';node.addEventListener('click',fn);return node;};
 function dispose(){generation++;for(const url of urls)URL.revokeObjectURL(url);urls=[];}
 function db(scope){return new Promise((resolve,reject)=>{const r=indexedDB.open('guitarism-scorebook-v1:'+scope,1);r.onupgradeneeded=()=>r.result.createObjectStore('packs');r.onsuccess=()=>resolve(r.result);r.onerror=()=>reject(r.error);});}
 async function read(scope){const d=await db(scope);return new Promise((resolve,reject)=>{const tx=d.transaction('packs','readonly'),r=tx.objectStore('packs').get('main');tx.oncomplete=()=>{d.close();resolve(r.result||null);};tx.onabort=tx.onerror=()=>{d.close();reject(tx.error);};});}
 async function write(scope,pack){const d=await db(scope);return new Promise((resolve,reject)=>{const tx=d.transaction('packs','readwrite'),s=tx.objectStore('packs');if(pack)s.put(pack,'main');else s.delete('main');tx.oncomplete=()=>{d.close();resolve();};tx.onabort=tx.onerror=()=>{d.close();reject(tx.error);};});}
 function fail(){throw Error('Не подходит формат сборника нот.');}
 async function parse(file){
  if(!file||file.size<22||file.size>MAX)throw Error('Выбери ZIP-сборник размером до 130 МБ.');
  const buf=await file.arrayBuffer(),v=new DataView(buf),bytes=new Uint8Array(buf),u16=p=>v.getUint16(p,true),u32=p=>v.getUint32(p,true),decoder=new TextDecoder('utf-8',{fatal:true});
  // Uncompressed ZIP only: no extraction, scripts, paths, or unbounded decompression.
  let end=buf.byteLength-22;
  while(end>=Math.max(0,buf.byteLength-65557)&&(u32(end)!==0x06054b50||end+22+u16(end+20)!==buf.byteLength))end--;
  if(end<Math.max(0,buf.byteLength-65557))fail();
  const entries=u16(end+10),centralSize=u32(end+12),central=u32(end+16);
  if(u16(end+4)||u16(end+6)||u16(end+8)!==entries||entries<2||entries>1001||central+centralSize!==end)fail();
  let pos=central;const index=Object.create(null),intervals=[];
  for(let i=0;i<entries;i++){
   if(pos+46>end||u32(pos)!==0x02014b50)fail();
   const flag=u16(pos+8),method=u16(pos+10),packed=u32(pos+20),size=u32(pos+24),nl=u16(pos+28),xl=u16(pos+30),cl=u16(pos+32),off=u32(pos+42);
   if(flag&1||method!==0||packed!==size||size<=0||pos+46+nl+xl+cl>end||off+30>central||u32(off)!==0x04034b50)fail();
   const name=decoder.decode(bytes.subarray(pos+46,pos+46+nl));
   if(!/^(manifest\.json|page-[0-9]{3,4}\.webp)$/.test(name)||index[name])fail();
   const lnl=u16(off+26),lxl=u16(off+28),start=off+30+lnl+lxl;
   if(u16(off+8)!==0||decoder.decode(bytes.subarray(off+30,off+30+lnl))!==name||start+size>central)fail();
   if(name!=='manifest.json'&&(size>3000000||size<12||String.fromCharCode(...bytes.subarray(start,start+4))!=='RIFF'||String.fromCharCode(...bytes.subarray(start+8,start+12))!=='WEBP'))fail();
   index[name]={start,end:start+size};intervals.push([off,start+size]);pos+=46+nl+xl+cl;
  }
  if(pos!==end||!index['manifest.json'])fail();
  intervals.sort((a,b)=>a[0]-b[0]);if(intervals.some((v,i)=>i&&v[0]<intervals[i-1][1]))fail();
  const m=index['manifest.json'];if(m.end-m.start>256000)fail();
  const data=JSON.parse(decoder.decode(bytes.subarray(m.start,m.end)));
  if(!data||data.schema!==SCHEMA||typeof data.title!=='string'||!data.title.trim()||data.title.length>180||!Array.isArray(data.pieces)||data.pieces.length<1||data.pieces.length>300)fail();
  const seenIds=new Set(),seenPages=new Set(),pieces=data.pieces.map(piece=>{
   if(!piece||typeof piece.id!=='string'||!/^piece-[0-9]{3,4}$/.test(piece.id)||seenIds.has(piece.id)||typeof piece.title!=='string'||!piece.title.trim()||piece.title.length>180||!Array.isArray(piece.pages)||!piece.pages.length||piece.pages.length>40)fail();
   seenIds.add(piece.id);
   for(const name of piece.pages){if(typeof name!=='string'||!/^page-[0-9]{3,4}\.webp$/.test(name)||!index[name]||seenPages.has(name))fail();seenPages.add(name);}
   return {id:piece.id,title:piece.title,pages:piece.pages.slice(),start:Number.isInteger(piece.start)?piece.start:null,end:Number.isInteger(piece.end)?piece.end:null};
  });
  if(seenPages.size!==entries-1)fail();
  return {title:data.title,pieces,index,blob:file};
 }
 function mount(root,opts){
  dispose();const current=generation,alive=()=>current===generation&&root.isConnected&&opts.guard();
  if(cachedScope!==opts.scope){cached=null;cachedScope=opts.scope;query='';zoom=false;}
  root.replaceChildren(el('p','Открываю локальный сборник…','muted'));
  const status=(p,min)=>{if(alive())p.textContent=min;};
  const renderIndex=(pack)=>{
   if(!alive())return;root.replaceChildren(makeLink('← Песни','#songs','crumb'),el('h1','Ноты и табулатуры'));
   const intro=el('p','Личный сборник хранится только на этом устройстве. Исходный PDF остаётся у тебя.','muted');root.append(intro);
   const box=el('div',undefined,'card');box.append(el('h3',pack?pack.title:'Импортировать сборник'));
   if(pack)box.append(el('p',pack.pieces.length+' произведений · '+Math.round(pack.blob.size/1024/1024)+' МБ','muted'));
   const input=el('input');input.type='file';input.accept='.zip,application/zip';input.setAttribute('aria-label','Файл сборника нот');
   const feedback=el('p','','muted');feedback.setAttribute('role','status');box.append(input,feedback);
   input.addEventListener('change',async()=>{
    const f=input.files[0];if(!f||!alive())return;
    if(pack&&!confirm('Заменить локальный сборник нот на этом устройстве?')){input.value='';return;}
    input.disabled=true;status(feedback,'Проверяю и сохраняю сборник…');
    const task=(async()=>{const next=await parse(f);if(!opts.guard())throw Error('Аккаунт изменился.');await write(opts.scope,next);if(!opts.guard())throw Error('Аккаунт изменился.');if(cachedScope===opts.scope)cached=next;return next;})();
    pending={scope:opts.scope,task};
    try{const next=await task;if(!alive())return;renderIndex(next);root.querySelector('[role=status]').textContent='Сборник сохранён на этом устройстве.';}
    catch(e){if(alive()){input.disabled=false;input.value='';status(feedback,e instanceof SyntaxError?'Не читается указатель сборника.':e.name==='QuotaExceededError'?'Недостаточно места на устройстве.':e.message||'Не удалось сохранить сборник.');}}
    finally{if(pending?.task===task)pending=null;}
   });
   if(pack)box.append(makeButton('Удалить сборник с устройства',async()=>{if(!alive()||!confirm('Удалить локальную копию сборника? Исходный файл не изменится.'))return;try{await write(opts.scope,null);if(!alive())return;cached=null;renderIndex(null);}catch(e){status(feedback,'Не удалось удалить локальную копию.');}}));
   root.append(box);
   if(!pack)return;
   const search=el('input',undefined,'songbook-search');search.type='search';search.placeholder='Найти произведение…';search.setAttribute('aria-label','Поиск нот');search.value=query;
   const list=el('div',undefined,'songbook-list');
   function update(){list.replaceChildren();const val=query.trim().toLocaleLowerCase();for(const p of pack.pieces.filter(x=>!val||x.title.toLocaleLowerCase().includes(val))){const a=makeLink('','#scorepiece-'+p.id,'exitem');const body=el('div');body.append(el('h4',p.title),el('p',p.pages.length+' стр.'));a.append(body,el('span','›'));list.append(a);}if(!list.children.length)list.append(el('p','Ничего не найдено.','muted'));}
   search.addEventListener('input',()=>{query=search.value;update();});root.append(search,list);update();
  };
  const renderPiece=(pack)=>{
   if(!alive())return;root.replaceChildren(makeLink('← Ноты и табулатуры','#scorebook','crumb'));
   const piece=pack?.pieces.find(x=>x.id===opts.piece);
   if(!piece){root.append(el('p','Произведение недоступно на этом устройстве. Импортируй сборник.','muted'));return;}
   root.append(el('h1',piece.title),el('p',piece.pages.length+' стр. · оригинальный материал пользователя','muted'));
   const wrap=el('div',undefined,'score-pages'+(zoom?' zoom':''));root.append(makeButton(zoom?'Обычный размер':'Увеличить',()=>{zoom=!zoom;wrap.classList.toggle('zoom',zoom);btn.textContent=zoom?'Обычный размер':'Увеличить';}));
   const btn=root.querySelector('button');
   for(let i=0;i<piece.pages.length;i++){const range=pack.index[piece.pages[i]],img=el('img');img.alt='Страница '+(i+1)+' из '+piece.pages.length;img.loading=i?'lazy':'eager';img.decoding='async';const url=URL.createObjectURL(pack.blob.slice(range.start,range.end,'image/webp'));urls.push(url);img.src=url;wrap.append(img);}
   root.append(wrap);
  };
  async function init(){try{if(pending?.scope===opts.scope)await pending.task.catch(()=>{});const pack=cached||await read(opts.scope);if(!alive())return;cached=pack;opts.piece?renderPiece(pack):renderIndex(pack);}catch(e){if(alive()){root.replaceChildren(makeLink('← Песни','#songs','crumb'),el('p','Локальное хранилище недоступно. Попробуй в обычном режиме браузера.','muted'));}}}
  init();
 }
 window.GuitarScorebook={mount,dispose};
})();

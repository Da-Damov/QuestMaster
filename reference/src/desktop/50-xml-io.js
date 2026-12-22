/* ══════════ XML ══════════ */
function attrStr(n){const d=TAGS[n.tag];if(!d||d.plug)return"";const a=n.attrs,out=[];const isAuto=a.auto!==undefined;
for(const f of d.attrs){let v=a[f.k];if(v===undefined||v==="")continue;
if(n.tag==="option"){if(isAuto&&(f.k==="to"||f.k==="text"))continue;if(!isAuto&&(f.k==="auto"||f.k==="check"||f.k==="start"))continue}
if(n.tag==="complete"&&a.count!==undefined&&a.count!==""&&(f.k==="quest"||f.k==="step"))continue;
if(n.tag==="reward"){const m=a.mode||"exp";if(m==="exp"&&f.k!=="exp")continue;if(m==="item"&&!(f.k==="item"||f.k==="count"))continue;if(m==="recipe"&&!(f.k==="recipe"||f.k==="type"))continue;if(f.k==="mode")continue}
if(n.tag==="color"&&a.name&&(f.k==="r"||f.k==="g"||f.k==="b"||f.k==="a"))continue;
out.push(`${f.k}="${escA(v)}"`)}
return out.length?" "+out.join(" "):""}
function nodeXML(n,dep,diag){const d=TAGS[n.tag];if(!d){if(n.plugin)return pluginExpandNode(n,dep,diag);return""}if(d.plug)return pluginExpandNode(n,dep,diag);const pad="  ".repeat(dep),at=attrStr(n);
const sep=dep===1&&n.tag==="step"?"\n\n":"\n";
const kids=(n.children||[]).map(c=>nodeXML(c,dep+1,diag)).filter(Boolean).join(sep);
const txt=n.text||"";const tf=["intro","desc","finish"].includes(n.tag);
if(d.text){
if(tf&&txt&&!kids)return`${pad}<${n.tag}${at}>${esc(txt)}</${n.tag}>`;
const inner=tf?(txt?esc(txt):"")+(kids?(txt?"\n":"")+kids:""):(kids?kids+"\n":"")+(txt?esc(txt):"");
if(!inner)return`${pad}<${n.tag}${at}></${n.tag}>`;
return`${pad}<${n.tag}${at}>\n${inner.split("\n").map(l=>l?"  ".repeat(dep+1)+l:l).join("\n")}\n${pad}</${n.tag}>`}
if(!n.children||!n.children.length)return`${pad}<${n.tag}${at}/>`;
return`${pad}<${n.tag}${at}>\n${kids}\n${pad}</${n.tag}>`}
function questXML(q,diag){const out=diag||_pluginExportDiag;if(!diag)out.length=0;let L=['<?xml version="1.0" encoding="UTF-8"?>',`<quest npc="${escA(q.npc)}" title="${escA(q.title)}">`];
if(q.gate&&(q.gate.quest||q.gate.step))L.push(`  <complete${q.gate.quest?` quest="${escA(q.gate.quest)}"`:""}${q.gate.step?` step="${escA(q.gate.step)}"`:""}/>`);
if(q.daily)L.push("  <daily/>");
L.push("");
L.push(q.steps.map(s=>nodeXML(s,1,out)).join("\n\n"));
L.push("</quest>");return L.join("\n")}
function hlXML(src){let out="",i=0;
while(i<src.length){
if(src.startsWith("<!--",i)){let j=src.indexOf("-->",i);j=j<0?src.length:j+3;out+=`<span class="xp">${esc(src.slice(i,j))}</span>`;i=j;continue}
if(src[i]==="<"){let j=src.indexOf(">",i);if(j<0)j=src.length-1;const seg=src.slice(i,j+1);
const m=seg.match(/^<(\/?)([\w#?]+)/);if(!m){out+=esc(seg);i=j+1;continue}
let s=`<span class="xp">&lt;${m[1]}</span><span class="xt">${esc(m[2])}</span>`,k=m[0].length;
while(k<seg.length){const rest=seg.slice(k);const am=rest.match(/^\s+([\w:-]+)="([^"]*)"/);
if(am){s+=` <span class="xa">${am[1]}</span><span class="xp">=</span><span class="xv">"${esc(am[2])}"</span>`;k+=am[0].length;continue}
if(rest.startsWith("/>")){s+='<span class="xp">/&gt;</span>';break}
if(rest.startsWith(">")){s+='<span class="xp">&gt;</span>';break}
if(rest.startsWith("?>")){s+='<span class="xp">?&gt;</span>';break}
k++}
out+=s;i=j+1;continue}
let j=src.indexOf("<",i);if(j<0)j=src.length;out+=`<span class="xct">${esc(src.slice(i,j))}</span>`;i=j}
return out}
function xmlOfTag(name){const d=TAGS[name];const L=[`<tag name="${name}" ru="${escA(d.ru)}" category="${d.cat}" family="${d.fam}" kind="${d.kind}"${d.hasinside?' hasinside="true"':""}${d.text?' text="true"':""}${d.condAttr?` condition="${d.condAttr}"`:""}>`,`  <description>${esc(d.desc)}</description>`];
for(const a of d.attrs){let s=`  <attribute key="${a.k}" ru="${escA(a.ru)}" type="${a.t}"`;if(a.req)s+=' required="true"';if(a.def)s+=` default="${escA(a.def)}"`;if(a.ph)s+=` placeholder="${escA(a.ph)}"`;if(a.list)s+=` list="${a.list}"`;if(a.opts)s+=` options="${escA(a.opts.join("|"))}"`;L.push(s+"/>")}
if(d.allow.length)L.push(`  <allowed>${d.allow.join(" ")}</allowed>`);
L.push("</tag>");return L.join("\n")}
/* ══════════ ZIP ══════════ */
const CRC_T=(()=>{const t=new Uint32Array(256);for(let n=0;n<256;n++){let c=n;for(let k=0;k<8;k++)c=c&1?0xEDB88320^(c>>>1):c>>>1;t[n]=c>>>0}return t})();
function crc32(b){let c=0xFFFFFFFF;for(let i=0;i<b.length;i++)c=CRC_T[(c^b[i])&255]^(c>>>8);return(c^0xFFFFFFFF)>>>0}
function zipStore(files){const enc=new TextEncoder(),chunks=[],central=[];let off=0;const d=new Date();
const dt=((d.getFullYear()-1980)<<9)|((d.getMonth()+1)<<5)|d.getDate(),tm=(d.getHours()<<11)|(d.getMinutes()<<5)|(d.getSeconds()>>1);
for(const f of files){const nb=enc.encode(f.path),db=enc.encode(f.data||""),crc=crc32(db);
const lh=new DataView(new ArrayBuffer(30));lh.setUint32(0,0x04034b50,true);lh.setUint16(4,20,true);lh.setUint16(6,0x0800,true);lh.setUint16(8,0,true);lh.setUint16(10,tm,true);lh.setUint16(12,dt,true);lh.setUint32(14,crc,true);lh.setUint32(18,db.length,true);lh.setUint32(22,db.length,true);lh.setUint16(26,nb.length,true);lh.setUint16(28,0,true);
chunks.push(new Uint8Array(lh.buffer),nb,db);
const ch=new DataView(new ArrayBuffer(46));ch.setUint32(0,0x02014b50,true);ch.setUint16(4,20,true);ch.setUint16(6,20,true);ch.setUint16(8,0x0800,true);ch.setUint16(10,0,true);ch.setUint16(12,tm,true);ch.setUint16(14,dt,true);ch.setUint32(16,crc,true);ch.setUint32(20,db.length,true);ch.setUint32(24,db.length,true);ch.setUint16(28,nb.length,true);ch.setUint32(42,off,true);
central.push(new Uint8Array(ch.buffer),nb);off+=30+nb.length+db.length}
const cSize=central.reduce((s,c)=>s+c.length,0);
const eo=new DataView(new ArrayBuffer(22));eo.setUint32(0,0x06054b50,true);eo.setUint16(8,files.length,true);eo.setUint16(10,files.length,true);eo.setUint32(12,cSize,true);eo.setUint32(16,off,true);
return new Blob([...chunks,...central,new Uint8Array(eo.buffer)],{type:"application/zip"})}
function download(name,blob){const a=document.createElement("a");a.href=URL.createObjectURL(blob);a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(a.href),4000)}
const safeName=s=>s.replace(/[\\/:*?"<>|]/g,"_").trim()||"project";
/* ══════════ ИМПОРТ ПРОЕКТА ══════════ */
function cleanWrappedXMLText(raw){
 if(/^\s*\n/.test(raw)&&/\n[ \t]*$/.test(raw)){
  let lines=raw.split("\n");
  if(lines.length&&!lines[0].trim())lines.shift();
  if(lines.length&&!lines[lines.length-1].trim())lines.pop();
  let min=Infinity;for(const l of lines)if(l.trim()){const n=(l.match(/^[ \t]*/)||[""])[0].length;if(n<min)min=n}
  if(!isFinite(min))min=0;
  return lines.map(l=>l.trim()?l.slice(min):"").join("\n");
 }
 return raw;
}
function cleanMixedXMLText(raw){
 if(!raw)return"";
 let lines=raw.split("\n");
 while(lines.length&&!lines[0].trim())lines.shift();
 while(lines.length&&!lines[lines.length-1].trim())lines.pop();
 let min=Infinity;for(const l of lines)if(l.trim()){const n=(l.match(/^[ \t]*/)||[""])[0].length;if(n<min)min=n}
 if(!isFinite(min))min=0;
 return lines.map(l=>l.trim()?l.slice(min):"").join("\n");
}
function parseQuestXML(text,file){
 let doc;try{doc=new DOMParser().parseFromString(text,"application/xml")}catch(e){return null}
 if(!doc||doc.querySelector("parsererror"))return null;
 const root=doc.documentElement;
 if(!root||root.localName!=="quest")return null;
 const parseEl=el=>{
  const tag=el.localName,attrs={};
  for(const a of el.attributes)attrs[a.name]=a.value;
  const children=[];for(const c of el.children)children.push(parseEl(c));
  const d=TAGS[tag];let txt="";
  if(d&&d.text){
   if(el.children.length){
    let dx="";for(const n of el.childNodes)if(n.nodeType===3)dx+=n.nodeValue;
    txt=cleanMixedXMLText(dx);
   }else txt=cleanWrappedXMLText(el.textContent??"");
  }
  return B(tag,attrs,children,txt);
 };
 const steps=[];let daily=false,gate=null;
 for(const c of root.children){
  const t=c.localName;
  if(t==="daily"){daily=true;continue}
  if(t==="complete"){const gq=c.getAttribute("quest")||"",gs=c.getAttribute("step")||"";if(gq||gs)gate={quest:gq,step:gs};continue}
  steps.push(parseEl(c));
 }
 const fileName=String(file||"").split(/[\\/]/).pop()||"quest.xml";
 const title=root.getAttribute("title")||fileName.replace(/\.xml$/i,"");
 const npc=root.getAttribute("npc")||"Wizard";
 return Q(fileName,title,npc,steps,{daily,gate});
}
function buildImportedProject(name,entries){
 const tree=[],folders=new Map();let quests=0,skipped=0;
 const list=[...entries].sort((a,b)=>a.segments.join("/").localeCompare(b.segments.join("/"),"ru"));
 for(const ent of list){
  const segs=ent.segments.slice(),fileName=segs.pop();
  if(!fileName||!/\.xml$/i.test(fileName))continue;
  let arr=tree,key="";
  for(const seg of segs){
   key+="/"+seg;
   let f=folders.get(key);
   if(!f){f=F(seg,[]);folders.set(key,f);arr.push(f)}
   arr=f.children;
  }
  const q=parseQuestXML(ent.text,fileName);
  if(!q){skipped++;continue}
  arr.push(q);quests++;
 }
 return{tree,quests,skipped};
}
function finishImportProject(name,entries,dir){
 if(!entries||!entries.length){toast("В выбранной папке нет XML-квестов");return}
 const res=buildImportedProject(name,entries);
 if(!res.quests){toast("Не удалось прочитать XML-квесты в папке");return}
 const p={id:uid(),name:name||"Импортированный проект",plugins:[],tree:res.tree,modified:Date.now()};
 if(dir){p.dir=dir;p.diskFiles=projectPaths(res.tree).quests.map(x=>x.path)}
 ensureProjectPlugins(p); ensureProjectGlobalPluginState(p);
 if(S.snippetMatchMode!=="off") applySnippetRecognitionToProject(p,{mode:S.snippetMatchMode,interactive:true});
 S.projects.push(p);S.pid=p.id;S.qid=allQuests(p.tree)[0]?.q.id||null;clearSel();undoStack=[];redoStack=[];view="editor";save(true);renderAll();
 const skipped=res.skipped?` · пропущено файлов: ${res.skipped}`:"";
 toast(`Импортировано: ${p.name} · ${res.quests} ${plural(res.quests,"квест","квеста","квестов")}${skipped}`);
}
function openImportInput(){
 let inp=$("#qfImportDir");
 if(!inp){
  inp=document.createElement("input");inp.type="file";inp.id="qfImportDir";inp.multiple=true;inp.hidden=true;
  inp.setAttribute("webkitdirectory","");inp.setAttribute("directory","");
  inp.addEventListener("change",async()=>{
   const files=[...inp.files];inp.value="";
   if(!files.length)return;
   let rootName="";const entries=[];
   for(const f of files){
    const rel=f.webkitRelativePath||f.name;
    const segs=rel.split("/").filter(Boolean);
    if(segs.length>1){
     if(!rootName)rootName=segs.shift();
     else if(segs[0]===rootName)segs.shift();
    }
    const fn=segs[segs.length-1]||"";
    if(!/\.xml$/i.test(fn))continue;
    try{entries.push({segments:segs,text:await f.text()})}catch(e){}
   }
   if(!rootName)rootName=((files[0].webkitRelativePath||"").split("/")[0])||"Импортированный проект";
   finishImportProject(rootName,entries);
  });
  document.body.appendChild(inp);
 }
 inp.click();
}
async function importProjectFromFolder(){
 if(window.QF&&typeof window.QF.pickImportFolder==="function"){
  try{const r=await window.QF.pickImportFolder();if(r===null)return;if(r&&r.entries){finishImportProject(r.name,r.entries,r.dir);return}}catch(e){}
 }
 const T=window.__TAURI__;
 if(T?.dialog?.open&&T?.fs?.readDir&&T?.fs?.readTextFile){
  try{
   const selected=await T.dialog.open({directory:true,multiple:false,recursive:true,title:"Импорт проекта: выбери папку с квестами"});
   if(selected===null||selected===undefined||selected==="")return;
   const root=typeof selected==="string"?selected:(selected.path||selected.file||"");
   if(!root)return;
   const sep=root.includes("\\")?"\\":"/";
   const name=root.replace(/[\\/]+$/,"").split(/[\\/]/).filter(Boolean).pop()||"Импортированный проект";
   const entries=[];
   const walk=async(abs,segs)=>{
    const items=await T.fs.readDir(abs);
    for(const it of items||[]){
     const nm=it.name||String(it.path||"").split(/[\\/]/).filter(Boolean).pop();
     if(!nm)continue;
     const isDir=it.isDirectory===true||(it.isDirectory===undefined&&Array.isArray(it.children));
     const child=abs.replace(/[\\/]+$/,"")+sep+nm;
     if(isDir)await walk(child,[...segs,nm]);
     else if(/\.xml$/i.test(nm)){try{entries.push({segments:[...segs,nm],text:await T.fs.readTextFile(child)})}catch(e){}}
    }
   };
   await walk(root,[]);
   finishImportProject(name,entries,root);
   return;
  }catch(e){}
 }
 openImportInput();
}
/* ══════════ ВАЛИДАТОР ══════════ */
let _valCache=null;
function validate(){if(_valCache)return _valCache;const P=[];const qs=allQuests(proj().tree);const titles=new Set(qs.map(x=>x.q.title));
const fileCounts=new Map();for(const{q}of qs)fileCounts.set(q.file,(fileCounts.get(q.file)||0)+1);
const add=(sev,msg,q,u)=>P.push({sev,msg,q:q.id,file:q.file,uid:u});
for(const{q}of qs){
const ids=q.steps.map(s=>s.attrs.id);
if(!q.title.trim())add("error","Пустой title квеста",q,null);
if(!q.file.endsWith(".xml"))add("error","Имя файла должно заканчиваться на .xml",q,null);
if(fileCounts.get(q.file)>1)add("error","Дубликат имени файла в проекте",q,null);
if(!ids.includes("#start"))add("error","Нет обязательного шага #start",q,null);
if(!ids.includes("#end")&&!ids.includes("#end_dark_side"))add("error","Нет шага-концовки: нужен #end или #end_dark_side",q,null);
if(new Set(ids).size!==ids.length)add("error","Дубликаты id шагов",q,null);
if(q.gate&&q.gate.quest&&!titles.has(q.gate.quest))add("warn",`Гейт ссылается на неизвестный квест «${q.gate.quest}» (регистр важен)`,q,null);
let hasKill=false;walkBlk(q.steps,n=>{if(n.tag==="kill")hasKill=true});
walkBlk(q.steps,n=>{const d=TAGS[n.tag];
if(!d){if(n.plugin)add("error",`Блок плагина «${n.plugin}» / «${n.pblock||"?"}» (${n.tag}): плагин не установлен — экспорт невозможен`,q,n.id);else add("error",`Неизвестный тег <${n.tag}> — нет в реестре`,q,n.id);return}
if(d.plug){if(d.orphan)add("error",`Блок плагина «${d.plug.plugin}» / «${d.plug.block}» (${d.ru}): плагин не установлен`,q,n.id);
else for(const x of pluginValidateNode(d,n))add(x.level,x.msg,q,n.id);return}
for(const a of d.attrs)if(a.req&&!String(n.attrs[a.k]??"").trim())add("error",`<${n.tag}>: не заполнен обязательный атрибут «${a.k}»`,q,n.id);
for(const c of n.children){if(TPL_COND[n.tag]&&COND.includes(c.tag))continue;const ct=pluginBaseTag(c.tag);if(!d.allow.includes(c.tag)&&!d.allow.includes(ct))add("error",`<${c.tag}> не может быть внутри <${n.tag}> (см. allowed в реестре)`,q,c.id)}
});
for(const s of q.steps){const sid=s.attrs.id;const opts=s.children.filter(c=>c.tag==="option");
const buttons=opts.filter(o=>o.attrs.auto===undefined);
if(buttons.length>4)add("error",`Шаг ${sid}: ${buttons.length} кнопок — игра покажет только 4`,q,s.id);
const hasText=s.children.some(c=>["intro","desc","label"].includes(c.tag));
const closeFirst=opts[0]&&opts[0].attrs.auto==="#close";
if(!hasText&&!closeFirst&&!TPL_COND[s.tag])add("warn",`Шаг ${sid}: нет текста и нет авто-опции #close первой — будет «пустой экран»`,q,s.id);
if(sid==="#end"&&hasKill&&buttons.some(b=>b.attrs.to&&b.attrs.to!=="#close"&&b.attrs.to!=="#end"))add("warn","Кнопка «Назад» из #end при заданиях на убийство ломает счётчики квеста",q,s.id);
const spawns={};walkBlk([s],n=>{if(n.tag==="spawn"){const m=n.attrs.mob;spawns[m]=(spawns[m]||0)+1}});
for(const m in spawns){if(spawns[m]>3)add("warn",`${m}: больше 3 за раз — остальные могут не появиться`,q,s.id)}
const killIdx=opts.findIndex(o=>o.children.some(c=>c.tag==="kill"));
const exIdx=opts.findIndex(o=>o.children.some(c=>c.tag==="existmobs"&&c.children.some(i=>i.tag==="inverse")));
if(exIdx>=0&&killIdx>=0&&exIdx<killIdx)add("warn","Авто-опция existmobs+inverse должна быть НИЖЕ опции с kill",q,s.id);
if(q.daily){let last=Infinity;for(const o of opts){const c=o.children.find(x=>x.tag==="complete"&&x.attrs.count);const v=c?+c.attrs.count:0;if(v>last){add("warn","Daily: опции с complete count должны идти по убыванию",q,s.id);break}last=v}}
if(TPL_COND[s.tag]){const need=TPL_COND[s.tag];let btn=0;walkBlk([s],n=>{if(n.tag==="option")btn++;if(COND.includes(n.tag)&&n.tag!==need&&n.tag!=="complete")add("error",`${s.tag}: условие <${n.tag}> не подходит (нужно <${need}>)`,q,n.id);if(n.tag==="option"&&n.attrs.auto!==undefined)add("error",`${s.tag}: авто-опции запрещены в шаблонном шаге`,q,n.id)});if(btn>1)add("error",`${s.tag}: разрешена только одна кнопка`,q,s.id)}
const info=s.children.find(c=>c.tag==="info");
if(info){const autos=opts.filter(o=>o.attrs.auto!==undefined);
const sig=n=>n.tag+"|"+JSON.stringify(n.attrs);
const autoConds=new Set();autos.forEach(o=>o.children.forEach(c=>{if(COND.includes(c.tag))autoConds.add(sig(c))}));
info.children.forEach(c=>{if(COND.includes(c.tag)&&!autoConds.has(sig(c)))add("warn",`Цель <${c.tag}> в info не совпадает ни с одной авто-опцией — счётчик в Журнале разойдётся с проверкой`,q,c.id)});
if(info.children.some(c=>c.tag==="row"))add("error","row внутри info ломает вывод иконок в Журнале",q,info.id);
if(info.children.some(c=>c.tag==="speak"))add("warn","speak не отображается в info — опиши цель через label",q,info.id);
if(info.children.some(c=>c.tag==="consume"))add("warn","consume не работает в info — цель опиши через label",q,info.id)}
walkBlk([s],n=>{const a=n.attrs;
if(n.tag==="option"){const isAuto=a.auto!==undefined;
if(isAuto&&a.to!==undefined)add("error","Опция: одновременно to и auto",q,n.id);
const tgt=isAuto?a.auto:a.to;
if(!tgt)add("error",isAuto?"Авто-опция: не указан шаг перехода":"Кнопка: не указан переход",q,n.id);
else if(!SYS_STEPS.includes(tgt)&&!ids.includes(tgt))add("error",`Переход на несуществующий шаг «${tgt}»`,q,n.id);
if(isAuto&&a.check&&String(a.check).includes(","))add("error","check: дробная часть через ТОЧКУ (0.5), не запятую",q,n.id);
const dl=n.children.find(c=>c.tag==="delay");
if(dl&&(!a.start||a.start!==dl.attrs.sec))add("warn","delay sec должен совпадать со start авто-опции (пара)",q,n.id);
if(a.start&&!dl)add("warn","start без вложенного <delay sec> не работает — добавь пару",q,n.id);
if(isAuto&&n.children.some(c=>c.tag==="remove"))add("warn","remove в авто-опции: предметы исчезнут незаметно. Используй шаг-прокладку с кнопкой",q,n.id);
if(tgt===sid&&isAuto&&!dl)add("warn","Самоперезапуск шага без задержки (start+delay) уничтожает persist-label и зацикливает спавн",q,n.id)}
if(["kill","collect","remove","place","breakblock","craft","consume"].includes(n.tag)&&a.count!==undefined&&a.count!==""&&(+a.count<=0||isNaN(+a.count)))add("error",`<${n.tag}>: count должен быть > 0`,q,n.id);
if(n.tag==="complete"&&a.count&&a.quest)add("error","complete: count и quest/step взаимоисключающие",q,n.id);
if(n.tag==="lerp"){const fr=n.children.find(c=>c.tag==="from"),to=n.children.find(c=>c.tag==="to");
if(!fr||!to)add("error","lerp: нужны оба контейнера from и to",q,n.id);
else for(const c of[fr,to])for(const rq of["rotation","scale","position"])if(!c.children.some(x=>x.tag===rq))add("error",`lerp/${c.tag}: нет <${rq}> — анимация не заработает`,q,c.id)}
})}
}
const _plugSub=pluginExportSubdir();const _q0=qs[0]?.q;
(function walkFolders(arr,path){for(const n of arr||[]){if(n.type==="folder"){const nm=String(n.name||"").trim();const full=path?path+"/"+nm:nm;const low=nm.toLowerCase(),fullLow=full.toLowerCase(),subLow=_plugSub.toLowerCase();if(low===subLow||fullLow===subLow||fullLow.startsWith(subLow+"/"))P.push({sev:"warn",msg:`Папка «${full}» использует зарезервированное имя «${_plugSub}» — оно используется для квестов плагинов при экспорте. Переименуйте папку, чтобы избежать конфликта.`,q:_q0?.id||"",file:full+"/",uid:n.id});walkFolders(n.children,full)}}})(proj().tree,"");
const _seenPlugWarn=new Set();for(const r of ensureProjectPlugins(proj())){if(!r||!r.name||_seenPlugWarn.has(r.name))continue;_seenPlugWarn.add(r.name);if(!PLUGINS.find(x=>x.name===r.name))P.push({sev:"warn",msg:`Плагин «${r.name}» подключён к проекту, но не установлен локально — его квесты не будут добавлены в экспорт/синхронизацию, пока плагин не установлен.`,q:_q0?.id||"",file:"плагины",uid:null})}
_valCache=P;return P}
/* ══════════ РЕНДЕР БЛОКОВ ══════════ */
function sum(n){const a=n.attrs,d=TAGS[n.tag];
switch(n.tag){
case"step":return a.id;case"option":return a.auto!==undefined?`→ ${a.auto||"…"}${a.check?` · ${a.check}с`:""}`:`«${a.text||""}» → ${a.to||"…"}`;
case"kill":return`${a.enemy||"…"} ×${a.count||1}`;
case"collect":case"remove":case"place":case"consume":return`${a.item||a.target||"…"} ×${a.count||1}`;
case"breakblock":return`${a.type||"…"} ×${a.count||1}`;
case"craft":return`${a.name||"…"} · ${a.type||""}`;
case"item":return`${a.name||"…"}${a.count==="0"?"":" ×"+(a.count||1)}`;
case"recipe":return`${a.name||"…"} · ${a.type||""}`;
case"spawn":return`${a.mob||"…"} · ${a.distance||5} бл.`;
case"complete":return a.count?`count ${a.count}`:`${a.quest||"…"} · ${a.step||""}`;
case"existmobs":return a.name||"…";case"speak":return npcRu(a.npc||"…");
case"start":return a.quest||"…";case"spawnmobs":return a.value;
case"reward":{const m=a.mode||"exp";return m==="exp"?`${a.exp||0} exp`:m==="item"?`${a.item||"…"} ×${a.count||1}`:`${a.recipe||"…"} · ${a.type||""}`}
case"rewards":return a.type||"(шаблон)";case"pet":return`${a.name||"…"} ур.${a.level||"?"}`;
case"mount":return a.type||"…";case"delay":return`${a.sec||"?"}с`;case"fade":return`${a.start||3}с → ${a.delay||1.5}с → ${a.reverse||1}с`;
case"lerp":return`${a.speed||2}× ${a.loop==="true"?"∞":""} ${a.reverse==="true"?"⇄":""}`;
case"scale":return`${a.x||"?"}×${a.y||"?"}`;case"position":return`${a.x||0}, ${a.y||0}`;case"rotation":return`${a.angle||0}°`;
case"color":return a.name||`rgba(${a.r||0},${a.g||0},${a.b||0},${a.a??1})`;
case"image":return`${a.atlas||"GUI"} · ${a.sprite||"…"}`;
case"click":case"window":return a.id||"…";case"condition":return a.type||"Сенсор";
default:if(d.text)return(n.text||"").slice(0,46);const f=d.attrs[0];return f?(a[f.k]||""):""}}
function ctlHTML(n){const sys=n.tag==="step"&&SYS_STEPS.includes(n.attrs.id);
return`<span class="bctl"><button data-act="b-up" data-id="${n.id}" title="Выше">↑</button><button data-act="b-down" data-id="${n.id}" title="Ниже">↓</button><button data-act="b-dup" data-id="${n.id}" title="Дублировать" ${sys?"disabled":""}></button><button data-act="b-del" data-id="${n.id}" title="Удалить"></button></span>`}
function sumText(n,max){const raw=String(sum(n)??""),u=visibleUnits(raw);return paintText(max&&u.length>max?serializeUnits(u.slice(0,max)):raw)}
function label(n){const d=TAGS[n.tag];let ru=d.ru,icon=d.fam==="cond"?hexIco:"";
if(d.plug)icon='<span class="plgico" title="Блок плагина"></span>';
if(n.tag==="option"){if(n.attrs.auto!==undefined){ru="Авто-опция";icon='<span class="optico"></span>'}else ru="Кнопка"}
let sm="";
if(!d.text){const a=n.attrs;
sm=n.tag==="option"?(a.auto!==undefined?`→ ${esc(a.auto||"…")}${a.check?` · ${esc(a.check)}с`:""}`:`«${paintText(a.text||"")}» → ${esc(a.to||"…")}`):sumText(n)}
return`<span class="bname">${icon}${esc(ru)}</span>${sm?`<span class="bsum">${sm}</span>`:""}`}
function blkHTML(n,flatTop=false){const d=TAGS[n.tag];if(!d)return"";
const kids=n.children||[];
const isStep=STEP_TAGS.includes(n.tag);
const soft=d.text&&kids.length>0;
const isBtnOpt=n.tag==="option"&&n.attrs.auto===undefined;
const opened=isBtnOpt?ui.expB.includes(n.id):!ui.colB.includes(n.id);
const isC=!soft&&opened&&(d.kind==="c"||(kids.length>0&&d.allow.length>0));
const s=selIds.has(n.id)?" sel":"";
const fam=(PARAM_TAGS.has(n.tag)||d.fam==="param")?" fam-param":"";
const auto=n.tag==="option"&&n.attrs.auto!==undefined?" auto-opt":"";
const tint=n.tag==="option"?"":` style="--c:${tagColor(n.tag)}"`;
const cat=d.plug?" cat-plug":" cat-"+d.cat;const id=n.id;
const shape='<div class="shape"><div class="bg"></div></div>';
const hb=d.hasinside&&kids.length?'<span class="hasinside" title="Есть вложенные теги">влож.</span>':"";
if(isC){
const inFam=PARAM_INNER.has(n.tag)?" in-param":"";
const it0=!kids.length?" it0":"";
const in0=!kids.length?" in0":"";
const outer=(isStep?" nt nb step":(flatTop?" nt":""));
const inner=kids.length?kids.map((c,i)=>blkHTML(c,i===0)).join(""):`<div class="empty">Пусто — перетащи блок сюда или выбери контейнер и нажми + в палитре</div>`;
return`<div class="blk c${cat}${fam}${auto}${inFam}${outer}${it0}${in0}${s}" data-uid="${id}"${tint} draggable="true" data-drag="${id}">${shape}
<div class="ct">
<div class="chead" data-drop="head" data-uid="${id}">${hb}<button class="chev" data-act="b-col" data-id="${id}">▾</button>${label(n)}${ctlHTML(n)}</div>
<div class="mouth" data-drop="body" data-parent="${id}">${inner}</div>
<div class="cfoot" data-drop="foot" data-uid="${id}"></div>
</div></div>`}
const chev=(d.kind==="c"||(kids.length&&d.allow.length))&&!soft?'<button class="chev" data-act="b-col" data-id="'+id+'">▸</button>':"";
const nt=(flatTop||isStep)?" nt":"";
if(soft){
return`<div class="blk s soft${cat}${fam}${nt}${s}" data-uid="${id}"${tint} draggable="true" data-drag="${id}">${shape}
<div class="ct">
<div class="hd" data-drop="block" data-uid="${id}">${hb}${label(n)}${ctlHTML(n)}</div>
<div class="btext" data-drop="block" data-uid="${id}">${paintText(n.text||"")}</div>
<div class="kids" data-drop="body" data-parent="${id}">${kids.map((c,i)=>blkHTML(c,i===0)).join("")}</div>
</div></div>`}
return`<div class="blk s${cat}${fam}${auto}${nt}${s}" data-uid="${id}"${tint} draggable="true" data-drag="${id}" data-drop="block">${shape}
<div class="ct"><div class="hd">${hb}${chev}${label(n)}${ctlHTML(n)}</div>
${d.text&&n.text?`<div class="btext">${paintText(n.text)}</div>`:""}</div></div>`}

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

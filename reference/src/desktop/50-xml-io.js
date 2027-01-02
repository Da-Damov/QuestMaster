/* ══════════ ИМПОРТ ПРОЕКТА ══════════ */
function finishImportProject(name,entries,dir){
 if(!entries||!entries.length){toast("В выбранной папке нет XML-квестов");return}
 const res=buildImportedProject(name,entries);
 if(!res.quests){toast("Не удалось прочитать XML-квесты в папке");return}
 const p={id:uid(),name:name||"Импортированный проект",plugins:[],tree:res.tree,modified:Date.now()};
 if(dir){p.dir=dir;p.diskFiles=projectPaths(res.tree).quests.map(x=>x.path)}
 ensureProjectPlugins(p); ensureProjectGlobalPluginState(p);
 if(S.snippetMatchMode!=="off") applySnippetRecognitionToProject(p,{mode:S.snippetMatchMode,interactive:true});
 S.projects.push(p);S.pid=p.id;S.qid=allQuests(p.tree)[0]?.q.id||null;clearSel();undoStack=[];redoStack=[];if(typeof qfMarkUndoDirty==="function")qfMarkUndoDirty();view="editor";save(true);renderAll();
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
/* ══════════ РЕНДЕР БЛОКОВ ══════════ */
function ctlHTML(n){const sys=n.tag==="step"&&SYS_STEPS.includes(n.attrs.id);
return`<span class="bctl"><button data-act="b-up" data-id="${n.id}" title="Выше">↑</button><button data-act="b-down" data-id="${n.id}" title="Ниже">↓</button><button data-act="b-dup" data-id="${n.id}" title="Дублировать" ${sys?"disabled":""}></button><button data-act="b-del" data-id="${n.id}" title="Удалить"></button></span>`}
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
const inner=kids.length?kids.map((c,i)=>blkHTML(c,i===0)).join(""):`<div class="empty"></div>`;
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
/* Точечная замена одного блока на холсте после правки его данных.
   Возвращает false, если нужен полный renderCanvas (узел не найден/не та структура). */
function refreshBlock(uid){
 const q=activeQuest();if(!q)return false;
 const f=findBlk(q.steps,uid);if(!f)return false;
 const old=document.querySelector('#canvas .blk[data-uid="'+uid+'"]');
 if(!old)return false;
 const flat=!!f.parent&&f.idx===0;
 let html;try{html=blkHTML(f.node,flat)}catch(e){return false}
 const wrap=document.createElement("div");wrap.innerHTML=String(html||"").trim();
 const neu=wrap.firstElementChild;
 if(!neu||neu.dataset.uid!==uid)return false;
 old.replaceWith(neu);
 if(typeof hovEl!=="undefined"&&hovEl===old)hovEl=null;
 return true;
}

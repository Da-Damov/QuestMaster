/* ══════════ РЕНДЕР БЛОКОВ (общие утилиты) ══════════ */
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
function sumText(n,max){const raw=String(sum(n)??""),u=visibleUnits(raw);return paintText(max&&u.length>max?serializeUnits(u.slice(0,max)):raw)}
function label(n){const d=TAGS[n.tag];let ru=d.ru,icon=d.fam==="cond"?hexIco:"";
if(d.plug)icon='<span class="plgico" title="Блок плагина"></span>';
if(n.tag==="option"){if(n.attrs.auto!==undefined){ru="Авто-опция";icon='<span class="optico"></span>'}else ru="Кнопка"}
let sm="";
if(!d.text){const a=n.attrs;
sm=n.tag==="option"?(a.auto!==undefined?`→ ${esc(a.auto||"…")}${a.check?` · ${esc(a.check)}с`:""}`:`«${paintText(a.text||"")}» → ${esc(a.to||"…")}`):sumText(n)}
return`<span class="bname">${icon}${esc(ru)}</span>${sm?`<span class="bsum">${sm}</span>`:""}`}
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

/* ══════════ ПЛАГИНЫ / ОБЩЕЕ (shared 39) ══════════ */
function removePlugin(name){
const i=PLUGINS.findIndex(p=>p.name===name);if(i<0)return false;
if(pluginIsBundled(PLUGINS[i]))return false;
PLUGINS.splice(i,1);rebuildPluginIndex();savePluginStorage();renderAll();return true;
}
function openPlugins(){const gc=PLUGINS.filter(p=>p.global||pluginIsBundled(p)).length;openModal(`<h3> Глобальные плагины <span class="devtag">${gc} устан.</span></h3>
${pluginsHTML()}`,true)}
function pluginsHTML(){
const list=PLUGINS.filter(plg=>plg.global||pluginIsBundled(plg)).map(plg=>{
const isGlobal=!!plg.global;
const builtin=pluginIsBuiltin(plg);
const bundled=pluginIsBundled(plg);
const delBtn=(!bundled)?`<button class="btn danger" data-act="plugin-del" data-name="${escA(plg.name)}">Удалить</button>`:"";
const chips=plg.blocks.map((b,i)=>`<span class="plgchip${i>=5?" plgchip-extra":""}"${i>=5?' style="display:none"':""}><b>${esc(b.ru||b.name)}</b><span class="mono">${esc(b.name)}</span></span>`);
const more=plg.blocks.length>5?`<button class="btn small" data-act="plugin-blocks-more" data-name="${escA(plg.name)}">Ещё ${plg.blocks.length-5}</button>`:"";
const blocks=chips.join("")+more;
const qs=plg.quests.length?`<div class="fhint">Квесты в комплекте: ${plg.quests.map(esc).join(", ")}</div>`:"";
const originLabel=pluginOriginLabel(plg);
const gNote=`<span class="plgtag" style="color:${builtin?"var(--acc,#8ab4ff)":(isGlobal||pluginIsBundledGlobal(plg))?"var(--ok,#7fdca2)":"var(--dim)"}">${esc(originLabel)}</span>`;
return`<div class="plgcard">
<div class="plghead"><b>${esc(plg.name)}</b><span class="plgtag">v${esc(plg.version)}</span>${plg.author?`<span class="plgtag">${esc(plg.author)}</span>`:""}${gNote}<span class="spacer"></span>${delBtn}</div>
<div class="plgmeta">Блоков: ${plg.blocks.length} · Квестов: ${plg.quests.length}${plg.dir?` · Папка: <span class="mono">${esc(plg.dir)}</span>`:""}${bundled?` · <span class="mono">поставляется с программой</span>`:""}</div>
${blocks?`<div class="plgblocks">${blocks}</div>`:""}${qs}</div>`}).join("");
const diag=PLUGIN_DIAG.length?`<div class="plgdiags"><h4>Диагностика</h4>${PLUGIN_DIAG.map(d=>`<div class="plgdiag ${d.level}"><span>${d.level==="error"?"":""}</span><div><b>${esc(d.plugin||"Плагины")}</b>${d.file?` <span class="mono">${esc(d.file)}</span>`:""}<div>${esc(d.msg)}</div></div></div>`).join("")}</div>`:"";
return`<div class="plglist">${list||`<div class="rootdrop">Плагины не установлены.</div>`}</div>${diag}
<div class="dfoot">${PLUGIN_DIR?`<button class="btn" data-act="plugin-reload" title="Перечитать папку ${escA(PLUGIN_DIR)}">↻ Обновить из папки</button>`:""}<button class="btn primary" data-act="plugin-import"> Импорт плагина</button><button class="btn" data-act="modal-close">Закрыть</button></div>`;
}
async function readPluginEntriesT(root){
const T=window.__TAURI__;if(!T?.fs?.readDir||!T?.fs?.readTextFile||!root)return null;
const sep=root.includes("\\")&&!root.includes("/")?"\\":"/",entries=[];
const walk=async(abs,segs)=>{
const items=await T.fs.readDir(abs);
for(const it of items||[]){
const nm=it.name||String(it.path||"").split(/[\\/]/).filter(Boolean).pop();if(!nm||nm.startsWith("."))continue;
const isDir=it.isDirectory===true||(it.isDirectory===undefined&&Array.isArray(it.children));
const child=abs.replace(/[\\/]+$/,"")+sep+nm;
if(isDir)await walk(child,[...segs,nm]);
else if(/\.(ya?ml|xml)$/i.test(nm)){try{entries.push({segments:[...segs,nm],text:await T.fs.readTextFile(child)})}catch(e){}}
}
};
await walk(root,[]);return entries;
}
let pluginImportTarget={mode:"global",pid:null};
let newProjDraft=null;
function finishPluginImport(name,entries,dir,source){
const isGlobal=pluginImportTarget.mode==="global";
const res=loadPluginsFromEntries(entries,{dir:dir||null,source:source||"browser",fallbackName:name,markGlobal:isGlobal});
if(dir){PLUGIN_DIR=dir;savePluginStorage()}
if(isGlobal){
  for(const nm of res.loaded){
    const pl=PLUGINS.find(x=>x.name===nm);
    if(pl&&pl.global){ for(const p of (S.projects||[])){ ensureProjectGlobalPluginState(p); if(!isGlobalPluginActiveForProject(p,nm)&&!p.disabledGlobalPlugins.includes(nm)) setGlobalPluginActiveForProject(p,nm,true); } }
  }
}
if(pluginImportTarget.mode==="newproj" && newProjDraft){
  for(const nm of res.loaded){
    if(isGlobal){ if(!newProjDraft.enabledGlobalNames.includes(nm)) newProjDraft.enabledGlobalNames.push(nm); }
    else { if(!newProjDraft.localNames.includes(nm)) newProjDraft.localNames.push(nm); }
  }
}
if(!isGlobal && pluginImportTarget.pid){
  const p=S.projects.find(x=>x.id===pluginImportTarget.pid);
  if(p){ for(const nm of res.loaded){ addPluginToProject(p,nm); } p.modified=Date.now(); save(); }
}
renderAll();
if(!res.loaded.length&&res.failed)toast("Плагины не загружены — смотри диагностику");
else toast(`Плагины: установлено ${res.loaded.length}${res.failed?` · ошибок: ${res.failed}`:""}`);
if(pluginImportTarget.mode==="newproj" && newProjDraft){ openNewProjectModal(); }
else if(!isGlobal && pluginImportTarget.pid){ openProjectSettings(pluginImportTarget.pid); }
else openPlugins();
return res;
}
function openPluginImportInput(mode,pid){
pluginImportTarget={mode:mode||"global",pid:pid||null};
let inp=$("#qfPluginImportDir");
if(!inp){
inp=document.createElement("input");inp.type="file";inp.id="qfPluginImportDir";inp.multiple=true;inp.hidden=true;
inp.setAttribute("webkitdirectory","");inp.setAttribute("directory","");
inp.addEventListener("change",async()=>{
const files=[...inp.files];inp.value="";
if(!files.length)return;
let rootName="";const entries=[];
for(const f of files){
const rel=f.webkitRelativePath||f.name,segs=rel.split("/").filter(Boolean);if(!segs.length)continue;
const fn=segs[segs.length-1];if(!/\.(ya?ml|xml)$/i.test(fn))continue;
if(!rootName&&segs.length>1)rootName=segs[0];
try{entries.push({segments:segs,text:await f.text()})}catch(e){}
}
finishPluginImport(rootName||"плагин",entries,null,"browser");
});
document.body.appendChild(inp);
}
inp.click();
}
async function importPluginsFromFolder(mode,pid){
pluginImportTarget={mode:mode||"global",pid:pid||null};
if(window.QF&&typeof window.QF.pickPluginsFolder==="function"){
try{const r=await window.QF.pickPluginsFolder();if(r===null)return;if(r&&Array.isArray(r.entries)){finishPluginImport(r.name,r.entries,r.dir||null,"native");return}}catch(e){}
}
const T=window.__TAURI__;
if(T?.dialog?.open&&T?.fs?.readDir&&T?.fs?.readTextFile){
try{
const selected=await T.dialog.open({directory:true,multiple:false,recursive:true,title:"Импорт плагинов: выбери папку с плагинами"});
if(selected===null||selected===undefined||selected==="")return;
const root=typeof selected==="string"?selected:(selected.path||selected.file||"");
if(!root)return;
const entries=await readPluginEntriesT(root);
if(entries){const nm=root.replace(/[\\/]+$/,"").split(/[\\/]/).filter(Boolean).pop()||"Плагины";finishPluginImport(nm,entries,root,"native");return}
}catch(e){}
}
if((mode||"global")==="global") openPlugins();
openPluginImportInput(mode,pid);
}
async function reloadPluginsFromNative(showModal){
if(!PLUGIN_DIR){if(showModal){toast("Папка плагинов ещё не выбрана");openPlugins()}return false}
let entries=null;
if(window.QF&&typeof window.QF.readPluginsDir==="function"){
try{const r=await window.QF.readPluginsDir(PLUGIN_DIR);if(r&&Array.isArray(r.entries))entries=r.entries}catch(e){}
}
if(!entries)entries=await readPluginEntriesT(PLUGIN_DIR);
if(!entries){if(showModal){toast("Нативное чтение папки недоступно");openPlugins()}return false}
const res=loadPluginsFromEntries(entries,{dir:PLUGIN_DIR,source:"native",syncDir:true});
renderAll();
if(showModal){toast(`Плагины обновлены: ${res.loaded.length}${res.failed?` · ошибок: ${res.failed}`:""}`);openPlugins()}
return true;
}
function sanitizeProjectForExport(p){
  return JSON.parse(JSON.stringify(p,(k,v)=>{
    if(k==="dir"||k==="diskFiles"||k==="builtin"||k==="_diskCache") return undefined;
    return v;
  }));
}
function normalizeImportedProject(p){
  if(!p||typeof p!=="object") return null;
  const projIn = (p.format==="questforge-project" && p.project && typeof p.project==="object") ? p.project : p;
  if(!projIn||typeof projIn!=="object"||!Array.isArray(projIn.tree)) return null;
  const now=Date.now();
  const out={
    id: typeof projIn.id==="string"?projIn.id:uid(),
    name: typeof projIn.name==="string"&&projIn.name.trim()?projIn.name:"Импортированный проект",
    modified: typeof projIn.modified==="number"?projIn.modified:now,
    plugins: Array.isArray(projIn.plugins)?projIn.plugins:[],
    tree: projIn.tree
  };
  // preserve known project-level settings (builtin marker is never imported)
  for(const k of ["disabledGlobalPlugins","enabledGlobalPlugins","globalSeen"]) if(Array.isArray(projIn[k])) out[k]=projIn[k];
  // ensure ids exist
  (function walk(arr){
    for(const n of arr||[]){
      if(!n||typeof n!=="object") continue;
      if(!n.id) n.id=uid();
      if(n.type==="folder"){ if(!Array.isArray(n.children)) n.children=[]; walk(n.children); }
      else if(n.type==="quest"){
        if(!Array.isArray(n.steps)) n.steps=[];
        (function walkNodes(nodes){ for(const bn of nodes||[]){ if(!bn||typeof bn!=="object") continue; if(!bn.id) bn.id=uid(); if(Array.isArray(bn.children)) walkNodes(bn.children); } })(n.steps);
      }
    }
  })(out.tree);
  return out;
}
function bundledProjectsSeed(){
const list=(typeof BUNDLED_PROJECTS!=="undefined"&&Array.isArray(BUNDLED_PROJECTS))?BUNDLED_PROJECTS:[];
const projects=[];
for(const bp of list){
const p=normalizeImportedProject(bp&&typeof bp==="object"?bp.data:null);
if(!p)continue;
p.id=uid(); p.builtin=true;
if(!p.modified)p.modified=Date.now();
projects.push(p);
}
return projects;
}
function seed(){
const projects=bundledProjectsSeed();
const first=projects[0]||null;
const q=first?allQuests(first.tree)[0]?.q:null;
return {projects,pid:first?first.id:null,qid:q?q.id:null,theme:"dark",themeAuto:true};
}
const LS_FONTS="questforge_v5_fonts";
const LS_UNDO="questforge_undo_v1";
let QF_UNDO_PERSIST_MAX=1000000;
let _undoPersistBudget=QF_UNDO_PERSIST_MAX;
let _undoDirty=false;
function qfUndoCanPersist(){return !(typeof S!=="undefined"&&S&&S.clearUndoOnExit===true)}
function qfMarkUndoDirty(){_undoDirty=true}
function qfUndoTrimStacks(u,r,budget){
  let U=u.slice(-60), R=r.slice(-60);
  const lineLen=s=>String(s).length+1;
  const calc=(uu,rr)=>"qfundo1\n".length+String(uu.length).length+1+String(rr.length).length+1+uu.reduce((n,s)=>n+lineLen(s),0)+rr.reduce((n,s)=>n+lineLen(s),0);
  const trimFromEnd=arr=>{const out=arr.slice();while(out.length&&calc(out,R)>budget)out.shift();return out};
  const trimRedo=arr=>{const out=arr.slice();while(out.length&&calc(U,out)>budget)out.shift();return out};
  if(calc(U,R)<=budget) return {u:U,r:R,text:["qfundo1",String(U.length),String(R.length),...U,...R].join("\n")};
  R=trimRedo(R);
  U=trimFromEnd(U);
  const text=["qfundo1",String(U.length),String(R.length),...U,...R].join("\n");
  if(text.length>budget) return null;
  return {u:U,r:R,text};
}
function qfUndoReadRaw(){
  try{
    const raw=localStorage.getItem(LS_UNDO);
    if(!raw) return null;
    const lines=String(raw).split("\n");
    if(lines[0]!=="qfundo1") throw 0;
    const un=Number(lines[1]), rn=Number(lines[2]);
    if(!Number.isInteger(un)||!Number.isInteger(rn)||un<0||rn<0||un>60||rn>60) throw 0;
    const need=3+un+rn;
    if(lines.length<need) throw 0;
    const U=lines.slice(3,3+un);
    const R=lines.slice(3+un,3+un+rn);
    const ok=s=>typeof s==="string"&&s.startsWith("{")&&s.endsWith("}");
    if(!U.every(ok)||!R.every(ok)) throw 0;
    return {u:U,r:R};
  }catch(e){
    try{localStorage.removeItem(LS_UNDO)}catch(_){}
    return null;
  }
}
function qfUndoRemove(){try{localStorage.removeItem(LS_UNDO)}catch(e){}}
function qfUndoFlush(force){
  if(!qfUndoCanPersist()){qfUndoRemove();_undoDirty=false;return true}
  if(!force&&!_undoDirty) return true;
  if(typeof undoStack==="undefined"||typeof redoStack==="undefined"){_undoDirty=false;return true}
  const u=undoStack.slice(-60), r=redoStack.slice(-60);
  if(!u.length&&!r.length){qfUndoRemove();_undoDirty=false;return true}
  let budget=typeof _undoPersistBudget==="number"?_undoPersistBudget:QF_UNDO_PERSIST_MAX;
  if(budget<=0){qfUndoRemove();_undoDirty=false;return true}
  let packed=qfUndoTrimStacks(u,r,budget);
  if(!packed){qfUndoRemove();_undoDirty=false;return true}
  try{ localStorage.setItem(LS_UNDO,packed.text); _undoPersistBudget=budget; _undoDirty=false; return true; }
  catch(e){ qfUndoRemove(); }
  while(budget>0){
    budget=Math.floor(budget/2);
    if(budget<1) break;
    packed=qfUndoTrimStacks(u,r,budget);
    if(!packed){qfUndoRemove();_undoDirty=false;return true}
    try{ localStorage.setItem(LS_UNDO,packed.text); _undoPersistBudget=budget; _undoDirty=false; return true; }
    catch(e){ qfUndoRemove(); }
  }
  _undoDirty=false;
  return true;
}
function qfUndoOnQuotaFailure(){
  const cur=typeof _undoPersistBudget==="number"?_undoPersistBudget:QF_UNDO_PERSIST_MAX;
  _undoPersistBudget=Math.max(0,Math.floor(cur/2));
  qfUndoRemove();
  _undoDirty=true;
}
function qfUndoInit(allowLoad){
  if(!qfUndoCanPersist()||!allowLoad){ qfUndoRemove(); _undoDirty=false; if(typeof qfSyncUndoBtns==="function") qfSyncUndoBtns(); return; }
  const d=qfUndoReadRaw();
  if(d&&typeof undoStack!=="undefined"&&typeof redoStack!=="undefined"){
    undoStack.length=0; redoStack.length=0;
    for(const s of d.u.slice(-60)) undoStack.push(s);
    for(const s of d.r.slice(-60)) redoStack.push(s);
  }
  _undoDirty=false;
  if(typeof qfSyncUndoBtns==="function") qfSyncUndoBtns();
}
function qfUndoSettingChanged(){
  if(typeof S!=="undefined"&&S&&S.clearUndoOnExit){ qfUndoRemove(); _undoDirty=false; }
  else { _undoDirty=true; }
}
if(typeof window!=="undefined"&&window.addEventListener){
  const _qfUndoExit=()=>{
    if(typeof S==="undefined"||!S||!S.clearUndoOnExit) return;
    if(typeof ui!=="undefined"&&ui&&ui._uiedPreview) return;
    if(typeof undoStack!=="undefined"){undoStack.length=0}
    if(typeof redoStack!=="undefined"){redoStack.length=0}
    qfUndoRemove(); _undoDirty=false;
  };
  window.addEventListener("beforeunload",_qfUndoExit);
  window.addEventListener("pagehide",_qfUndoExit);
}
const BUNDLED_FONTS=[
  {id:'JetBrainsMono NF', name:'JetBrainsMono Nerd Font', family:"'JetBrainsMono NF',ui-monospace,monospace"},
];
function loadCustomFonts(){try{const d=JSON.parse(localStorage.getItem(LS_FONTS));return Array.isArray(d)?d:[]}catch(e){return[]}}
function saveCustomFonts(list){try{localStorage.setItem(LS_FONTS,JSON.stringify(list));return true}catch(e){toast('Не удалось сохранить шрифт (лимит хранилища)');return false}}
function allFonts(){return [...BUNDLED_FONTS, ...loadCustomFonts().map(f=>({id:f.id,name:f.name,family:"'"+f.id.replace(/'/g,"") + "',ui-monospace,monospace",custom:true}))]}
function fontFamilyFor(id){const f=allFonts().find(x=>x.id===id);return f?f.family:BUNDLED_FONTS[0].family}
async function ensureCustomFontLoaded(id){
  const cf=loadCustomFonts().find(f=>f.id===id); if(!cf||!cf.dataUrl) return false;
  if([...document.fonts].some(ff=>ff.family===cf.id && ff.status==='loaded')) return true;
  try{const ff=new FontFace(cf.id,`url(${cf.dataUrl})`); await ff.load(); document.fonts.add(ff); return true;}catch(e){console.warn('font load failed',e); return false;}
}
async function applyFont(id,persist){
  if(!id) id='JetBrainsMono NF';
  const f=allFonts().find(x=>x.id===id);
  if(f && f.custom) await ensureCustomFontLoaded(id);
  document.documentElement.style.setProperty('--app-font', fontFamilyFor(id));
  S.font=id;
  if(persist){ if(typeof persistSNow==="function") persistSNow(); else try{localStorage.setItem(LS,JSON.stringify(S))}catch(e){} }
}
function persistSNow(){
  _qfCancelSaveIdle();
  _qfWriteLocal();
}
function persistUiState(){
  _qfCancelSaveIdle();
  _qfWriteLocal();
}
function normalizeUiEditorSettings(){
  if(typeof S.uiPanelLeft!=="number"||!isFinite(S.uiPanelLeft)) S.uiPanelLeft=264;
  S.uiPanelLeft=Math.min(420,Math.max(200,Math.round(S.uiPanelLeft)));
  if(typeof S.uiPanelRight!=="number"||!isFinite(S.uiPanelRight)) S.uiPanelRight=352;
  S.uiPanelRight=Math.min(520,Math.max(260,Math.round(S.uiPanelRight)));
  if(typeof S.uiCanvasScale!=="number"||!isFinite(S.uiCanvasScale)) S.uiCanvasScale=100;
  S.uiCanvasScale=Math.min(140,Math.max(70,Math.round(S.uiCanvasScale)));
  if(typeof S.uiTileBd!=="number"||!isFinite(S.uiTileBd)) S.uiTileBd=1;
  S.uiTileBd=Math.min(4,Math.max(1,Math.round(S.uiTileBd)));
  if(typeof S.uiTilePad!=="number"||!isFinite(S.uiTilePad)) S.uiTilePad=10;
  S.uiTilePad=Math.min(20,Math.max(6,Math.round(S.uiTilePad)));
  if(typeof S.uiTileGap!=="number"||!isFinite(S.uiTileGap)) S.uiTileGap=10;
  S.uiTileGap=Math.min(20,Math.max(4,Math.round(S.uiTileGap)));
  if(typeof S.uiCanvasW!=="number"||!isFinite(S.uiCanvasW)) S.uiCanvasW=740;
  S.uiCanvasW=Math.min(1000,Math.max(600,Math.round(S.uiCanvasW/10)*10));
  if(typeof S.uiFontPct!=="number"||!isFinite(S.uiFontPct)) S.uiFontPct=qfFontScalePct(S.uiFontScale);
  S.uiFontPct=Math.min(140,Math.max(80,Math.round(S.uiFontPct)));
  S.uiFontScale=S.uiFontPct;
  if(typeof S.swipeTabs!=="boolean") S.swipeTabs=true;
  if(typeof S.swipeTabsPx!=="number"||!isFinite(S.swipeTabsPx)) S.swipeTabsPx=60;
  S.swipeTabsPx=Math.min(200,Math.max(20,Math.round(S.swipeTabsPx)));
  if(typeof S.swipeAnim!=="boolean") S.swipeAnim=true;
  if(!["slide","parallax","fade","zoom"].includes(S.swipeAnimType)) S.swipeAnimType="slide";
  if(typeof S.swipeAnimMs!=="number"||!isFinite(S.swipeAnimMs)) S.swipeAnimMs=280;
  S.swipeAnimMs=Math.min(800,Math.max(80,Math.round(S.swipeAnimMs/10)*10));
  if(typeof S.swipeFollow!=="boolean") S.swipeFollow=true;
  if(typeof S.navIndAnim!=="boolean") S.navIndAnim=true;
  if(typeof S.navIndMs!=="number"||!isFinite(S.navIndMs)) S.navIndMs=240;
  S.navIndMs=Math.min(800,Math.max(80,Math.round(S.navIndMs/10)*10));
  if(!["smooth","ease","linear","spring"].includes(S.navIndEase)) S.navIndEase="smooth";
}
async function restoreCustomFonts(){
  const list=loadCustomFonts();
  for(const cf of list){ try{const ff=new FontFace(cf.id,`url(${cf.dataUrl})`); await ff.load(); document.fonts.add(ff);}catch(e){} }
}
function openNewProjectModal(){
  if(!newProjDraft){
    newProjDraft={name:"Мой набор квестов",disabledGlobal:[],localNames:[]};
  }
  const draft=newProjDraft;
  const globalList=PLUGINS.filter(pl=>pl.global);
  const globalRows=globalList.length?globalList.map(pl=>{
    const active=pluginIsBuiltin(pl)?true:!draft.disabledGlobal.includes(pl.name);
    const builtin=pluginIsBuiltin(pl);
    const originNote=builtin?` <span class="plgtag" style="color:var(--acc,#8ab4ff)">встроенный</span>`:pluginIsBundledGlobal(pl)?` <span class="plgtag">в комплекте</span>`:"";
    return `<label style="display:flex;gap:8px;align-items:flex-start;margin:8px 0;${builtin?"opacity:.85":"cursor:pointer"}"><input type="checkbox" data-act="newproj-gplug-toggle" data-name="${escA(pl.name)}" ${active?"checked":""} ${builtin?"disabled":""} style="width:auto;min-width:16px;flex:0 0 auto;margin-top:3px"><div><b>${esc(pl.name)}</b> <span class="mono">v${esc(pl.version)}</span>${originNote}</div></label>`;
  }).join(""):`<div class="fhint">[Глобальных плагинов нет]</div>`;
  const localRows=draft.localNames.length?draft.localNames.map(name=>{
    const pl=PLUGINS.find(x=>x.name===name);
    const title=pl?`<b>${esc(pl.name)}</b> <span class="mono">v${esc(pl.version)}</span>`:`<b>${esc(name)}</b> <span class="plgtag">не установлен</span>`;
    return `<div class="plgcard" style="margin:8px 0"><div class="plghead">${title}<span class="spacer"></span><button class="btn danger" data-act="newproj-lplug-remove" data-name="${escA(name)}">Убрать</button></div></div>`;
  }).join(""):`<div class="fhint">[Локальных плагинов нет]</div>`;
  const canConnect=PLUGINS.filter(pl=>!pl.global && !draft.localNames.includes(pl.name));
  openModal(`<h3>Новый проект</h3>
  <div class="field" style="margin-top:4px"><label>Имя проекта</label><input id="modalInput" value="${escA(draft.name)}"></div>
  <div style="margin-top:16px"><b>Глобальные плагины</b>${globalRows}</div>
  <div style="margin-top:16px"><b>Локальные плагины</b>${localRows}
    <div style="margin-top:8px;display:flex;gap:8px;flex-wrap:wrap"><button class="btn primary" data-act="newproj-lplug-import"> Добавить локальный плагин</button></div>
    ${canConnect.length?`<div style="margin-top:10px">${canConnect.map(pl=>`<div style="display:flex;gap:8px;align-items:center;margin:6px 0"><span><b>${esc(pl.name)}</b> <span class="mono">v${esc(pl.version)}</span></span><button class="btn small" data-act="newproj-lplug-add" data-name="${escA(pl.name)}">Подключить</button></div>`).join("")}</div>`:""}
  </div>
  <div class="dfoot"><button class="btn ghost" data-act="modal-close">Отмена</button><button class="btn primary" data-act="proj-create">Создать</button></div>`,true);
}
function syncNewProjDraftName(){const inp=$("#modalInput"); if(inp&&newProjDraft) newProjDraft.name=inp.value;}
function openProjectSettings(pid){
  const p=S.projects.find(x=>x.id===pid)||proj(); if(!p){toast("Проект не найден");return}
  ensureProjectPlugins(p); ensureProjectGlobalPluginState(p);
  const globalList=PLUGINS.filter(pl=>pl.global);
  const globalRows=globalList.length?globalList.map(pl=>{
    const active=isGlobalPluginActiveForProject(p,pl.name);
    const used=countPluginUsage(p,pl.name);
    const builtin=pluginIsBuiltin(pl);
    const originNote=builtin?` <span class="plgtag" style="color:var(--acc,#8ab4ff)">встроенный</span>`:pluginIsBundledGlobal(pl)?` <span class="plgtag">в комплекте</span>`:"";
    return `<label style="display:flex;gap:8px;align-items:flex-start;margin:8px 0;${builtin?"opacity:.85":"cursor:pointer"}"><input type="checkbox" data-act="proj-gplug-toggle" data-pid="${escA(p.id)}" data-name="${escA(pl.name)}" ${active?"checked":""} ${builtin?"disabled":""} style="width:auto;min-width:16px;flex:0 0 auto;margin-top:3px"><div><div><b>${esc(pl.name)}</b> <span class="mono">v${esc(pl.version)}</span>${originNote}${used?` <span class="plgtag">блоков: ${used}</span>`:""}</div></div></label>`;
  }).join(""):`<div class="fhint">[Глобальных плагинов нет]</div>`;

  const localRefs=ensureProjectPlugins(p);
  const localRows=localRefs.length?localRefs.map(r=>{
    const pl=PLUGINS.find(x=>x.name===r.name);
    const used=countPluginUsage(p,r.name);
    const title=pl?`<b>${esc(pl.name)}</b> <span class="mono">v${esc(r.version||pl.version||"?")}</span>`:`<b>${esc(r.name)}</b> <span class="mono">v${esc(r.version||"?")}</span> <span class="plgtag">не установлен</span>`;
    const en=projectPluginExportEnabled(p,r.name);
    return `<div class="plgcard" style="margin:8px 0"><div class="plghead">${title}${used?` <span class="plgtag">блоков: ${used}</span>`:""}<span class="spacer"></span><label style="display:flex;align-items:center;gap:6px;font-size:12px;cursor:pointer"><input type="checkbox" data-act="proj-lplug-toggle" data-pid="${escA(p.id)}" data-name="${escA(r.name)}" ${en?"checked":""} style="width:auto;min-width:16px;flex:0 0 auto;margin:0">включён</label><button class="btn danger" data-act="proj-lplug-remove" data-pid="${escA(p.id)}" data-name="${escA(r.name)}">Удалить</button></div></div>`;
  }).join(""):`<div class="fhint">[Локальных плагинов нет]</div>`;

  const missing=localRefs.filter(r=>r&&r.name&&!PLUGINS.find(x=>x.name===r.name));
  const missingHTML=missing.length?`<div class="plgdiags"><h4>Не установлены</h4>${missing.map(r=>`<div class="plgdiag warn"><span></span><div><b>${esc(r.name)}</b> <span class="mono">v${esc(r.version||"?")}</span><div>Не установлен локально.</div></div></div>`).join("")}</div>`:"";

  openModal(`<h3>Настройки проекта</h3>
  <div class="field" style="margin-top:4px"><label>Имя проекта</label><input id="psName" data-pid="${escA(p.id)}" value="${escA(p.name)}"></div>
  <div style="margin-top:8px"><button class="btn" data-act="proj-settings-rename" data-pid="${escA(p.id)}">Сохранить</button></div>
  <div style="margin-top:16px"><b>Глобальные плагины</b>${globalRows}</div>
  <div style="margin-top:16px"><b>Локальные плагины</b>${localRows}${missingHTML}
    <div style="margin-top:8px;display:flex;gap:8px;flex-wrap:wrap"><button class="btn primary" data-act="plugin-import-local" data-pid="${escA(p.id)}"> Добавить локальный плагин</button></div>
    ${PLUGINS.filter(pl=>!pl.global && !projectPluginRef(p,pl.name)).length?`<div style="margin-top:10px">${PLUGINS.filter(pl=>!pl.global && !projectPluginRef(p,pl.name)).map(pl=>`<div style="display:flex;gap:8px;align-items:center;margin:6px 0"><span><b>${esc(pl.name)}</b> <span class="mono">v${esc(pl.version)}</span></span><button class="btn small" data-act="proj-lplug-add" data-pid="${escA(p.id)}" data-name="${escA(pl.name)}">Подключить</button></div>`).join("")}</div>`:""}
  </div>
  <div style="margin-top:16px"><b>Инструменты</b><div style="margin-top:8px"><button class="btn" data-act="project-recognize-snippets" data-pid="${escA(p.id)}"> Распознать сниппеты</button></div></div>
  <div class="dfoot"><button class="btn" data-act="modal-close">Закрыть</button></div>`,true);
  modalGuard={focusSel:"#psName",text:"Изменения в имени проекта не сохранены. Выйти без сохранения?",dirty:()=>{const i=$("#psName");return !!i&&i.value!==p.name&&S.confirmRenameProject!==false}};
}
function openSettings(){
  const fonts=allFonts();
  const cur=S.font||'JetBrainsMono NF';
  const opts=fonts.map(f=>`<option value="${esc(f.id)}"${f.id===cur?' selected':''}>${esc(f.name)}</option>`).join('');
  const isLight=S.theme==='light';
  const caps=(typeof QF_TARGET_CAPS!=="undefined")?QF_TARGET_CAPS:{swipeNav:false,holdDrag:false,blockMoveButton:false};
  const sec=(t)=>`<div class="frow" style="margin-top:16px;padding-top:12px;border-top:1px solid var(--line)"><b style="font-size:12px;color:var(--dim);text-transform:uppercase;letter-spacing:.04em">${t}</b></div>`;
  const chk=(act,checked,label)=>`<div class="frow" style="margin-top:10px"><label style="display:flex;align-items:flex-start;gap:10px;cursor:pointer"><input type="checkbox" data-act="${act}" ${checked?"checked":""} style="width:auto;margin-top:2px"><span>${label}</span></label></div>`;
  const holdSec=caps.holdDrag?`${sec("Управление")}
  <div class="frow" style="margin-top:10px"><label>Удержание для перетаскивания (мс)</label>
    <div style="display:flex;align-items:center;gap:10px;margin-top:6px">
      <input id="setDragHold" type="range" min="150" max="2000" step="10" value="${S.dragHoldMs||320}" data-act="settings-draghold" style="flex:1">
      <span id="setDragHoldVal" class="mono" style="min-width:52px;text-align:right;color:var(--dim)">${S.dragHoldMs||320}</span>
    </div>
  </div>\n`:``;
  openModal(`<h3>Настройки</h3>
  ${sec("Внешний вид")}
  <div class="frow" style="margin-top:10px"><label>Шрифт</label>
    <div style="display:flex;gap:8px;align-items:center;flex-wrap:wrap;margin-top:6px">
      <select id="setFontSel" data-act="settings-font" style="flex:1;min-width:180px">${opts}</select>
    </div>
    <div style="margin-top:8px"><span data-act="settings-add-font" style="color:var(--acc);cursor:pointer;font-size:13px">+ Добавить шрифт</span></div>
  </div>
  <div class="frow" style="margin-top:10px"><label>Тема</label>
    <div style="display:flex;align-items:center;gap:12px;margin-top:6px">
      <span style="font-size:13px;color:var(${!isLight?'--tx':'--dim'})">Тёмная</span>
      <button class="qf-switch${isLight?' on':''}" data-act="settings-theme" role="switch" aria-checked="${isLight?'true':'false'}" title="Переключить тему"><span class="qf-switch-knob"></span></button>
      <span style="font-size:13px;color:var(${isLight?'--tx':'--dim'})">Светлая</span>
    </div>
  </div>
  ${chk("settings-theme-auto",S.themeAuto!==false,"Автоопределение темы")}
  ${sec("Интерфейс")}
  <div class="frow" style="margin-top:10px;display:flex;gap:8px;flex-wrap:wrap;align-items:center">
    <button class="btn" data-act="uied-open"> Визуальный редактор</button>
  </div>
  <div class="frow" style="margin-top:10px"><label>Время показа уведомлений (мс)</label>
    <div style="display:flex;align-items:center;gap:10px;margin-top:6px">
      <input id="setToastMs" type="range" min="800" max="10000" step="100" value="${S.toastMs||2100}" data-act="settings-toast-ms" style="flex:1">
      <span id="setToastMsVal" class="mono" style="min-width:52px;text-align:right;color:var(--dim)">${S.toastMs||2100}</span>
    </div>
  </div>

  ${sec("Проекты и квесты")}
  ${chk("settings-open-create",!!S.openQuestOnCreate,"Открывать квест сразу после создания")}
  ${chk("settings-auto-open-quest",!!S.autoOpenQuest,"Открывать квест одним нажатием")}
  <div class="frow" style="margin-top:12px"><label>Удаление проектов</label>
    <select data-act="settings-project-delete-mode" style="margin-top:6px;min-width:260px">
      <option value="trash" ${S.projectDeleteMode!=="delete"?"selected":""}>Перемещать в корзину</option>
      <option value="delete" ${S.projectDeleteMode==="delete"?"selected":""}>Удалять сразу</option>
    </select>
  </div>
  <div class="frow" style="margin-top:10px"><label>Хранить проекты в корзине (дней)</label>
    <div style="display:flex;align-items:center;gap:10px;margin-top:6px">
      <input id="setTrashDays" type="number" min="1" max="3650" value="${S.trashDays||30}" data-act="settings-trash-days" style="width:110px">
    </div>
  </div>

  ${holdSec}${sec("Редактор")}
  ${chk("settings-manual-data",!!S.manualData,"Ручной ввод data")}
  ${chk("settings-auto-info",S.autoInfo!==false,"Автодобавлять блок Журнала (info) при добавлении условий")}
  ${chk("settings-clear-undo-on-exit",!!S.clearUndoOnExit,"Очищать недавние изменения (undo/redo) сразу после выхода из приложения")}
  ${sec("Предупреждения")}
  ${chk("settings-confirm-delete",!!S.confirmDelete,"Спрашивать подтверждение перед удалением")}
  ${chk("settings-confirm-duplicate",!!S.confirmDuplicate,"Спрашивать подтверждение перед дублированием")}
  ${chk("settings-confirm-gohome",S.confirmGoHome!==false,"Спрашивать подтверждение перед выходом в главное меню")}
  ${chk("settings-confirm-rename-project",S.confirmRenameProject!==false,"Спрашивать подтверждение перед выходом без сохранения при переименовании проекта")}
  ${chk("settings-confirm-rename-folder",S.confirmRenameFolder!==false,"Спрашивать подтверждение перед выходом без сохранения при переименовании папки")}
  ${chk("settings-confirm-rename-quest",S.confirmRenameQuest!==false,"Спрашивать подтверждение перед выходом без сохранения при переименовании квеста")}
  ${chk("settings-confirm-reset-view",S.confirmResetView!==false,"Спрашивать подтверждение перед сбросом вида")}

  ${sec("Импорт")}
  <div class="frow" style="margin-top:10px"><label>Распознавание сниппетов плагинов при импорте XML</label>
    <select data-act="settings-snippet-match" style="margin-top:6px;min-width:260px">
      <option value="off" ${S.snippetMatchMode==="off"?"selected":""}>Выключено</option>
      <option value="manual" ${S.snippetMatchMode==="manual"?"selected":""}>Вручную (подтверждать)</option>
      <option value="auto" ${S.snippetMatchMode==="auto"?"selected":""}>Автоматически</option>
    </select>
    ${S.snippetMatchMode==="auto"?`<div style="margin-top:10px"><label style="font-size:12px;color:var(--dim)">При неоднозначных совпадениях</label>
    <select data-act="settings-snippet-auto-ambiguous" style="margin-top:6px;min-width:260px">
      <option value="ask" ${S.snippetAutoAmbiguous==="ask"?"selected":""}>Конвертировать однозначные, спорные предложить</option>
      <option value="skip" ${S.snippetAutoAmbiguous==="skip"?"selected":""}>Конвертировать только однозначные</option>
    </select></div>`:""}
  </div>

  ${sec("Настройки")}
  <div class="frow" style="margin-top:10px;display:flex;gap:8px;flex-wrap:nowrap;align-items:center">
    <button class="btn" data-act="settings-export"> Экспорт</button>
    <button class="btn" data-act="settings-import"> Импорт</button>
  </div>

  <div class="dfoot" style="margin-top:22px;display:flex;gap:8px;flex-wrap:wrap;align-items:center">
    <button class="btn danger" data-act="settings-reset-all">Сбросить настройки</button>
    <span style="flex:1"></span>
    <button class="btn primary" data-act="modal-close">Готово</button>
  </div>`, 560);
  S.settingsSeen=true; if(typeof persistSNow==="function")persistSNow(); else try{localStorage.setItem(LS,JSON.stringify(S))}catch(e){}
}
function pickCustomFont(){
  const inp=document.createElement('input');
  inp.type='file'; inp.accept='.woff2,.ttf,.otf,.woff,font/woff2,font/ttf,font/otf';
  inp.onchange=async()=>{
    const file=inp.files&&inp.files[0]; if(!file) return;
    const name=file.name.replace(/\.(woff2?|ttf|otf)$/i,'').trim() || ('CustomFont_'+Date.now());
    const id='user-'+name.replace(/[^A-Za-z0-9_\- ]+/g,'_').slice(0,48);
    const reader=new FileReader();
    reader.onerror=()=>toast('Не удалось прочитать файл шрифта');
    reader.onload=async()=>{
      const dataUrl=String(reader.result||'');
      try{
        const ff=new FontFace(id,`url(${dataUrl})`);
        await ff.load(); document.fonts.add(ff);
      }catch(e){ toast('Не удалось загрузить шрифт: '+(e&&e.message?e.message:e)); return; }
      const list=loadCustomFonts().filter(f=>f.id!==id);
      list.push({id,name,dataUrl});
      if(!saveCustomFonts(list)) return;
      await applyFont(id,true);
      toast('Шрифт добавлен');
      openSettings();
    };
    reader.readAsDataURL(file);
  };
  inp.click();
}
function load(){try{const d=JSON.parse(localStorage.getItem(LS));if(d&&Array.isArray(d.projects))return d}catch(e){}return null}
function snap(){return JSON.stringify({projects:S.projects,pid:S.pid,qid:S.qid})}
function restore(s){_aqHas=false;const d=JSON.parse(s);S.projects=d.projects;S.pid=d.pid;S.qid=d.qid;pruneSel()}
/* Кнопки undo/redo есть в обоих таргетах с теми же id. */
function qfSyncUndoBtns(){const u=document.querySelector("#undoBtn"),r=document.querySelector("#redoBtn");if(u)u.disabled=!undoStack.length;if(r)r.disabled=!redoStack.length}
/* Список названий квестов для datalist гейта (#dl-quest). */
function refreshDlQuest(){const dl=document.querySelector("#dl-quest");if(!dl)return;const p=proj();if(!p)return;try{dl.innerHTML=allQuests(p.tree).map(x=>`<option value="${escA(x.q.title)}">`).join("")}catch(e){}}
/* Отложенные вторичные обновления после точечного коммита: бейдж проблем и
   активная read-only вкладка (XML/Проблемы). Сами инспектор/палитра не трогаются,
   чтобы не красть фокус у редактируемого поля. Target определяет renderIdleUpdates. */
let _qfIdleT=0;
function qfCancelIdle(){if(_qfIdleT){clearTimeout(_qfIdleT);_qfIdleT=0}}
function qfScheduleIdle(){qfCancelIdle();_qfIdleT=setTimeout(()=>{_qfIdleT=0;if(typeof renderIdleUpdates==="function"){try{renderIdleUpdates()}catch(e){console.error("renderIdleUpdates error",e)}}},140)}

let _saveIdle=0,_saveQuotaWarned=false,_folderT=0;
function _qfCancelSaveIdle(){if(_saveIdle){if(typeof cancelIdleCallback==="function")cancelIdleCallback(_saveIdle);else clearTimeout(_saveIdle);_saveIdle=0}}
function _qfSaveIndicator(state,title){const ind=$("#saveInd");if(!ind)return ind;if(state==="busy"){ind.textContent="Сохранение…";ind.classList.add("busy");ind.title=""}else if(state==="ok"){ind.textContent="Сохранено";ind.classList.remove("busy");ind.title=title||""}else if(state==="local"){ind.textContent="Сохранено локально";ind.classList.remove("busy");ind.title=title||""}else if(state==="err"){ind.textContent="Не сохранено";ind.classList.remove("busy");ind.title=title||""}return ind}
function _qfWriteLocal(){
  syncUiState();
  if(ui&&ui._uiedPreview){
    try{
      const raw=localStorage.getItem(LS); const d=raw?JSON.parse(raw):{};
      d.uiState=S.uiState;
      for(const k of (typeof QF_PROGRAM_SETTING_KEYS!=="undefined"?QF_PROGRAM_SETTING_KEYS:[])){ if(S[k]!==undefined) d[k]=S[k]; }
      d.settingsSeen=S.settingsSeen; d.theme=S.theme; d.font=S.font;
      localStorage.setItem(LS,JSON.stringify(d));
      _saveQuotaWarned=false;return true;
    }catch(e){
      if(!_saveQuotaWarned){_saveQuotaWarned=true;toast("Не удалось сохранить настройки локально: хранилище переполнено")}
      _qfSaveIndicator("err","localStorage переполнен");return false;
    }
  }
  try{localStorage.setItem(LS,JSON.stringify(S));_saveQuotaWarned=false;if(typeof qfUndoFlush==="function")qfUndoFlush();return true}
  catch(e){
    let hadUndo=false;
    try{hadUndo=!!localStorage.getItem(LS_UNDO)}catch(_){}
    if(hadUndo){
      try{localStorage.removeItem(LS_UNDO)}catch(_){}
      try{
        localStorage.setItem(LS,JSON.stringify(S));
        _saveQuotaWarned=false;
        if(typeof qfUndoOnQuotaFailure==="function")qfUndoOnQuotaFailure();
        return true;
      }catch(e2){}
    }
    if(typeof qfUndoOnQuotaFailure==="function")qfUndoOnQuotaFailure();
    if(!_saveQuotaWarned){_saveQuotaWarned=true;toast("Не удалось сохранить локально: хранилище переполнено")}
    _qfSaveIndicator("err","localStorage переполнен");return false;
  }
}
function _qfAfterLocalWrite(skipFolder){
  if(ui&&ui._uiedPreview){_qfSaveIndicator("ok");return}
  const p=proj();
  if(p&&p.dir&&!skipFolder){queueFolderSave(p.id,$("#saveInd"));return}
  _qfSaveIndicator("ok");
}
function qfFlushSave(skipFolder){
  clearTimeout(saveT);saveT=0;_qfCancelSaveIdle();
  const ok=_qfWriteLocal();
  if(ok)_qfAfterLocalWrite(skipFolder);
  return ok;
}

/* commit(fn, opts): без opts — полный renderAll (поведение по умолчанию для редких
   структурных/проектных операций). С opts — target-функция renderCommitRegions(o)
   точечно обновляет регионы: block/canvas/head/tree/treeRow/dlQuest/right/sheet/... */
function commit(fn,opts){_aqHas=false;_valCache=null;undoStack.push(snap());if(undoStack.length>60)undoStack.shift();redoStack=[];fn();pruneSel();const p=proj();if(p)p.modified=Date.now();if(typeof qfMarkUndoDirty==="function")qfMarkUndoDirty();save();qfSyncUndoBtns();
if(opts&&typeof renderCommitRegions==="function"){try{renderCommitRegions(opts)}catch(e){console.error("renderCommitRegions error",e);renderAll()}qfScheduleIdle()}
else renderAll()}
const QF_AUTO_INFO_TAGS=new Set(["kill","collect","remove","place","breakblock","craft","mount","consume","pet"]);
function qfAutoAddInfoForCond(q,node,parentUid){
if(!q||!node||!parentUid)return false;
if(typeof S!=="undefined"&&S&&S.autoInfo===false)return false;
if(!QF_AUTO_INFO_TAGS.has(node.tag))return false;
let cur=findBlk(q.steps,parentUid),stepF=null;
while(cur){
if(cur.node.tag==="info")return false;
if(TAGS[cur.node.tag]?.fam==="step"||STEP_TAGS.includes(cur.node.tag)){stepF=cur;break}
cur=cur.parent?findBlk(q.steps,cur.parent.id):null;
}
if(!stepF)return false;
if(!tagAllowedIn(TAGS[stepF.node.tag]?.allow,"info"))return false;
if(!Array.isArray(stepF.node.children))stepF.node.children=[];
const kids=stepF.node.children;
let info=kids.find(x=>x&&x.tag==="info");
if(!info){info=B("info",{},[],"");kids.push(info)}
const norm=a=>JSON.stringify(Object.keys(a||{}).sort().map(k=>[k,a[k]]));
const key=norm(node.attrs||{});
if((info.children||[]).some(c=>c&&c.tag===node.tag&&norm(c.attrs||{})===key))return false;
const copy=B(node.tag,clone(node.attrs||{}),clone(node.children||[]),node.text||"");
walkBlk([copy],x=>x.id=uid());
if(!Array.isArray(info.children))info.children=[];
info.children.push(copy);
return true;
}
function undo(){if(!undoStack.length)return;redoStack.push(snap());restore(undoStack.pop());if(typeof qfMarkUndoDirty==="function")qfMarkUndoDirty();save();renderAll();toast("Отменено")}
function redo(){if(!redoStack.length)return;undoStack.push(snap());restore(redoStack.pop());if(typeof qfMarkUndoDirty==="function")qfMarkUndoDirty();save();renderAll();toast("Повторено")}
function save(skipFolder){
_qfSaveIndicator("busy");
clearTimeout(saveT);_qfCancelSaveIdle();
if(skipFolder){ const ok=_qfWriteLocal(); if(ok) _qfAfterLocalWrite(true); return; }
saveT=setTimeout(()=>{
  saveT=0;
  const run=()=>{ _saveIdle=0; const ok=_qfWriteLocal(); if(ok) _qfAfterLocalWrite(false); };
  if(typeof requestIdleCallback==="function") _saveIdle=requestIdleCallback(run,{timeout:500});
  else _saveIdle=setTimeout(run,0);
},250);
}
function queueFolderSave(pid,ind){
const gen=++folderSaveGen;
clearTimeout(_folderT);
_folderT=setTimeout(()=>{
  _folderT=0;
  if(gen!==folderSaveGen)return;
  folderSaveChain=folderSaveChain.then(async()=>{
    if(gen!==folderSaveGen)return true;
    const p=S.projects.find(x=>x.id===pid);if(!p||!p.dir)return true;
    try{await syncProjectFolder(p);return true}catch(e){return false}
  }).catch(()=>false);
  folderSaveChain.then(ok=>{
    if(gen!==folderSaveGen)return;
    if(ind){ind.textContent=ok?"Сохранено":"Сохранено локально";ind.title=ok?"":"Не удалось записать файлы в папку проекта — изменения сохранены в браузере";ind.classList.remove("busy")}
    if(!ok)toast("Не удалось записать в папку проекта — сохранено локально");
  });
},500);
}
function projectPaths(tree){const dirs=[],quests=[];(function walk(arr,segs){for(const n of arr){if(n.type==="folder"){const ns=[...segs,n.name];dirs.push(ns.join("/"));walk(n.children,ns)}else quests.push({path:[...segs,n.file].join("/"),node:n})}})(tree,[]);return{dirs,quests}}
async function syncProjectFolder(p){
const {dirs,quests}=projectPaths(p.tree);
const diag=[];
const files=quests.map(x=>({path:x.path,text:questXML(x.node,diag)}));
pluginLogExportDiag(diag);
const _coll=[];
for(const f of pluginQuestFilesForProject(p,{collisions:_coll})){
if(files.some(x=>x.path===f.path)){const ex=files.find(x=>x.path===f.path);if(ex)ex.text=f.data;}
else files.push({path:f.path,text:f.data});
const parts=f.path.split("/").filter(Boolean);parts.pop();let acc="";for(const part of parts){acc=acc?acc+"/"+part:part;if(!dirs.includes(acc))dirs.push(acc)}
}
if(_coll.length)console.info(pluginExportCollisionText(_coll));
const projectMetaPath=".questforge/project.json";
const _qfTreeManifest=(arr)=>(arr||[]).map(n=>{ if(!n||typeof n!=="object") return null; if(n.type==="folder") return {type:"folder",id:n.id,name:n.name,children:_qfTreeManifest(n.children)}; return {type:"quest",id:n.id,file:n.file,title:n.title,npc:n.npc,daily:!!n.daily,gate:n.gate||"",music:n.music||""}; });
const metaStable=JSON.stringify({format:"questforge-project",version:2,project:{id:p.id,name:p.name,plugins:Array.isArray(p.plugins)?p.plugins:[],tree:_qfTreeManifest(p.tree)},bundledPlugins:(ui.exportIncludePlugins!==false)?bundledPluginsForProject(p):[]});
const metaText=JSON.stringify({format:"questforge-project",version:2,exportedAt:new Date().toISOString(),project:sanitizeProjectForExport(p),bundledPlugins:(ui.exportIncludePlugins!==false)?bundledPluginsForProject(p):[]},null,2);
files.push({path:projectMetaPath,text:metaText,_stable:metaStable});
if(!dirs.includes(".questforge")) dirs.push(".questforge");
const desired=new Set(files.map(f=>f.path));
const stale=(p.diskFiles||[]).filter(x=>!desired.has(x));
const cache=(p._diskCache&&typeof p._diskCache==="object")?p._diskCache:{};
const changed=files.filter(f=>cache[f.path]!==(f._stable||f.text));
const writeFiles=changed.map(f=>({path:f.path,text:f.text}));
if(writeFiles.length||stale.length){
if(window.QF&&typeof window.QF.saveProjectFolder==="function"){
await window.QF.saveProjectFolder(p.dir,writeFiles,dirs,stale);
}else{
const T=window.__TAURI__;
if(!T?.fs?.writeFile)throw new Error("fs unavailable");
const sep=p.dir.includes("\\")&&!p.dir.includes("/")?"\\":"/";
const base=p.dir.replace(/[\\/]+$/,"");
const abs=rel=>base+sep+String(rel).split("/").filter(Boolean).join(sep);
if(T.fs.mkdir)for(const d of dirs)await T.fs.mkdir(abs(d),{recursive:true});
const enc=new TextEncoder();
for(const f of writeFiles)await T.fs.writeFile(abs(f.path),enc.encode(f.text));
if(T.fs.remove)for(const s of stale){try{await T.fs.remove(abs(s))}catch(e){}}
}
}
p.diskFiles=files.map(f=>f.path);
const nextCache={}; for(const f of files) nextCache[f.path]=f._stable||f.text;
Object.defineProperty(p,"_diskCache",{value:nextCache,configurable:true,writable:true,enumerable:false});
}
const proj=()=>S.projects.find(p=>p.id===S.pid)||S.projects[0];
const kidsOf=n=>n.type==="folder"?n.children:n.type==="quest"?n.steps:(n.children||[]);
function findIn(arr,id,parent=null){for(let i=0;i<arr.length;i++){const n=arr[i];if(n.id===id)return{node:n,arr,idx:i,parent};const r=findIn(kidsOf(n),id,n);if(r)return r}return null}
const findTree=id=>findIn(proj().tree,id);
const findBlk=(arr,id)=>findIn(arr,id);
function activeQuest(){if(_aqHas)return _aqCache;const p=proj();let q=null;if(p&&S.qid){const f=findIn(p.tree,S.qid);q=f&&f.node.type==="quest"?f.node:null}_aqCache=q;_aqHas=true;return q}
function allQuests(tree,arr=[],path=[]){for(const n of tree){if(n.type==="folder")allQuests(n.children,arr,[...path,n.name]);else if(n.type==="quest")arr.push({q:n,path})}return arr}
function questPath(qid){const f=allQuests(proj().tree).find(x=>x.q.id===qid);return f?f.path:[]}
function isDesc(a,b){const f=findBlk(activeQuest().steps,a);return f?!!findBlk(kidsOf(f.node),b):false}
function walkBlk(arr,fn){for(const n of arr){fn(n);if(n.children)walkBlk(n.children,fn)}}
function qfStepIdForBlock(q,uid){if(!q||!uid)return"";let cur=findBlk(q.steps||[],uid),g=0;while(cur&&g++<100){const n=cur.node;if(TAGS[n.tag]?.fam==="step"||STEP_TAGS.includes(n.tag))return String(n.attrs?.id||"");cur=cur.parent?findBlk(q.steps||[],cur.parent.id):null}return""}
function renameQuestRefs(oldTitle,newTitle){if(!oldTitle||oldTitle===newTitle)return;const p=proj();if(!p)return;
for(const{q}of allQuests(p.tree)){if(q.gate&&q.gate.quest===oldTitle)q.gate.quest=newTitle;
walkBlk(q.steps,n=>{const d=TAGS[n.tag];if(!d)return;for(const a of d.attrs)if((a.t==="quest"||a.pt==="quest")&&n.attrs[a.k]===oldTitle)n.attrs[a.k]=newTitle})}}
function uniqStepId(q,base){let i=1,id=base;const ids=new Set(q.steps.map(s=>s.attrs.id));while(ids.has(id))id=base+"_"+(++i);return id}
function cloneIds(n){const c=clone(n);walkBlk([c],x=>x.id=uid());return c}
const folderIco='<svg class="fic" viewBox="0 0 16 16"><path d="M1.5 3.5h5l1.5 2h6.5v7h-13z" fill="none" stroke="currentColor" stroke-width="1.3" stroke-linejoin="round"/></svg>';
const fileIco='<svg class="fic" viewBox="0 0 16 16"><path d="M4 1.5h5.5L12.5 4.5v10h-8.5z M9.5 1.5v3h3" fill="none" stroke="currentColor" stroke-width="1.3" stroke-linejoin="round"/></svg>';
const hexIco='<svg class="hexico" viewBox="0 0 12 12"><path d="M3 1h6l3 5-3 5H3L0 6z" fill="currentColor" opacity=".85"/></svg>';
const _pluginExportDiag=[];
const _pluginExportCollisions=[];

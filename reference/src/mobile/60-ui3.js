/* ЭКСПОРТ */
function pluginQuestFilesForProject(p,opts={}){
const out=[];const includeAll=!!opts.includeAll;const sub=pluginExportSubdir();const names=[];const seenNames=new Set();
for(const r of ensureProjectPlugins(p||{})){if(r&&r.name&&!seenNames.has(r.name)){seenNames.add(r.name);names.push(r.name)}}
for(const pl of PLUGINS){if(seenNames.has(pl.name))continue; if(pl.global&&isGlobalPluginActiveForProject(p,pl.name)){seenNames.add(pl.name);names.push(pl.name);continue;} if(countPluginUsage(p,pl.name)>0){seenNames.add(pl.name);names.push(pl.name)}}
for(const name of names){
if(!includeAll && !projectPluginExportEnabled(p,name))continue;
const pl=PLUGINS.find(x=>x.name===name);if(!pl)continue;
const qfs=pluginQuestExportFiles(pl);if(!qfs.length)continue;
for(const f of qfs){out.push({path:sub+"/"+safeName(pl.name)+"/"+f.path,data:f.data,plugin:pl.name,src:f.src});if(f.renamedFrom&&opts.collisions)opts.collisions.push({plugin:pl.name,from:f.renamedFrom,to:f.path,src:f.src})}
}
const seen=new Map();for(const f of out)seen.set(f.path,f);return [...seen.values()];
}
function exportPluginChoices(p){
const out=[];const seen=new Set();
for(const r of ensureProjectPlugins(p||{})){
if(!r||!r.name||seen.has(r.name))continue;seen.add(r.name);
const pl=PLUGINS.find(x=>x.name===r.name);
const qfs=pl?pluginQuestExportFiles(pl):[];
out.push({name:r.name,version:r.version||pl?.version||"0.0.0",installed:!!pl,questCount:qfs.length,quests:qfs.map(x=>x.path),enabled:projectPluginExportEnabled(p,r.name),used:countPluginUsage(p,r.name)>0,scope:pl?(pluginIsBuiltin(pl)?"builtin":pl.global?"global":"local"):"local",locked:pluginIsBuiltin(pl),bundled:pluginIsBundled(pl)});
}
for(const pl of PLUGINS){
if(seen.has(pl.name))continue;
seen.add(pl.name);
const qfs=pluginQuestExportFiles(pl);
const auto=!!projectPluginRef(p,pl.name)||(pl.global&&isGlobalPluginActiveForProject(p,pl.name))||countPluginUsage(p,pl.name)>0;
out.push({name:pl.name,version:pl.version||"0.0.0",installed:true,questCount:qfs.length,quests:qfs.map(x=>x.path),enabled:auto?projectPluginExportEnabled(p,pl.name):false,used:countPluginUsage(p,pl.name)>0,scope:pluginIsBuiltin(pl)?"builtin":pl.global?"global":"local",locked:pluginIsBuiltin(pl),bundled:pluginIsBundled(pl)});
}
return out;
}
function sanitizeProjectForExport(p){
  return JSON.parse(JSON.stringify(p,(k,v)=>{
    if(k==="dir"||k==="diskFiles") return undefined;
    return v;
  }));
}
function bundledPluginsForProject(p){
  const out=[]; const seen=new Set();
  const add=(pl)=>{ if(!pl||seen.has(pl.name)) return; seen.add(pl.name);
    out.push({
      name:pl.name, version:pl.version||"0.0.0", origin:pluginOrigin(pl), global:!!pl.global,
      manifest:pl.manifest||null,
      questFiles:pl.questFiles||{},
    });
  };
  for(const pl of PLUGINS){
    if(!pl) continue;
    const used=countPluginUsage(p,pl.name)>0 || !!projectPluginRef(p,pl.name) || (pl.global && isGlobalPluginActiveForProject(p,pl.name)) || pluginIsBuiltin(pl);
    if(used) add(pl);
  }
  return out;
}
function exportProjectJSON(){
  const p=proj(); if(!p){toast("Нет открытого проекта"); return;}
  const includePlugins = ui.exportIncludePlugins!==false;
  const data={
    format:"questforge-project",
    version:2,
    exportedAt:new Date().toISOString(),
    project:sanitizeProjectForExport(p),
    bundledPlugins: includePlugins ? bundledPluginsForProject(p) : []
  };
  download(safeName(p.name||"project")+".qfproject.json", new Blob([JSON.stringify(data,null,2)],{type:"application/json"}));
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
  for(const k of ["disabledGlobalPlugins","enabledGlobalPlugins","globalSeen"]) if(Array.isArray(projIn[k])) out[k]=projIn[k];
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
function _snipNorm(s){return String(s??"").replace(/\r\n?/g,"\n").trim();}
function _snipIsPlaceholder(v){const m=/^\{([^{}\s]+)\}$/.exec(String(v??"").trim()); return m?m[1]:null;}
function _snipTemplateFromExpand(expand){
  const src=_snipNorm(expand);
  if(!src) return null;
  try{
    const doc=new DOMParser().parseFromString(`<r>${src}</r>`,"application/xml");
    if(!doc || doc.querySelector("parsererror")) return null;
    const root=doc.documentElement;
    const els=[...root.children];
    if(!els.length) return null;
    for(const n of root.childNodes){ if(n.nodeType===3 && String(n.nodeValue||"").trim()) return null; }
    return els;
  }catch(e){ return null; }
}
function _snipMatchNodeToTemplate(node, tplEl, attrKeys){
  if(!node||!tplEl) return null;
  if(node.tag!==tplEl.localName) return null;
  const out={};
  const tplAttrs=[...tplEl.attributes];
  const nodeAttrs={...(node.attrs||{})};
  for(const a of tplAttrs){
    const k=a.name; const tv=a.value;
    const ph=_snipIsPlaceholder(tv);
    if(ph){ if(attrKeys && !attrKeys.has(ph)) return null; out[ph]=nodeAttrs[k]??""; delete nodeAttrs[k]; }
    else { if(String(nodeAttrs[k]??"")!==String(tv)) return null; delete nodeAttrs[k]; }
  }
  for(const k of Object.keys(nodeAttrs)){ if(String(nodeAttrs[k]??"")!=="") return null; }
  const tplText=_snipNorm(tplEl.textContent||"");
  const nodeText=_snipNorm(node.text||"");
  const tplChildren=[...tplEl.children];
  if(tplChildren.length===0){
    const ph=_snipIsPlaceholder(tplText);
    if(ph){ if(attrKeys && !attrKeys.has(ph)) return null; out[ph]=node.text||""; }
    else { if(nodeText!==tplText) return null; }
    if((node.children||[]).length) return null;
    return out;
  } else {
    if(nodeText) return null;
    const kids=node.children||[];
    if(kids.length!==tplChildren.length) return null;
    for(let i=0;i<tplChildren.length;i++){
      const m=_snipMatchNodeToTemplate(kids[i],tplChildren[i],attrKeys);
      if(!m) return null;
      for(const [mk,mv] of Object.entries(m)){ if(out[mk]!==undefined && String(out[mk])!==String(mv)) return null; out[mk]=mv; }
    }
    return out;
  }
}
function _snipMatchSequence(nodes, start, tplEls, attrKeys){
  if(start + tplEls.length > nodes.length) return null;
  const out={};
  for(let i=0;i<tplEls.length;i++){
    const m=_snipMatchNodeToTemplate(nodes[start+i], tplEls[i], attrKeys);
    if(!m) return null;
    for(const [mk,mv] of Object.entries(m)){ if(out[mk]!==undefined && String(out[mk])!==String(mv)) return null; out[mk]=mv; }
  }
  return out;
}
function _snipBuildPluginNode(plugin, block, attrs){
  const tag=pluginTagName(plugin.name,block.name);
  const node=B(tag,{} ,[], "");
  node.plugin=plugin.name; node.pblock=block.name; node.pver=plugin.version||"";
  const d=TAGS[tag];
  const base = pluginDefaultAttrs(tag);
  for(const k of Object.keys(base)) node.attrs[k]=base[k];
  for(const [k,v] of Object.entries(attrs||{})) node.attrs[k]=String(v);
  node.children=[]; node.text="";
  if(!d) syncPluginTags();
  return node;
}
function _snipFindMatchesInNodes(nodes, ctx){
  const out=[];
  let i=0;
  while(i<(nodes||[]).length){
    const n=nodes[i];
    const candidates=[];
    for(const {plugin,block} of allPluginBlocks()){
      if(!block||typeof block.expand!=="string") continue;
      const tplEls=_snipTemplateFromExpand(block.expand);
      if(!tplEls || !tplEls.length) continue;
      const attrKeys=new Set((block.attrs||[]).map(a=>a.key));
      const cap=_snipMatchSequence(nodes,i,tplEls,attrKeys);
      if(!cap) continue;
      candidates.push({index:i,count:tplEls.length,nodes:nodes.slice(i,i+tplEls.length),node:n,plugin,block,attrs:cap});
    }
    if(candidates.length){
      const uniqueKey=(c)=>c.plugin.name+"\u0000"+c.block.name+"\u0000"+c.count+"\u0000"+JSON.stringify(c.attrs||{});
      const uniq=[]; const seen=new Set();
      for(const c of candidates){ const k=uniqueKey(c); if(seen.has(k)) continue; seen.add(k); uniq.push(c); }
      out.push({index:i,count:uniq[0].count,node:n,candidates:uniq,ambiguous:uniq.length>1,close:false});
      i += uniq[0].count;
      continue;
    }
    // soft/close match (manual only use): same root tag shape, but attrs/content differ
    let close=null;
    for(const {plugin,block} of allPluginBlocks()){
      if(!block||typeof block.expand!=="string") continue;
      const tplEls=_snipTemplateFromExpand(block.expand);
      if(!tplEls || tplEls.length!==1) continue;
      const tpl=tplEls[0];
      if(!n || n.tag!==tpl.localName) continue;
      // same tag, but not exact -> close candidate
      const attrKeys=new Set((block.attrs||[]).map(a=>a.key));
      const cap={};
      for(const a of (block.attrs||[])){ cap[a.key]= (n.attrs&&n.attrs[a.key])!=null ? String(n.attrs[a.key]) : (a.default??""); }
      close={index:i,count:1,nodes:[n],node:n,plugin,block,attrs:cap};
      break;
    }
    if(close){ out.push({index:i,count:1,node:n,candidates:[close],ambiguous:false,close:true}); i += 1; continue; }
    if(n && Array.isArray(n.children) && n.children.length){
      const childMatches=_snipFindMatchesInNodes(n.children,ctx);
      for(const cm of childMatches){ cm.parentNode=n; out.push(cm); }
    }
    i++;
  }
  return out;
}
function _snipApplyMatchesToArray(arr, matches){
  if(!Array.isArray(arr)||!matches.length) return 0;
  const list=[...matches].sort((a,b)=>b.index-a.index);
  let applied=0;
  for(const m of list){
    const cand=m.chosen||m.candidates?.[0];
    if(!cand) continue;
    if(m.index<0 || m.index+cand.count>arr.length) continue;
    let ok=true;
    for(let i=0;i<cand.count;i++){ if(arr[m.index+i]!==cand.nodes[i]) { ok=false; break; } }
    if(!ok) continue;
    arr.splice(m.index, cand.count, _snipBuildPluginNode(cand.plugin,cand.block,cand.attrs));
    applied++;
  }
  return applied;
}
function _snipLabel(m){
  const c=m.chosen||m.candidates?.[0]; if(!c) return "?";
  return `${c.plugin.name}/${c.block.name} ← ${c.count>1?`${c.count} блоков`: `<${c.node.tag}>`}`;
}
let _snipPending=null;
function _snipEsc(s){return String(s??"").replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;").replace(/"/g,"&quot;")}
function openSnippetMatchModal(pending){
  _snipPending=pending;
  const rows=pending.items.map((m,i)=>{
    const c=m.chosen||m.candidates?.[0];
    const title=`${_snipEsc(c?.plugin?.name||"?")}/${_snipEsc(c?.block?.name||"?")}`;
    const where=`${_snipEsc(m.quest?.title||m.quest?.file||"?")}`;
    const what=m.count>1?`${m.count} блоков подряд`:`&lt;${_snipEsc(m.node?.tag||"?")}&gt;`;
    const amb = m.ambiguous ? `<div class="fhint">Неоднозначно: ${m.candidates.map((cc,ci)=>`<label style="display:inline-flex;gap:4px;margin-right:10px"><input type="radio" name="snipamb${i}" data-act="snip-amb" data-i="${i}" data-c="${ci}" ${ci===0?"checked":""}>${_snipEsc(cc.plugin.name)}/${_snipEsc(cc.block.name)}</label>`).join("")}</div>` : (m.close?`<div class="fhint" style="color:var(--warn,#f6c36a)">Близкое совпадение</div>`:"");
    const attrs = c?.attrs||{};
    const keys = Object.keys(attrs);
    const cur = (m.node&&m.node.attrs)||{};
    const diff = keys.length ? keys.map(k=>{const nv=String(attrs[k]??""); const ov=String(cur[k]??""); const changed=ov!==nv; return `<div class="fhint" style="margin-left:10px">${_snipEsc(k)}: ${changed?`<span style="color:var(--warn,#f6c36a)">${_snipEsc(ov||"∅")} → ${_snipEsc(nv||"∅")}</span>`:`${_snipEsc(nv||"∅")}`}</div>`;}).join("") : `<div class="fhint" style="margin-left:10px">(без атрибутов)</div>`;
    const checked = m.close ? false : (!m.ambiguous || pending.mode==="ambiguous");
    return `<label style="display:flex;gap:8px;align-items:flex-start;margin:8px 0;cursor:pointer"><input type="checkbox" data-act="snip-pick" data-i="${i}" ${checked?"checked":""} style="margin-top:3px"><div><div><b>${title}</b> <span class="mono">${what}</span></div><div class="fhint">Квест: ${where}</div>${amb}<details style="margin-top:4px"><summary class="fhint" style="cursor:pointer">Атрибуты</summary>${diff}</details></div></label>`;
  }).join("");
  const head = pending.mode==="ambiguous"
    ? `<h3>Неоднозначные сниппеты</h3>`
    : `<h3>Найдены сниппеты плагинов</h3>`;
  openModal(`${head}<div style="max-height:50vh;overflow:auto;margin-top:8px">${rows||'<div class="fhint">Нет совпадений</div>'}</div>
  <div class="dfoot"><button class="btn ghost" data-act="modal-close">Пропустить</button><button class="btn primary" data-act="snip-apply">Применить выбранные</button></div>`,true);
}
function _snipCollectMatches(p){
  syncPluginTags();
  const matches=[];
  for(const q of allQuests(p.tree||[])){
    const ms=_snipFindMatchesInNodes(q.q.steps, {project:p,quest:q.q});
    for(const m of ms) matches.push({quest:q.q, ...m, selected:!m.ambiguous, chosenIndex:0});
  }
  return matches;
}
function applySnippetRecognitionToProject(p, opts={}){
  const mode=opts.mode||S.snippetMatchMode||"manual";
  if(mode==="off") return {applied:0,found:0};
  let matches=_snipCollectMatches(p);
  if(!matches.length) return {applied:0,found:0};
  const modeIsManual = (mode==="manual");
  if(!modeIsManual) matches = matches.filter(m=>!m.close);
  if(!matches.length) return {applied:0,found:0};
  const unamb = matches.filter(m=>!m.ambiguous && !m.close);
  const amb = matches.filter(m=>m.ambiguous && !m.close);
  const close = matches.filter(m=>m.close);

  const applyChosen=(list)=>{
    let applied=0;
    for(const q of allQuests(p.tree||[])){
      const ms=list.filter(m=>m.quest===q.q && !m.parentNode);
      applied += _snipApplyMatchesToArray(q.q.steps, ms);
    }
    for(const m of list.filter(x=>x.parentNode)) applied += _snipApplyMatchesToArray(m.parentNode.children||[], [m]);
    return applied;
  };

  if(mode==="manual"){
    openSnippetMatchModal({project:p,mode:"manual",items:matches,applyChosen});
    return {applied:0,found:matches.length,pending:true};
  }

  // auto
  for(const m of unamb) m.chosen=m.candidates[0];
  let applied = applyChosen(unamb);
  const autoAmb = (S.snippetAutoAmbiguous==="skip") ? "skip" : "ask";
  if(amb.length && autoAmb==="ask"){
    _snipPending={project:p,mode:"ambiguous",items:amb,applyChosen,alreadyApplied:applied};
    openSnippetMatchModal(_snipPending);
    return {applied,found:matches.length,pending:true};
  }
  const total=applied;
  if(total || amb.length) toast(`Распознано сниппетов: ${total}${amb.length?` · неоднозначных пропущено: ${amb.length}`:""}`);
  return {applied:total,found:matches.length};
}


function installBundledPluginsFromProject(data){
  const list = Array.isArray(data?.bundledPlugins) ? data.bundledPlugins : [];
  if(!list.length) return {installed:0,skipped:0};
  const missing = list.filter(x=>x && x.name && !PLUGINS.find(p=>p.name===x.name));
  if(!missing.length) return {installed:0,skipped:0};
  const names = missing.map(x=>`${x.name} v${x.version||"?"}`).slice(0,15).join("\n• ");
  const more = missing.length>15 ? `\n• ... и ещё ${missing.length-15}` : "";
  const ok = window.confirm(`В файле проекта есть плагины (${missing.length}), которых нет у вас:\n• ${names}${more}\n\nУстановить недостающие плагины из файла проекта?`);
  if(!ok) return {installed:0,skipped:missing.length};
  let installed=0;
  for(const bp of missing){
    try{
      const man = bp.manifest && typeof bp.manifest==="object" ? bp.manifest : null;
      if(!man) continue;
      const parsed = validatePluginManifest(man, `project:${bp.name}`);
      if(!parsed.valid){ parsed.errors.forEach(m=>pluginDiag("error",bp.name||"",m,"project import")); continue; }
      const m=parsed.manifest;
      const questFiles = (bp.questFiles && typeof bp.questFiles==="object") ? bp.questFiles : {};
      PLUGINS.push({name:m.name,version:m.version,author:m.author,description:m.description,manifest:m,blocks:m.blocks,quests:m.quests.slice(),questFiles,dir:null,source:"project-import",folder:"",installedAt:Date.now(),global:!!bp.global,origin:"user"});
      installed++;
    }catch(e){ pluginDiag("error",bp?.name||"", "Не удалось установить плагин из проекта: "+(e?.message||e)); }
  }
  if(installed){ rebuildPluginIndex(); savePluginStorage(); }
  return {installed,skipped:missing.length-installed};
}
function importProjectJSONFromText(text,fileName){
  let data; try{data=JSON.parse(String(text||"").replace(/^\uFEFF/,""))}catch(e){toast("Не удалось прочитать JSON проекта"); return;}
  const p=normalizeImportedProject(data);
  if(!p){toast("Это не проект Quest Master"); return;}
  if(S.projects.some(x=>x.id===p.id)) p.id=uid();
  if(S.projects.some(x=>x.name===p.name)) p.name = p.name + " (импорт)";
  const plugRes = installBundledPluginsFromProject(data);
  ensureProjectPlugins(p); ensureProjectGlobalPluginState(p);
  if(S.snippetMatchMode!=="off") applySnippetRecognitionToProject(p,{mode:S.snippetMatchMode,interactive:true});
  S.projects.push(p); S.pid=p.id; S.qid=allQuests(p.tree)[0]?.q.id||null; sel=null; undoStack=[]; redoStack=[]; view="editor"; ui.mtab="tree"; closeSheet(); save(true); renderAll();
  const plugMsg = plugRes.installed ? ` · плагинов установлено: ${plugRes.installed}` : "";
  toast(`Импортирован проект: ${p.name}${plugMsg}`);
}
function openImportProjectInput(){
  const inp=document.createElement("input"); inp.type="file"; inp.accept=".json,.qfproject.json,application/json";
  inp.onchange=async()=>{
    const f=inp.files&&inp.files[0]; if(!f) return;
    let text=""; try{text=await f.text()}catch(e){toast("Не удалось прочитать файл"); return;}
    importProjectJSONFromText(text,f.name);
  };
  inp.click();
}
function exportFiles(opts={}){const p=proj();const files=[];const diag=_pluginExportDiag;diag.length=0;_pluginExportCollisions.length=0;(function walk(arr,path){for(const n of arr){if(n.type==="folder"){const fp=path+n.name+"/";files.push({path:fp,data:""});walk(n.children,fp)}else files.push({path:path+n.file,data:questXML(n,diag)})}})(p.tree,"");
const pfiles=pluginQuestFilesForProject(p,{...opts,collisions:_pluginExportCollisions});for(const f of pfiles){if(!files.some(x=>x.path===f.path))files.push({path:f.path,data:f.data})}
if(opts.includeJSON!==false)files.push({path:".questforge/project.json",data:JSON.stringify({format:"questforge-project",version:2,exportedAt:new Date().toISOString(),project:sanitizeProjectForExport(p),bundledPlugins:(ui.exportIncludePlugins!==false)?bundledPluginsForProject(p):[]},null,2)});
return files}
function exportProjectZip(opts={}){const p=proj();if(!p){toast("Нет открытого проекта");return}
 const files=exportFiles(opts);if(!files.length){toast("Проект пуст — нечего экспортировать");return}
 const errTxt=pluginExportErrorText(_pluginExportDiag);const collTxt=pluginExportCollisionText(_pluginExportCollisions);
 const go=()=>{download(safeName(p.name||"project")+".zip",zipStore(files));if(collTxt)console.info(collTxt)};
 if(errTxt){openConfirm("Ошибка экспорта плагинов",errTxt+"\n\nЭкспорт будет содержать пометки об ошибках в местах блоков.","Скачать с пометками",go);return}
 go()}
function exportDstPath(){return ui.exportDst==="android"?"Android/data/com.mindblocks.blocks/files/Quests":"Документы/Cube Story/Quests"}
function openExport(){const p=proj();const files=exportFiles();const xmls=files.filter(f=>f.path.toLowerCase().endsWith(".xml")); const metas=files.filter(f=>!f.path.endsWith("/")&&!f.path.toLowerCase().endsWith(".xml"));
const choices=exportPluginChoices(p);
const collHTML=_pluginExportCollisions.length?`<div class="regnote" style="margin-top:10px"><b>Переименованы квесты плагинов</b>${_pluginExportCollisions.map(c=>`<div class="fhint">• ${esc(c.plugin)}: <span class="mono">${esc(c.from)}</span> → <span class="mono">${esc(c.to)}</span></div>`).join("")}</div>`:"";
const plugHTML=choices.length?`<div class="regnote" style="margin-top:10px"><b>Квесты плагинов</b>${choices.map(c=>`<label style="display:flex;gap:10px;align-items:center;margin:8px 0;cursor:pointer"><input type="checkbox" data-act="export-plugin-toggle" data-name="${escA(c.name)}" ${c.enabled?"checked":""} ${(!c.installed||!c.questCount||c.locked)?"disabled":""} style="width:18px;height:18px;min-width:18px;flex:0 0 18px;margin:0;accent-color:var(--acc)"><div style="min-width:0;flex:1"><div style="display:flex;flex-wrap:wrap;gap:4px 6px;align-items:center"><b>${esc(c.name)}</b> <span class="mono" style="white-space:nowrap">v${esc(c.version)}</span>${c.scope==="builtin"?` <span class="plgtag" style="color:var(--acc,#8ab4ff)">встроенный</span>`:c.scope==="global"?` <span class="plgtag">глобальный</span>`:""}${c.bundled&&c.scope!=="builtin"?` <span class="plgtag">в комплекте</span>`:""}${!c.installed?` <span class="plgtag">не установлен</span>`:""}${!c.questCount?` <span class="plgtag">нет квестов</span>`:` <span class="plgtag">${c.questCount} квест.</span>`}</div>${c.quests.length?`<div class="fhint">${c.quests.map(esc).join(", ")}</div>`:""}</div></label>`).join("")}</div>`:"";
 openModal(`<h3>⇩ Экспорт «${esc(p.name)}»</h3>
 ${plugHTML}
 <label style="display:flex;gap:10px;align-items:center;margin:10px 0;cursor:pointer"><input type="checkbox" data-act="export-include-plugins" ${ui.exportIncludePlugins!==false?"checked":""} style="width:18px;height:18px;min-width:18px;flex:0 0 18px;margin:0;accent-color:var(--acc)"><div style="min-width:0;flex:1"><b>Включать плагины в JSON проекта</b></div></label>
 <pre class="xml exptree">${esc(qfProjectTreeText(p.name, files.map(f=>f.path)))}</pre>
 <p style="font-size:12px;color:var(--dim)">${xmls.length} XML · ${files.length-xmls.length-metas.length} папок · ${metas.length} служебн.</p>
 ${collHTML}
 ${pluginExportDiagHTML(_pluginExportDiag)}
 <div class="dfoot"><button class="btn" data-act="export-project-json">⇩ Только JSON</button><button class="btn" data-act="export-xml-zip">⇩ Только XML (ZIP)</button><button class="btn primary" data-act="export-zip">⇩ JSON + XML (ZIP)</button></div>`)}
function confirmResetView(fn){
  if(S.confirmResetView===false){fn();return;}
  openLayerConfirm("Сбросить вид?","Настройки вида будут сброшены к значениям по умолчанию.","Сбросить",fn,null,"danger");
}

/* ══════════ ПЛАГИНЫ ══════════ */
const PLUGIN_STORE_KEY="questforge_plugins_v1";
/*QF-BUNDLED-PLUGINS-BEGIN*/
const BUNDLED_PLUGINS=[];
/*QF-BUNDLED-PLUGINS-END*/
const PLUGIN_MANIFEST_NAMES=["manifest.yaml","manifest.yml","plugin.yaml","plugin.yml"];
const PLUGIN_ATTR_TYPES=["text","number","decimal","select","item","mob","npc","recipe","quest","step","ui","color","sprite"];
const PLUGIN_ATTR_ALIASES={string:"text",str:"text",text:"text",number:"number",int:"number",integer:"number",decimal:"decimal",float:"decimal",double:"decimal",select:"select",enum:"select",dropdown:"select",list:"select",item:"item",mob:"mob",npc:"npc",recipe:"recipe",quest:"quest",step:"step",ui:"ui",color:"color",sprite:"sprite"};
const PLUGINS=[];
const PLUGIN_BLOCK_INDEX=new Map();
const PLUGIN_DIAG=[];
let PLUGIN_DIR="";
function pluginOrigin(pl){return (pl&&pl.origin)||"user"}
function pluginIsBuiltin(pl){return pluginOrigin(pl)==="builtin"}
function pluginIsBundledGlobal(pl){return pluginOrigin(pl)==="bundled-global"}
function pluginIsBundled(pl){return pluginIsBuiltin(pl)||pluginIsBundledGlobal(pl)}
function pluginOriginLabel(pl){if(pluginIsBuiltin(pl))return"встроенный";if(pluginIsBundledGlobal(pl))return"глобальный (в комплекте)";return pl&&pl.global?"глобальный":"локальный"}
function pluginDiag(level,plugin,msg,file){
const d={level:level==="error"?"error":"warn",plugin:plugin||"",msg:String(msg||""),file:file||"",ts:Date.now()};
PLUGIN_DIAG.push(d);if(PLUGIN_DIAG.length>300)PLUGIN_DIAG.shift();
try{console[level==="error"?"error":"warn"]("[QuestForge][плагины] "+(d.plugin?d.plugin+": ":"")+d.msg+(d.file?" ("+d.file+")":""))}catch(e){}
}
function normalizePluginAttrType(t){const s=String(t??"text").trim().toLowerCase();return PLUGIN_ATTR_ALIASES[s]||""}
function parsePluginAttr(raw,bi,ai,blockName,errors,warnings){
const where=`Блок «${blockName}», атрибут #${ai+1}`;
if(!raw||typeof raw!=="object"||Array.isArray(raw)){errors.push(`${where}: должен быть объектом`);return null}
const key=String(raw.key??raw.k??"").trim();
if(!key){errors.push(`${where}: не задан key`);return null}
if(/[\s{}]/.test(key)){errors.push(`${where} («${key}»): key не должен содержать пробелы и фигурные скобки`);return null}
const typeRaw=raw.type??raw.t??"text";
const type=normalizePluginAttrType(typeRaw);
if(!type){errors.push(`${where} «${key}»: неизвестный тип «${String(typeRaw)}» (допустимо: ${PLUGIN_ATTR_TYPES.join(", ")})`);return null}
let opts=[];
if(raw.options!==undefined&&raw.options!==null){
if(Array.isArray(raw.options))opts=raw.options.map(x=>String(x));
else if(typeof raw.options==="string")opts=raw.options.split("|").map(x=>x.trim());
else errors.push(`${where} «${key}»: options должен быть массивом или строкой через |`);
}
if(type==="select"&&!opts.length)errors.push(`${where} «${key}»: для типа select нужен непустой options`);
const def=raw.default===undefined||raw.default===null?"":String(raw.default);
if(type==="select"&&def!==""&&opts.length&&!opts.includes(def))warnings.push(`${where} «${key}»: default «${def}» отсутствует в options`);
return{key,ru:String(raw.ru??raw.label??key),type,required:raw.required===true||raw.req===true||raw.required==="true",options:opts,default:def};
}
function validatePluginManifest(raw,sourceName){
const errors=[],warnings=[];
if(!raw||typeof raw!=="object"||Array.isArray(raw))return{valid:false,errors:["Манифест должен быть объектом"],warnings,manifest:null};
if(raw.name!==undefined&&typeof raw.name!=="string")errors.push("Поле name должно быть строкой");
const name=typeof raw.name==="string"?raw.name.trim():"";
if(!name)errors.push("Не задано обязательное поле name");
let version="0.0.0";
if(raw.version===undefined||raw.version===null||String(raw.version).trim()===""){warnings.push("Не указана version — используется 0.0.0")}
else if(typeof raw.version==="string"||typeof raw.version==="number")version=String(raw.version).trim();
else errors.push("Поле version должно быть строкой");
const author=raw.author===undefined||raw.author===null?"":typeof raw.author==="string"?raw.author:String(raw.author);
const description=raw.description===undefined||raw.description===null?"":typeof raw.description==="string"?raw.description:String(raw.description);
const rawBlocks=raw.blocks===undefined?[]:raw.blocks;
const blocks=[];
if(!Array.isArray(rawBlocks))errors.push("Поле blocks должно быть массивом");
else{
const names=new Set();
rawBlocks.forEach((rb,bi)=>{
if(!rb||typeof rb!=="object"||Array.isArray(rb)){errors.push(`Блок #${bi+1}: должен быть объектом`);return}
const bname=typeof rb.name==="string"?rb.name.trim():"";
if(!bname){errors.push(`Блок #${bi+1}: не задано обязательное поле name`);return}
if(names.has(bname)){errors.push(`Блок «${bname}»: имя блока повторяется в плагине`);return}
names.add(bname);
let kind=rb.kind===undefined?"s":String(rb.kind).trim().toLowerCase();
if(!["s","c"].includes(kind)){errors.push(`Блок «${bname}»: недопустимый kind «${rb.kind}» (ожидается s или c)`);kind="s"}
const ru=rb.ru===undefined||rb.ru===null||String(rb.ru).trim()===""?bname:String(rb.ru);
const category=rb.category===undefined||rb.category===null||String(rb.category).trim()===""?name:String(rb.category).trim();
const bdesc=rb.description===undefined||rb.description===null?"":String(rb.description);
const rawAttrs=rb.attrs!==undefined?rb.attrs:(rb.attributes!==undefined?rb.attributes:[]);
const attrs=[];
if(!Array.isArray(rawAttrs))errors.push(`Блок «${bname}»: поле attrs должно быть массивом`);
else{
const keys=new Set();
rawAttrs.forEach((ra,ai)=>{const a=parsePluginAttr(ra,bi,ai,bname,errors,warnings);if(!a)return;if(keys.has(a.key)){errors.push(`Блок «${bname}»: атрибут «${a.key}» повторяется`);return}keys.add(a.key);attrs.push(a)});
}
let expandKey=null;
for(const k of["expand","expansion","template","code","output","fragment"])if(rb[k]!==undefined){expandKey=k;break}
let expand="";
if(!expandKey)errors.push(`Блок «${bname}»: не задано поле разворачивания (expand)`);
else if(typeof rb[expandKey]!=="string")errors.push(`Блок «${bname}»: поле разворачивания ${expandKey} должно быть строкой`);
else if(!rb[expandKey].trim())errors.push(`Блок «${bname}»: поле разворачивания пустое`);
else{expand=rb[expandKey];const keys=new Set(attrs.map(a=>a.key)),seen=new Set(),re=/\{([^{}\s]+)\}/g;let m;
 while((m=re.exec(expand))){const k=m[1];if(keys.has(k)||seen.has(k))continue;seen.add(k);warnings.push(`Блок «${bname}»: плейсхолдер {${k}} не совпадает ни с одним атрибутом блока`)}}
blocks.push({name:bname,ru,category,kind,description:bdesc,attrs,expand});
});
}
const rawQuests=raw.quests===undefined?[]:raw.quests;
const quests=[];
if(!Array.isArray(rawQuests))errors.push("Поле quests должно быть массивом");
else rawQuests.forEach((q,i)=>{
if(typeof q!=="string"||!q.trim()){errors.push(`quests[${i}]: путь должен быть непустой строкой`);return}
const p=q.replace(/\\/g,"/").replace(/^\.\/+/,"").trim();
if(p.startsWith("/")||/(^|\/)\.\.(\/|$)/.test(p)){errors.push(`quests[${i}] «${q}»: путь должен быть относительным внутри папки плагина`);return}
if(quests.includes(p)){warnings.push(`quests[${i}]: путь «${p}» указан повторно`);return}
quests.push(p);
});
if(!blocks.length&&!quests.length&&!errors.length)warnings.push("Плагин не содержит блоков и квестов");
return{valid:errors.length===0,errors,warnings,manifest:{name,version,author,description,blocks,quests}};
}
function parsePluginManifest(text,sourceName){
let raw;try{raw=qfYamlParse(String(text??"").replace(/^\uFEFF/,""))}catch(e){return{valid:false,errors:[`Некорректный YAML: ${e.message}`],warnings:[],manifest:null}}
return validatePluginManifest(raw,sourceName);
}
function pluginEntrySegments(e){
if(Array.isArray(e.segments))return e.segments.map(x=>String(x)).filter(Boolean);
return String(e.path??e.name??"").replace(/\\/g,"/").split("/").filter(Boolean);
}
function pluginFindEntry(entries,rootSegs,relPath){
const want=[...rootSegs,...String(relPath).replace(/\\/g,"/").split("/").filter(Boolean)].join("/").toLowerCase();
return entries.find(e=>pluginEntrySegments(e).join("/").toLowerCase()===want)||null;
}
function rebuildPluginIndex(){
PLUGIN_BLOCK_INDEX.clear();
for(const p of PLUGINS)for(const b of p.blocks)PLUGIN_BLOCK_INDEX.set(p.name+"\u0000"+b.name,{plugin:p,block:b});
syncPluginTags();
}
function findPluginBlock(pluginName,blockName){return PLUGIN_BLOCK_INDEX.get(pluginName+"\u0000"+blockName)||null}
function allPluginBlocks(){return PLUGINS.flatMap(p=>p.blocks.map(b=>({plugin:p,block:b})))}
/* ПЛАГИНЫ: блоки в реестре TAGS и в палитре */
const PLUGIN_CAT_BASE={act:"spawn",cond:"kill",text:"label",journal:"journal",fx:"fade",reward:"reward",option:"notify",step:"spawn",tpl:"spawn"};
const PLUGIN_FIELD_T={text:"text",number:"number",decimal:"decimal",select:"select",item:"text",mob:"text",npc:"text",recipe:"text",quest:"text",step:"step",ui:"text",color:"text",sprite:"text"};
const PLUGIN_FIELD_LIST={item:"dl-item",mob:"dl-mob",npc:"dl-npc",recipe:"dl-recipe",quest:"dl-quest",ui:"dl-ui",color:"dl-color"};
function pluginTagName(pluginName,blockName){return "@"+pluginName+"/"+blockName}
function pluginTagInfo(tag){const d=TAGS[tag];return d&&d.plug?d.plug:null}
function pluginBaseTag(tag){const d=TAGS[tag];return d&&d.plug&&d.base?d.base:tag}
function pluginFieldFor(a){const t=PLUGIN_FIELD_T[a.type]||"text";return{k:a.key,ru:a.ru||a.key,t,pt:a.type,req:!!a.required,def:String(a.default??""),ph:"",list:PLUGIN_FIELD_LIST[a.type]||"",opts:t==="select"?(a.options||[]).slice():null}}
function pluginDefaultAttrs(tag){const d=TAGS[tag],out={};if(!d)return out;for(const f of d.attrs){let v=f.def??"";if(f.t==="select"&&v===""&&f.opts&&f.opts.length)v=f.opts[0];out[f.k]=v}return out}
function syncPluginTags(){
const live=new Map();
for(const p of PLUGINS)for(const b of p.blocks)live.set(pluginTagName(p.name,b.name),{plugin:p,block:b});
for(const[tag,d]of Object.entries(TAGS))if(d.plug)d.orphan=!live.has(tag);
for(const[tag,{plugin,block}]of live){
const cat=block.category||plugin.name;
if(!CATS[cat])CATS[cat]=[cat,catInfo(cat)[1]];
TAGS[tag]={ru:block.ru||block.name,cat,fam:cat==="cond"?"cond":cat==="fx"?"param":"node",kind:"s",hasinside:false,text:false,condAttr:"",desc:block.description||plugin.description||"",attrs:(block.attrs||[]).map(pluginFieldFor),allow:[],base:PLUGIN_CAT_BASE[cat]||"spawn",orphan:false,plug:{plugin:plugin.name,block:block.name,version:plugin.version,expand:block.expand||""}};
}
rebuildPalette();
}
function rebuildPalette(){PALETTE=buildPalette()}
function paletteCats(){const seen=new Set();for(const e of PALETTE){const d=TAGS[e.tag];if(d)seen.add(d.cat)}return Object.keys(CATS).filter(c=>seen.has(c))}
function savePluginStorage(){
try{localStorage.setItem(PLUGIN_STORE_KEY,JSON.stringify({dir:PLUGIN_DIR,plugins:PLUGINS.filter(p=>!pluginIsBundled(p)).map(p=>({manifest:p.manifest,questFiles:p.questFiles||{},dir:p.dir||null,source:p.source||"browser",folder:p.folder||"",installedAt:p.installedAt||Date.now(),global:!!p.global}))}))}catch(e){pluginDiag("warn","","Не удалось сохранить список плагинов в localStorage: "+e.message)}
}
function loadPluginRegistry(){
PLUGINS.length=0;PLUGIN_DIR="";PLUGIN_DIAG.length=0;
const addPlugin=(man,meta)=>{
  const questFiles={};
  if(meta.questFiles&&typeof meta.questFiles==="object")for(const[k,v]of Object.entries(meta.questFiles))if(typeof v==="string")questFiles[k]=v;
  PLUGINS.push({name:man.name,version:man.version,author:man.author,description:man.description,manifest:man,blocks:man.blocks,quests:man.quests.slice(),questFiles,dir:meta.dir||null,source:meta.source||"browser",folder:meta.folder||"",installedAt:meta.installedAt||Date.now(),global:!!meta.global,origin:meta.origin||"user"});
};
const list=Array.isArray(typeof BUNDLED_PLUGINS!=="undefined"?BUNDLED_PLUGINS:[])?(typeof BUNDLED_PLUGINS!=="undefined"?BUNDLED_PLUGINS:[]):[];
for(const bp of list){
  const origin=bp&&bp.origin==="builtin"?"builtin":"bundled-global";
  const parsed=validatePluginManifest(bp&&bp.manifest,"bundled:"+origin);
  const label=bp?.manifest?.name||bp?.folder||"bundled";
  if(!parsed.valid){parsed.errors.forEach(m=>pluginDiag("error",label,m,"bundled:"+origin));continue}
  const man=parsed.manifest;
  const prev=PLUGINS.find(p=>p.name===man.name);
  if(prev){
    if(pluginIsBuiltin(prev)||origin==="builtin") pluginDiag("warn",man.name,`Конфликт встроенного плагина «${man.name}»: builtin имеет приоритет`,"bundled");
    else pluginDiag("warn",man.name,`Дублирующий встроенный плагин «${man.name}» пропущен`,"bundled");
    if(origin==="builtin"&&!pluginIsBuiltin(prev)){const i=PLUGINS.indexOf(prev); if(i>=0) PLUGINS.splice(i,1);} else continue;
  }
  addPlugin(man,{questFiles:bp.questFiles||{},source:"bundled",folder:bp.folder||"",installedAt:Date.now(),global:true,origin});
}
let d;try{d=JSON.parse(localStorage.getItem(PLUGIN_STORE_KEY)||"null")}catch(e){d=null}
if(d&&typeof d==="object"){
  PLUGIN_DIR=typeof d.dir==="string"?d.dir:"";
  if(Array.isArray(d.plugins)){
    for(const sp of d.plugins){
      const parsed=validatePluginManifest(sp&&sp.manifest,"localStorage");
      if(!parsed.valid){parsed.errors.forEach(m=>pluginDiag("error",sp?.manifest?.name||"",m,"localStorage"));continue}
      const man=parsed.manifest;
      const prev=PLUGINS.find(p=>p.name===man.name);
      if(prev){
        if(pluginIsBundled(prev)) pluginDiag("warn",man.name,`Плагин «${man.name}» поставляется вместе с программой — локальная копия пропущена`,"localStorage");
        else pluginDiag("warn",man.name,`Дублирующий плагин «${man.name}» в localStorage пропущен`,"localStorage");
        continue;
      }
      addPlugin(man,{questFiles:sp.questFiles,dir:sp.dir||null,source:sp.source||"browser",folder:sp.folder||"",installedAt:sp.installedAt||Date.now(),global:!!sp.global,origin:"user"});
    }
  }
}
rebuildPluginIndex();
}
function loadPluginsFromEntries(entries,opts={}){
if(!opts.appendDiag)PLUGIN_DIAG.length=0;
const list=(entries||[]).map(e=>({segments:pluginEntrySegments(e),text:String(e.text??"")}));
if(!list.length){pluginDiag("error","","Выбранная папка пуста или файлы не прочитаны");return{loaded:[],failed:1,diagnostics:[...PLUGIN_DIAG]}}
const manifests=list.filter(e=>e.segments.length&&PLUGIN_MANIFEST_NAMES.includes(e.segments[e.segments.length-1].toLowerCase()));
if(!manifests.length){pluginDiag("error","","Не найден manifest.yaml (или plugin.yaml) ни в одной папке");return{loaded:[],failed:1,diagnostics:[...PLUGIN_DIAG]}}
const loaded=[];let failed=0;const seenBatch=new Set();
for(const mf of manifests){
const rootSegs=mf.segments.slice(0,-1);
const folderName=rootSegs[rootSegs.length-1]||opts.fallbackName||"плагин";
const mfPath=mf.segments.join("/");
const parsed=parsePluginManifest(mf.text,mfPath);
parsed.warnings.forEach(w=>pluginDiag("warn",parsed.manifest?.name||folderName,w,mfPath));
if(!parsed.valid){parsed.errors.forEach(m=>pluginDiag("error",parsed.manifest?.name||folderName,m,mfPath));failed++;continue}
const man=parsed.manifest;
if(seenBatch.has(man.name)){pluginDiag("error",man.name,`Плагин «${man.name}» указан несколько раз — второй экземпляр пропущен`,mfPath);failed++;continue}
seenBatch.add(man.name);
const questFiles={};
for(const qp of man.quests){
const ent=pluginFindEntry(list,rootSegs,qp);
if(!ent){pluginDiag("warn",man.name,`Не найден файл квеста «${qp}»`,mfPath);continue}
questFiles[man.quests.find(x=>x.toLowerCase()===qp.toLowerCase())||qp]=ent.text;
}
const plugin={name:man.name,version:man.version,author:man.author,description:man.description,manifest:man,blocks:man.blocks,quests:man.quests.slice(),questFiles,dir:opts.dir||null,source:opts.source||"browser",folder:folderName,installedAt:Date.now(),global:!!opts.markGlobal,origin:"user"};
const prevIdx=PLUGINS.findIndex(p=>p.name===plugin.name);
if(prevIdx>=0){
  const prev=PLUGINS[prevIdx];
  if(pluginIsBundled(prev)){pluginDiag("warn",man.name,`Плагин «${man.name}» поставляется вместе с программой — импорт пропущен`,mfPath);failed++;continue}
  plugin.installedAt=prev.installedAt||plugin.installedAt; if(prev.global) plugin.global=true; if(opts.markGlobal) plugin.global=true; PLUGINS[prevIdx]=plugin
}else PLUGINS.push(plugin);
loaded.push(plugin);
}
if(opts.syncDir&&opts.dir)for(let i=PLUGINS.length-1;i>=0;i--){const p=PLUGINS[i];if(p.source==="native"&&p.dir===opts.dir&&!loaded.some(x=>x.name===p.name))PLUGINS.splice(i,1)}
rebuildPluginIndex();
savePluginStorage();
return{loaded:loaded.map(p=>p.name),failed,diagnostics:[...PLUGIN_DIAG],plugins:loaded};
}
function removePlugin(name){
const i=PLUGINS.findIndex(p=>p.name===name);if(i<0)return false;
if(pluginIsBundled(PLUGINS[i]))return false;
PLUGINS.splice(i,1);rebuildPluginIndex();savePluginStorage();renderAll();return true;
}
function ensureProjectPlugins(p){if(!p)return[];if(!Array.isArray(p.plugins))p.plugins=[];return p.plugins}
function ensureProjectGlobalPluginState(p){if(!p)return p; if(!Array.isArray(p.disabledGlobalPlugins))p.disabledGlobalPlugins=[]; if(!Array.isArray(p.enabledGlobalPlugins))p.enabledGlobalPlugins=[]; if(!Array.isArray(p.globalSeen))p.globalSeen=[]; return p}
function normalizeAllProjectPlugins(){if(!S||!Array.isArray(S.projects))return;for(const p of S.projects){ensureProjectPlugins(p);ensureProjectGlobalPluginState(p)}}
function projectPluginRef(p,name){return ensureProjectPlugins(p).find(x=>x&&x.name===name)||null}
function setProjectPlugin(p,name,version){const list=ensureProjectPlugins(p);const i=list.findIndex(x=>x&&x.name===name);const prev=i>=0?list[i]:null;const ref={name,version:String(version||"0.0.0"),exportQuests:prev&&prev.exportQuests===false?false:true};if(i>=0)list[i]=ref;else list.push(ref);return ref}
function removeProjectPlugin(p,name){const list=ensureProjectPlugins(p);const i=list.findIndex(x=>x&&x.name===name);if(i>=0)list.splice(i,1);return i>=0}
function setProjectPluginExport(p,name,on){const pl=PLUGINS.find(x=>x.name===name); if(pluginIsBuiltin(pl)) return null; const list=ensureProjectPlugins(p);let r=list.find(x=>x&&x.name===name);if(!r){r={name,version:(pl||{}).version||"0.0.0",exportQuests:!!on};list.push(r)}else r.exportQuests=!!on;return r}
function projectPluginExportEnabled(p,name){const pl=PLUGINS.find(x=>x.name===name); if(pluginIsBuiltin(pl)) return true; const r=projectPluginRef(p,name);if(r) return r.exportQuests!==false; if(pl&&pl.global) return isGlobalPluginActiveForProject(p,name); return true}
function addPluginToProject(p,name){const pl=PLUGINS.find(x=>x.name===name);if(!pl||!p)return false;setProjectPlugin(p,name,pl.version);return true}
function countPluginUsage(p,name){let c=0;(function walk(arr){for(const n of arr||[]){const d=TAGS[n.tag];if((d&&d.plug&&d.plug.plugin===name)||n.plugin===name)c++;if(n.children)walk(n.children);if(n.steps)walk(n.steps)}})(p&&p.tree||[]);return c}
function isGlobalPluginActiveForProject(p,name){const pl=PLUGINS.find(x=>x.name===name); if(!pl) return false; if(pluginIsBuiltin(pl)) return true; if(!pl.global) return false; ensureProjectGlobalPluginState(p); if(p.disabledGlobalPlugins.includes(name)) return false; if(p.enabledGlobalPlugins.includes(name)) return true; if(p.globalSeen.includes(name)) return true; return false}
function setGlobalPluginActiveForProject(p,name,on){const pl=PLUGINS.find(x=>x.name===name); if(pluginIsBuiltin(pl)) return; ensureProjectGlobalPluginState(p); p.disabledGlobalPlugins=p.disabledGlobalPlugins.filter(x=>x!==name); p.enabledGlobalPlugins=p.enabledGlobalPlugins.filter(x=>x!==name); const seen=p.globalSeen.includes(name); if(on){ if(!seen) p.enabledGlobalPlugins.push(name); }
 else { if(seen) p.disabledGlobalPlugins.push(name); /* if not seen and not enabled, already off */ }
}
function projectHasPlugin(p,name){const pl=PLUGINS.find(x=>x.name===name); if(pluginIsBuiltin(pl)) return true; if(projectPluginRef(p,name)) return true; return isGlobalPluginActiveForProject(p,name)}
function projectUsesPlugin(p,name){if(projectHasPlugin(p,name))return true;return countPluginUsage(p,name)>0}
function markProjectGlobalSeen(p){ensureProjectGlobalPluginState(p); const names=PLUGINS.filter(x=>x.global).map(x=>x.name); for(const n of names){ if(!p.globalSeen.includes(n)&&!p.enabledGlobalPlugins.includes(n)&&!p.disabledGlobalPlugins.includes(n)) p.globalSeen.push(n) } }
function pluginQuestExportFiles(plugin){const out=[];if(!plugin||!plugin.questFiles)return out;const used=new Set();for(const qp of(plugin.quests||[])){const txt=plugin.questFiles[qp];if(typeof txt!=="string")continue;const orig=String(qp).split(/[\\/]/).filter(Boolean).pop()||"quest.xml";let base=orig;const low=base.toLowerCase();if(used.has(low)){const ext=(base.match(/(\.[^.]+)$/)||[""])[0];const stem=ext?base.slice(0,-ext.length):base;let i=2,n=base;while(used.has(n.toLowerCase())){n=stem+"_"+i+ext;i++}base=n}used.add(base.toLowerCase());const rec={path:base,data:txt,src:qp};if(base!==orig)rec.renamedFrom=orig;out.push(rec)}return out}
function pluginExportSubdir(){return"_plugins"}
function openPlugins(){openModal(`<h3> Глобальные плагины <span class="devtag">${PLUGINS.length} устан.</span></h3>
<div class="regnote">Глобальные — для новых проектов. Локальные — в настройках проекта.</div>
${pluginsHTML()}`,true)}
function pluginsHTML(){
const list=PLUGINS.map(plg=>{
const isGlobal=!!plg.global;
const builtin=pluginIsBuiltin(plg);
const bundled=pluginIsBundled(plg);
const gBtn=(!bundled)?`<button class="btn" data-act="plugin-toggle-global" data-name="${escA(plg.name)}">${isGlobal?"Отключить глобально":"Сделать глобальным"}</button>`:"";
const delBtn=(!bundled)?`<button class="btn danger" data-act="plugin-del" data-name="${escA(plg.name)}">Удалить</button>`:"";
const blocks=plg.blocks.map(b=>`<span class="plgchip"><b>${esc(b.ru||b.name)}</b><span class="mono">${esc(b.name)}</span></span>`).join("");
const qs=plg.quests.length?`<div class="fhint">Квесты в комплекте: ${plg.quests.map(esc).join(", ")}</div>`:"";
const originLabel=pluginOriginLabel(plg);
const gNote=`<span class="plgtag" style="color:${builtin?"var(--acc,#8ab4ff)":(isGlobal||pluginIsBundledGlobal(plg))?"var(--ok,#7fdca2)":"var(--muted)"}">${esc(originLabel)}</span>`;
return`<div class="plgcard">
<div class="plghead"><b>${esc(plg.name)}</b><span class="plgtag">v${esc(plg.version)}</span>${plg.author?`<span class="plgtag">${esc(plg.author)}</span>`:""}${gNote}<span class="spacer"></span>${gBtn}${delBtn}</div>
${plg.description?`<div class="plgdesc">${esc(plg.description)}</div>`:""}
<div class="plgmeta">Блоков: ${plg.blocks.length} · Квестов: ${plg.quests.length}${plg.dir?` · Папка: <span class="mono">${esc(plg.dir)}</span>`:""}${bundled?` · <span class="mono">поставляется с программой</span>`:""}</div>
${blocks?`<div class="plgblocks">${blocks}</div>`:""}${qs}</div>`}).join("");
const diag=PLUGIN_DIAG.length?`<div class="plgdiags"><h4>Диагностика</h4>${PLUGIN_DIAG.map(d=>`<div class="plgdiag ${d.level}"><span>${d.level==="error"?"":""}</span><div><b>${esc(d.plugin||"Плагины")}</b>${d.file?` <span class="mono">${esc(d.file)}</span>`:""}<div>${esc(d.msg)}</div></div></div>`).join("")}</div>`:"";
return`<div class="plglist">${list||`<div class="rootdrop">Плагины не установлены. Импортируй папку с manifest.yaml.</div>`}</div>${diag}
<div class="dfoot">${PLUGIN_DIR?`<button class="btn" data-act="plugin-reload" title="Перечитать папку ${escA(PLUGIN_DIR)}">↻ Обновить из папки</button>`:""}<button class="btn primary" data-act="plugin-import">⤓ Импорт плагина</button><button class="btn" data-act="modal-close">Закрыть</button></div>`;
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
if(pluginImportTarget.mode==="newproj" && newProjDraft){
  for(const nm of res.loaded){ if(!newProjDraft.localNames.includes(nm)) newProjDraft.localNames.push(nm); }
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
openPlugins();
openPluginImportInput();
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
function seed(){
 const q1=Q("MyQuest.xml","Основной Квест","Wizard",[
  B("step",{id:"#start"},[B("intro",{},[],"Привет, [FFAA00]как дела[-]?"),B("desc",{},[],"[FFAA00]Рад[-] тебя снова видеть! Как дела?"),B("option",{to:"bad_mood_step",text:"[FF0000]Плохо[-]"}),B("option",{to:"good_mood_step",text:"[00FF00]Норм[-]"},[B("journal")]),B("option",{to:"#close",text:"Ок"})]),
  B("step",{id:"good_mood_step"},[B("intro",{},[],"Это хорошо, что хорошо.\nУ меня есть одно плёвое заданьеце для тебя. Готов ли его выполнить?"),B("desc",{},[],"Снова ты?\nМоё предложение всё ещё актуально. Готов приступить?"),B("option",{to:"spider_hunt_step",text:"Да"},[B("journal")]),B("option",{to:"#start",text:"Назад"})]),
  B("step",{id:"spider_hunt_step"},[
   B("desc",{},[],"Хорошо. Попробуй убить парочку пауков для разминки. Также принеси мне яблочко, а то я уж больно проголодался"),
   B("item",{name:"Apple",count:"1"}),B("option",{to:"#close",text:"Ок"}),
   B("rewards",{type:"Display"},[B("reward",{mode:"exp",exp:"300"}),B("row",{},[B("reward",{mode:"item",item:"Axe",count:"5"}),B("reward",{mode:"recipe",recipe:"Sunshard Paula",type:"Table"})])]),
   B("label",{location:"HUD"},[B("persist"),B("position",{x:"-200",y:"-300"}),B("scale",{x:"24",y:"24"})],"[FFAA00]Цель:[-] 2 паука и яблоко"),
   B("info",{},[B("kill",{enemy:"Spider",count:"2"}),B("collect",{item:"Apple",count:"1"}),B("label",{},[],"Яблоко: "),B("item",{name:"Apple",count:"1"})]),
   B("option",{auto:"after_hunt_step",check:"0.5"},[B("kill",{enemy:"Spider",count:"2"}),B("collect",{item:"Apple",count:"1"}),B("notify",{},[],"[00FF00]Задание выполнено![-]\nВернись к Волшебнику!")])]),
  B("step",{id:"after_hunt_step"},[B("desc",{},[],"Отлично! Ты справился"),B("option",{to:"spider_hunt_step",text:"Уйти"}),B("option",{to:"go_to_warrior_step",text:"Ок"},[B("remove",{item:"Apple",count:"1"}),B("reward",{mode:"exp",exp:"300"}),B("reward",{mode:"item",item:"Axe",count:"5"}),B("reward",{mode:"recipe",recipe:"Sunshard Paula",type:"Table"})]),B("info",{},[B("label",{},[],"Вернись к Волшебнику и скажи, что ты убил всех пауков")])]),
  B("step",{id:"go_to_warrior_step"},[B("desc",{},[],"На этом пока что всё. Сходи к Аарону, может быть, у него есть что-то для тебя"),B("option",{to:"#close",text:"Ок"}),B("info",{},[B("label",{},[],"Выполни поручение от Аарона")]),B("option",{auto:"return_from_warrior_step"},[B("complete",{quest:"Маленькая Проблемка",step:"after_aragog_step"})])]),
  B("step",{id:"return_from_warrior_step"},[B("desc",{},[],"Аарон сказал, ты отлично справился! Держи награду, Наездник Дракона."),B("option",{to:"#end",text:"Спасибо"},[B("reward",{mode:"exp",exp:"200"})])]),
  B("step",{id:"bad_mood_step"},[B("intro",{},[],"Очень жаль! Крепись там"),B("desc",{},[],"Понимаю, что тебе сейчас не хорошо, крепись там!"),B("option",{to:"brew_health_potion_step",text:":("},[B("journal")]),B("option",{to:"#start",text:"Назад"})]),
  B("step",{id:"brew_health_potion_step"},[B("desc",{},[],"Могу предложить тебе сварить Зелье Здоровья. Это должно помочь поднять тебе настроение."),B("label",{},[],"Вот рецепт:"),B("recipe",{name:"Health Potion",type:"Cauldron"}),B("row",{},[B("label",{},[],"Скрафти Котел"),B("item",{name:"Cauldron",count:"0"}),B("label",{},[],"и помести:")]),B("row",{},[B("item",{name:"Lilia Flower",count:"1"}),B("item",{name:"water",count:"1"}),B("item",{name:"Energy",count:"1"})]),B("info",{},[B("label",{},[],"Свари Зелье Здоровья по рецепту. После приготовления подойди к Волшебнику!")]),B("option",{auto:"drink_potion_step"},[B("collect",{item:"Health Potion",count:"1"})])]),
  B("consumestep",{id:"drink_potion_step"},[B("intro",{},[],"Теперь выпей это Зелье! Тебе сразу же полегчает"),B("desc",{},[],"Давай пей. Чего ты ждёшь?"),B("finish",{},[],"Вот видишь. Я прямо вижу, как ты стал здоровее выглядеть!"),B("consume",{target:"Player",item:"Health Potion",count:"1"}),B("rewards",{},[B("reward",{mode:"exp",exp:"50"})]),B("option",{to:"#end_dark_side",text:"Ок"})]),
  B("step",{id:"#end"},[B("desc",{},[],"Прощай, Наездник Дракона! Рад был повидаться"),B("option",{to:"#close",text:"Ок"})]),
  B("step",{id:"#end_dark_side"},[B("desc",{},[],"Пока, Наездник Дракона. Был рад повидаться!"),B("option",{to:"#close",text:"Ок"})])
 ]);
 const q2=Q("WarriorFirstQuest.xml","Маленькая Проблемка","Warrior",[
  B("step",{id:"#start"},[B("desc",{},[],"Привет, Наездник Дракона. Полагаю, тебя послал Волшебник. Чтож, у меня есть для тебя небольшое заданьеце"),B("option",{to:"small_problem_step",text:"?"},[B("journal")]),B("option",{to:"#close",text:"Ок"})]),
  B("step",{id:"small_problem_step"},[B("desc",{},[],"Говорят, на дне земных провалов растут самые вкусные яблочки. Но там сидит огромный паук — [FF0000]Арагог[-]. Я даже мелких паучков страшусь! Поможешь?"),B("rewards",{type:"Display"},[B("reward",{mode:"exp",exp:"500"}),B("reward",{mode:"item",item:"Gold Coin",count:"30"})]),B("option",{to:"before_aragog_step",text:"Да"})]),
  B("step",{id:"before_aragog_step"},[B("desc",{},[]),B("label",{},[],"[FF0000]А-А-А-А! ОН УЖЕ ЗДЕСЬ![-]\nКто не спрятался — я не виноват!"),B("option",{to:"battle_aragog_step",text:"!!!"})]),
  B("step",{id:"battle_aragog_step"},[
   B("fade",{start:"3",delay:"1.5",reverse:"1"},[B("color",{name:"white"})]),
   B("info",{},[B("label",{},[],"Убей [FF0000]Арагога[-]"),B("kill",{enemy:"GiantSpider",count:"1"})]),
   B("label",{location:"HUD"},[B("persist"),B("lerp",{loop:"false",reverse:"false",speed:"2",start:"0",wait:"0"},[B("from",{},[B("scale",{x:"50",y:"50"}),B("position",{x:"-1300",y:"0"}),B("rotation",{angle:"0"})]),B("to",{},[B("scale",{x:"50",y:"50"}),B("position",{x:"1300",y:"0"}),B("rotation",{angle:"0"})])])],"[FF0000]АРАГОГ УЖЕ ЗДЕСЬ![-]"),
   B("option",{auto:"#close"},[B("clearmobs"),B("spawnmobs",{value:"false"}),B("spawn",{mob:"GiantSpider",distance:"3"})]),
   B("option",{auto:"after_battle_aragog_step"},[B("kill",{enemy:"GiantSpider",count:"1"}),B("spawn",{mob:"Warrior",distance:"5"})]),
   B("option",{auto:"battle_aragog_step",start:"3"},[B("delay",{sec:"3"}),B("existmobs",{name:"GiantSpider"},[B("inverse")])])]),
  B("step",{id:"after_battle_aragog_step"},[B("desc",{},[],"Да ты мне жизнь спас! Держи, ты заслужил"),B("rewards",{type:"Award"},[B("reward",{mode:"exp",exp:"500"}),B("reward",{mode:"item",item:"Gold Coin",count:"30"})]),B("option",{to:"after_aragog_step",text:"Ок"},[B("reward",{mode:"exp",exp:"500"}),B("reward",{mode:"item",item:"Gold Coin",count:"30"})]),B("info",{},[B("label",{},[],"Скажи Аарону, что ты убил Арагога")])]),
  B("step",{id:"after_aragog_step"},[B("desc",{},[],"Пока, и ещё раз спасибо за помощь"),B("option",{to:"#close",text:"Ок"},[B("spawnmobs",{value:"true"}),B("attention")]),B("info",{},[B("label",{},[],"Иди к Волшебнику и проверь, есть ли у него задания")])]),
  B("step",{id:"#end"},[B("desc",{},[],"Текст шага"),B("option",{to:"#close",text:"Ок"})]),
  B("step",{id:"#end_dark_side"},[B("desc",{},[],"Пока, Наездник Дракона. Был рад повидаться!"),B("option",{to:"#close",text:"Ок"})])
 ],{gate:{quest:"Основной Квест",step:"go_to_warrior_step"}});
 const q3=Q("DailyViking.xml","Ежедневный квест: Тренировка","Viking",[
  B("step",{id:"#start"},[B("desc",{},[],"Хочешь стать сильнее, Наездник? Возвращайся каждый день — задания будут всё сложнее!"),
   B("option",{auto:"dragon_lord_battle_step"},[B("complete",{count:"10"}),B("journal")]),
   B("option",{auto:"normal_battle_step"},[B("complete",{count:"6"}),B("journal")]),
   B("option",{auto:"training_step"},[B("journal")]),B("option",{to:"#close",text:"Ок"})]),
  B("killstep",{id:"training_step"},[B("intro",{},[],"Для разминки убей 3 пауков!"),B("desc",{},[],"Пауки ещё живы."),B("finish",{},[],"Молодец! Приходи завтра."),B("kill",{enemy:"Spider",count:"3"}),B("rewards",{},[B("reward",{mode:"exp",exp:"50"})]),B("option",{to:"#end",text:"Ок"})]),
  B("killstep",{id:"normal_battle_step"},[B("intro",{},[],"Ты окреп! Теперь одолей 3 Страйкеров."),B("desc",{},[],"Страйкеры ждут."),B("finish",{},[],"Вот это сила! До завтра."),B("kill",{enemy:"Striker",count:"3"}),B("rewards",{},[B("reward",{mode:"exp",exp:"150"})]),B("option",{to:"#end",text:"Ок"})]),
  B("killstep",{id:"dragon_lord_battle_step"},[B("intro",{},[],"Ты готов к главному: сразись с [FF0000]Повелителем Драконов[-]!"),B("desc",{},[],"Тиран ещё жив."),B("finish",{},[],"Невероятно! Ты легенда, Наездник Дракона."),B("kill",{enemy:"DragonLord",count:"1"}),B("rewards",{},[B("reward",{mode:"exp",exp:"500"}),B("reward",{mode:"item",item:"Gold Coin",count:"10"})]),B("option",{to:"#end",text:"Ок"})]),
  B("step",{id:"#end"},[B("desc",{},[],"Отдыхай. Завтра будет новое испытание!"),B("option",{to:"#close",text:"Ок"})]),
  B("step",{id:"#end_dark_side"},[B("desc",{},[],"Пока, Наездник Дракона. Был рад повидаться!"),B("option",{to:"#close",text:"Ок"})])
 ],{daily:true});
 const now=Date.now();
 const p1={id:uid(),name:"Кампания Волшебника",modified:now,plugins:[],tree:[F("Акт 1 — Знакомство",[F("Волшебник",[q1]),F("Аарон",[q2])]),F("Акт 2 — Испытания",[])]};
 const p2={id:uid(),name:"Ежедневки Теда",modified:now-86400000,plugins:[],tree:[F("Ежедневные",[q3])]};
 return {projects:[p1,p2],pid:p1.id,qid:q1.id,theme:"dark"};
}

const LS_FONTS="questforge_v5_fonts";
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
  if(persist){ try{localStorage.setItem(LS,JSON.stringify(S))}catch(e){} }
}
function normalizeSettings(){
  if(typeof S.font!=="string") S.font="JetBrainsMono NF";
  if(typeof S.settingsSeen!=="boolean") S.settingsSeen=false;
  if(typeof S.dragHoldMs!=="number"||S.dragHoldMs<150||S.dragHoldMs>2000) S.dragHoldMs=320;
  if(typeof S.openQuestOnCreate!=="boolean") S.openQuestOnCreate=true;
  if(typeof S.showMoveButtons!=="boolean") S.showMoveButtons=false;
  if(typeof S.showBlockMoveButton!=="boolean") S.showBlockMoveButton=false;
  if(typeof S.showXmlTab!=="boolean") S.showXmlTab=false;
  if(!["off","manual","auto"].includes(S.snippetMatchMode)) S.snippetMatchMode="manual";
  if(!["ask","skip"].includes(S.snippetAutoAmbiguous)) S.snippetAutoAmbiguous="ask";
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
    return `<label style="display:flex;gap:8px;align-items:flex-start;margin:8px 0;${builtin?"opacity:.85":"cursor:pointer"}"><input type="checkbox" data-act="newproj-gplug-toggle" data-name="${escA(pl.name)}" ${active?"checked":""} ${builtin?"disabled":""} style="margin-top:3px"><div><b>${esc(pl.name)}</b> <span class="mono">v${esc(pl.version)}</span>${originNote}${builtin?`<div class="fhint">Всегда активен.</div>`:""}</div></label>`;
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
    <div style="margin-top:8px;display:flex;gap:8px;flex-wrap:wrap"><button class="btn primary" data-act="newproj-lplug-import">⤓ Добавить локальный плагин</button></div>
    ${canConnect.length?`<div style="margin-top:10px"><div class="fhint">Можно подключить:</div>${canConnect.map(pl=>`<div style="display:flex;gap:8px;align-items:center;margin:6px 0"><span><b>${esc(pl.name)}</b> <span class="mono">v${esc(pl.version)}</span></span><button class="btn small" data-act="newproj-lplug-add" data-name="${escA(pl.name)}">Подключить</button></div>`).join("")}</div>`:""}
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
    return `<label style="display:flex;gap:8px;align-items:flex-start;margin:8px 0;${builtin?"opacity:.85":"cursor:pointer"}"><input type="checkbox" data-act="proj-gplug-toggle" data-pid="${escA(p.id)}" data-name="${escA(pl.name)}" ${active?"checked":""} ${builtin?"disabled":""} style="margin-top:3px"><div><div><b>${esc(pl.name)}</b> <span class="mono">v${esc(pl.version)}</span>${originNote}${used?` <span class="plgtag">блоков: ${used}</span>`:""}</div>${pl.description?`<div class="fhint">${esc(pl.description)}</div>`:""}${builtin?`<div class="fhint">Встроенный плагин: всегда активен.</div>`:""}</div></label>`;
  }).join(""):`<div class="fhint">[Глобальных плагинов нет]</div>`;

  const localRefs=ensureProjectPlugins(p);
  const localRows=localRefs.length?localRefs.map(r=>{
    const pl=PLUGINS.find(x=>x.name===r.name);
    const used=countPluginUsage(p,r.name);
    const title=pl?`<b>${esc(pl.name)}</b> <span class="mono">v${esc(r.version||pl.version||"?")}</span>`:`<b>${esc(r.name)}</b> <span class="mono">v${esc(r.version||"?")}</span> <span class="plgtag">не установлен</span>`;
    const desc=pl?.description?`<div class="fhint">${esc(pl.description)}</div>`:"";
    const en=projectPluginExportEnabled(p,r.name);
    return `<div class="plgcard" style="margin:8px 0"><div class="plghead">${title}${used?` <span class="plgtag">блоков: ${used}</span>`:""}<span class="spacer"></span><label style="display:flex;align-items:center;gap:6px;font-size:12px;cursor:pointer"><input type="checkbox" data-act="proj-lplug-toggle" data-pid="${escA(p.id)}" data-name="${escA(r.name)}" ${en?"checked":""}>включён</label><button class="btn danger" data-act="proj-lplug-remove" data-pid="${escA(p.id)}" data-name="${escA(r.name)}">Удалить</button></div>${desc}</div>`;
  }).join(""):`<div class="fhint">[Локальных плагинов нет]</div>`;

  const missing=localRefs.filter(r=>r&&r.name&&!PLUGINS.find(x=>x.name===r.name));
  const missingHTML=missing.length?`<div class="plgdiags"><h4>Не установлены</h4>${missing.map(r=>`<div class="plgdiag warn"><span></span><div><b>${esc(r.name)}</b> <span class="mono">v${esc(r.version||"?")}</span><div>Не установлен локально.</div></div></div>`).join("")}</div>`:"";

  openModal(`<h3>Настройки проекта</h3>
  <div class="field" style="margin-top:4px"><label>Имя проекта</label><input id="psName" value="${escA(p.name)}"></div>
  <div style="margin-top:8px"><button class="btn" data-act="proj-settings-rename" data-pid="${escA(p.id)}">Сохранить</button></div>
  <div style="margin-top:16px"><b>Глобальные плагины</b>${globalRows}</div>
  <div style="margin-top:16px"><b>Локальные плагины</b>${localRows}${missingHTML}
    <div style="margin-top:8px;display:flex;gap:8px;flex-wrap:wrap"><button class="btn primary" data-act="plugin-import-local" data-pid="${escA(p.id)}">⤓ Добавить локальный плагин</button></div>
    ${PLUGINS.filter(pl=>!pl.global && !projectPluginRef(p,pl.name)).length?`<div style="margin-top:10px"><div class="fhint">Можно подключить:</div>${PLUGINS.filter(pl=>!pl.global && !projectPluginRef(p,pl.name)).map(pl=>`<div style="display:flex;gap:8px;align-items:center;margin:6px 0"><span><b>${esc(pl.name)}</b> <span class="mono">v${esc(pl.version)}</span></span><button class="btn small" data-act="proj-lplug-add" data-pid="${escA(p.id)}" data-name="${escA(pl.name)}">Подключить</button></div>`).join("")}</div>`:""}
  </div>
  <div style="margin-top:16px"><b>Инструменты</b><div class="fhint">Попробовать свернуть развёрнутые XML-блоки обратно в сниппеты установленных плагинов.</div><div style="margin-top:8px"><button class="btn" data-act="project-recognize-snippets" data-pid="${escA(p.id)}"> Распознать сниппеты</button></div></div>
  <div class="dfoot"><button class="btn" data-act="modal-close">Закрыть</button></div>`,true);
}
function openEditorSettingsChoice(){
  openModal(`<h3>Настройки</h3><p style="font-size:12.5px;color:var(--dim);margin-bottom:14px">Что настроить?</p>
  <div class="dfoot" style="justify-content:flex-start"><button class="btn primary" data-act="settings-program">Программы</button><button class="btn" data-act="settings-project">Проекта</button></div>`);
}
function openSettings(){
  const fonts=allFonts();
  const cur=S.font||'JetBrainsMono NF';
  const opts=fonts.map(f=>`<option value="${esc(f.id)}"${f.id===cur?' selected':''}>${esc(f.name)}</option>`).join('');
  const isLight=S.theme==='light';
  const openCreate=!!S.openQuestOnCreate;
  const showMove=!!S.showMoveButtons;
  const showBlockMove=!!S.showBlockMoveButton;
  openModal(`<h3>Настройки</h3>
  <div class="frow" style="margin-top:10px"><b style="font-size:12px;color:var(--dim);text-transform:uppercase;letter-spacing:.04em">Глобальные настройки</b></div>
  <div class="frow"><label>Шрифт</label>
    <div style="display:flex;gap:8px;align-items:center;flex-wrap:wrap">
      <select id="setFontSel" data-act="settings-font" style="flex:1;min-width:180px">${opts}</select>
    </div>
    <div style="margin-top:8px"><span data-act="settings-add-font" style="color:var(--acc);cursor:pointer;font-size:13px">+ Добавить шрифт</span></div>
  </div>
  <div class="frow"><label>Тема</label>
    <div style="display:flex;align-items:center;gap:12px;margin-top:4px">
      <span style="font-size:13px;color:var(${!isLight?'--tx':'--muted'})">Тёмная</span>
      <button class="qf-switch${isLight?' on':''}" data-act="settings-theme" role="switch" aria-checked="${isLight?'true':'false'}" title="Переключить тему"><span class="qf-switch-knob"></span></button>
      <span style="font-size:13px;color:var(${isLight?'--tx':'--muted'})">Светлая</span>
    </div>
  </div>
  <div class="frow"><label style="display:flex;align-items:center;gap:10px;cursor:pointer"><input type="checkbox" data-act="settings-show-xml" ${S.showXmlTab?"checked":""} style="width:auto"> Показывать раздел XML</label></div>
  <div class="frow"><label>Удержание для перетаскивания (мс)</label>
    <div style="display:flex;align-items:center;gap:10px;margin-top:4px">
      <input id="setDragHold" type="range" min="150" max="1200" step="10" value="${S.dragHoldMs||320}" data-act="settings-draghold" style="flex:1">
      <span id="setDragHoldVal" class="mono" style="min-width:52px;text-align:right;color:var(--muted)">${S.dragHoldMs||320}</span>
    </div>
  </div>
  <div class="frow" style="margin-top:12px"><b style="font-size:12px;color:var(--dim);text-transform:uppercase;letter-spacing:.04em">Проекты</b></div>
  <div class="frow"><label style="display:flex;align-items:center;gap:10px;cursor:pointer"><input type="checkbox" data-act="settings-open-create" ${openCreate?"checked":""} style="width:auto"> Открывать квест сразу после создания</label></div>
  <div class="frow"><label style="display:flex;align-items:center;gap:10px;cursor:pointer"><input type="checkbox" data-act="settings-show-move" ${showMove?"checked":""} style="width:auto"> Показывать кнопку «Переместить» у папок/квестов</label></div>
  <div class="frow"><label>Распознавание сниппетов плагинов при импорте XML</label>
    <select data-act="settings-snippet-match" style="margin-top:6px;min-width:220px">
      <option value="off" ${S.snippetMatchMode==="off"?"selected":""}>Выключено</option>
      <option value="manual" ${S.snippetMatchMode==="manual"?"selected":""}>Вручную (подтверждать)</option>
      <option value="auto" ${S.snippetMatchMode==="auto"?"selected":""}>Автоматически</option>
    </select>
    ${S.snippetMatchMode==="auto"?`<div style="margin-top:8px"><label style="font-size:12px;color:var(--dim)">При неоднозначных совпадениях</label>
    <select data-act="settings-snippet-auto-ambiguous" style="margin-top:6px;min-width:220px">
      <option value="ask" ${S.snippetAutoAmbiguous==="ask"?"selected":""}>Конвертировать однозначные, спорные предложить на выбор</option>
      <option value="skip" ${S.snippetAutoAmbiguous==="skip"?"selected":""}>Конвертировать только однозначные, спорные пропускать</option>
    </select></div>`:""}
    <div class="fhint" style="margin-top:6px">Если в импортируемом XML найдены развёрнутые блоки, совпадающие со сниппетами установленных плагинов, QuestForge может предложить свернуть их обратно в блоки плагина.</div>
  </div>
  <div class="frow" style="margin-top:12px"><b style="font-size:12px;color:var(--dim);text-transform:uppercase;letter-spacing:.04em">Холст</b></div>
  <div class="frow"><label style="display:flex;align-items:center;gap:10px;cursor:pointer"><input type="checkbox" data-act="settings-show-block-move" ${showBlockMove?"checked":""} style="width:auto"> Показывать кнопку «Переместить» у блоков</label></div>
  <div class="modalActions" style="margin-top:22px"><button class="btn primary" data-act="modal-close">Готово</button></div>`, 520);
  S.settingsSeen=true; try{localStorage.setItem(LS,JSON.stringify(S))}catch(e){}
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
function load(){try{const d=JSON.parse(localStorage.getItem(LS));if(d&&d.projects&&d.projects.length)return d}catch(e){}return null}
function snap(){return JSON.stringify({projects:S.projects,pid:S.pid,qid:S.qid})}
function syncCanvasSel(){$$("#canvas .blk").forEach(b=>b.classList.toggle("sel",!!(sel&&sel.type==="block"&&sel.id===b.dataset.uid)));const hat=document.querySelector("#canvas .hat");if(hat)hat.classList.toggle("selected",!!(sel&&sel.type==="quest"))}
function pruneSel(){if(sel&&sel.type==="block"&&!findBlk(activeQuest()?.steps||[],sel.id)){sel=null;closeSheet()}}
function restore(s){_aqHas=false;const d=JSON.parse(s);S.projects=d.projects;S.pid=d.pid;S.qid=d.qid;pruneSel()}
function commit(fn){_aqHas=false;undoStack.push(snap());if(undoStack.length>60)undoStack.shift();redoStack=[];fn();pruneSel();const p=proj();if(p)p.modified=Date.now();save();renderAll()}
function undo(){if(!undoStack.length)return;redoStack.push(snap());restore(undoStack.pop());save();renderAll();toast("Отменено")}
function redo(){if(!redoStack.length)return;undoStack.push(snap());restore(redoStack.pop());save();renderAll();toast("Повторено")}
function save(skipFolder){
 const ind=$("#saveInd");if(ind){ind.textContent="Сохранение…";ind.classList.add("busy");ind.title=""}
 clearTimeout(saveT);saveT=setTimeout(()=>{
  try{localStorage.setItem(LS,JSON.stringify(S))}catch(e){}
  const p=proj();
  if(p&&p.dir&&!skipFolder){queueFolderSave(p.id,ind);return}
  if(ind){ind.textContent="Сохранено";ind.classList.remove("busy")}
 },250)}
function queueFolderSave(pid,ind){
 const gen=++folderSaveGen;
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
 files.push({path:projectMetaPath,text:JSON.stringify({format:"questforge-project",version:2,exportedAt:new Date().toISOString(),project:sanitizeProjectForExport(p),bundledPlugins:bundledPluginsForProject(p)},null,2)});
 if(!dirs.includes(".questforge")) dirs.push(".questforge");
 const desired=new Set(files.map(f=>f.path));
 const stale=(p.diskFiles||[]).filter(x=>!desired.has(x));
 if(window.QF&&typeof window.QF.saveProjectFolder==="function"){
  await window.QF.saveProjectFolder(p.dir,files,dirs,stale);
 }else{
  const T=window.__TAURI__;
  if(!T?.fs?.writeFile)throw new Error("fs unavailable");
  const sep=p.dir.includes("\\")&&!p.dir.includes("/")?"\\":"/";
  const base=p.dir.replace(/[\\/]+$/,"");
  const abs=rel=>base+sep+String(rel).split("/").filter(Boolean).join(sep);
  if(T.fs.mkdir)for(const d of dirs)await T.fs.mkdir(abs(d),{recursive:true});
  const enc=new TextEncoder();
  for(const f of files)await T.fs.writeFile(abs(f.path),enc.encode(f.text));
  if(T.fs.remove)for(const s of stale){try{await T.fs.remove(abs(s))}catch(e){}}
 }
 p.diskFiles=files.map(f=>f.path);
 try{localStorage.setItem(LS,JSON.stringify(S))}catch(e){}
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
function renameQuestRefs(oldTitle,newTitle){if(!oldTitle||oldTitle===newTitle)return;const p=proj();if(!p)return;
 for(const{q}of allQuests(p.tree)){if(q.gate&&q.gate.quest===oldTitle)q.gate.quest=newTitle;
  walkBlk(q.steps,n=>{const d=TAGS[n.tag];if(!d)return;for(const a of d.attrs)if((a.t==="quest"||a.pt==="quest")&&n.attrs[a.k]===oldTitle)n.attrs[a.k]=newTitle})}}
function walkSkip(arr,skipId,fn){for(const n of arr){if(n.id===skipId)continue;fn(n);if(n.children)walkSkip(n.children,skipId,fn)}}
function uniqStepId(q,base){let i=1,id=base;const ids=new Set(q.steps.map(s=>s.attrs.id));while(ids.has(id))id=base+"_"+(++i);return id}
function cloneIds(n){const c=clone(n);walkBlk([c],x=>x.id=uid());return c}
const folderIco='<svg class="fic" viewBox="0 0 16 16"><path d="M1.5 3.5h5l1.5 2h6.5v7h-13z" fill="none" stroke="currentColor" stroke-width="1.3" stroke-linejoin="round"/></svg>';
const fileIco='<svg class="fic" viewBox="0 0 16 16"><path d="M4 1.5h5.5L12.5 4.5v10h-8.5z M9.5 1.5v3h3" fill="none" stroke="currentColor" stroke-width="1.3" stroke-linejoin="round"/></svg>';
const hexIco='<svg class="hexico" viewBox="0 0 12 12"><path d="M3 1h6l3 5-3 5H3L0 6z" fill="currentColor" opacity=".85"/></svg>';
/* ══════════ ПЛАГИНЫ: РАЗВОРАЧИВАНИЕ ПРИ ЭКСПОРТЕ ══════════ */
const _pluginExportDiag=[];
const _pluginExportCollisions=[];
function pluginExportCollisionText(list){if(!list||!list.length)return"";const lines=list.map(c=>`• ${c.plugin}: «${c.from}» → «${c.to}»`);return "При экспорте плагинов были переименованы квесты с одинаковым именем файла:\n"+lines.join("\n")}
function pluginEscXml(v){return String(v??"").replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;").replace(/"/g,"&quot;").replace(/'/g,"&apos;")}
function pluginXmlComment(msg){return"<!-- QF: "+String(msg??"").replace(/[\r\n]+/g," ").replace(/-/g,"–")+" -->"}
function pluginResolveBlock(n){const d=TAGS[n.tag],pd=d&&d.plug;
 const pname=String(n.plugin||(pd&&pd.plugin)||""),bname=String(n.pblock||(pd&&pd.block)||"");
 let hit=findPluginBlock(pname,bname);
 if(!hit){const p=PLUGINS.find(x=>x.name===pname),b=p&&p.blocks.find(x=>x.name===bname);if(p&&b)hit={plugin:p,block:b}}
 return{pluginName:pname,blockName:bname,plugin:hit?hit.plugin:null,block:hit?hit.block:null}}
function pluginIndentFragment(text,pad){
 const lines=String(text??"").replace(/\r\n?/g,"\n").split("\n");
 while(lines.length&&!lines[0].trim())lines.shift();
 while(lines.length&&!lines[lines.length-1].trim())lines.pop();
 let min=Infinity;for(const l of lines){if(!l.trim())continue;const m=l.match(/^[ \t]*/)[0].length;if(m<min)min=m}
 if(!isFinite(min))min=0;
 return lines.map(l=>l.trim()?pad+l.slice(min):"").join("\n");
}
function pluginExpandNode(n,dep,diag){
 const pad="  ".repeat(dep);
 const {pluginName,blockName,plugin,block}=pluginResolveBlock(n);
 const note=(level,msg)=>{if(diag&&Array.isArray(diag))diag.push({level,plugin:pluginName,block:blockName,node:n.id,msg})};
 if(!plugin||!block){
  const msg=`Блок плагина «${pluginName||"?"}» / «${blockName||"?"}»: плагин не установлен или блок отсутствует в манифесте — развернуть при экспорте нельзя`;
  note("error",msg);return pad+pluginXmlComment("ОШИБКА: "+msg)}
 if(typeof block.expand!=="string"||!block.expand.trim()){
  const msg=`Блок плагина «${pluginName}» / «${blockName}»: в манифесте нет поля разворачивания (expand) — экспорт невозможен`;
  note("error",msg);return pad+pluginXmlComment("ОШИБКА: "+msg)}
 const attrs=n.attrs||{},defs=new Map((block.attrs||[]).map(a=>[a.key,a])),marks=[];
 for(const a of block.attrs||[]){if(a.required&&!String(attrs[a.key]??"").trim()){
  const msg=`Блок плагина «${pluginName}» / «${blockName}»: не заполнен обязательный атрибут «${a.key}» — подставлено пустое значение`;
  note("warn",msg);marks.push(pad+pluginXmlComment(msg))}}
 const seenWarn=new Set(),seenEntWarn=new Set();
 let frag=pluginIndentFragment(block.expand,pad);
 frag=frag.replace(/\{([^{}\s]+)\}/g,(m,key)=>{
  if(defs.has(key)){const def=defs.get(key);let v=attrs[key];if(v===undefined||v===null)v=def.default??"";if(!seenEntWarn.has(key)){const bad=pluginEntityRefBad(def.type,v);if(bad){seenEntWarn.add(key);note("warn",`Блок плагина «${pluginName}» / «${blockName}»: в поле разворачивания ссылка на сущность не существует — ${bad}`)}}return pluginEscXml(v)}
  if(!seenWarn.has(key)){seenWarn.add(key);note("warn",`Блок плагина «${pluginName}» / «${blockName}»: в поле разворачивания неизвестный плейсхолдер {${key}} — подставлено пустое значение`)}
  return""});
 return(marks.length?marks.join("\n")+"\n":"")+frag;
}
function pluginHasQuests(){const p=proj();return !!(p&&p.tree&&allQuests(p.tree).length)}
function pluginKnownStepIds(){const ids=new Set(SYS_STEPS);if(!pluginHasQuests())return ids;const p=proj();for(const f of allQuests(p.tree))for(const s of f.q.steps)ids.add(s.attrs.id);return ids}
function pluginKnownQuestTitles(){if(!pluginHasQuests())return new Set();const t=new Set();for(const f of allQuests(proj().tree))t.add(f.q.title);return t}
function pluginKnownSpriteNames(){const s=new Set();for(const k in SPRITES){const l=SPRITES[k];if(Array.isArray(l))for(const x of l)s.add(x)}return s}
function pluginEntityRefBad(pt,v){
 if(v===undefined||v===null||String(v).trim()==="")return null;
 const s=String(v);
 if(pt==="mob"){if(MOBS.length&&!MOBS.includes(s))return`моб «${s}» отсутствует в списке MOBS`}
 else if(pt==="item"){if(ITEMS.length&&!ITEMS.includes(s))return`предмет «${s}» отсутствует в списке ITEMS`}
 else if(pt==="recipe"){if(RECIPES.length&&!RECIPES.includes(s))return`рецепт «${s}» отсутствует в списке RECIPES`}
 else if(pt==="color"){if(COLORS.length&&!COLORS.includes(s))return`цвет «${s}» отсутствует в списке COLORS`}
 else if(pt==="ui"){if(UIIDS.length&&!UIIDS.includes(s))return`ui-идентификатор «${s}» отсутствует в списке UIIDS`}
 else if(pt==="npc"){if(NPC.length&&!NPC.some(x=>x&&x[0]===s))return`NPC «${s}» отсутствует в списке NPC`}
 else if(pt==="step"){if(pluginHasQuests()&&!pluginKnownStepIds().has(s))return`шаг «${s}» отсутствует в списке шагов`}
 else if(pt==="quest"){if(pluginHasQuests()&&!pluginKnownQuestTitles().has(s))return`квест «${s}» отсутствует в списке квестов`}
 else if(pt==="sprite"){const sn=pluginKnownSpriteNames();if(sn.size&&!sn.has(s))return`спрайт «${s}» отсутствует в списке спрайтов`}
 return null
}
function pluginValidateNode(d,n){
 const out=[];if(!d||!d.plug)return out;
 const pluginName=String(d.plug.plugin||"?");
 const blockName=String(d.plug.block||"?");
 const where=`Блок плагина «${pluginName}» / «${blockName}»`;
 const hit=findPluginBlock(d.plug.plugin,d.plug.block),exp=hit&&hit.block&&hit.block.expand;
 if(!hit||!hit.block||typeof exp!=="string"||!exp.trim()){out.push({level:"error",msg:`Блок плагина «${pluginName}» / «${blockName}» (${d.ru}): в манифесте нет поля разворачивания (expand) — экспорт невозможен`})}
 const attrs=n.attrs||{};
 for(const a of d.attrs||[]){
  const v=attrs[a.k];
  if(a.req&&(!v||String(v).trim()==="")){out.push({level:"error",msg:`${where}: не заполнен обязательный атрибут «${a.k}»`});continue}
  if(v===undefined||v===null||String(v)==="")continue;
  const s=String(v);
  if((a.t==="number"||a.t==="decimal")&&s.trim()!==""&&isNaN(Number(s)))out.push({level:"warn",msg:`${where}: атрибут «${a.k}» должен быть числом, получено «${s}»`});
  if(a.t==="select"&&a.opts&&a.opts.length&&!a.opts.includes(s))out.push({level:"warn",msg:`${where}: значение «${s}» отсутствует в options манифеста для атрибута «${a.k}»`});
  if(a.pt){const bad=pluginEntityRefBad(a.pt,s);if(bad)out.push({level:"warn",msg:`${where}: атрибут «${a.k}» — потенциально несуществующая ссылка: ${bad}`})}
 }
 if(typeof exp==="string"){
  const keys=new Set((d.attrs||[]).map(a=>a.k)),seen=new Set(),re=/\{([^{}\s]+)\}/g;let m;
  while((m=re.exec(exp))){const k=m[1];if(keys.has(k)||seen.has(k))continue;seen.add(k);
  out.push({level:"warn",msg:`Блок плагина «${pluginName}» / «${blockName}» (${d.ru}): плейсхолдер {${k}} не совпадает ни с одним атрибутом блока — будет подставлено пустое значение`})}
 }
 return out}
function pluginExportErrors(list){return(list||[]).filter(d=>d.level==="error")}
function pluginExportErrorText(list){
 const errs=pluginExportErrors(list);if(!errs.length)return"";
 const shown=errs.slice(0,4).map(d=>"• "+d.msg);
 if(errs.length>4)shown.push(`…и ещё ${errs.length-4}`);
 return shown.join("\n");
}
function pluginExportDiagHTML(list){
 if(!list||!list.length)return"";
 const seen=new Set(),rows=[];
 for(const d of list){const k=d.level+"|"+(d.plugin||"")+"|"+(d.block||"")+"|"+d.msg;if(seen.has(k))continue;seen.add(k);
  rows.push(`<div class="plgdiag ${d.level}"><span>${d.level==="error"?"":""}</span><div><b>${esc((d.plugin||"Плагин")+(d.block?" / "+d.block:""))}</b><div>${esc(d.msg)}</div></div></div>`)}
 return `<div class="plgdiags"><h4>Плагины при экспорте</h4>${rows.join("")}</div>`;
}
function pluginLogExportDiag(list){
 for(const d of list||[]){if(PLUGIN_DIAG.some(x=>x.level===d.level&&x.plugin===(d.plugin||"")&&x.msg===d.msg))continue;
  pluginDiag(d.level,d.plugin||"Экспорт плагина",d.msg,"экспорт")}
}

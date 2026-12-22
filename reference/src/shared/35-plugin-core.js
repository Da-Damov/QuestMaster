/* ══════════ PLUGIN CORE (shared) ══════════ */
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

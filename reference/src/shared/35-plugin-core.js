/* ══════════ PLUGIN CORE (shared) ══════════ */
function pluginOrigin(pl){return (pl&&pl.origin)||"user"}
function pluginIsBuiltin(pl){return pluginOrigin(pl)==="builtin"}
function pluginIsBundledGlobal(pl){return pluginOrigin(pl)==="bundled-global"}
function pluginIsBundled(pl){return pluginIsBuiltin(pl)||pluginIsBundledGlobal(pl)}
function pluginOriginLabel(pl){if(pluginIsBuiltin(pl))return"встроенный";if(pluginIsBundledGlobal(pl))return"глобальный (в комплекте)";return pl&&pl.global?"глобальный":"локальный"}
function pluginIcon(pl){const o=pluginOrigin(pl);if(o==="bundled-global")return "";if(o==="builtin")return "";return ""}
function pluginOriginBadgeClass(pl){const o=pluginOrigin(pl);if(o==="bundled-global")return "builtin-global";if(o==="builtin")return "builtin-system";return "third-party"}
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
if(key==="__children"){errors.push(`${where}: key «__children» зарезервирован для контейнерных блоков`);return null}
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
const rawAllowed=rb.allowed!==undefined?rb.allowed:(rb.allow!==undefined?rb.allow:[]);
let rawAllowedList=[];
if(typeof rawAllowed==="string")rawAllowedList=rawAllowed.split(/[\s,]+/).map(x=>x.trim()).filter(Boolean);
else if(Array.isArray(rawAllowed)){
rawAllowed.forEach((x,i)=>{if(typeof x!=="string"||!x.trim())warnings.push(`Блок «${bname}»: allowed[${i}] пропущен — ожидается непустая строка`);else rawAllowedList.push(x.trim())});
}else if(rawAllowed!==null&&rawAllowed!==undefined)warnings.push(`Блок «${bname}»: поле allowed должно быть массивом или строкой`);
let allowed=[],seenAllowed=new Set();
for(const tok of rawAllowedList){
if(seenAllowed.has(tok)){warnings.push(`Блок «${bname}»: allowed «${tok}» указан повторно`);continue}
seenAllowed.add(tok);
if(/[\s{}]/.test(tok)){warnings.push(`Блок «${bname}»: недопустимый тег в allowed «${tok}» пропущен`);continue}
if(tok.charAt(0)==="@"){
if(!/^@[^@\s/{}]+\/[^@\s/{}]+$/.test(tok)){warnings.push(`Блок «${bname}»: недопустимый тег плагина в allowed «${tok}» пропущен (ожидается @плагин/блок)`);continue}
}else if(typeof TAGS!=="undefined"&&Object.keys(TAGS).length&&!TAGS[tok]){
warnings.push(`Блок «${bname}»: allowed «${tok}» отсутствует в реестре`);
}
allowed.push(tok);
}
if(kind!=="c"&&allowed.length){warnings.push(`Блок «${bname}»: allowed задан, но kind не c — вложенные блоки недоступны`);allowed=[]}
if(kind==="c"&&!allowed.length)warnings.push(`Блок «${bname}»: kind c, но allowed пуст — в блок нельзя вложить ни один тег`);
const hasinside=rb.hasinside===true||rb.hasinside==="true";
let base="";
if(rb.base!==undefined&&rb.base!==null&&String(rb.base).trim()!==""){
if(typeof rb.base!=="string")warnings.push(`Блок «${bname}»: поле base пропущено — ожидается строка`);
else{
const rawBase=rb.base.trim();
if(/[\s{}]/.test(rawBase))warnings.push(`Блок «${bname}»: недопустимый base «${rawBase}» пропущен`);
else if(typeof TAGS!=="undefined"&&Object.keys(TAGS).length){
if(!TAGS[rawBase])warnings.push(`Блок «${bname}»: base «${rawBase}» отсутствует в реестре — используется база категории`);
else if(TAGS[rawBase].plug)warnings.push(`Блок «${bname}»: base «${rawBase}» не может быть тегом плагина — используется база категории`);
else if(typeof STEP_TAGS!=="undefined"&&STEP_TAGS.includes(rawBase))warnings.push(`Блок «${bname}»: base «${rawBase}» не может быть шагом — используется база категории`);
else base=rawBase;
}else base=rawBase;
}
}
let expandKey=null;
for(const k of["expand","expansion","template","code","output","fragment"])if(rb[k]!==undefined){expandKey=k;break}
let expand="";
if(!expandKey)errors.push(`Блок «${bname}»: не задано поле разворачивания (expand)`);
else if(typeof rb[expandKey]!=="string")errors.push(`Блок «${bname}»: поле разворачивания ${expandKey} должно быть строкой`);
else if(!rb[expandKey].trim())errors.push(`Блок «${bname}»: поле разворачивания пустое`);
else{
expand=rb[expandKey];const keys=new Set(attrs.map(a=>a.key)),seen=new Set(),re=/\{([^{}\s]+)\}/g;let m;
while((m=re.exec(expand))){const k=m[1];
if(k==="__children"){if(kind!=="c")warnings.push(`Блок «${bname}»: плейсхолдер {__children} допустим только для kind c`);continue}
if(keys.has(k)||seen.has(k))continue;seen.add(k);
warnings.push(`Блок «${bname}»: плейсхолдер {${k}} не совпадает ни с одним атрибутом блока`)}
if(kind==="c"&&!/\{__children\}/.test(expand))warnings.push(`Блок «${bname}»: kind c, но в expand нет плейсхолдера {__children} — вложенные блоки не попадут в экспорт`);
}
let color="";
const rawColor=rb.color!==undefined?rb.color:(rb.tint!==undefined?rb.tint:"");
if(rawColor!==""&&rawColor!==null&&rawColor!==undefined){
if(typeof rawColor!=="string"&&typeof rawColor!=="number")errors.push(`Блок «${bname}»: поле color должно быть строкой в формате #RRGGBB`);
else{const nc=pluginNormColor(rawColor);if(!nc)errors.push(`Блок «${bname}»: недопустимый color «${rawColor}» (ожидается #RRGGBB)`);else color=nc}
}
blocks.push({name:bname,ru,category,kind,description:bdesc,attrs,expand,color,allowed,hasinside,base});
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
let registry="";
if(raw.registry!==undefined&&raw.registry!==null&&String(raw.registry).trim()!==""){
if(typeof raw.registry!=="string")errors.push("Поле registry должно быть строкой");
else{
const p=String(raw.registry).replace(/\\/g,"/").replace(/^\.\/+/,"").trim();
if(p.startsWith("/")||/(^|\/)\.\.(\/|$)/.test(p))errors.push(`registry «${raw.registry}»: путь должен быть относительным внутри папки плагина`);
else registry=p;
}
}
if(!blocks.length&&!quests.length&&!registry&&!errors.length)warnings.push("Плагин не содержит блоков и квестов");
return{valid:errors.length===0,errors,warnings,manifest:{name,version,author,description,blocks,quests,registry}};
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
const isContainer=(block.kind||"s")==="c",kids=Array.isArray(n.children)?n.children:[];
for(const a of block.attrs||[]){if(a.required&&!String(attrs[a.key]??"").trim()){
const msg=`Блок плагина «${pluginName}» / «${blockName}»: не заполнен обязательный атрибут «${a.key}» — подставлено пустое значение`;
note("warn",msg);marks.push(pad+pluginXmlComment(msg))}}
const seenWarn=new Set(),seenEntWarn=new Set();
let hasChildPh=false;
let frag=pluginIndentFragment(block.expand,pad);
frag=frag.replace(/\{([^{}\s]+)\}/g,(m,key)=>{
if(key==="__children"){
if(!isContainer){if(!seenWarn.has(key)){seenWarn.add(key);note("error",`Блок плагина «${pluginName}» / «${blockName}»: плейсхолдер {__children} допустим только для блоков kind: c`)}return""}
hasChildPh=true;return m;
}
if(defs.has(key)){const def=defs.get(key);let v=attrs[key];if(v===undefined||v===null)v=def.default??"";if(!seenEntWarn.has(key)){const bad=pluginEntityRefBad(def.type,v);if(bad){seenEntWarn.add(key);note("warn",`Блок плагина «${pluginName}» / «${blockName}»: в поле разворачивания ссылка на сущность не существует — ${bad}`)}}return pluginEscXml(v)}
if(!seenWarn.has(key)){seenWarn.add(key);note("warn",`Блок плагина «${pluginName}» / «${blockName}»: в поле разворачивания неизвестный плейсхолдер {${key}} — подставлено пустое значение`)}
return""});
if(kids.length){
if(!isContainer){
note("error",`Блок плагина «${pluginName}» / «${blockName}»: блок kind: s не может содержать вложенные теги — они не выведены`);
}else if(!hasChildPh){
note("error",`Блок плагина «${pluginName}» / «${blockName}»: в expand нет плейсхолдера {__children} — вложенные теги не выведены`);
}else{
const kidsStr=kids.map(c=>nodeXML(c,dep+1,diag)).filter(Boolean).join("\n");
const outLines=[];
for(const line of frag.split("\n")){
if(!line.includes("{__children}")){outLines.push(line);continue}
if(line.trim()==="{__children}"){if(kidsStr)outLines.push(kidsStr);continue}
const indent=(line.match(/^[ \t]*/)||[""])[0];
outLines.push(line.replace(/\{__children\}/g,kidsStr.replace(/\n/g,"\n"+indent)));
}
frag=outLines.join("\n");
}
}else if(hasChildPh){
const outLines=[];
for(const line of frag.split("\n")){
if(!line.includes("{__children}")){outLines.push(line);continue}
if(line.trim()==="{__children}")continue;
outLines.push(line.replace(/\{__children\}/g,""));
}
frag=outLines.join("\n");
}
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
while((m=re.exec(exp))){const k=m[1];
if(k==="__children"){if(d.kind!=="c"&&!seen.has(k)){seen.add(k);out.push({level:"error",msg:`${where}: плейсхолдер {__children} допустим только для блоков kind: c`})}continue}
if(keys.has(k)||seen.has(k))continue;seen.add(k);
out.push({level:"warn",msg:`${where} (${d.ru}): плейсхолдер {${k}} не совпадает ни с одним атрибутом блока — будет подставлено пустое значение`})}
}
const kids=Array.isArray(n.children)?n.children:[];
if(kids.length){
if(d.kind!=="c")out.push({level:"error",msg:`${where} (${d.ru}): блок kind: s не допускает вложенные теги`});
else{
if(typeof exp==="string"&&!/\{__children\}/.test(exp))out.push({level:"error",msg:`${where} (${d.ru}): в expand нет плейсхолдера {__children} — вложенные теги не попадут в экспорт`});
for(const c of kids)if(!tagAllowedIn(d.allow,c.tag))out.push({level:"error",msg:`${where} (${d.ru}): вложенный тег <${c.tag}> не разрешён (allowed: ${(d.allow&&d.allow.length)?d.allow.join(", "):"пусто"})`});
}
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

/* plugin-core: shared registry/state helpers */
const PLUGIN_MANIFEST_NAMES=["manifest.yaml","manifest.yml","plugin.yaml","plugin.yml"];
const PLUGIN_ATTR_TYPES=["text","number","decimal","select","item","mob","npc","recipe","quest","step","ui","color","sprite"];
const PLUGIN_ATTR_ALIASES={string:"text",str:"text",text:"text",number:"number",int:"number",integer:"number",decimal:"decimal",float:"decimal",double:"decimal",select:"select",enum:"select",dropdown:"select",list:"select",item:"item",mob:"mob",npc:"npc",recipe:"recipe",quest:"quest",step:"step",ui:"ui",color:"color",sprite:"sprite"};
/* ПЛАГИНЫ: блоки в реестре TAGS и в палитре */
const PLUGIN_CAT_BASE={act:"spawn",cond:"kill",text:"label",journal:"journal",fx:"fade",reward:"reward",option:"notify",step:"spawn",tpl:"spawn"};
const PLUGIN_FIELD_T={text:"text",number:"number",decimal:"decimal",select:"select",item:"text",mob:"text",npc:"text",recipe:"text",quest:"text",step:"step",ui:"text",color:"text",sprite:"text"};
const PLUGIN_FIELD_LIST={item:"dl-item",mob:"dl-mob",npc:"dl-npc",recipe:"dl-recipe",quest:"dl-quest",ui:"dl-ui",color:"dl-color"};
function pluginTagName(pluginName,blockName){return "@"+pluginName+"/"+blockName}
function pluginTagInfo(tag){const d=TAGS[tag];return d&&d.plug?d.plug:null}
function pluginBaseTag(tag){const d=TAGS[tag];return d&&d.plug&&d.base?d.base:tag}
function tagAllowedIn(allow,tag){if(!Array.isArray(allow)||!allow.length)return false;if(allow.includes(tag))return true;const base=pluginBaseTag(tag);return base!==tag&&allow.includes(base)}
function pluginFieldFor(a){const t=PLUGIN_FIELD_T[a.type]||"text";return{k:a.key,ru:a.ru||a.key,t,pt:a.type,req:!!a.required,def:String(a.default??""),ph:"",list:PLUGIN_FIELD_LIST[a.type]||"",opts:t==="select"?(a.options||[]).slice():null}}
function pluginDefaultAttrs(tag){const d=TAGS[tag],out={};if(!d)return out;for(const f of d.attrs){let v=f.def??"";if(f.t==="select"&&v===""&&f.opts&&f.opts.length)v=f.opts[0];out[f.k]=v}return out}
function pluginNormColor(v){const s=String(v??"").trim();if(!s)return"";const m=s.match(/^#?([0-9a-fA-F]{6})$/);return m?"#"+m[1].toUpperCase():""}
function syncPluginTags(){
const live=new Map();
for(const p of PLUGINS)for(const b of p.blocks)live.set(pluginTagName(p.name,b.name),{plugin:p,block:b});
for(const[tag,d]of Object.entries(TAGS))if(d.plug)d.orphan=!live.has(tag);
for(const[tag,{plugin,block}]of live){
const cat=block.category||plugin.name;
if(!CATS[cat])CATS[cat]=[cat,catInfo(cat)[1]];
const color=pluginNormColor(block.color||block.tint||"");
TAGS[tag]={ru:block.ru||block.name,cat,fam:cat==="cond"?"cond":cat==="fx"?"param":"node",kind:block.kind==="c"?"c":"s",hasinside:block.hasinside===true,text:false,condAttr:"",desc:block.description||plugin.description||"",attrs:(block.attrs||[]).map(pluginFieldFor),allow:block.kind==="c"&&Array.isArray(block.allowed)?block.allowed.slice():[],base:block.base||PLUGIN_CAT_BASE[cat]||"spawn",orphan:false,color:color||"",plug:{plugin:plugin.name,block:block.name,version:plugin.version,expand:block.expand||"",color:color||"",origin:pluginOrigin(plugin)}};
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
  if(origin!=="builtin"&&man.registry) pluginDiag("warn",man.name,"Поле registry не применяется — реестр тегов задаётся встроенным плагином System","bundled");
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
      if(man.registry) pluginDiag("warn",man.name,"Поле registry не применяется — реестр тегов задаётся встроенным плагином System","localStorage");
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
if(man.registry) pluginDiag("warn",man.name,"Поле registry не применяется — реестр тегов задаётся встроенным плагином System",mfPath);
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
function ensureProjectPlugins(p){if(!p)return[];if(!Array.isArray(p.plugins))p.plugins=[];return p.plugins}
function ensureProjectGlobalPluginState(p){if(!p)return p; if(!Array.isArray(p.disabledGlobalPlugins))p.disabledGlobalPlugins=[]; if(!Array.isArray(p.enabledGlobalPlugins))p.enabledGlobalPlugins=[]; if(!Array.isArray(p.globalSeen))p.globalSeen=[]; return p}
function normalizeAllProjectPlugins(){if(!S||!Array.isArray(S.projects))return;for(const p of S.projects){ensureProjectPlugins(p);ensureProjectGlobalPluginState(p)}}
function projectPluginRef(p,name){return ensureProjectPlugins(p).find(x=>x&&x.name===name)||null}
function setProjectPlugin(p,name,version){const list=ensureProjectPlugins(p);const i=list.findIndex(x=>x&&x.name===name);const prev=i>=0?list[i]:null;const ref={name,version:String(version||"0.0.0"),exportQuests:prev&&prev.exportQuests===false?false:true};if(i>=0)list[i]=ref;else list.push(ref);return ref}
function removeProjectPlugin(p,name){const list=ensureProjectPlugins(p);const i=list.findIndex(x=>x&&x.name===name);if(i>=0)list.splice(i,1);return i>=0}
function setProjectPluginExport(p,name,on){const pl=PLUGINS.find(x=>x.name===name); if(pluginIsBuiltin(pl)) return null; const list=ensureProjectPlugins(p);let r=list.find(x=>x&&x.name===name);if(!r){if(!on)return null;r={name,version:(pl||{}).version||"0.0.0",exportQuests:!!on};list.push(r)}else r.exportQuests=!!on;return r}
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

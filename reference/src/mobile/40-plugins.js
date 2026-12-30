/* ══════════ ПЛАГИНЫ ══════════ */
const PLUGIN_STORE_KEY="questforge_plugins_v1";
/*QF-BUNDLED-PLUGINS-BEGIN*/
const BUNDLED_PLUGINS=[];
/*QF-BUNDLED-PLUGINS-END*/
const PLUGINS=[];
const PLUGIN_BLOCK_INDEX=new Map();
const PLUGIN_DIAG=[];
let PLUGIN_DIR="";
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
function defaultUiState(){return {mtab:"canvas",zoom:1,folded:[]};}
function normalizeUiState(){
  if(!S.uiState||typeof S.uiState!=="object"||Array.isArray(S.uiState)) S.uiState={};
  const u=S.uiState;
  if(!["tree","canvas","blocks","xml","check"].includes(u.mtab)) u.mtab="canvas";
  if(typeof u.zoom!=="number"||!isFinite(u.zoom)) u.zoom=1;
  u.zoom=Math.min(1.4,Math.max(0.7,Math.round(u.zoom*100)/100));
  if(!Array.isArray(u.folded)) u.folded=[];
  u.folded=u.folded.filter(x=>typeof x==="string");
}
function restoreUiState(){
  const u=S.uiState||{};
  ui.mtab=["tree","canvas","blocks","xml","check"].includes(u.mtab)?u.mtab:"canvas";
  if(!S.showXmlTab&&ui.mtab==="xml") ui.mtab="canvas";
  if(S.uiPreset==="focus"&&ui.mtab==="check") ui.mtab="canvas";
  ui.zoom=(typeof u.zoom==="number"&&isFinite(u.zoom))?Math.min(1.4,Math.max(0.7,u.zoom)):1;
  ui.folded=Array.isArray(u.folded)?u.folded.filter(x=>typeof x==="string"):[];
}
function syncUiState(){
  if(!S.uiState||typeof S.uiState!=="object"||Array.isArray(S.uiState)) S.uiState={};
  S.uiState.mtab=ui.mtab;
  S.uiState.zoom=ui.zoom;
  S.uiState.folded=Array.isArray(ui.folded)?ui.folded.slice():[];
}
function persistUiState(){
  syncUiState();
  try{localStorage.setItem(LS,JSON.stringify(S))}catch(e){}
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
}
function resetAllSettings(){
  S.font="JetBrainsMono NF";
  S.theme="dark";
  S.dragHoldMs=320;
  S.toastMs=2100;
  S.openQuestOnCreate=true;
  S.autoOpenQuest=true;
  S.showMoveButtons=false;
  S.showSideTreeButtons=true;
  S.showBottomTreeButtons=false;
  S.sideTreeRename=true;
  S.sideTreeAdd=true;
  S.sideTreeDelete=true;
  S.showBlockMoveButton=false;
  S.showXmlTab=false;
  S.showSaveInd=true;
  S.showZoomControls=true;
  S.uiDensity="standard";
  S.uiFontScale=100;
  S.uiFontPct=100;
  S.uiPreset="standard";
  S.uiPanelLeft=264;
  S.uiPanelRight=352;
  S.uiCanvasScale=100;
  S.uiTileBd=1;
  S.uiTilePad=10;
  S.uiTileGap=10;
  S.uiCanvasW=740;
  S.swipeTabs=true;
  S.swipeTabsPx=60;
  S.swipeAnim=true;
  S.swipeAnimType="slide";
  S.swipeAnimMs=280;
  S.swipeFollow=true;
  S.confirmDelete=true;
  S.confirmDuplicate=true;
  S.confirmGoHome=true;
  S.confirmRenameProject=true;
  S.confirmRenameFolder=true;
  S.confirmRenameQuest=true;
  S.confirmResetView=true;
  S.projectDeleteMode="trash";
  S.trashDays=30;
  S.snippetMatchMode="manual";
  S.snippetAutoAmbiguous="ask";
  S.uiState=defaultUiState();
  ui.mtab="canvas"; if(typeof closeSheet==="function") closeSheet();
  ui.zoom=1; ui.folded=[]; ui.showAllTags=false; ui.projectFolderMode="quests"; ui.projectFolderQid=null;
  normalizeSettings();
  applyFont(); persistUiState(); save(); renderAll();
}
function normalizeSettings(){
  if(typeof S.font!=="string") S.font="JetBrainsMono NF";
  if(typeof S.settingsSeen!=="boolean") S.settingsSeen=false;
  if(typeof S.dragHoldMs!=="number"||S.dragHoldMs<150||S.dragHoldMs>2000) S.dragHoldMs=320;
  if(typeof S.toastMs!=="number"||S.toastMs<800||S.toastMs>10000) S.toastMs=2100;
  if(typeof S.openQuestOnCreate!=="boolean") S.openQuestOnCreate=true;
  if(typeof S.autoOpenQuest!=="boolean") S.autoOpenQuest=true;
  if(typeof S.showMoveButtons!=="boolean") S.showMoveButtons=false;
  if(typeof S.showSideTreeButtons!=="boolean") S.showSideTreeButtons=true;
  if(typeof S.showBottomTreeButtons!=="boolean") S.showBottomTreeButtons=true;
  if(typeof S.sideTreeRename!=="boolean") S.sideTreeRename=true;
  if(typeof S.sideTreeAdd!=="boolean") S.sideTreeAdd=true;
  if(typeof S.sideTreeDelete!=="boolean") S.sideTreeDelete=true;
  if(typeof S.showBlockMoveButton!=="boolean") S.showBlockMoveButton=false;
  if(typeof S.showXmlTab!=="boolean") S.showXmlTab=false;
  if(typeof S.showSaveInd!=="boolean") S.showSaveInd=true;
  if(typeof S.showZoomControls!=="boolean") S.showZoomControls=true;
  if(!["standard","compact"].includes(S.uiDensity)) S.uiDensity="standard";
  if(typeof S.uiFontScale==="number"){ if(!isFinite(S.uiFontScale)||S.uiFontScale<80||S.uiFontScale>140) S.uiFontScale=100; else S.uiFontScale=Math.round(S.uiFontScale); }
  else if(!["small","normal","large"].includes(S.uiFontScale)) S.uiFontScale="normal";
  if(!["standard","compact","focus","custom"].includes(S.uiPreset)) S.uiPreset="standard";
  normalizeUiEditorSettings();
  if(S.uiPreset==="standard"&&S.uiDensity==="standard"&&S.uiFontPct===100) S.uiPreset="standard";
  else if(S.uiPreset==="compact"&&S.uiDensity==="compact"&&S.uiFontPct===90) S.uiPreset="compact";
  else if(S.uiPreset==="focus"&&S.uiDensity==="compact"&&S.uiFontPct===100) S.uiPreset="focus";
  normalizeUiState();
  if(typeof S.confirmDelete!=="boolean") S.confirmDelete=true;
  if(typeof S.confirmDuplicate!=="boolean") S.confirmDuplicate=true;
  if(typeof S.confirmGoHome!=="boolean") S.confirmGoHome=true;
  if(typeof S.confirmRenameProject!=="boolean") S.confirmRenameProject=true;
  if(typeof S.confirmRenameFolder!=="boolean") S.confirmRenameFolder=true;
  if(typeof S.confirmRenameQuest!=="boolean") S.confirmRenameQuest=true;
  if(typeof S.confirmResetView!=="boolean") S.confirmResetView=true;
  if(!["trash","delete"].includes(S.projectDeleteMode)) S.projectDeleteMode="trash";
  if(typeof S.trashDays!=="number"||S.trashDays<1||S.trashDays>3650) S.trashDays=30;
  if(!Array.isArray(S.projectTrash)) S.projectTrash=[];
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
    <div style="margin-top:8px;display:flex;gap:8px;flex-wrap:wrap"><button class="btn primary" data-act="newproj-lplug-import">⤓ Добавить локальный плагин</button></div>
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
    <div style="margin-top:8px;display:flex;gap:8px;flex-wrap:wrap"><button class="btn primary" data-act="plugin-import-local" data-pid="${escA(p.id)}">⤓ Добавить локальный плагин</button></div>
    ${PLUGINS.filter(pl=>!pl.global && !projectPluginRef(p,pl.name)).length?`<div style="margin-top:10px">${PLUGINS.filter(pl=>!pl.global && !projectPluginRef(p,pl.name)).map(pl=>`<div style="display:flex;gap:8px;align-items:center;margin:6px 0"><span><b>${esc(pl.name)}</b> <span class="mono">v${esc(pl.version)}</span></span><button class="btn small" data-act="proj-lplug-add" data-pid="${escA(p.id)}" data-name="${escA(pl.name)}">Подключить</button></div>`).join("")}</div>`:""}
  </div>
  <div style="margin-top:16px"><b>Инструменты</b><div style="margin-top:8px"><button class="btn" data-act="project-recognize-snippets" data-pid="${escA(p.id)}"> Распознать сниппеты</button></div></div>
  <div class="dfoot"><button class="btn" data-act="modal-close">Закрыть</button></div>`,true);
  modalGuard={focusSel:"#psName",text:"Изменения в имени проекта не сохранены. Выйти без сохранения?",dirty:()=>{const i=$("#psName");return !!i&&i.value!==p.name&&S.confirmRenameProject!==false}};
}
function openEditorSettingsChoice(){
  openModal(`<h3 style="justify-content:center;padding-left:30px">Настройки</h3>
  <div class="dfoot" style="justify-content:center"><button class="btn primary" data-act="settings-program">Программы</button><button class="btn" data-act="settings-project">Проекта</button></div>`);
}
function openUiEditorMobile(){
  const sec=(t)=>`<div class="frow" style="margin-top:14px;padding-top:10px;border-top:1px solid var(--line)"><b style="font-size:12px;color:var(--dim);text-transform:uppercase;letter-spacing:.04em">${t}</b></div>`;
  const chk=(act,checked,label)=>`<div class="frow" style="margin-top:10px"><label style="display:flex;align-items:flex-start;gap:10px;cursor:pointer"><input type="checkbox" data-act="${act}" ${checked?"checked":""} style="width:auto;margin-top:2px"><span>${label}</span></label></div>`;
  const num=(id,act,min,max,val,step=1)=>`<input id="${id}" type="number" min="${min}" max="${max}" step="${step}" value="${val}" data-act="${act}" style="width:90px">`;
  const range=(id,act,min,max,val,step=1)=>`<input id="${id}" type="range" min="${min}" max="${max}" step="${step}" value="${val}" data-act="${act}" style="flex:1;min-width:0">`;
  const row=(label,act,min,max,val,step=1)=>`<div class="frow" style="margin-top:10px"><label>${label}</label><div style="display:flex;align-items:center;gap:10px;margin-top:6px">${range("m_"+act,act,min,max,val,step)}${num("mn_"+act,act,min,max,val,step)}</div></div>`;
  openModal(`<h3>Настройка интерфейса</h3>
  ${row("Масштаб холста (%)","uied-canvas-scale",70,140,S.uiCanvasScale||100)}
  ${row("Размер шрифта интерфейса (%)","uied-font",80,140,qfUiFontPct())}
  ${row("Толщина плиток","uied-bd",1,4,S.uiTileBd||1)}
  ${row("Внутренний отступ плиток","uied-pad",6,20,S.uiTilePad||10)}
  ${row("Расстояние между плитками","uied-gap",4,20,S.uiTileGap||10)}
  ${row("Ширина холста (px)","uied-canvas-w",600,1000,S.uiCanvasW||740,10)}
  <div class="frow" style="margin-top:10px"><label>Профиль интерфейса</label>
    <select data-act="uied-preset" style="margin-top:6px;min-width:220px">
      <option value="standard" ${S.uiPreset==="standard"?"selected":""}>Стандарт</option>
      <option value="compact" ${S.uiPreset==="compact"?"selected":""}>Компакт</option>
      <option value="focus" ${S.uiPreset==="focus"?"selected":""}>Фокус на редакторе</option>
      ${S.uiPreset==="custom"?'<option value="custom" selected disabled>Пользовательский</option>':""}
    </select>
  </div>
  <div class="frow" style="margin-top:10px"><label>Плотность интерфейса</label>
    <select data-act="uied-density" style="margin-top:6px;min-width:220px">
      <option value="standard" ${S.uiDensity!=="compact"?"selected":""}>Стандартная</option>
      <option value="compact" ${S.uiDensity==="compact"?"selected":""}>Компактная</option>
    </select>
  </div>
  ${sec("Навигация")}
  ${chk("uied-swipe-tabs",S.swipeTabs!==false,"Свайпы между разделами")}
  ${row("Длина свайпа (px)","uied-swipe-px",20,200,S.swipeTabsPx||60)}
  ${chk("uied-swipe-anim",S.swipeAnim!==false,"Анимация свайпа")}
  <div class="frow" style="margin-top:10px"><label>Тип анимации свайпа</label>
    <select data-act="uied-swipe-anim-type" style="margin-top:6px;min-width:220px">
      <option value="slide" ${S.swipeAnimType==="slide"?"selected":""}>Слайд</option>
      <option value="parallax" ${S.swipeAnimType==="parallax"?"selected":""}>Параллакс</option>
      <option value="fade" ${S.swipeAnimType==="fade"?"selected":""}>Затухание</option>
      <option value="zoom" ${S.swipeAnimType==="zoom"?"selected":""}>Масштаб</option>
    </select>
  </div>
  ${row("Длительность анимации свайпа (мс)","uied-swipe-anim-ms",80,800,S.swipeAnimMs||280,10)}
  ${chk("uied-swipe-follow",S.swipeFollow!==false,"Следовать за пальцем")}
  ${sec("Элементы")}
  ${chk("uied-show-xml",!!S.showXmlTab,"Показывать раздел XML")}
  ${chk("uied-show-saveind",S.showSaveInd!==false,"Показывать индикатор сохранения")}
  ${chk("uied-show-zoomctl",S.showZoomControls!==false,"Показывать кнопки масштаба")}
  ${chk("uied-show-side",S.showSideTreeButtons!==false,"Боковые кнопки у объектов")}
  <div class="frow" style="margin:8px 0 0 28px;display:${S.showSideTreeButtons===false?"none":"block"}">
    ${chk("uied-side-rename",S.sideTreeRename!==false,"Показывать «Переименовать»")}
    ${chk("uied-side-add",S.sideTreeAdd!==false,"Показывать «Добавить» (у папок)")}
    ${chk("uied-side-move",!!S.showMoveButtons,"Показывать «Переместить»")}
    ${chk("uied-side-delete",S.sideTreeDelete!==false,"Показывать «Удалить»")}
  </div>
  ${chk("uied-show-bottom",!!S.showBottomTreeButtons,"Нижние кнопки")}
  ${chk("uied-show-block-move",!!S.showBlockMoveButton,"Показывать кнопку «Переместить» у блоков")}
  <div class="dfoot" style="margin-top:18px;display:flex;gap:8px;flex-wrap:wrap">
    <button class="btn" data-act="uied-reset">Сбросить вид</button>
    <span style="flex:1"></span>
    <button class="btn primary" data-act="modal-close">Готово</button>
  </div>`,560);
}
function openSettings(){
  const fonts=allFonts();
  const cur=S.font||'JetBrainsMono NF';
  const opts=fonts.map(f=>`<option value="${esc(f.id)}"${f.id===cur?' selected':''}>${esc(f.name)}</option>`).join('');
  const isLight=S.theme==='light';
  const sec=(t)=>`<div class="frow" style="margin-top:16px;padding-top:12px;border-top:1px solid var(--line)"><b style="font-size:12px;color:var(--dim);text-transform:uppercase;letter-spacing:.04em">${t}</b></div>`;
  const chk=(act,checked,label)=>`<div class="frow" style="margin-top:10px"><label style="display:flex;align-items:flex-start;gap:10px;cursor:pointer"><input type="checkbox" data-act="${act}" ${checked?"checked":""} style="width:auto;margin-top:2px"><span>${label}</span></label></div>`;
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

  ${sec("Управление")}
  <div class="frow" style="margin-top:10px"><label>Удержание для перетаскивания (мс)</label>
    <div style="display:flex;align-items:center;gap:10px;margin-top:6px">
      <input id="setDragHold" type="range" min="150" max="2000" step="10" value="${S.dragHoldMs||320}" data-act="settings-draghold" style="flex:1">
      <span id="setDragHoldVal" class="mono" style="min-width:52px;text-align:right;color:var(--dim)">${S.dragHoldMs||320}</span>
    </div>
  </div>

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
    <button class="btn" data-act="settings-export">⇩ Экспорт</button>
    <button class="btn" data-act="settings-import">⤓ Импорт</button>
  </div>

  <div class="dfoot" style="margin-top:22px;display:flex;gap:8px;flex-wrap:wrap;align-items:center">
    <button class="btn danger" data-act="settings-reset-all">Сбросить настройки</button>
    <span style="flex:1"></span>
    <button class="btn primary" data-act="modal-close">Готово</button>
  </div>`, 560);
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
function load(){try{const d=JSON.parse(localStorage.getItem(LS));if(d&&Array.isArray(d.projects))return d}catch(e){}return null}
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
  syncUiState();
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

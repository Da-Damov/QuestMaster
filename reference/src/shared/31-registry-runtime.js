/* ══════════ РЕЕСТР: парсинг, производные, общие утилиты/состояние ══════════ */
const TAGS={};
(function(){
const reg=qfYamlParse(REGISTRY_YAML);
(reg.tags||[]).forEach(t=>{
const attrs=(t.attributes||[]).map(a=>({k:a.key||"",ru:a.ru||a.key||"",t:a.type||"text",req:a.required===true,def:a.default!=null?String(a.default):"",ph:a.placeholder!=null?String(a.placeholder):"",list:a.list||"",opts:a.options!=null?String(a.options).split("|"):null}));
const al=Array.isArray(t.allowed)?t.allowed:(typeof t.allowed==="string"?t.allowed.trim().split(/\s+/):[]);
TAGS[t.name||""]={ru:t.ru||"",cat:t.category||"",fam:t.family||"",kind:t.kind||"",hasinside:t.hasinside===true,text:t.text===true,condAttr:t.condition||"",desc:(t.description||"").trim(),attrs,allow:al.filter(Boolean)};
});
})();
if(!Object.keys(TAGS).length){
const ov=document.createElement("div");
ov.style.cssText="position:fixed;inset:0;z-index:9999;display:flex;align-items:center;justify-content:center;background:var(--bg);color:var(--tx);font-size:15px;font-weight:600;text-align:center;padding:24px";
ov.textContent="Реестр тегов не загружен. Это исходник reference/ — откройте dist/index.html после bash scripts/prepare-web.sh (или запустите cargo tauri dev).";
document.body.appendChild(ov);
throw new Error("QF: empty registry");
}
const COND=Object.keys(TAGS).filter(k=>TAGS[k].fam==="cond");
const STEP_TAGS=Object.keys(TAGS).filter(k=>TAGS[k].fam==="step");
const PARAM_TAGS=new Set(["scale","position","rotation","color","persist","from","to"]);
const PARAM_INNER=new Set(["label","image","lerp","from","to","fade"]);
const TPL_COND={};STEP_TAGS.forEach(k=>{if(TAGS[k].condAttr)TPL_COND[k]=TAGS[k].condAttr});
const CATS={step:["Шаги","#FFAA00"],tpl:["Шаблоны","#FF7A1A"],option:["Опции","#3D8BFF"],cond:["Условия","#FF4D6D"],act:["Действия","#2FBF71"],text:["Текст и иконки","#00B8D4"],journal:["Журнал","#A855F7"],reward:["Награды","#FFD500"],fx:["Эффекты и HUD","#E452C8"]};
function catInfo(cat){
if(CATS[cat])return CATS[cat];
let h=0;for(let i=0;i<cat.length;i++)h=(h*31+cat.charCodeAt(i))&0x7fffffff;
return[cat,"hsl("+(h%360)+" 70% 55%)"];
}
/* Индивидуальные оттенки блоков внутри категории (авто-опция не трогаем — её задаёт класс) */
const TINT={
step:"#FFAA00",
killstep:"#FF7A1A",collectstep:"#FF8C2B",removestep:"#F0640F",craftstep:"#FF9838",consumestep:"#E86F1F",
notify:"#2E7CE6",
kill:"#FF4D6D",death:"#E63E5C",collect:"#FF6B71",remove:"#F0435F",place:"#FF5C86",breakblock:"#E85570",craft:"#FF7059",mount:"#F65E86",consume:"#FF8A70",pet:"#F2557D",speak:"#E94F8A",complete:"#FF6595",existmobs:"#D94A66",inverse:"#C94058",click:"#FF7A9A",window:"#E85C7A",useteleporter:"#F0688C",look:"#FF5F74",walk:"#EF5470",jump:"#FF6E82",lightningrepair:"#FF7A45",condition:"#D9556F",
spawn:"#26B36A",clearmobs:"#37C97E",spawnmobs:"#1FA85F",start:"#45D08C",startstep:"#2ED3A7",attention:"#29BB74",teleport:"#1E9E58",delay:"#3AD189",reward:"#2FBF71",
intro:"#00D9A6",desc:"#00B8D4",finish:"#009FC2",label:"#1FC4DE",row:"#0AA9C6",image:"#12B7D2",
info:"#A855F7",journal:"#9333EA",replace:"#B06AF5",append:"#9D4EDD",
rewards:"#FFD500",
fade:"#E452C8",lerp:"#D648C0",from:"#EE6AD2",to:"#C93FB4",scale:"#F05ED0",position:"#DA4AC4",rotation:"#E968CE",color:"#CF44BC",persist:"#F277D6"
};
const tagColor=t=>TINT[t]||TAGS[t]?.color||TAGS[t]?.plug?.color||catInfo(TAGS[t].cat)[1];
function buildPalette(){
const P=[];
for(const cat of Object.keys(CATS)){
for(const[name,d]of Object.entries(TAGS)){
if(d.cat!==cat)continue;
if(d.orphan)continue;
if(d.fam==="step"){
if(!d.condAttr){
P.push({tag:"step",ru:"Свой шаг",preset:{attrs:{id:"new_step"},kids:[["desc",{},"Текст шага"],["option",{to:"#close",text:"Ок"}]]}});
P.push({tag:"step",ru:"Шаг #start",sys:true,preset:{attrs:{id:"#start"},kids:[["desc",{},"Текст шага"],["option",{to:"#close",text:"Ок"}]]}});
P.push({tag:"step",ru:"Шаг #end",sys:true,preset:{attrs:{id:"#end"},kids:[["desc",{},"Текст шага"],["option",{to:"#close",text:"Ок"}]]}});
P.push({tag:"step",ru:"Шаг #end_dark_side",sys:true,preset:{attrs:{id:"#end_dark_side"},kids:[["desc",{},"Текст шага"],["option",{to:"#close",text:"Ок"}]]}});
}else{
P.push({tag:name,ru:d.ru,preset:{attrs:{id:"new_"+name},kids:[["intro",{},"Задание…"],["desc",{},"Ещё не выполнено…"],["finish",{},"Отлично!"],["__cond",{}],["__rewards",{}],["option",{to:"#end",text:"Ок"}]]}});
}
continue;
}
if(name==="option"){
P.push({tag:"option",ru:"Кнопка",preset:{attrs:{to:"#close",text:"Ок"}}});
P.push({tag:"option",ru:"Авто-опция",preset:{attrs:{auto:"",check:"0.5"}}});
continue;
}
if(name==="rewards"){P.push({tag:name,preset:{attrs:{type:"Display"}}});continue}
if(name==="reward"){P.push({tag:name,preset:{attrs:{mode:"exp",exp:"100"}}});continue}
P.push({tag:name});
}
}
return P;
}
let PALETTE=buildPalette();
const SYS_STEPS=["#close","#undef","#start","#end","#end_dark_side"];
const PRESET_HEX=["#FFFFFF","#000000","#FF0000","#00FF00","#0000FF","#FFFF00","#FFAA00","#00FFFF","#FF00FF","#AA00FF","#FF66CC","#AAAAAA"];
const QF_BLOCK_COLORS=["#FFFFFF","#AAAAFF","#5555FF","#0000FF","#FFFFAA","#B6C4B6","#4984B6","#0055AA","#FFFF55","#B6F249","#49C449","#00AA55","#FFFF00","#AAFF00","#55FF00","#00FF00","#FFAAAA","#C47BC4","#843BF2","#5500FF","#FFBD7B","#CF9F9F","#6060CF","#3B3BB6","#FFD43B","#CFE730","#309F30","#0D7B49","#FFD500","#B6D400","#49BD00","#00AA00","#FF5555","#F23B84","#C40DC4","#AA00FF","#FF663B","#FF4860","#9F009F","#7B0DB6","#FF860D","#CF6700","#604830","#3B3B49","#FFAA00","#B68600","#496600","#005500","#FF0000","#FF0055","#FF00AA","#FF00FF","#FF2A00","#F21E3B","#C4077B","#AA00AA","#FF5500","#C43E0D","#841E3B","#550055","#FF8000","#AA5500","#552B00","#000000"];
function qfIsSpawnerItem(item){const s=String(item||"").trim(),low=s.toLowerCase();if(/spawner/i.test(low)||/спавнер/i.test(low))return true;return(typeof SPAWNERS!=="undefined"&&Array.isArray(SPAWNERS))?SPAWNERS.some(x=>String(x||"").trim().toLowerCase()===low):false}
function qfDataAttrHTML(f,n){
 if(f.k!=="data"||!n)return null;
 const d=TAGS[n.tag]||{},itemAttr=(d.attrs||[]).find(a=>a.k==="item"||a.t==="item");
 if(!itemAttr)return null;
 const enabled=Object.prototype.hasOwnProperty.call(n.attrs||{},"data");
 const adv=`<label class="row" style="cursor:pointer"><input type="checkbox" data-act="cdata-adv" data-id="${n.id}" style="width:auto"${enabled?" checked":""}> Расширенный режим <span class="mono" style="opacity:.6">data</span></label>`;
 if(!enabled)return{only:true,adv};
 const v=n.attrs.data??"",base=`data-fkey="data" data-fuid="${n.id}"`;
 if(S.manualData)return{adv,label:"data",inp:`<input type="number" step="1" ${base} value="${escA(v)}" placeholder="${escA(f.def||"")}">`};
 if(qfIsSpawnerItem(n.attrs[itemAttr.k])){
  const sv=String(v??""),rows=(typeof MOB_DATA!=="undefined"&&Array.isArray(MOB_DATA))?MOB_DATA:[];
  let opts=rows.map(m=>`<option value="${escA(String(m[0]))}"${sv===String(m[0])?" selected":""}>${esc(String(m[0]))} — ${esc(m[2]||m[1])} (${esc(m[1])})</option>`).join("");
  if(sv!==""&&!rows.some(m=>String(m[0])===sv))opts+=`<option value="${escA(sv)}" selected>${esc(sv)} — (нет в справочнике)</option>`;
  return{adv,label:"Моб (data)",inp:`<select ${base}><option value="">— не указано —</option>${opts}</select>`};
 }
 const raw=parseInt(v,10),picked=Number.isFinite(raw)?(raw&63):-1;
 const sw=(typeof QF_BLOCK_COLORS!=="undefined"?QF_BLOCK_COLORS:[]).map((hex,i)=>`<button type="button" class="cdata-sw${i===picked?" on":""}" data-act="cdata-pick" data-id="${n.id}" data-v="${i}" style="background:${hex}" title="${i} · ${hex}"></button>`).join("");
 return{adv,label:"Цвет блока (data)",inp:`<div class="cdata-grid">${sw}</div><div class="cdata-row"><span class="cdata-val">${v===""?"—":esc(String(v))}</span><button type="button" class="btn small cdata-reset" data-act="cdata-clear" data-id="${n.id}"${v===""?" disabled":""}>Сбросить</button></div>`};
}
const npcRu=k=>{const f=NPC.find(x=>x[0]===k);return f?f[1]:k};
const plural=(n,a,b,c)=>{const m=n%100;if(m>10&&m<20)return c;const k=n%10;return k===1?a:k>1&&k<5?b:c};
const clamp=(n,a,b)=>Math.min(b,Math.max(a,n));
function hexToHsv(hex){const m=hex.replace("#","");const r=parseInt(m.slice(0,2),16)/255,g=parseInt(m.slice(2,4),16)/255,b=parseInt(m.slice(4,6),16)/255;
const mx=Math.max(r,g,b),mn=Math.min(r,g,b),d=mx-mn;let h=0;
if(d){if(mx===r)h=((g-b)/d)%6;else if(mx===g)h=(b-r)/d+2;else h=(r-g)/d+4;h*=60;if(h<0)h+=360}
return{h,s:mx?d/mx:0,v:mx}}
function hsvToHex(o){const{h,s,v}=o;const c=v*s,x=c*(1-Math.abs((h/60)%2-1)),m=v-c;let r,g,b;
if(h<60)[r,g,b]=[c,x,0];else if(h<120)[r,g,b]=[x,c,0];else if(h<180)[r,g,b]=[0,c,x];else if(h<240)[r,g,b]=[0,x,c];else if(h<300)[r,g,b]=[x,0,c];else[r,g,b]=[c,0,x];
const to=n=>Math.round((n+m)*255).toString(16).padStart(2,"0");return("#"+to(r)+to(g)+to(b)).toUpperCase()}
const $=s=>document.querySelector(s),$$=s=>[...document.querySelectorAll(s)];
/* Дебаунс с отменой: qfDebounce(fn, ms) возвращает функцию с .cancel(). */
function qfDebounce(fn,ms){let t=0;const d=function(...a){if(t)clearTimeout(t);t=setTimeout(()=>{t=0;fn.apply(this,a)},ms)};d.cancel=()=>{if(t){clearTimeout(t);t=0}};return d}
/* Точечный поиск textarea редактора по ключу data-tafront (без перебора всех .tafront). */
function qfTafrontEl(key){if(key==null)return null;try{return document.querySelector('.tafront[data-tafront="'+String(key).replace(/\\/g,"\\\\").replace(/"/g,'\\"')+'"]')}catch(e){return $$(".tafront").find(x=>x.dataset.tafront===key)||null}}
let qfKeyBuf="";
const LS="questforge_v5";
let modalStack=[],modalGuard=null,trashSel=new Set();
let _aqHas=false,_aqCache=null;
let lastTa=null;
document.addEventListener("focusin",e=>{const t=e.target;if(t&&t.classList&&t.classList.contains("tafront"))lastTa=t;else if(t&&/^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName))lastTa=null});
function captureTextFocus(){const el=lastTa&&document.body.contains(lastTa)?lastTa:(document.activeElement&&document.activeElement.classList.contains("tafront")?document.activeElement:null);
if(!el)return null;return{tafront:el.dataset.tafront,raw:el.dataset.raw??"",value:el.value,s:el.selectionStart,e:el.selectionEnd,st:el.scrollTop,sl:el.scrollLeft}}
function restoreTextFocus(snap){if(!snap)return;const el=qfTafrontEl(snap.tafront);if(!el)return;
if((el.dataset.raw??"")!==snap.raw||el.value!==snap.value)return;
el.focus({preventScroll:true});const max=el.value.length;el.setSelectionRange(Math.min(snap.s,max),Math.min(snap.e,max));el.scrollTop=snap.st;el.scrollLeft=snap.sl}

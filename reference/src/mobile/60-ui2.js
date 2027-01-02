/* МОДАЛКИ / ТОСТЫ */
function trashKey(it){return String(it&&it.deletedAt!=null?it.deletedAt:"")+"|"+String(it&&it.project&&it.project.id||"")}
function trashPurge(){
  const days=Math.max(1,+(S.trashDays||30)); const maxAge=days*24*60*60*1000; const now=Date.now();
  const before=(S.projectTrash||[]).length;
  S.projectTrash=(S.projectTrash||[]).filter(x=>x&&x.project&&((now-(+x.deletedAt||0))<maxAge));
  if(before!==S.projectTrash.length) save();
  return before-S.projectTrash.length;
}
function afterProjectRemoved(p){
  if(S.pid===p.id||!S.projects.some(x=>x.id===S.pid)){
    const p0=S.projects[0];
    S.pid=p0?p0.id:null;
    S.qid=p0?allQuests(p0.tree)[0]?.q.id||null:null;
  }
}
function moveProjectToTrash(p,idx){
  if(!S.projectTrash) S.projectTrash=[];
  S.projectTrash.unshift({project:clone(p),deletedAt:Date.now()});
  S.projects.splice(idx,1);
  afterProjectRemoved(p);
}
function deleteProjectHard(p,idx){
  S.projects.splice(idx,1);
  afterProjectRemoved(p);
}
function modalLayerHTML(html,wide,closeAct){
  return `<div class="scrim" data-act="${closeAct}"></div><div class="dialog${wide?" wide":""}"><button class="dlg-x" data-act="${closeAct}">✕</button>${html}</div>`;
}
function openModal(html,wide){
  closeSheet(); $("#sheet").hidden=true;
  modalStack=[]; modalGuard=null;
  $("#modalRoot").innerHTML=`<div class="modal-layer">${modalLayerHTML(html,wide,"modal-close")}</div>`;
  $("#modalRoot").hidden=false;
  const i=$("#modalInput");if(i){i.focus();i.select()}
}
function pushModal(html,wide,opts){
  opts=opts||{};
  closeSheet(); $("#sheet").hidden=true;
  const closeAct=opts.closeAct||"layer-cancel";
  const el=document.createElement("div"); el.className="modal-layer"; el.innerHTML=modalLayerHTML(html,wide,closeAct);
  $("#modalRoot").appendChild(el); $("#modalRoot").hidden=false;
  const entry={el,onCancel:opts.onCancel,onConfirm:opts.onConfirm};
  modalStack.push(entry);
  const i=el.querySelector("#modalInput");if(i){i.focus();i.select()}
  return entry;
}
function popModalLayer(entry){
  entry=entry||modalStack[modalStack.length-1]; if(!entry) return null;
  entry.el.remove();
  const i=modalStack.indexOf(entry); if(i>=0) modalStack.splice(i,1);
  if(!$("#modalRoot").children.length) $("#modalRoot").hidden=true;
  return entry;
}
function cancelModalLayer(){
  const entry=modalStack[modalStack.length-1]; if(!entry) return false;
  popModalLayer(entry);
  if(entry.onCancel) entry.onCancel();
  return true;
}
function confirmModalLayer(){
  const entry=modalStack[modalStack.length-1]; if(!entry) return false;
  popModalLayer(entry);
  if(entry.onConfirm) entry.onConfirm();
  return true;
}
function openLayerConfirm(title,text,ok,onConfirm,onCancel,okClass){
  const html=`<h3>${esc(title)}</h3><p style="color:var(--dim);font-size:13px">${esc(text).replace(/\n/g,"<br>")}</p><div class="dfoot"><button class="btn ghost" data-act="layer-cancel">Отмена</button><button class="btn ${okClass||"danger"}" data-act="layer-ok">${esc(ok)}</button></div>`;
  return pushModal(html,false,{onConfirm,onCancel});
}
function closeModal(){
  $("#modalRoot").hidden=true;$("#modalRoot").innerHTML="";
  confirmFn=promptFn=null;renameQ=null;_snipPending=null;modalStack=[];modalGuard=null;
}
function requestModalClose(){
  if(modalGuard&&modalGuard.dirty()){
    const g=modalGuard;
    openLayerConfirm("Выйти без сохранения?",g.text||"Изменения не сохранены. Выйти без сохранения?","Выйти",()=>{
      modalGuard=null;closeModal();renderAll();
    },()=>{
      const el=g.focusSel?document.querySelector(g.focusSel):null;
      if(el){el.focus();if(el.select)el.select()}
    },"danger");
    return false;
  }
  closeModal();renderAll();
  return true;
}
function loadTrashItems(){
  const items=S.projectTrash||[];
  const keys=new Set(items.map(trashKey));
  trashSel=new Set([...trashSel].filter(k=>keys.has(k)));
  return items;
}
function syncTrashSelection(){
  const items=S.projectTrash||[];
  document.querySelectorAll('#modalRoot [data-act="trash-sel"]').forEach(cb=>{cb.checked=trashSel.has(cb.dataset.key||"")});
  const all=document.querySelector('#modalRoot [data-act="trash-select-all"]');
  if(all) all.checked=items.length>0&&trashSel.size===items.length;
  const tools=document.querySelector('#modalRoot .trash-tools');
  if(!tools) return;
  let btn=tools.querySelector('[data-act="trash-del-selected"]');
  if(trashSel.size){
    if(!btn){btn=document.createElement("button");btn.className="btn danger";btn.dataset.act="trash-del-selected";tools.appendChild(btn)}
    btn.textContent=`Удалить выбранные (${trashSel.size})`;
  }else if(btn) btn.remove();
}
function openTrash(){
  trashPurge();
  const items=loadTrashItems();
  const days=Math.max(1,+(S.trashDays||30));
  const selCount=trashSel.size;
  const tools=items.length?`<div class="trash-tools"><label><input type="checkbox" class="trash-check" data-act="trash-select-all" ${selCount===items.length?"checked":""}> Выбрать все</label><span style="flex:1"></span>${selCount?`<button class="btn danger" data-act="trash-del-selected">Удалить выбранные (${selCount})</button>`:""}</div>`:"";
  const rows=items.length?items.map((it,i)=>{
    const p=it.project||{}; const qn=allQuests(p.tree||[]).length;
    const left=Math.max(0,Math.ceil((days*86400000-(Date.now()-(+it.deletedAt||0)))/86400000));
    const key=trashKey(it);
    return `<div class="plgcard trash-card"><div class="trash-row"><input type="checkbox" class="trash-check" data-act="trash-sel" data-key="${escA(key)}" ${trashSel.has(key)?"checked":""}><b>${esc(p.name||"Проект")}</b><span class="plgtag">${qn} ${plural(qn,"квест","квеста","квестов")}</span></div><div class="trash-actions"><button class="btn" data-act="trash-restore" data-i="${i}">Восстановить</button><button class="btn danger" data-act="trash-del" data-i="${i}">Удалить</button></div><div class="trash-meta"><span class="fhint">Удалён: ${fmtDate(it.deletedAt)}</span><span class="fhint">Осталось: ${left} дн.</span></div></div>`;
  }).join(""):`<div class="fhint" style="margin:12px 0">Корзина пуста.</div>`;
  openModal(`<h3>Корзина</h3>
  ${tools}
  ${rows}
  <div class="dfoot"><button class="btn danger" data-act="trash-empty" ${items.length?"":"disabled"}>Очистить корзину</button><button class="btn" data-act="modal-close">Закрыть</button></div>`,true);
}
function openPrompt(title,val,ok,fn,guard){
  promptFn=fn;
  openModal(`<h3>${esc(title)}</h3><input id="modalInput" value="${escA(val)}"><div class="dfoot"><button class="btn ghost" data-act="modal-close">Отмена</button><button class="btn primary" data-act="prompt-ok">${esc(ok)}</button></div>`);
  if(guard) modalGuard={focusSel:"#modalInput",text:guard.text,dirty:()=>{const i=$("#modalInput");return !!i&&i.value!==val&&S[guard.setting]!==false}};
}
function openConfirm(title,text,ok,fn){confirmFn=fn;openModal(`<h3>${esc(title)}</h3><p style="color:var(--dim);font-size:13px">${esc(text).replace(/\n/g,"<br>")}</p><div class="dfoot"><button class="btn ghost" data-act="modal-close">Отмена</button><button class="btn danger" data-act="confirm-ok">${esc(ok)}</button></div>`)}
function askDelete(title,text,ok,fn){ if(S.confirmDelete===false){ fn(); return; } openConfirm(title,text,ok,fn); }
function askDup(title,text,ok,fn){ if(S.confirmDuplicate===false){ fn(); return; } confirmFn=fn; openModal(`<h3>${esc(title)}</h3><p style="color:var(--dim);font-size:13px">${esc(text).replace(/\n/g,"<br>")}</p><div class="dfoot"><button class="btn ghost" data-act="modal-close">Отмена</button><button class="btn primary" data-act="confirm-ok">${esc(ok)}</button></div>`); }
function openQuestRename(id){const f=findTree(id);if(!f||f.node.type!=="quest")return;renameQ=f.node;
 const t0=renameQ.title||"",f0=renameQ.file||"";
 openModal(`<h3> Переименовать квест</h3>
 <div class="field"><label>Название (title) <span class="req">*</span></label><input id="ri-title" value="${escA(renameQ.title)}"></div>
 <div class="field"><label>Имя файла</label><input id="ri-file" class="mono" value="${escA(renameQ.file)}"></div>
 <div class="dfoot"><button class="btn ghost" data-act="modal-close">Отмена</button><button class="btn primary" data-act="qrename-ok">Сохранить</button></div>`);
 modalGuard={focusSel:"#ri-title",text:"Изменения в названии квеста не сохранены. Выйти без сохранения?",dirty:()=>{const t=$("#ri-title"),f=$("#ri-file");return !!t&&!!f&&(t.value!==t0||f.value!==f0)&&S.confirmRenameQuest!==false}};
 const t=$("#ri-title");t.focus();t.select()}
function toast(msg,act,fn){const id="t"+(++toastN);const el=document.createElement("div");el.className="toast";el.id=id;
 el.innerHTML=`<span>${esc(msg)}</span>${act?`<button data-act="toast-act" data-t="${id}">${esc(act)}</button>`:""}`;
 if(fn)el._fn=fn;$("#toasts").appendChild(el);setTimeout(()=>el.remove(),(typeof S!=="undefined"&&S&&S.toastMs)||2100);
 while($("#toasts").children.length>3)$("#toasts").firstChild.remove()}
const GUIDE=`<h4>Как добавить новый тег</h4><ol>
<li>Открой константу <b>REGISTRY_YAML</b> в этом файле (или <code>data/registry.yaml</code> в исходниках) — единственный источник правды.</li>
<li>Добавь запись <b>&lt;tag name="mytag" ru="Название" category="act" family="node" kind="s"&gt;</b>.</li>
<li>Атрибуты: <b>&lt;attribute key="…" ru="…" type="text|number|decimal|select|item|mob|npc|recipe|quest|step|ui|color|sprite" required="true" default="…" options="a|b"/&gt;</b>.</li>
<li>Дети: <b>&lt;allowed&gt;tag1 tag2&lt;/allowed&gt;</b>.</li>
<li><b>kind</b>: s — простой, c — контейнер. <b>family</b>: step | node | cond | param.</li>
<li>Палитра, инспектор, XML и валидатор подхватят запись. <b>Код менять не нужно.</b></li></ol>
<h4>«Монстр»: тег в теге внутри option</h4>
<p style="font-size:12.5px;color:var(--dim);margin-bottom:8px">Глубина не ограничена — каждый контейнер объявляет детей через allowed:</p>
<pre class="xml">${hlXML(`<tag name="bossfight" ru="Босс-файт" category="act" family="node" kind="c">
  <description>Многофазный бой.</description>
  <attribute key="boss" ru="Босс" type="mob" required="true"/>
  <allowed>phase</allowed>
</tag>
<tag name="phase" ru="Фаза" category="act" family="node" kind="c">
  <attribute key="hp" ru="Порог HP, %" type="number" default="50"/>
  <allowed>spawn kill reward notify</allowed>
</tag>
<!-- в allowed тега option дописать: bossfight -->`)}</pre>`;
function openNewProjectChoice(){openModal(`<h3>Добавить проект</h3>
<div class="dfoot" style="flex-wrap:wrap"><button class="btn" data-act="proj-import-choice"> Импортировать</button><button class="btn primary" data-act="proj-new">+ Новый проект</button></div>`)}
function openProjectImportChoice(){openModal(`<h3>Импорт проекта</h3>
<div class="dfoot" style="flex-wrap:wrap"><button class="btn ghost" data-act="proj-new-choice">← Назад</button><div style="display:flex;gap:8px;flex-wrap:nowrap"><button class="btn" data-act="proj-import-json">Проект JSON</button><button class="btn" data-act="proj-import">Папка XML</button></div></div>`)}
function openRegistry(){const t=ui.regTag;
 const chips=Object.entries(TAGS).filter(([,v])=>!v.plug).map(([k,v])=>`<button data-act="reg-sel" data-tag="${k}" class="${k===t?"on":""}" style="${k===t?"":"border-left:3px solid "+catInfo(v.cat)[1]}">&lt;${k}&gt;</button>`).join("");
 const body=ui.regTab==="tags"?`<div class="reglist">${chips}</div><pre class="xml regjson">${hlXML(xmlOfTag(t))}</pre>`:GUIDE;
 openModal(`<h3>Реестр тегов <span class="devtag">XML · DEV</span></h3>
 <div class="seg" style="margin-bottom:12px"><button data-act="reg-tab" data-t="tags" class="${ui.regTab==="tags"?"on":""}">Теги</button><button data-act="reg-tab" data-t="guide" class="${ui.regTab==="guide"?"on":""}">Как добавлять</button></div>
 ${body}<div class="dfoot"><button class="btn" data-act="reg-dl"> registry.yaml</button></div>`)}
/* МУТАЦИИ */
function newQuestNode(folderId){const used=new Set(allQuests(proj().tree).map(x=>x.q.file));let i=1,f="NewQuest.xml";while(used.has(f))f="NewQuest"+(++i)+".xml";
 const nq=Q(f,"Новый квест","Wizard",[B("step",{id:"#start"},[B("desc",{},[],"Привет, Наездник Дракона!"),B("option",{to:"#close",text:"Ок"})]),B("step",{id:"#end"},[B("desc",{},[],"Текст шага"),B("option",{to:"#close",text:"Ок"})]),B("step",{id:"#end_dark_side"},[B("desc",{},[],"Пока, Наездник Дракона. Был рад повидаться!"),B("option",{to:"#close",text:"Ок"})])]);
 commit(()=>{const dest=folderId?findTree(folderId):null;if(dest&&dest.node.type==="folder")dest.node.children.push(nq);else proj().tree.push(nq);if(S.openQuestOnCreate!==false){S.qid=nq.id;sel={type:"quest"};ui.mtab="canvas";closeSheet()}});
 toast("Квест создан: "+f)}
function makePresetNode(entry,q){const preset=entry.preset||{};const attrs=clone(preset.attrs||{});
 const pd=TAGS[entry.tag]?.plug;
 if(pd){const node=B(entry.tag,pluginDefaultAttrs(entry.tag));node.plugin=pd.plugin;node.pblock=pd.block;node.pver=pd.version||"";return node}
 const kids=(preset.kids||[]).map(k=>{
  if(k[0]==="__cond"){const ct=TPL_COND[entry.tag];const cd=TAGS[ct];const ca={};
   if(cd)for(const a of cd.attrs){
    if(a.k==="enemy")ca[a.k]=MOBS[0]||"";
    else if(a.k==="item")ca[a.k]=ITEMS[0]||"";
    else if(a.k==="name")ca[a.k]=RECIPES[0]||"";
    else if(a.t==="number"||a.t==="decimal")ca[a.k]=a.k==="count"?(ct==="kill"?"2":"1"):(a.def||"1");
    else if(a.def)ca[a.k]=a.def;
   }
   return B(ct,ca)}
  if(k[0]==="__rewards")return B("rewards",{},[B("reward",{mode:"exp",exp:"50"})]);
  return B(k[0],clone(k[1]||{}),[],k[2]||"")});
 if(STEP_TAGS.includes(entry.tag)&&!String(attrs.id||"").startsWith("#"))attrs.id=uniqStepId(q,attrs.id||"new_step");
 return B(entry.tag,attrs,kids,preset.text||"")}
function insertPal(i){const e=PALETTE[i];const q=activeQuest();
 if(!q){toast("Открой квест");return}
 if(e.sys&&q.steps.some(s=>s.attrs.id===e.preset.attrs.id)){toast(`Шаг ${e.preset.attrs.id} уже есть в квесте`);return}
 const t=resolveTarget(e.tag);
 if(!t){const base=pluginBaseTag(e.tag);toast(STEP_TAGS.includes(base)?"Открой квест":TAGS[e.tag]?.plug?`Сначала выбери контейнер, куда вставляется блок (как <${base}>)`:"Сначала выбери контейнер на холсте (тап по блоку)");return}
 const node=makePresetNode(e,q);
 commit(()=>{if(node.plugin){const _pl=PLUGINS.find(x=>x.name===node.plugin); if(_pl&&!_pl.global&&!pluginIsBuiltin(_pl)) setProjectPlugin(proj(),node.plugin,node.pver||"0.0.0");}t.arr.splice(t.idx,0,node);qfAutoAddInfoForCond(q,node,t.parentUid);sel={type:"block",id:node.id};ui.mtab="canvas";closeSheet()});
 requestAnimationFrame(()=>document.querySelector(`#canvas [data-uid="${node.id}"]`)?.scrollIntoView({block:"center",behavior:"smooth"}));
 toast("Добавлено: "+(e.ru||TAGS[e.tag].ru))}
function delBlk(id){const q=activeQuest();const f=findBlk(q.steps,id);if(!f)return;
 commit(()=>{f.arr.splice(f.idx,1);if(sel&&sel.id===id){sel=null;closeSheet()}});
 toast("Блок удалён","Отменить",undo)}
function dupBlk(id){const q=activeQuest();const f=findBlk(q.steps,id);if(!f)return;
 const c=cloneIds(f.node);if(STEP_TAGS.includes(c.tag))c.attrs.id=uniqStepId(q,(c.attrs.id||"step")+"_copy");
 commit(()=>{f.arr.splice(f.idx+1,0,c);sel={type:"block",id:c.id}});toast("Дубликат создан")}
function shiftBlk(id,dir){const q=activeQuest();const f=findBlk(q.steps,id);if(!f)return;const j=f.idx+dir;if(j<0||j>=f.arr.length)return;
 commit(()=>{f.arr.splice(f.idx,1);f.arr.splice(j,0,f.node)})}
function openAddNode(folderId){
 openModal(`<h3>Добавить</h3>
 <div class="frow" style="margin-top:8px;display:flex;flex-direction:column;gap:10px">
  <label style="display:flex;align-items:center;gap:10px;cursor:pointer"><input type="radio" name="newNodeKind" value="quest" checked style="width:auto"> Квест</label>
  <label style="display:flex;align-items:center;gap:10px;cursor:pointer"><input type="radio" name="newNodeKind" value="folder" style="width:auto"> Папка</label>
 </div>
 <div class="modalActions"><button class="btn" data-act="modal-close">Отмена</button><button class="btn primary" data-act="node-create" data-id="${esc(folderId||"")}">Создать</button></div>`);
}
function openMoveTree(id){const f=findTree(id);if(!f)return;const n=f.node;const opts=[{id:"root",label:" Корень проекта"}];
 (function walk(arr,dep){for(const x of arr)if(x.type==="folder"){if(x.id!==n.id&&!(n.type==="folder"&&findIn([n],x.id)))opts.push({id:x.id,label:" "+x.name,pad:dep});walk(x.children,dep+1)}})(proj().tree,1);
 openModal(`<h3> Переместить «${esc(n.name||n.title)}»</h3><div class="movelist">${opts.map(o=>`<button data-act="move-pick" data-node="${n.id}" data-target="${o.id}" style="padding-left:${11+(o.pad||0)*14}px">${esc(o.label)}</button>`).join("")}</div>`)}
function openMoveBlk(id){const q=activeQuest();const f=findBlk(q.steps,id);if(!f)return;const tag=f.node.tag;
 const opts=[];
 if(STEP_TAGS.includes(tag)){q.steps.forEach((s,i)=>{if(s.id!==id)opts.push({parent:"",idx:i,label:`Между шагами: позиция ${i+1} (${s.attrs.id})`})});opts.push({parent:"",idx:q.steps.length,label:"В самый конец квеста"})}
 walkSkip(q.steps,id,n=>{if(tagAllowedIn(TAGS[n.tag].allow,tag))opts.push({parent:n.id,label:`${TAGS[n.tag].ru} · ${(ui.syms?sum(n):stripMarkers(sum(n))).slice(0,40)}`})});
 if(!opts.length){toast("Нет допустимых мест для этого блока");return}
 openModal(`<h3> Переместить «${esc(TAGS[tag].ru)}»</h3><div class="movelist">${opts.map(o=>`<button data-act="blk-move-pick" data-node="${id}" data-parent="${o.parent}" data-idx="${o.idx??""}">${esc(o.label)}</button>`).join("")}</div>`)}

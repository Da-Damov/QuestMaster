function questCrumbHTML(q){const path=questPath(q.id);
return`${path.map(esc).join(" ▸ ")}${path.length?" ▸":""} <b class="mono">${esc(q.file)}</b>`}
function questHatHTML(q){const chips=[`<span class="chip">${esc(npcRu(q.npc))}</span>`,`<span class="chip">${q.steps.length} шагов</span>`];
 if(q.daily)chips.push(`<span class="chip hot">daily</span>`);
 if(q.gate&&q.gate.quest)chips.push(`<span class="chip hot">после «${paintText(q.gate.quest)}»</span>`);
 return`<div class="hat${sel&&sel.type==="quest"?" selected":""}" data-act="quest-props"><h2>${paintText(q.title)}</h2><div class="meta">${chips.join("")}</div></div>`}
/* Точечное обновление крошек и шапки квеста. */
function refreshCanvasHead(){const q=activeQuest();if(!q)return;
 const cr=$("#crumb");if(cr)cr.innerHTML=questCrumbHTML(q);
 const hat=$("#canvas .hat");if(hat)hat.outerHTML=questHatHTML(q)}
function renderCanvas(){const sc=$("#canvasScroll"),st=sc.scrollTop;const q=activeQuest();const cv=$("#canvas");
 cv.style.setProperty("--zoom",ui.zoom);
 if(!q){$("#crumb").innerHTML="";cv.innerHTML=`<div class="emptyBig"><h3>Квест не выбран</h3><button class="btn primary" data-act="new-quest">+ Новый квест</button></div>`;renderSelbar();return}
 $("#crumb").innerHTML=questCrumbHTML(q);
 cv.innerHTML=questHatHTML(q)
  +q.steps.map(s=>blkHTML(s)).join("")
  +`<div class="canvas-tail"></div>`;
 sc.scrollTop=st;renderSelbar()}
function renderSelbar(){const bar=$("#selbar");
 const show=()=>{document.body.classList.add("has-selbar");const h=bar.offsetHeight||52;document.documentElement.style.setProperty("--toast-bottom",`calc(${72+h}px + env(safe-area-inset-bottom))`)};
 if(!sel){bar.hidden=true;bar.innerHTML="";document.body.classList.remove("has-selbar");return}
 bar.hidden=false;
 if(sel.type==="quest"){bar.innerHTML=`<span class="nm">Квест</span><button class="btn" data-act="quest-props"> Свойства</button>`;show();return}
 const f=findBlk(activeQuest()?.steps||[],sel.id);
 if(!f){bar.hidden=true;document.body.classList.remove("has-selbar");return}
 const n=f.node,sys=n.tag==="step"&&SYS_STEPS.includes(n.attrs.id);
 bar.innerHTML=`<span class="nm">${esc(TAGS[n.tag].ru)}</span>
  <button class="btn" data-act="sheet-open"> Свойства</button>
  <button class="btn" data-act="b-up" data-id="${n.id}">↑</button>
  <button class="btn" data-act="b-down" data-id="${n.id}">↓</button>
  ${S.showBlockMoveButton?`<button class="btn" data-act="blk-move" data-id="${n.id}"></button>`:""}
  <button class="btn" data-act="b-dup" data-id="${n.id}" ${sys?"disabled":""}></button>
  <button class="btn danger" data-act="b-del" data-id="${n.id}"></button>`;show()}
/* TREE */
function treeSideBtns(n,kind){
 if(!S.showSideTreeButtons) return {html:"",count:0};
 const id=n.id,items=[];
 if(S.sideTreeRename) items.push(`<button data-act="node-rename" data-id="${id}" title="Переименовать"></button>`);
 if(kind==="folder"&&S.sideTreeAdd) items.push(`<button data-act="node-add" data-id="${id}" title="Добавить">+</button>`);
 if(S.showMoveButtons) items.push(`<button data-act="node-move" data-id="${id}" title="Переместить"></button>`);
 if(S.sideTreeDelete) items.push(`<button data-act="node-del" data-id="${id}" title="Удалить"></button>`);
 return items.length?{html:`<span class="acts">${items.join("")}</span>`,count:items.length}:{html:"",count:0};
}
function treeQuestRowHTML(q,path){const picked=sel&&sel.type==="treeQuest"&&sel.id===q.id;const folderSel=sel&&sel.type==="folder";const acts=treeSideBtns(q,"quest");const actCls=acts.count?" has-acts":"",actStyle=acts.count?` style="--acts-n:${acts.count}"`:"";return`<div class="tnode${actCls}${(q.id===S.qid&&!folderSel)?" on":""}${picked?" picked":""}"${actStyle} data-node="${q.id}" data-drag-node="${q.id}" data-drop="node" data-act="open-quest" data-id="${q.id}"><span class="caret">${fileIco}</span><span class="nm">${paintText(q.title)}<span class="sub mono">${path?esc(path)+" · ":""}${esc(q.file)}</span></span>${acts.html}</div>`}
/* Точечная замена одной строки квеста (в поиске/при свёрнутом предке — см. desktop). */
function refreshTreeQuestRow(qid){const body=$("#treeBody");if(!body)return false;
 if(ui.tq&&ui.tq.trim())return false;
 const old=body.querySelector('.tnode[data-node="'+qid+'"]');
 if(!old)return true;
 const f=findTree(qid);if(!f||f.node.type!=="quest")return false;
 /* В обычном дереве путь не показывается (вложенность дают папки). */
 old.outerHTML=treeQuestRowHTML(f.node);
 return true}
function renderTree(){const body=$("#treeBody"),st=body.scrollTop;const p=proj();const qs=allQuests(p.tree);
 const foot=$("#treeFoot"); if(foot) foot.hidden=!S.showBottomTreeButtons;
 $("#treeCount").textContent=qs.length+" "+plural(qs.length,"квест","квеста","квестов");
 const tq=ui.tq.trim().toLowerCase();
 if(tq){if(ui._tqLast!==tq){ui._tqLast=tq;ui.tqLimit=200}
  const hits=qs.filter(x=>(x.q.title+" "+x.q.file).toLowerCase().includes(tq));
  const lim=ui.tqLimit||200;const show=hits.slice(0,lim);
  const more=hits.length>show.length?`<button class="btn small" data-act="tree-more" style="margin:8px">Показать ещё (${hits.length-show.length})</button>`:"";
  body.innerHTML=hits.length?show.map(x=>treeQuestRowHTML(x.q,x.path.join(" / "))).join("")+more:`<div class="rootdrop" data-drop="root">Ничего не найдено по «${esc(ui.tq)}»</div>`;body.scrollTop=st;return}
 const counts=new Map();
 const countQ=n=>{if(n.type==="quest")return 1;if(n.type!=="folder")return 0;let c=0;for(const x of n.children)c+=countQ(x);counts.set(n.id,c);return c};
 p.tree.forEach(countQ);
 const folderRow=f=>{const folded=ui.folded.includes(f.id);const cnt=counts.get(f.id)||0;const selOn=sel&&sel.type==="folder"&&sel.id===f.id;
  const acts=treeSideBtns(f,"folder");const actCls=acts.count?" has-acts":"",actStyle=acts.count?` style="--acts-n:${acts.count}"`:"";return`<div class="tnode${actCls}${selOn?" picked":""}"${actStyle} data-node="${f.id}" data-drag-node="${f.id}" data-drop="node" data-act="node-sel" data-id="${f.id}"><span class="caret" data-act="fold" data-id="${f.id}">${folded?"▸":"▾"}</span>${folderIco}<span class="nm">${esc(f.name)}</span><span class="qbadge">${cnt}</span>${acts.html}</div>${folded?"":`<div class="tkids">${renderNodes(f.children)}</div>`}`};
 const renderNodes=arr=>{let a=[...arr];if(ui.tsort==="name")a.sort((x,y)=>(x.name||x.title||"").localeCompare(y.name||y.title||"","ru"));
  return a.map(n=>n.type==="folder"?folderRow(n):treeQuestRowHTML(n)).join("")};
 body.innerHTML=p.tree.length?renderNodes(p.tree):`<div class="emptyBig" style="margin:30px auto"><h3>Пустой проект</h3></div>`;
 body.scrollTop=st}
/* Коалесцинг поиска (мобильная версия). */
const qfTreeSearchDeb=qfDebounce(()=>{if(view==="editor")renderTree()},90);
const qfHomeSearchDeb=qfDebounce(()=>{if(view==="home")renderHome()},90);
/* PALETTE / INSPECTOR */
function resolveTarget(tag,q=activeQuest(),sf=null){if(!q)return null;
 if(STEP_TAGS.includes(pluginBaseTag(tag))){let idx=q.steps.findIndex(s=>s.attrs.id==="#end");if(idx<0)idx=q.steps.length;
  if(sel&&sel.type==="block"){const f=sf||findBlk(q.steps,sel.id);if(f&&f.parent===null&&STEP_TAGS.includes(f.node.tag))idx=f.idx+1}
  return{arr:q.steps,idx,parentUid:null}}
 if(!sel||sel.type!=="block")return null;
 const f=sf||findBlk(q.steps,sel.id);if(!f)return null;
 const d=TAGS[f.node.tag];
 if(tagAllowedIn(d.allow,tag))return{arr:f.node.children,idx:f.node.children.length,parentUid:f.node.id};
 if(f.parent&&f.parent.type!=="quest"&&tagAllowedIn(TAGS[f.parent.tag].allow,tag))return{arr:f.parent.children,idx:f.idx+1,parentUid:f.parent.id};
 return null}
const SHAPES={
 step:'<svg width="34" height="22" viewBox="0 0 34 22"><path d="M1 2h7l3 3h8l3-3h11v13H22l-3 3h-8l-3-3H1z" fill="var(--c-step)"/></svg>',
 node:'<svg width="34" height="22" viewBox="0 0 34 22"><path d="M1 2h5l2 3h6l2-3h17v13H16l-2 3H8l-2-3H1z" fill="var(--c-text)"/></svg>',
 cond:'<svg width="34" height="22" viewBox="0 0 34 22"><path d="M1 2h13l2 3h6l2-3h9v13H24l-2 3h-6l-2-3H1z" fill="var(--c-cond)"/><path d="M4 6h4l2 3.5L8 13H4L2 9.5z" fill="#fff" opacity=".75"/></svg>',
 param:'<svg width="34" height="22" viewBox="0 0 34 22"><path d="M1 2h17l2 3h6l2-3h5v13H28l-2 3h-6l-2-3H1z" fill="var(--c-fx)"/></svg>'};
function shapeFor(d,color){if(d.fam==="step")return SHAPES.step.replaceAll("var(--c-step)",color);if(d.fam==="cond")return SHAPES.cond;if(PARAM_TAGS.has(d.tag||"")||d.fam==="param")return SHAPES.param;return SHAPES.node.replaceAll("var(--c-text)",color)}
function renderPalette(){const aq=activeQuest(),qs=aq?aq.steps:[],sf=sel&&sel.type==="block"?findBlk(qs,sel.id):null,srch=ui.pq.trim().toLowerCase(),cats=paletteCats(),cat=cats.includes(ui.pcat)?ui.pcat:"all";ui.pcat=cat;
 const chips=[`<button data-act="pcat" data-cat="all" class="${cat==="all"?"on":""}">Все</button>`]+cats.map(k=>{const[ru,c]=CATS[k];return`<button data-act="pcat" data-cat="${escA(k)}" class="${cat===k?"on":""}" style="--ac:${c}">${esc(ru)}</button>`}).join("");
 const cards=PALETTE.map((e,i)=>{const d=TAGS[e.tag];if(cat!=="all"&&d.cat!==cat)return"";
  const ru=e.ru||d.ru;const pl=d.plug;if(srch&&!`${ru} ${e.tag}${pl?` ${pl.plugin} ${pl.block}`:""}`.toLowerCase().includes(srch))return"";
  const ok=!!resolveTarget(e.tag,aq,sf)&&!(e.sys&&qs.some(s=>s.attrs.id===e.preset.attrs.id));
  const col=e.preset?.attrs?.auto!==undefined?"#6E5BFF":tagColor(e.tag);
  const ico=pl?pluginIcon(pl):"";
  const sub=pl?`<span class="plgsrc">${ico?ico+" ":""}<b>${esc(pl.plugin)}</b></span>`:`<span>&lt;${e.tag}&gt;</span>`;
  return`<div class="pcard${pl?" plug":""}${ok?"":" dim"}" data-act="pal-ins" data-i="${i}">${pl&&ico?`<span class="plgmark ${pluginOriginBadgeClass(pl)}" title="${esc(pluginOriginLabel(pl))}">${ico}</span>`:""}${shapeFor({...d,tag:e.tag},col)}<span class="pt"><b>${esc(ru)}</b>${sub}</span><span class="plus">+</span></div>`}).join("");
 return`<div class="insp"><input placeholder="Поиск блоков…" data-inp="pq" value="${escA(ui.pq)}"><div class="catchips">${chips}</div>${cards||`<div class="rootdrop pal-empty">Нет блоков по запросу</div>`}</div>`}
function filterPalette(box=$("#palBody .insp")){if(!box)return;const srch=ui.pq.trim().toLowerCase();let shown=0;
 box.querySelectorAll(".pcard").forEach(el=>{const e=PALETTE[+el.dataset.i];const d=TAGS[e.tag];const pl=d.plug;const ok=!srch||`${e.ru||d.ru} ${e.tag}${pl?` ${pl.plugin} ${pl.block}`:""}`.toLowerCase().includes(srch);el.style.display=ok?"":"none";if(ok)shown++});
 let em=box.querySelector(".pal-empty");if(shown)em?.remove();else if(!em){em=document.createElement("div");em.className="rootdrop pal-empty";em.textContent="Нет блоков по запросу";box.appendChild(em)}}
function fieldHTML(f,n){const v=n.attrs[f.k]??"";const req=f.req?`<span class="req">*</span>`:"";
 const qd=qfDataAttrHTML(f,n);
 if(qd)return qd.only?`<div class="field">${qd.adv}</div>`:`<div class="field">${qd.adv}<label>${esc(qd.label)} ${req}</label>${qd.inp}</div>`;
 let inp="";const base=`data-fkey="${f.k}" data-fuid="${n.id}"`;
 if(f.t==="select")inp=`<select ${base}>${f.opts.map(o=>`<option value="${escA(o)}"${String(v)===o?" selected":""}>${o===""?"— не указано —":esc(o)}</option>`).join("")}</select>`;
 else if(f.t==="sprite"){const opts=SPRITES[n.attrs.atlas||"GUI"]||[];inp=`<select ${base}>${opts.map(o=>`<option value="${escA(o)}"${v===o?" selected":""}>${esc(o)}</option>`).join("")}</select>`}
 else if(f.t==="step"){const q=activeQuest();const ids=[...SYS_STEPS,...q.steps.map(s=>s.attrs.id).filter(x=>!SYS_STEPS.includes(x))];
  inp=`<select ${base}><option value="">— выбери шаг —</option>${ids.map(o=>`<option value="${escA(o)}"${v===o?" selected":""}>${esc(o)}</option>`).join("")}</select>`}
 else if(f.t==="number")inp=`<input type="number" step="1" ${base} value="${escA(v)}" placeholder="${escA(f.def||"")}">`;
 else if(f.t==="decimal")inp=`<input inputmode="decimal" ${base} value="${escA(v)}" placeholder="${escA(f.ph||f.def||"0.5")}">`;
 else{
  if(f.list){
    const opts=listOptions(f.list).map(o=>`<option value="${escA(String(o))}">${esc(String(o))}</option>`).join("");
    inp=`<div class="combo"><input ${base} value="${escA(v)}" placeholder="${escA(f.ph||"")}" autocomplete="off"><span class="combo-pick"><button class="btn" type="button" tabindex="-1">▾</button><select data-act="combo-pick" data-target-uid="${escA(n.id)}" data-target-key="${escA(f.k)}" aria-label="Выбрать"><option value="__qf_pick__" selected disabled hidden></option><option value="">— очистить —</option>${opts}</select></span></div>`;
  } else inp=`<input ${base} value="${escA(v)}" placeholder="${escA(f.ph||"")}">`;
 }
 return`<div class="field"><label>${esc(f.ru)} ${req}<span class="mono" style="opacity:.6">${f.k}</span></label>${inp}</div>`}
function cpickerHTML(id){return`<div class="cpicker">
 <div class="cp-sv" id="cp-sv"><div class="cp-knob" id="cp-ksv"></div></div>
 <div class="cp-hue" id="cp-hue"><div class="cp-knob" id="cp-khue"></div></div>
 <div class="cp-row"><input class="chexin" id="cp-hex" data-cphex="pop" value="${ui.pick}" maxlength="7" spellcheck="false"><div class="spacer"></div><button class="btn primary" data-act="ins-color" data-id="${id}">Вставить [цвет]…[-]</button></div>
 <div class="cp-presets">${PRESET_HEX.map(h=>`<button class="cp-pre" data-act="cp-pre" data-hex="${h}" style="background:${h}" title="${h}"></button>`).join("")}</div>
</div>`}
function setPick(hex){const n=hexToHsv(hex);
 if(n.s===0)n.h=ui.hsv.h;
 if(n.v===0){n.h=ui.hsv.h;n.s=ui.hsv.s||1}
 ui.hsv=n;ui.pick=hsvToHex(n);refreshPicker()}
function refreshPicker(){const{h,s,v}=ui.hsv;const sv=$("#cp-sv"),hu=$("#cp-hue");
 if(sv){sv.style.background=`linear-gradient(to top,#000,transparent),linear-gradient(to right,#fff,hsl(${h} 100% 50%))`;const k=$("#cp-ksv");if(k){k.style.left=(s*100)+"%";k.style.top=((1-v)*100)+"%";k.style.background=ui.pick}}
 if(hu){const k=$("#cp-khue");if(k){k.style.left=(h/360*100)+"%";k.style.background=`hsl(${h} 100% 50%)`}}
 const bx=$("#cp-barhex");if(bx&&document.activeElement!==bx)bx.value=ui.pick;
 const px=$("#cp-hex");if(px&&document.activeElement!==px)px.value=ui.pick;
 const sw=$("#cp-swatch");if(sw)sw.style.background=ui.pick}
function listOptions(listId){
  if(listId==="dl-mob") return MOBS.slice();
  if(listId==="dl-item") return ITEMS.slice();
  if(listId==="dl-recipe") return RECIPES.slice();
  if(listId==="dl-color") return COLORS.slice();
  if(listId==="dl-ui") return UIIDS.slice();
  if(listId==="dl-music") return MUSIC.slice();
  if(listId==="dl-quest") return (S.projects||[]).flatMap(p=>allQuests(p.tree).map(x=>(x.q.title||"").trim())).filter(Boolean).filter((v,i,a)=>a.indexOf(v)===i);
  if(listId==="dl-npc") return NPC.map(([k])=>k);
  return [];
}
function gateQuestSteps(title){
  const t=String(title||"").trim(); if(!t) return [];
  const p=proj(); const hit=allQuests(p.tree).find(x=>(x.q.title||"").trim()===t);
  if(!hit) return [];
  return hit.q.steps.map(s=>s.attrs&&s.attrs.id).filter(Boolean).filter((v,i,a)=>a.indexOf(v)===i);
}
function inspectorHTML(){const q=activeQuest();
 if(!q)return`<div class="emptyBig" style="margin:20px auto"><h3>Нет квеста</h3></div>`;
 if(sel&&sel.type==="quest"){const g=q.gate||{quest:"",step:""};
  const gateQOpts=listOptions("dl-quest").map(o=>`<option value="${escA(String(o))}">${esc(String(o))}</option>`).join("");
  const gateStepOpts=gateQuestSteps(g.quest).map(o=>`<option value="${escA(String(o))}">${esc(String(o))}</option>`).join("");
  return`<div class="insp" style="--c:var(--acc)"><div class="insp-head"><span class="dot"></span><b>Квест</b><span class="mono">&lt;quest&gt;</span></div>
  <div class="field"><label>Название (title) <span class="req">*</span></label>
  <div class="tawrap tawrap-title"><div class="taback" data-taback="qtitle">${paintText(q.title)}</div><textarea class="tafront" data-qkey="title" data-tafront="qtitle" data-raw="${escA(q.title)}" spellcheck="false">${esc(ui.syms?(q.title||""):stripMarkers(q.title||""))}</textarea></div>
  <div class="clrbar"><button class="cswatch" id="cp-swatch" data-act="cp-toggle" style="background:${ui.pick}" title="Открыть палитру"></button><input class="chexin" id="cp-barhex" data-cphex="bar" value="${ui.pick}" maxlength="7" spellcheck="false"><button class="btn" data-act="ins-color" data-id="qtitle">[цвет]…[-]</button></div>
  <label class="row symsrow"><input type="checkbox" data-act="toggle-syms" ${ui.syms?"checked":""}> Служебные символы</label>
  ${ui.cpick?cpickerHTML("qtitle"):""}
  </div>
  <div class="field"><label>Имя файла</label><input data-qkey="file" value="${escA(q.file)}" class="mono"></div>
  <div class="field"><label>NPC</label><select data-qkey="npc">${NPC.map(([k,ru])=>`<option value="${k}"${q.npc===k?" selected":""}>${ru} (${k})</option>`).join("")}</select></div>
  <div class="field"><label>Музыка (music)</label><select data-qkey="music"><option value="">— не указано —</option>${MUSIC.map(m=>`<option value="${escA(m)}"${(q.music||"")===m?" selected":""}>${esc(m)}</option>`).join("")}</select></div>
  <div class="field"><label class="row" style="cursor:pointer"><input type="checkbox" data-qkey="daily" ${q.daily?"checked":""} style="width:auto"> Ежедневный квест &lt;daily/&gt;</label></div>
  <div class="field"><label>Гейт: квест (title, регистр важен)</label><div class="combo"><input data-qkey="gate.quest" value="${escA(g.quest)}" placeholder="пусто — без гейта" autocomplete="off"><span class="combo-pick"><button class="btn" type="button" tabindex="-1">▾</button><select data-act="combo-pick-q" data-qkey-target="gate.quest" aria-label="Выбрать квест"><option value="__qf_pick__" selected disabled hidden></option><option value="">— очистить —</option>${gateQOpts}</select></span></div></div>
  <div class="field"><label>Гейт: шаг</label><div class="combo"><input data-qkey="gate.step" value="${escA(g.step)}" placeholder="go_to_warrior_step / #end" autocomplete="off"><span class="combo-pick"><button class="btn" type="button" tabindex="-1">▾</button><select data-act="combo-pick-q" data-qkey-target="gate.step" aria-label="Выбрать шаг"><option value="__qf_pick__" selected disabled hidden></option><option value="">— очистить —</option>${gateStepOpts}</select></span></div></div>
  <div class="ins-actions"><button class="btn" data-act="export-xml"> XML квеста</button></div></div>`}
 if(!sel||sel.type!=="block"){let steps=q.steps.length,btn=0,cond=0;walkBlk(q.steps,n=>{if(n.tag==="option"&&n.attrs.auto===undefined)btn++;if(COND.includes(n.tag))cond++});
  return`<div class="insp" style="--c:var(--info)"><div class="insp-head"><span class="dot"></span><b>Сводка квеста</b></div>
  <div class="statgrid"><div class="stat"><b>${steps}</b><span>шагов</span></div><div class="stat"><b>${btn}</b><span>кнопок</span></div><div class="stat"><b>${cond}</b><span>условий</span></div><div class="stat"><b>${q.daily?"∞":"1"}</b><span>прохождений</span></div></div>
  </div>`}
 const f=findBlk(q.steps,sel.id);if(!f)return"";const n=f.node,d=TAGS[n.tag];
 let fields="";
 if(n.tag==="option"){const isAuto=n.attrs.auto!==undefined;
  fields+=`<div class="seg"><button data-act="opt-mode" data-mode="button" class="${isAuto?"":"on"}">Кнопка</button><button data-act="opt-mode" data-mode="auto" class="${isAuto?"on":""}"> Авто-опция</button></div>`;
  fields+=d.attrs.filter(a=>isAuto?["auto","check","start"].includes(a.k):["to","text"].includes(a.k)).map(a=>fieldHTML(a,n)).join("")}
 else if(n.tag==="reward"){const m=n.attrs.mode||"exp";
  fields+=`<div class="seg">${["exp","item","recipe"].map(x=>`<button data-act="rew-mode" data-mode="${x}" class="${m===x?"on":""}">${x==="exp"?"Опыт":x==="item"?"Предмет":"Рецепт"}</button>`).join("")}</div>`;
  fields+=d.attrs.filter(a=>a.k==="mode"?false:m==="exp"?a.k==="exp":m==="item"?["item","count"].includes(a.k):["recipe","type"].includes(a.k)).map(a=>fieldHTML(a,n)).join("")}
 else fields=d.attrs.map(a=>{if(n.tag==="step"&&SYS_STEPS.includes(n.attrs.id)&&a.k==="id")return`<div class="field"><label>ID (системный)</label><input value="${escA(n.attrs.id)}" disabled></div>`;return fieldHTML(a,n)}).join("");
 let textEd="";
 if(d.text)textEd=`<div class="field"><label>Текст</label>
  <div class="tawrap"><div class="taback" data-taback="${n.id}">${paintText(n.text||"")}\n</div><textarea class="tafront" data-fkey="__text" data-fuid="${n.id}" data-tafront="${n.id}" data-raw="${escA(n.text||"")}" spellcheck="false">${esc(ui.syms?(n.text||""):stripMarkers(n.text||""))}</textarea></div>
  <div class="clrbar"><button class="cswatch" id="cp-swatch" data-act="cp-toggle" style="background:${ui.pick}" title="Открыть палитру"></button><input class="chexin" id="cp-barhex" data-cphex="bar" value="${ui.pick}" maxlength="7" spellcheck="false"><button class="btn" data-act="ins-color" data-id="${n.id}">[цвет]…[-]</button><button class="btn" data-act="ins-nl" data-id="${n.id}">↵ Перенос</button></div>
  <label class="row symsrow"><input type="checkbox" data-act="toggle-syms" ${ui.syms?"checked":""}> Служебные символы</label>
  ${ui.cpick?cpickerHTML(n.id):""}
  </div>`;
 const sys=n.tag==="step"&&SYS_STEPS.includes(n.attrs.id);const pd=d.plug;
 return`<div class="insp" style="--c:${tagColor(n.tag)}"><div class="insp-head"><span class="dot"></span><b>${esc(d.ru)}</b>${pd?`<span class="plgflag ${pluginOriginBadgeClass(pd)}">${(()=>{const _ico=pluginIcon(pd);return _ico?_ico+" ":""})()}${esc(pd.plugin)}${pd.orphan?" · не установлен":""}</span>`:`<span class="mono">&lt;${n.tag}&gt;</span>`}</div>
  ${fields}${textEd}
  ${pd?.expand?`<details class="plgcode"><summary>Фрагмент разворачивания</summary><pre class="xml">${esc(pd.expand)}</pre></details>`:""}
  <div class="ins-actions"><button class="btn" data-act="b-up" data-id="${n.id}">↑ Выше</button><button class="btn" data-act="b-down" data-id="${n.id}">↓ Ниже</button>${S.showBlockMoveButton?`<button class="btn" data-act="blk-move" data-id="${n.id}"> Переместить</button>`:""}<button class="btn" data-act="b-dup" data-id="${n.id}" ${sys?"disabled":""}> Дубликат</button><button class="btn danger" data-act="b-del" data-id="${n.id}"> Удалить</button></div></div>`}
function problemsHTML(){const P=validate();const qmap=new Map(allQuests(proj()?.tree||[]).map(x=>[x.q.id,x.q]));
 return P.length?P.map(p=>{const sid=p.uid?qfStepIdForBlock(qmap.get(p.q),p.uid):"";return`<div class="prob ${p.sev}" data-act="prob-goto" data-q="${p.q}" data-uid="${p.uid||""}"><span class="pd"></span><span class="pm">${esc(p.msg)}<small>${esc(p.file)}${sid?` · шаг ${esc(sid)}`:""}</small></span></div>`}).join(""):`<div class="allok"> Ошибок нет — квесты готовы к экспорту</div>`}
function xmlTabHTML(){const q=activeQuest();
 return q?`<div class="xmlbar"><button class="btn" data-act="copy-xml"> Копировать</button><button class="btn" data-act="export-xml"> .xml</button></div><pre class="xml">${hlXML(questXML(q))}</pre>`:`<div class="rootdrop">Квест не выбран</div>`}

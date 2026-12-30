function renderCanvas(){const sc=$("#canvasScroll"),st=sc.scrollTop;const q=activeQuest();const cv=$("#canvas");
 cv.style.setProperty("--zoom",ui.zoom);
 if(!q){$("#crumb").innerHTML="";cv.innerHTML=`<div class="emptyBig"><h3>Квест не выбран</h3><button class="btn primary" data-act="new-quest">+ Новый квест</button></div>`;renderSelbar();return}
 const path=questPath(q.id);
 $("#crumb").innerHTML=`${path.map(esc).join(" ▸ ")}${path.length?" ▸":""} <b class="mono">${esc(q.file)}</b>`;
 const chips=[`<span class="chip">${esc(npcRu(q.npc))}</span>`,`<span class="chip">${q.steps.length} шагов</span>`];
 if(q.daily)chips.push(`<span class="chip hot">daily</span>`);
 if(q.gate&&q.gate.quest)chips.push(`<span class="chip hot">после «${paintText(q.gate.quest)}»</span>`);
 cv.innerHTML=`<div class="hat${sel&&sel.type==="quest"?" selected":""}" data-act="quest-props"><h2>${paintText(q.title)}</h2><div class="meta">${chips.join("")}</div></div>`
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
function renderTree(){const body=$("#treeBody"),st=body.scrollTop;const p=proj();const qs=allQuests(p.tree);
 const foot=$("#treeFoot"); if(foot) foot.hidden=!S.showBottomTreeButtons;
 $("#treeCount").textContent=qs.length+" "+plural(qs.length,"квест","квеста","квестов");
 const tq=ui.tq.trim().toLowerCase();
 const sideBtns=(n,kind)=>{
  if(!S.showSideTreeButtons) return {html:"",count:0};
  const id=n.id,items=[];
  if(S.sideTreeRename) items.push(`<button data-act="node-rename" data-id="${id}" title="Переименовать"></button>`);
  if(kind==="folder"&&S.sideTreeAdd) items.push(`<button data-act="node-add" data-id="${id}" title="Добавить">+</button>`);
  if(S.showMoveButtons) items.push(`<button data-act="node-move" data-id="${id}" title="Переместить"></button>`);
  if(S.sideTreeDelete) items.push(`<button data-act="node-del" data-id="${id}" title="Удалить"></button>`);
  return items.length?{html:`<span class="acts">${items.join("")}</span>`,count:items.length}:{html:"",count:0};
 };
 const questRow=(q,path)=>{const picked=sel&&sel.type==="treeQuest"&&sel.id===q.id;const folderSel=sel&&sel.type==="folder";const acts=sideBtns(q,"quest");const actCls=acts.count?" has-acts":"",actStyle=acts.count?` style="--acts-n:${acts.count}"`:"";return`<div class="tnode${actCls}${(q.id===S.qid&&!folderSel)?" on":""}${picked?" picked":""}"${actStyle} data-node="${q.id}" data-drag-node="${q.id}" data-drop="node" data-act="open-quest" data-id="${q.id}"><span class="caret">${fileIco}</span><span class="nm">${paintText(q.title)}<span class="sub mono">${path?esc(path)+" · ":""}${esc(q.file)}</span></span>${acts.html}</div>`};
 if(tq){const hits=qs.filter(x=>(x.q.title+" "+x.q.file).toLowerCase().includes(tq));
  body.innerHTML=hits.length?hits.map(x=>questRow(x.q,x.path.join(" / "))).join(""):`<div class="rootdrop" data-drop="root">Ничего не найдено по «${esc(ui.tq)}»</div>`;body.scrollTop=st;return}
 const counts=new Map();
 const countQ=n=>{if(n.type==="quest")return 1;if(n.type!=="folder")return 0;let c=0;for(const x of n.children)c+=countQ(x);counts.set(n.id,c);return c};
 p.tree.forEach(countQ);
 const folderRow=f=>{const folded=ui.folded.includes(f.id);const cnt=counts.get(f.id)||0;const selOn=sel&&sel.type==="folder"&&sel.id===f.id;
  const acts=sideBtns(f,"folder");const actCls=acts.count?" has-acts":"",actStyle=acts.count?` style="--acts-n:${acts.count}"`:"";return`<div class="tnode${actCls}${selOn?" picked":""}"${actStyle} data-node="${f.id}" data-drag-node="${f.id}" data-drop="node" data-act="node-sel" data-id="${f.id}"><span class="caret" data-act="fold" data-id="${f.id}">${folded?"▸":"▾"}</span>${folderIco}<span class="nm">${esc(f.name)}</span><span class="qbadge">${cnt}</span>${acts.html}</div>${folded?"":`<div class="tkids">${renderNodes(f.children)}</div>`}`};
 const renderNodes=arr=>{let a=[...arr];if(ui.tsort==="name")a.sort((x,y)=>(x.name||x.title||"").localeCompare(y.name||y.title||"","ru"));
  return a.map(n=>n.type==="folder"?folderRow(n):questRow(n)).join("")};
 body.innerHTML=p.tree.length?renderNodes(p.tree):`<div class="emptyBig" style="margin:30px auto"><h3>Пустой проект</h3></div>`;
 body.scrollTop=st}
/* PALETTE / INSPECTOR */
function resolveTarget(tag,q=activeQuest(),sf=null){if(!q)return null;
 tag=pluginBaseTag(tag);
 if(STEP_TAGS.includes(tag)){let idx=q.steps.findIndex(s=>s.attrs.id==="#end");if(idx<0)idx=q.steps.length;
  if(sel&&sel.type==="block"){const f=sf||findBlk(q.steps,sel.id);if(f&&f.parent===null&&STEP_TAGS.includes(f.node.tag))idx=f.idx+1}
  return{arr:q.steps,idx,parentUid:null}}
 if(!sel||sel.type!=="block")return null;
 const f=sf||findBlk(q.steps,sel.id);if(!f)return null;
 const d=TAGS[f.node.tag];
 if(d.allow.includes(tag))return{arr:f.node.children,idx:f.node.children.length,parentUid:f.node.id};
 if(f.parent&&f.parent.type!=="quest"&&TAGS[f.parent.tag].allow.includes(tag))return{arr:f.parent.children,idx:f.idx+1,parentUid:f.parent.id};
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
  <div class="ins-actions"><button class="btn" data-act="export-xml">⇩ XML квеста</button></div></div>`}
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
function problemsHTML(){const P=validate();
 return P.length?P.map(p=>`<div class="prob ${p.sev}" data-act="prob-goto" data-q="${p.q}" data-uid="${p.uid||""}"><span class="pd"></span><span class="pm">${esc(p.msg)}<small>${esc(p.file)}</small></span></div>`).join(""):`<div class="allok"> Ошибок нет — квесты готовы к экспорту</div>`}
function xmlTabHTML(){const q=activeQuest();
 return q?`<div class="xmlbar"><button class="btn" data-act="copy-xml"> Копировать</button><button class="btn" data-act="export-xml">⇩ .xml</button></div><pre class="xml">${hlXML(questXML(q))}</pre>`:`<div class="rootdrop">Квест не выбран</div>`}
/* HOME */
function fmtDate(ts){if(!ts)return"—";const d=new Date(ts);return d.toLocaleDateString("ru-RU",{day:"numeric",month:"short"})+" · "+d.toLocaleTimeString("ru-RU",{hour:"2-digit",minute:"2-digit"})}
function countFolders(tree){let n=0;for(const x of tree)if(x.type==="folder"){n++;n+=countFolders(x.children)}return n}
function renderHome(){const g=$("#projList");const hq=ui.hq.trim().toLowerCase();
 const stats=new Map(S.projects.map(p=>[p.id,{q:allQuests(p.tree).length,f:countFolders(p.tree)}]));
 let list=[...S.projects];
 if(hq)list=list.filter(p=>p.name.toLowerCase().includes(hq));
 if(ui.hsort==="name")list.sort((a,b)=>a.name.localeCompare(b.name,"ru"));
 else if(ui.hsort==="quests")list.sort((a,b)=>stats.get(b.id).q-stats.get(a.id).q);
 else list.sort((a,b)=>(b.modified||0)-(a.modified||0));
 $("#homeCount").textContent=S.projects.length+" "+plural(S.projects.length,"проект","проекта","проектов");
 if($("#homeQ").value!==ui.hq)$("#homeQ").value=ui.hq;$('[data-inp="hsort"]').value=ui.hsort;
 const cards=list.map(p=>{
  const st=stats.get(p.id),qcount=st.q,fc=st.f;
  const lines=[];(function walk(arr,dep){for(const n of arr){if(lines.length>=3)return;
   if(n.type==="folder"){lines.push(`<div class="trow" style="padding-left:${dep*10}px"><b>▾ ${esc(n.name)}</b></div>`);walk(n.children,dep+1)}
   else lines.push(`<div class="trow" style="padding-left:${dep*10}px">· ${paintText(n.title)}</div>`)}})(p.tree,0);
  return`<div class="pcardP">
   <div class="pthumb">${lines.join("")||'<div class="trow">Пустой проект</div>'}</div>
   <div class="pbodyP"><h3>${esc(p.name)}</h3>
    <div class="pmeta">${qcount} ${plural(qcount,"квест","квеста","квестов")} · ${fc} ${plural(fc,"папка","папки","папок")} · ${fmtDate(p.modified)}</div>
    <div class="pacts"><button class="btn primary" data-act="proj-open" data-id="${p.id}">Открыть</button>
     <button class="ibtn" data-act="proj-settings" data-id="${p.id}" title="Настройки проекта"></button>
     <button class="ibtn" data-act="proj-dup" data-id="${p.id}" title="Дублировать"></button>
     <button class="ibtn" data-act="proj-del" data-id="${p.id}" title="Удалить"></button></div>
   </div></div>`}).join("");
 g.innerHTML=`<button class="newCard" data-act="proj-new-choice">+ Добавить проект</button>`+cards;
 if(!list.length&&hq)g.innerHTML=`<button class="newCard" data-act="proj-new-choice">+ Добавить проект</button><div class="rootdrop">Ничего не найдено по «${esc(ui.hq)}»</div>`}
/* ЕДИНЫЙ RENDER */
const TAB_PANES={tree:"#paneTree",canvas:"#paneCanvas",blocks:"#paneBlocks",xml:"#paneXml",check:"#paneCheck"};
function tabEffective(tab){if(!S.showXmlTab&&tab==="xml")return "canvas";if(S.uiPreset==="focus"&&tab==="check")return "canvas";return tab;}
function showTabPanes(tab){
 for(const[k,id]of Object.entries(TAB_PANES)){const el=$(id);if(el)el.hidden=tab!==k;}
 $$("#mnav button").forEach(b=>b.classList.toggle("on",b.dataset.tab===tab));
}
function renderTabContent(tab){
 if(tab==="tree"){$("#treeQ").value=ui.tq;$('[data-inp="tsort"]').value=ui.tsort;renderTree()}
 else if(tab==="canvas")renderCanvas();
 else if(tab==="blocks"){const el=$("#palBody"),st=el.scrollTop;el.innerHTML=renderPalette();el.scrollTop=st}
 else if(tab==="xml"){const el=$("#xmlBody"),st=el.scrollTop;el.innerHTML=xmlTabHTML();el.scrollTop=st}
 else if(tab==="check"){const el=$("#checkBody"),st=el.scrollTop;el.innerHTML=problemsHTML();el.scrollTop=st}
}
function renderAll(){_valCache=null;_aqHas=false;qfApplyUiRootAttrs();
 if(tabFx) cancelTabFx();
 if(view!=="home"&&!proj()) view="home";
 $("#home").hidden=view!=="home";
 $("#app").hidden=view!=="editor";
 $("#sheet").hidden=!(view==="editor"&&ui.sheet);
 if(view==="home"){renderHome();return}
 $("#projLabel").textContent=proj()?.name||"—";
 $("#undoBtn").disabled=!undoStack.length;$("#redoBtn").disabled=!redoStack.length;
 const showXml=!!S.showXmlTab;
 const xmlNavBtn=$('#mnav [data-tab="xml"]'); if(xmlNavBtn) xmlNavBtn.hidden=!showXml;
 ui.mtab=tabEffective(ui.mtab);
 const P=validate();const pb=$("#probBadge");pb.textContent=P.length;pb.classList.toggle("zero",!P.length);
 showTabPanes(ui.mtab);
 $("#dl-quest").innerHTML=allQuests(proj().tree).map(x=>`<option value="${escA(x.q.title)}">`).join("");
 renderTabContent(ui.mtab);
 if(ui.sheet){const t=sel?(sel.type==="quest"?"Квест":(()=>{const f=findBlk(activeQuest()?.steps||[],sel.id);return f?TAGS[f.node.tag].ru:"Свойства"})()):"Свойства";
  const sb=$("#sheetBody"),st=sb.scrollTop,snap=captureTextFocus();$("#sheetTitle").textContent=t;sb.innerHTML=inspectorHTML();sb.scrollTop=st;
  if(ui.cpick)refreshPicker();
  restoreTextFocus(snap)}
}
function closeSheet(){ui.sheet=false}
function goTab(t){ui.mtab=t;closeSheet();persistUiState();renderAll()}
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
  return `<div class="scrim" data-act="${closeAct}"></div><div class="dialog${wide?" wide":""}"><button class="dlg-x" data-act="${closeAct}"></button>${html}</div>`;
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
<div class="dfoot" style="flex-wrap:wrap"><button class="btn" data-act="proj-import-choice">⤓ Импортировать</button><button class="btn primary" data-act="proj-new">+ Новый проект</button></div>`)}
function openProjectImportChoice(){openModal(`<h3>Импорт проекта</h3>
<div class="dfoot" style="flex-wrap:wrap"><button class="btn ghost" data-act="proj-new-choice">← Назад</button><div style="display:flex;gap:8px;flex-wrap:nowrap"><button class="btn" data-act="proj-import-json">Проект JSON</button><button class="btn" data-act="proj-import">Папка XML</button></div></div>`)}
function openRegistry(){const t=ui.regTag;
 const chips=Object.entries(TAGS).filter(([,v])=>!v.plug).map(([k,v])=>`<button data-act="reg-sel" data-tag="${k}" class="${k===t?"on":""}" style="${k===t?"":"border-left:3px solid "+catInfo(v.cat)[1]}">&lt;${k}&gt;</button>`).join("");
 const body=ui.regTab==="tags"?`<div class="reglist">${chips}</div><pre class="xml regjson">${hlXML(xmlOfTag(t))}</pre>`:GUIDE;
 openModal(`<h3>Реестр тегов <span class="devtag">XML · DEV</span></h3>
 <div class="seg" style="margin-bottom:12px"><button data-act="reg-tab" data-t="tags" class="${ui.regTab==="tags"?"on":""}">Теги</button><button data-act="reg-tab" data-t="guide" class="${ui.regTab==="guide"?"on":""}">Как добавлять</button></div>
 ${body}<div class="dfoot"><button class="btn" data-act="reg-dl">⇩ registry.yaml</button></div>`)}
/* МУТАЦИИ */
function newQuestNode(folderId){const used=new Set(allQuests(proj().tree).map(x=>x.q.file));let i=1,f="NewQuest.xml";while(used.has(f))f="NewQuest"+(++i)+".xml";
 const nq=Q(f,"Новый квест","Wizard",[B("step",{id:"#start"},[B("desc",{},[],"Привет, Наездник Дракона!"),B("option",{to:"#close",text:"Ок"})]),B("step",{id:"#end"},[B("desc",{},[],"Текст шага"),B("option",{to:"#close",text:"Ок"})]),B("step",{id:"#end_dark_side"},[B("desc",{},[],"Пока, Наездник Дракона. Был рад повидаться!"),B("option",{to:"#close",text:"Ок"})])]);
 commit(()=>{const dest=folderId?findTree(folderId):null;if(dest&&dest.node.type==="folder")dest.node.children.push(nq);else proj().tree.push(nq);S.qid=nq.id;sel={type:"quest"};ui.mtab="canvas";closeSheet()});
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
 commit(()=>{if(node.plugin){const _pl=PLUGINS.find(x=>x.name===node.plugin); if(_pl&&!_pl.global&&!pluginIsBuiltin(_pl)) setProjectPlugin(proj(),node.plugin,node.pver||"0.0.0");}t.arr.splice(t.idx,0,node);sel={type:"block",id:node.id};ui.mtab="canvas";closeSheet()});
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
 walkSkip(q.steps,id,n=>{if(TAGS[n.tag].allow.includes(tag))opts.push({parent:n.id,label:`${TAGS[n.tag].ru} · ${(ui.syms?sum(n):stripMarkers(sum(n))).slice(0,40)}`})});
 if(!opts.length){toast("Нет допустимых мест для этого блока");return}
 openModal(`<h3> Переместить «${esc(TAGS[tag].ru)}»</h3><div class="movelist">${opts.map(o=>`<button data-act="blk-move-pick" data-node="${id}" data-parent="${o.parent}" data-idx="${o.idx??""}">${esc(o.label)}</button>`).join("")}</div>`)}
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
const activeGlobal=pl.global&&isGlobalPluginActiveForProject(p,pl.name);
const used=countPluginUsage(p,pl.name)>0;
if(!activeGlobal && !used) continue;
seen.add(pl.name);
const qfs=pluginQuestExportFiles(pl);
out.push({name:pl.name,version:pl.version||"0.0.0",installed:true,questCount:qfs.length,quests:qfs.map(x=>x.path),enabled:projectPluginExportEnabled(p,pl.name),used,scope:pluginIsBuiltin(pl)?"builtin":pl.global?"global":"local",locked:pluginIsBuiltin(pl),bundled:pluginIsBundled(pl)});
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
if(opts.includeJSON!==false)files.push({path:".questforge/project.json",data:JSON.stringify({format:"questforge-project",version:2,exportedAt:new Date().toISOString(),project:sanitizeProjectForExport(p),bundledPlugins:bundledPluginsForProject(p)},null,2)});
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
/* СОБЫТИЯ */
document.addEventListener("click",e=>{
 if(suppressClick) return;
 const el=e.target.closest("[data-act]");if(!el)return;const act=el.dataset.act,d=el.dataset;
 if(el.closest(".tnode")&&["node-rename","node-del","node-move","new-quest"].includes(act))e.stopPropagation();
 switch(act){
  case"settings":{ if(view==="editor") openEditorSettingsChoice(); else openSettings(); break; }
  case"settings-program":closeModal();openSettings();break;
  case"settings-project":{ const p=proj(); closeModal(); if(p) openProjectSettings(p.id); else toast("Нет открытого проекта"); break; }
case"settings-theme":{S.theme=S.theme==="dark"?"light":"dark";save();renderAll();openSettings();break}
case"settings-reset-view":{confirmResetView(()=>{S.uiDensity="standard";qfSyncUiFontFromPct(100);S.uiPreset="standard";S.uiPanelLeft=264;S.uiPanelRight=352;S.uiCanvasScale=100;S.uiTileBd=1;S.uiTilePad=10;S.uiTileGap=10;S.uiCanvasW=740;S.showXmlTab=false;S.showSaveInd=true;S.showZoomControls=true;S.swipeTabs=true;S.swipeTabsPx=60;S.swipeAnim=true;S.swipeAnimType="slide";S.swipeAnimMs=280;S.swipeFollow=true;ui.mtab="canvas";ui.zoom=1;ui.folded=[];persistUiState();renderAll();openSettings();toast("Настройки вида сброшены")});break}
  case"uied-open":closeModal();openUiEditorMobile();break;
  case"uied-reset":{confirmResetView(()=>{S.uiDensity="standard";qfSyncUiFontFromPct(100);S.uiPreset="standard";S.uiPanelLeft=264;S.uiPanelRight=352;S.uiCanvasScale=100;S.uiTileBd=1;S.uiTilePad=10;S.uiTileGap=10;S.uiCanvasW=740;S.showXmlTab=false;S.showSaveInd=true;S.showZoomControls=true;S.swipeTabs=true;S.swipeTabsPx=60;S.swipeAnim=true;S.swipeAnimType="slide";S.swipeAnimMs=280;S.swipeFollow=true;ui.zoom=1;ui.folded=[];if(!S.showXmlTab&&ui.mtab==="xml")ui.mtab="canvas";if(typeof persistUiState==="function")persistUiState();else save();qfApplyUiRootAttrs();renderAll();openUiEditorMobile();toast("Настройки вида сброшены")});break}
case"settings-reset-all":{if(!confirm("Сбросить все настройки программы к значениям по умолчанию?"))break;resetAllSettings();openSettings();toast("Настройки сброшены");break}
case"settings-export":qfExportSettingsJSON();break;
case"settings-import":qfOpenImportSettingsInput();break;
case"settings-add-font":pickCustomFont();break;
  case"go-home":{if(S.confirmGoHome===false){view="home";sel=null;closeSheet();closeModal();save();renderAll()}else openGoHomeConfirm();break;}
  case"go-home-confirmed":view="home";sel=null;closeSheet();closeModal();save();renderAll();break;
  case"undo":undo();break;case"redo":redo();break;
  case"mtab":goTab(d.tab);break;
  case"pcat":ui.pcat=d.cat;{const b=$("#palBody"),st=b.scrollTop;b.innerHTML=renderPalette();b.scrollTop=st}break;
  case"pal-ins":insertPal(+d.i);break;
  case"open-quest":{
   if(ui._folderTapGuard && (Date.now()-ui._folderTapGuard)<450) break;
   const now=Date.now();
   if(!S.autoOpenQuest){
    const last=ui._lastQuestTap||{};
    const dbl=last.id===d.id && (now-last.t)<450;
    ui._lastQuestTap={id:d.id,t:now};
    if(dbl){ ui._lastQuestTap=null; S.qid=d.id;sel=null;goTab("canvas");save(); }
    else { sel={type:"treeQuest",id:d.id}; closeSheet(); renderTree(); }
   }else{
    S.qid=d.id;sel=null;goTab("canvas");save();
   }
   break;
  }
  case"fold":{const now=Date.now(); if(ui._lastFolderTapId===d.id&&(now-(ui._folderTapGuard||0))<450){ui._folderTapGuard=now;break;} ui._folderTapGuard=now; ui._lastFolderTapId=d.id; const i=ui.folded.indexOf(d.id);i<0?ui.folded.push(d.id):ui.folded.splice(i,1);persistUiState();renderTree();break}
  case"node-sel":{const now=Date.now(); if(ui._lastFolderTapId===d.id&&(now-(ui._folderTapGuard||0))<450){ui._folderTapGuard=now;break;} ui._folderTapGuard=now; ui._lastFolderTapId=d.id; sel={type:"folder",id:d.id};renderTree();break}
  case"quest-props":sel={type:"quest"};ui.sheet=true;renderAll();break;
  case"sheet-open":ui.sheet=true;renderAll();break;
  case"sheet-close":closeSheet();renderAll();break;
  case"b-up":shiftBlk(d.id,-1);break;case"b-down":shiftBlk(d.id,1);break;
  case"b-dup":{const id=d.id; askDup("Дублировать блок","Создать копию выбранного блока?","Дублировать",()=>dupBlk(id));break;}
  case"b-del":{const id=d.id; askDelete("Удалить блок","Блок будет удалён. Действие можно отменить (Ctrl+Z).","Удалить",()=>delBlk(id));break;}
  case"b-col":{const q=activeQuest(),n=q&&findBlk(q.steps,d.id)?.node;
   if(n&&n.tag==="option"&&n.attrs.auto===undefined){const i=ui.expB.indexOf(d.id);i<0?ui.expB.push(d.id):ui.expB.splice(i,1)}
   else{const i=ui.colB.indexOf(d.id);i<0?ui.colB.push(d.id):ui.colB.splice(i,1)}
   renderCanvas();break}
  case"cp-toggle":{const ta=el.closest(".insp")?.querySelector(".tafront");if(ta)lastTa=ta;ui.cpick=!ui.cpick;renderAll();if(document.activeElement&&document.activeElement.matches("input,textarea")&&!document.activeElement.closest(".cpanel"))document.activeElement.blur();break;}
 case"toggle-syms":{const ta=el.closest(".insp")?.querySelector(".tafront");if(ta)lastTa=ta;ui.syms=!!el.checked;renderAll();break;}
  case"cp-pre":setPick(d.hex);break;
  case"blk-move":openMoveBlk(d.id);break;
  case"blk-move-pick":{const q=activeQuest();const f=findBlk(q.steps,d.node);if(!f)break;const n=f.node;
   commit(()=>{f.arr.splice(f.idx,1);
    if(!d.parent){let i=d.idx!==""?+d.idx:q.steps.length;if(f.arr===q.steps&&f.idx<i)i--;i=Math.max(0,Math.min(i,q.steps.length));q.steps.splice(i,0,n)}
    else{const p=findBlk(q.steps,d.parent);if(p)p.node.children.push(n);else q.steps.push(n)}
    sel={type:"block",id:n.id};ui.mtab="canvas"});
   closeModal();toast("Перемещено");break}
  case"zoom-in":ui.zoom=Math.min(1.4,+(ui.zoom+0.1).toFixed(2));persistUiState();renderCanvas();break;
  case"zoom-out":ui.zoom=Math.max(0.7,+(ui.zoom-0.1).toFixed(2));persistUiState();renderCanvas();break;
  case"node-add":openAddNode(d.id||(sel&&sel.type==="folder"?sel.id:""));break;
  case"node-create":{const kind=(document.querySelector('input[name="newNodeKind"]:checked')?.value)||"quest"; const pid=d.id||""; closeModal();
   if(kind==="folder"){openPrompt("Новая папка","Новая папка","Создать",v=>{if(!v.trim())return;commit(()=>{const dest=pid?findTree(pid):null;const f=F(v.trim());if(dest&&dest.node.type==="folder")dest.node.children.push(f);else proj().tree.push(f)});toast("Папка создана")});}
   else {newQuestNode(pid);}
   break;}
  case"new-folder":openPrompt("Новая папка","Новая папка","Создать",v=>{if(!v.trim())return;commit(()=>{const dest=d.id?findTree(d.id):null;const f=F(v.trim());if(dest&&dest.node.type==="folder")dest.node.children.push(f);else proj().tree.push(f)});toast("Папка создана")});break;
  case"new-quest":newQuestNode(d.id);break;
  case"node-rename":{const f=findTree(d.id);if(!f)break;const n=f.node;
   if(n.type==="quest"){openQuestRename(d.id);break}
   openPrompt("Имя папки",n.name,"Сохранить",v=>{if(!v.trim())return;commit(()=>{n.name=v.trim()});toast("Переименовано")},{setting:"confirmRenameFolder",text:"Изменения в имени папки не сохранены. Выйти без сохранения?"});break}
  case"qrename-ok":{if(!renameQ)break;const t=$("#ri-title").value.trim();let f=$("#ri-file").value.trim();
   if(!t){toast("Название не может быть пустым");break}
   if(f&&!f.endsWith(".xml"))f+=".xml";
   if(!f){toast("Имя файла не может быть пустым");break}
   if(/[\\/:*?"<>|]/.test(f)){toast("Недопустимые символы в имени файла");break}
   if(allQuests(proj().tree).some(x=>x.q!==renameQ&&x.q.file===f)){toast("Файл с таким именем уже есть в проекте");break}
   const q=renameQ;closeModal();commit(()=>{const old=q.title;q.title=t;q.file=f;renameQuestRefs(old,t)});toast("Квест переименован");break}
  case"tree-del-selected":{
   let id=null;
   if(sel && (sel.type==="folder"||sel.type==="treeQuest")) id=sel.id;
   else if(S.qid) id=S.qid;
   if(!id){ toast("Сначала выбери папку или квест"); break; }
   const f=findTree(id); if(!f){ toast("Не найдено"); break; }
   const n=f.node; const cnt=n.type==="folder"?allQuests([n]).length:1;
   askDelete("Удалить "+(n.type==="folder"?"папку":"квест"),`«${n.name||n.title}»${cnt?` и вложенные квесты (${cnt})`:""} будут удалены. Действие можно отменить (Ctrl+Z).`,"Удалить",()=>{const f2=findTree(id); if(!f2) return; commit(()=>{f2.arr.splice(f2.idx,1);if(S.qid&&!findTree(S.qid)){const qs=allQuests(proj().tree);S.qid=qs[0]?.q.id||null}sel=null;closeSheet()});toast("Удалено","Отменить",undo)});
   break;
  }
  case"node-del":{const id=d.id; const f=findTree(id);if(!f)break;const n=f.node;const cnt=n.type==="folder"?allQuests([n]).length:1;
   askDelete("Удалить "+(n.type==="folder"?"папку":"квест"),`«${n.name||n.title}»${cnt?` и вложенные квесты (${cnt})`:""} будут удалены. Действие можно отменить (Ctrl+Z).`,"Удалить",()=>{const f2=findTree(id); if(!f2) return; commit(()=>{f2.arr.splice(f2.idx,1);if(S.qid&&!findTree(S.qid)){const qs=allQuests(proj().tree);S.qid=qs[0]?.q.id||null}sel=null;closeSheet()});toast("Удалено","Отменить",undo)});break}
  case"node-move":openMoveTree(d.id);break;
  case"move-pick":{const f=findTree(d.node);if(!f)break;const n=f.node;
   commit(()=>{f.arr.splice(f.idx,1);if(d.target==="root")proj().tree.push(n);else{const t=findTree(d.target);if(t&&t.node.type==="folder")t.node.children.push(n);else proj().tree.push(n)}});closeModal();renderAll();toast("Перемещено");break}
  case"opt-mode":{const q=activeQuest();const f=findBlk(q.steps,sel.id);if(!f)break;const n=f.node;const toAuto=d.mode==="auto";
   commit(()=>{if(toAuto){delete n.attrs.to;delete n.attrs.text;n.attrs.auto=n.attrs.auto||"";n.attrs.check=n.attrs.check||"0.5"}else{delete n.attrs.auto;delete n.attrs.check;delete n.attrs.start;n.attrs.to="#close";n.attrs.text=n.attrs.text||"Ок"}});break}
  case"rew-mode":{const q=activeQuest();const f=findBlk(q.steps,sel.id);if(!f)break;
   commit(()=>{f.node.attrs.mode=d.mode;if(d.mode==="exp"&&!f.node.attrs.exp)f.node.attrs.exp="100"});break}
  case"ins-color":{const wrap=el.closest(".insp");const ta=wrap?.querySelector(".tafront");if(!ta)break;
   const hex=ui.pick.slice(1).toUpperCase();const s=ta.selectionStart,e2=ta.selectionEnd;const raw=ta.dataset.raw??ta.value;
   const nv=ui.syms?raw.slice(0,s)+`[${hex}]`+(raw.slice(s,e2)||"текст")+`[-]`+raw.slice(e2):wrapVisibleColor(raw,s,e2,hex);
   if(ta.dataset.qkey==="title"){const q=activeQuest();if(!q)break;const old=q.title;commit(()=>{q.title=nv;renameQuestRefs(old,nv)});break}
   const f=findBlk(activeQuest().steps,d.id);commit(()=>{f.node.text=nv});break}
  case"ins-nl":{const wrap=el.closest(".insp");const ta=wrap.querySelector(".tafront");if(!ta)break;const s=ta.selectionStart,e2=ta.selectionEnd;
   const raw=ta.dataset.raw??ta.value;const nv=ui.syms?raw.slice(0,s)+"\n"+raw.slice(e2):replaceVisible(raw,s,e2,"\n");
   const f=findBlk(activeQuest().steps,d.id);commit(()=>{f.node.text=nv});break}
  case"copy-xml":{const q=activeQuest();if(!q)break;const x=questXML(q);
   (navigator.clipboard?navigator.clipboard.writeText(x):Promise.reject()).then(()=>toast("XML скопирован")).catch(()=>{const t=document.createElement("textarea");t.value=x;document.body.appendChild(t);t.select();document.execCommand("copy");t.remove();toast("XML скопирован")});break}
  case"export":openExport();break;
  case"export-zip":exportProjectZip();break;
  case"export-xml-zip":exportProjectZip({includeJSON:false});break;
  case"export-xml":{const q=activeQuest();if(!q)break;const diag=[];const x=questXML(q,diag);
   const errTxt=pluginExportErrorText(diag);
   const go=()=>{download(q.file,new Blob([x],{type:"application/xml"}))};
   if(errTxt){openConfirm("Ошибка экспорта плагинов",errTxt+"\n\nXML будет содержать пометки об ошибках в местах блоков.","Скачать с пометками",go);break}
   go();break}
  case"prob-goto":{S.qid=d.q;sel=d.uid?{type:"block",id:d.uid}:{type:"quest"};ui.mtab="canvas";closeSheet();save();renderAll();
   requestAnimationFrame(()=>{const t=d.uid?document.querySelector(`#canvas [data-uid="${d.uid}"]`):document.querySelector(".hat");t?.scrollIntoView({block:"center",behavior:"smooth"})});break}
  case"proj-open":{const p=S.projects.find(x=>x.id===d.id);if(!p)break;S.pid=p.id;const qs=allQuests(p.tree);S.qid=qs[0]?.q.id||null;sel=null;undoStack=[];redoStack=[];view="editor";closeSheet();save();renderAll();break}
  case"plugins":openPlugins();break;
case"plugin-import":closeModal();importPluginsFromFolder("global",null);break;
case"plugin-import-local":{const pid=d.pid||proj()?.id||null; closeModal(); importPluginsFromFolder("local",pid); break;}
case"plugin-reload":closeModal();reloadPluginsFromNative(true);break;
case"proj-settings":{openProjectSettings(d.id);break;}
case"proj-settings-rename":{const p=S.projects.find(x=>x.id===d.pid); if(!p)break; const inp=$("#psName"); const v=inp?inp.value.trim():""; if(!v){toast("Имя не может быть пустым");break} p.name=v; p.modified=Date.now(); save(); renderAll(); openProjectSettings(p.id); toast("Имя проекта сохранено"); break;}
case"proj-gplug-toggle":{const p=S.projects.find(x=>x.id===d.pid); if(!p||!d.name)break; const pl=PLUGINS.find(x=>x.name===d.name); if(pluginIsBuiltin(pl))break; ensureProjectGlobalPluginState(p); const on=el.checked; setGlobalPluginActiveForProject(p,d.name,on); p.modified=Date.now(); save(); renderAll(); openProjectSettings(p.id); break;}
case"proj-lplug-add":{const p=S.projects.find(x=>x.id===d.pid); if(!p||!d.name)break; if(addPluginToProject(p,d.name)){p.modified=Date.now(); save(); renderAll(); openProjectSettings(p.id); toast("Локальный плагин добавлен: "+d.name)} break;}
case"proj-lplug-remove":{const p=S.projects.find(x=>x.id===d.pid); if(!p||!d.name)break; const used=countPluginUsage(p,d.name); const msg=used>0?`«${d.name}» используется в проекте (${used} блок.). Блоки останутся в дереве, но плагин будет удалён из проекта.`:`Плагин «${d.name}» будет удалён из проекта.`; askDelete("Удалить плагин из проекта",msg,"Удалить",()=>{removeProjectPlugin(p,d.name); p.modified=Date.now(); save(); renderAll(); openProjectSettings(p.id); toast("Плагин удалён из проекта: "+d.name)}); break;}
case"proj-lplug-toggle":{const p=S.projects.find(x=>x.id===d.pid); if(!p||!d.name)break; const ref=projectPluginRef(p,d.name); if(ref){ ref.exportQuests=!!el.checked; p.modified=Date.now(); save(); renderAll(); openProjectSettings(p.id);} break;}
case"plugin-proj-add":{const p=proj();if(!p||!d.name)break;if(addPluginToProject(p,d.name)){p.modified=Date.now();save();openPlugins();toast("Плагин добавлен в проект: "+d.name)}break}
case"plugin-proj-remove":{const p=proj();if(!p||!d.name)break;const used=countPluginUsage(p,d.name);const doRemove=()=>{removeProjectPlugin(p,d.name);p.modified=Date.now();save();openPlugins();toast("Плагин убран из проекта: "+d.name)};
if(used>0){askDelete("Убрать плагин из проекта",`«${d.name}» используется в проекте (${used} блок.). Блоки останутся в дереве, но плагин будет отмечен как не подключённый к проекту.`,"Убрать",doRemove)}else doRemove();break}
case"plugin-blocks-more":{const card=e.target.closest(".plgcard");if(card)card.querySelectorAll(".plgchip-extra").forEach(x=>{x.style.display=""});e.target.closest("[data-act]").style.display="none";break}
case"plugin-del":{const nm=d.name;const pl=PLUGINS.find(x=>x.name===nm);if(!pl||pluginIsBundled(pl))break;askDelete("Удалить плагин",`«${pl.name}» v${pl.version} будет удалён из установленных плагинов.`,"Удалить",()=>{if(removePlugin(nm))toast("Плагин удалён: "+nm);openPlugins()});break}
case"proj-import":closeModal();importProjectFromFolder();break;
case"proj-import-json":closeModal();openImportProjectInput();break;
case"export-project-json":exportProjectJSON();break;
case"project-recognize-snippets":{const p=S.projects.find(x=>x.id===d.pid)||proj(); if(!p){toast("Проект не найден");break;} const mode=S.snippetMatchMode==="off"?"manual":S.snippetMatchMode; const res=applySnippetRecognitionToProject(p,{mode,interactive:true}); if(!res.pending && res.applied>0){ p.modified=Date.now(); save(); renderAll(); openProjectSettings(p.id); } else if(!res.pending && !res.found) { toast("Совпадающих сниппетов не найдено"); } break;}
case"snip-pick":{if(!_snipPending)break; const i=+d.i; if(_snipPending.items[i]) _snipPending.items[i].selected=!!el.checked; break;}
case"snip-amb":{if(!_snipPending)break; const i=+d.i,c=+d.c; const m=_snipPending.items[i]; if(m&&m.candidates[c]){m.chosenIndex=c; m.chosen=m.candidates[c];} break;}
case"snip-apply":{if(!_snipPending)break; const pending=_snipPending; _snipPending=null; const sel=pending.items.filter(m=>m.selected!==false && (m.ambiguous?true:true));
 for(const m of sel){ if(!m.chosen) m.chosen=m.candidates[m.chosenIndex||0]||m.candidates[0]; }
 const applied = pending.applyChosen ? pending.applyChosen(sel) : 0;
 const total=(pending.alreadyApplied||0)+applied;
 closeModal();
 if(total>0){ pending.project.modified=Date.now(); save(); renderAll(); toast(`Свернуто в сниппеты: ${total}`); }
 else toast("Ничего не применено");
 break;}
  case"proj-new-choice":openNewProjectChoice();break;
  case"proj-import-choice":openProjectImportChoice();break;
  case"proj-new":{newProjDraft=null;openNewProjectModal();break}
  case"newproj-gplug-toggle":{if(!newProjDraft||!d.name)break;const pl=PLUGINS.find(x=>x.name===d.name); if(pluginIsBuiltin(pl))break; syncNewProjDraftName();const on=el.checked;newProjDraft.disabledGlobal=newProjDraft.disabledGlobal.filter(x=>x!==d.name);if(!on)newProjDraft.disabledGlobal.push(d.name);openNewProjectModal();break}
  case"newproj-lplug-add":{if(!newProjDraft||!d.name)break;syncNewProjDraftName();if(!newProjDraft.localNames.includes(d.name))newProjDraft.localNames.push(d.name);openNewProjectModal();break}
  case"newproj-lplug-remove":{if(!newProjDraft||!d.name)break;syncNewProjDraftName();newProjDraft.localNames=newProjDraft.localNames.filter(x=>x!==d.name);openNewProjectModal();break}
  case"newproj-lplug-import":{syncNewProjDraftName();importPluginsFromFolder("newproj",null);break}
  case"proj-create":{if(!newProjDraft)break;syncNewProjDraftName();const draft=newProjDraft;const name=draft.name.trim();if(!name){toast("Имя не может быть пустым");break}const p={id:uid(),name,plugins:[],disabledGlobalPlugins:draft.disabledGlobal.filter(n=>PLUGINS.some(x=>x.name===n&&x.global)),enabledGlobalPlugins:[],globalSeen:PLUGINS.filter(x=>x.global).map(x=>x.name),tree:[],modified:Date.now()};for(const nm of draft.localNames){addPluginToProject(p,nm)}newProjDraft=null;S.projects.push(p);S.pid=p.id;S.qid=null;sel=null;undoStack=[];redoStack=[];view="editor";ui.mtab="tree";save();closeModal();renderAll();toast("Проект создан — добавь первый квест");break}
  case"proj-rename":{const p=S.projects.find(x=>x.id===d.id);if(!p)break;openPrompt("Имя проекта",p.name,"Сохранить",v=>{if(v.trim()){p.name=v.trim();p.modified=Date.now();save();renderAll()}},{setting:"confirmRenameProject",text:"Изменения в имени проекта не сохранены. Выйти без сохранения?"});break}
  case"proj-dup":{const p=S.projects.find(x=>x.id===d.id);if(!p)break;
   askDup("Дублировать проект",`Вы точно хотите продублировать проект «${p.name}»?`,"Дублировать",()=>{
   const c=clone(p);c.id=uid();c.name=p.name+" (копия)";c.modified=Date.now();delete c.dir;delete c.diskFiles;
   (function reid(arr){for(const n of arr){n.id=uid();if(n.type==="folder")reid(n.children);else if(n.type==="quest")walkBlk(n.steps,x=>x.id=uid())}})(c.tree);
   S.projects.push(c);save();renderAll();toast("Проект продублирован")});break}
  case"open-trash":openTrash();break;
  case"trash-restore":{
   const i=+d.i; const it=(S.projectTrash||[])[i]; if(!it||!it.project) break;
   const p=it.project; if(S.projects.some(x=>x.id===p.id)) p.id=uid();
   trashSel.delete(trashKey(it));
   S.projects.push(p); S.projectTrash.splice(i,1); save(); renderAll(); openTrash(); toast("Проект восстановлен");
   break;
  }
  case"trash-del":{
   const i=+d.i; const it=(S.projectTrash||[])[i]; if(!it) break;
   const key=trashKey(it);
   const doDel=()=>{ const arr=S.projectTrash||[]; const idx=arr.findIndex(x=>trashKey(x)===key); if(idx<0) return; arr.splice(idx,1); trashSel.delete(key); save(); openTrash(); toast("Удалено из корзины"); };
   if(S.confirmDelete===false){doDel();break;}
   openLayerConfirm("Удалить из корзины",`«${(it.project&&it.project.name)||"Проект"}» будет удалён безвозвратно.`,"Удалить",doDel,null,"danger");
   break;
  }
  case"trash-del-selected":{
   const keys=new Set([...trashSel]); if(!keys.size) break;
   const n=keys.size;
   const doDel=()=>{ S.projectTrash=(S.projectTrash||[]).filter(it=>!keys.has(trashKey(it))); keys.forEach(k=>trashSel.delete(k)); save(); openTrash(); toast(`Удалено из корзины: ${n}`); };
   if(S.confirmDelete===false){doDel();break;}
   openLayerConfirm("Удалить выбранные из корзины",`Выбранные проекты (${n}) будут удалены безвозвратно.`,"Удалить",doDel,null,"danger");
   break;
  }
  case"trash-empty":{
   if(!(S.projectTrash||[]).length) break;
   const doEmpty=()=>{ S.projectTrash=[]; trashSel.clear(); save(); openTrash(); toast("Корзина очищена"); };
   if(S.confirmDelete===false){doEmpty();break;}
   openLayerConfirm("Очистить корзину","Все проекты в корзине будут удалены безвозвратно.","Очистить",doEmpty,null,"danger");
   break;
  }
  case"proj-del":{const p=S.projects.find(x=>x.id===d.id);if(!p)break;
   const toTrash=S.projectDeleteMode!=="delete";
   const msg=toTrash?`«${p.name}» будет перемещён в корзину. Его можно будет восстановить в течение ${Math.max(1,+(S.trashDays||30))} дн.`:`«${p.name}» и все его квесты будут удалены без возможности восстановления.`;
   askDelete("Удалить проект",msg,"Удалить",()=>{
    const idx=S.projects.findIndex(x=>x.id===p.id); if(idx<0) return;
    if(toTrash){ moveProjectToTrash(p,idx); save(); renderAll(); toast("Проект в корзине","Открыть корзину",()=>openTrash()); }
    else { deleteProjectHard(p,idx); save(); renderAll(); toast("Проект удалён"); }
   });break}
    case"reg-sel":ui.regTag=d.tag;openRegistry();break;
  case"reg-tab":ui.regTab=d.t;openRegistry();break;
case"export-plugin-toggle":{const p=proj();if(!p||!d.name)break;const pl=PLUGINS.find(x=>x.name===d.name); if(pluginIsBuiltin(pl))break; setProjectPluginExport(p,d.name,el.checked);p.modified=Date.now();save();openExport();break}
  case"reg-dl":download("registry.yaml",new Blob([REGISTRY_YAML],{type:"text/yaml"}));toast("registry.yaml скачан");break;
  case"modal-close":newProjDraft=null;requestModalClose();break;
  case"layer-cancel":cancelModalLayer();break;
  case"layer-ok":confirmModalLayer();break;
  case"confirm-ok":{const fn=confirmFn;closeModal();fn&&fn();break}
  case"prompt-ok":{const v=$("#modalInput")?.value??"";const fn=promptFn;closeModal();fn&&fn(v);break}
  case"toast-act":{const t=$("#"+d.t);const fn=t?._fn;t?.remove();fn&&fn();break}
 }
});
document.addEventListener("input",e=>{
 const _t=e.target;
 const ua=_t&&_t.dataset&&_t.dataset.act||"";
 if(ua.startsWith("uied-")){
  const num=(def,min,max)=>{const v=parseFloat(_t.value); return Math.min(max,Math.max(min,isFinite(v)?Math.round(v):def));};
  const syncPair=(act,val)=>{const r=document.getElementById("m_"+act),n=document.getElementById("mn_"+act); if(r)r.value=String(val); if(n)n.value=String(val);};
  switch(ua){
   case"uied-canvas-scale":{const v=num(S.uiCanvasScale||100,70,140);S.uiCanvasScale=v;syncPair(ua,v);qfMarkUiCustom();break}
   case"uied-font":{const v=num(qfUiFontPct(),80,140);qfSyncUiFontFromPct(v);syncPair(ua,v);qfMarkUiCustom();break}
   case"uied-bd":{const v=num(S.uiTileBd||1,1,4);S.uiTileBd=v;syncPair(ua,v);qfMarkUiCustom();break}
   case"uied-pad":{const v=num(S.uiTilePad||10,6,20);S.uiTilePad=v;syncPair(ua,v);qfMarkUiCustom();break}
   case"uied-gap":{const v=num(S.uiTileGap||10,4,20);S.uiTileGap=v;syncPair(ua,v);qfMarkUiCustom();break}
   case"uied-canvas-w":{let v=num(S.uiCanvasW||740,600,1000);v=Math.round(v/10)*10;S.uiCanvasW=v;syncPair(ua,v);qfMarkUiCustom();break}
   case"uied-swipe-px":{const v=num(S.swipeTabsPx||60,20,200);S.swipeTabsPx=v;syncPair(ua,v);break}
   case"uied-swipe-tabs":S.swipeTabs=!!_t.checked;break;
   case"uied-swipe-anim":S.swipeAnim=!!_t.checked;break;
   case"uied-swipe-anim-ms":{const v=Math.round(num(S.swipeAnimMs||280,80,800)/10)*10;S.swipeAnimMs=v;syncPair(ua,v);break}
   case"uied-swipe-follow":S.swipeFollow=!!_t.checked;break;
   case"uied-show-xml":S.showXmlTab=!!_t.checked;if(!S.showXmlTab&&ui.mtab==="xml")ui.mtab="canvas";break;
   case"uied-show-saveind":S.showSaveInd=!!_t.checked;break;
   case"uied-show-zoomctl":S.showZoomControls=!!_t.checked;break;
   case"uied-show-side":S.showSideTreeButtons=!!_t.checked;break;
   case"uied-show-bottom":S.showBottomTreeButtons=!!_t.checked;break;
   case"uied-show-block-move":S.showBlockMoveButton=!!_t.checked;break;
   case"uied-side-rename":S.sideTreeRename=!!_t.checked;break;
   case"uied-side-add":S.sideTreeAdd=!!_t.checked;break;
   case"uied-side-move":S.showMoveButtons=!!_t.checked;break;
   case"uied-side-delete":S.sideTreeDelete=!!_t.checked;break;
   default:break;
  }
  if(ua.startsWith("uied-")){
   if(typeof normalizeUiEditorSettings==="function")normalizeUiEditorSettings();
   if(typeof persistUiState==="function")persistUiState(); else save();
   qfApplyUiRootAttrs();
   renderAll();
   return;
  }
 }
 if(_t&&_t.dataset&&(_t.dataset.act==="trash-sel"||_t.dataset.act==="trash-select-all")){
  if(_t.dataset.act==="trash-sel"){const k=_t.dataset.key||"";if(_t.checked)trashSel.add(k);else trashSel.delete(k)}
  else {if(_t.checked)trashSel=new Set((S.projectTrash||[]).map(trashKey));else trashSel.clear()}
  syncTrashSelection();return;
 }
 if(_t&&(_t.dataset?.act==="settings-font-scale-range"||_t.dataset?.act==="settings-font-scale-num")){const v=Math.max(80,Math.min(140,parseInt(_t.value,10)||100));S.uiFontScale=v;const r=document.getElementById("setUiFontScaleRange"); if(r&&r!==_t) r.value=String(v); const n=document.getElementById("setUiFontScaleNum"); if(n&&n!==_t) n.value=String(v); qfMarkUiCustom(); qfApplyUiRootAttrs(); persistUiState(); save(); return;}
 if(_t&&_t.dataset&&_t.dataset.act==="settings-draghold"){const v=Math.max(150,Math.min(2000,parseInt(_t.value,10)||320));S.dragHoldMs=v;const out=$("#setDragHoldVal");if(out)out.textContent=v;try{localStorage.setItem(LS,JSON.stringify(S))}catch(err){} return;}
 if(_t&&_t.dataset&&_t.dataset.act==="settings-toast-ms"){const v=Math.max(800,Math.min(10000,parseInt(_t.value,10)||2100));S.toastMs=v;const out=$("#setToastMsVal");if(out)out.textContent=v;try{localStorage.setItem(LS,JSON.stringify(S))}catch(err){} return;}
if(_t&&_t.dataset&&_t.dataset.act==="settings-trash-days"){const v=Math.max(1,Math.min(3650,parseInt(_t.value,10)||30));S.trashDays=v;try{localStorage.setItem(LS,JSON.stringify(S))}catch(err){} return;}
if(_t&&_t.dataset&&_t.dataset.act==="settings-open-create"){S.openQuestOnCreate=!!_t.checked;try{localStorage.setItem(LS,JSON.stringify(S))}catch(err){} return;}
if(_t&&_t.dataset&&_t.dataset.act==="settings-auto-open-quest"){S.autoOpenQuest=!!_t.checked;try{localStorage.setItem(LS,JSON.stringify(S))}catch(err){} return;}
if(_t&&_t.dataset&&_t.dataset.act==="settings-show-move"){S.showMoveButtons=!!_t.checked;try{localStorage.setItem(LS,JSON.stringify(S))}catch(err){} renderAll(); return;}
if(_t&&_t.dataset&&_t.dataset.act==="settings-show-side-tree"){S.showSideTreeButtons=!!_t.checked;try{localStorage.setItem(LS,JSON.stringify(S))}catch(err){} renderAll(); openSettings(); return;}
if(_t&&_t.dataset&&_t.dataset.act==="settings-show-bottom-tree"){S.showBottomTreeButtons=!!_t.checked;try{localStorage.setItem(LS,JSON.stringify(S))}catch(err){} renderAll(); openSettings(); return;}
if(_t&&_t.dataset&&_t.dataset.act==="settings-side-rename"){S.sideTreeRename=!!_t.checked;try{localStorage.setItem(LS,JSON.stringify(S))}catch(err){} renderAll(); return;}
if(_t&&_t.dataset&&_t.dataset.act==="settings-side-add"){S.sideTreeAdd=!!_t.checked;try{localStorage.setItem(LS,JSON.stringify(S))}catch(err){} renderAll(); return;}
if(_t&&_t.dataset&&_t.dataset.act==="settings-side-delete"){S.sideTreeDelete=!!_t.checked;try{localStorage.setItem(LS,JSON.stringify(S))}catch(err){} renderAll(); return;}
if(_t&&_t.dataset&&_t.dataset.act==="settings-confirm-delete"){S.confirmDelete=!!_t.checked;try{localStorage.setItem(LS,JSON.stringify(S))}catch(err){} return;}
if(_t&&_t.dataset&&_t.dataset.act==="settings-confirm-duplicate"){S.confirmDuplicate=!!_t.checked;try{localStorage.setItem(LS,JSON.stringify(S))}catch(err){} return;}
 if(_t&&_t.dataset&&_t.dataset.act==="settings-confirm-gohome"){S.confirmGoHome=!!_t.checked;try{localStorage.setItem(LS,JSON.stringify(S))}catch(err){} return;}
if(_t&&_t.dataset&&_t.dataset.act==="settings-confirm-rename-project"){S.confirmRenameProject=!!_t.checked;try{localStorage.setItem(LS,JSON.stringify(S))}catch(err){} return;}
if(_t&&_t.dataset&&_t.dataset.act==="settings-confirm-rename-folder"){S.confirmRenameFolder=!!_t.checked;try{localStorage.setItem(LS,JSON.stringify(S))}catch(err){} return;}
if(_t&&_t.dataset&&_t.dataset.act==="settings-confirm-rename-quest"){S.confirmRenameQuest=!!_t.checked;try{localStorage.setItem(LS,JSON.stringify(S))}catch(err){} return;}
if(_t&&_t.dataset&&_t.dataset.act==="settings-confirm-reset-view"){S.confirmResetView=!!_t.checked;try{localStorage.setItem(LS,JSON.stringify(S))}catch(err){} return;}
if(_t&&_t.dataset&&_t.dataset.act==="settings-show-saveind"){S.showSaveInd=!!_t.checked;qfMarkUiCustom();persistUiState();renderAll();return;}
if(_t&&_t.dataset&&_t.dataset.act==="settings-show-zoomctl"){S.showZoomControls=!!_t.checked;qfMarkUiCustom();persistUiState();renderAll();return;}
 if(_t&&_t.dataset&&_t.dataset.act==="settings-show-xml"){S.showXmlTab=!!_t.checked;qfMarkUiCustom();if(!S.showXmlTab&&ui.mtab==="xml")ui.mtab="canvas";persistUiState();renderAll(); return;}
});
document.addEventListener("change",e=>{
const _t=e.target;
if(_t && _t.dataset && _t.dataset.act==="settings-font"){applyFont(_t.value,true);return;}
if(_t&&_t.dataset&&_t.dataset.act==="uied-preset"){const v=_t.value;if(qfSetUiPreset(v)){if(typeof persistUiState==="function")persistUiState();else save();qfApplyUiRootAttrs();renderAll();openUiEditorMobile();}return;}
if(_t&&_t.dataset&&_t.dataset.act==="uied-density"){S.uiDensity=_t.value==="compact"?"compact":"standard";qfMarkUiCustom();if(typeof persistUiState==="function")persistUiState();else save();qfApplyUiRootAttrs();renderAll();openUiEditorMobile();return;}
if(_t&&_t.dataset&&_t.dataset.act==="uied-swipe-anim-type"){S.swipeAnimType=["slide","parallax","fade","zoom"].includes(_t.value)?_t.value:"slide";normalizeUiEditorSettings();if(typeof persistUiState==="function")persistUiState();else save();qfApplyUiRootAttrs();renderAll();return;}
if(_t&&_t.dataset&&_t.dataset.act==="settings-ui-preset"){const v=_t.value;if(qfSetUiPreset(v)){if(v==="focus"&&ui.mtab==="check")ui.mtab="canvas";persistUiState();renderAll();openSettings()}return;}
if(_t&&_t.dataset&&_t.dataset.act==="settings-density"){S.uiDensity=_t.value==="compact"?"compact":"standard";qfMarkUiCustom();persistUiState();renderAll();openSettings();return;}
if(_t&&_t.dataset&&_t.dataset.act==="settings-font-scale"){const v=_t.value;S.uiFontScale=["small","normal","large"].includes(v)?v:"normal";qfMarkUiCustom();persistUiState();renderAll();openSettings();return;}
if(_t&&_t.dataset&&_t.dataset.act==="settings-project-delete-mode"){const v=_t.value; S.projectDeleteMode=v==="delete"?"delete":"trash"; try{localStorage.setItem(LS,JSON.stringify(S))}catch(err){} return;}
if(_t&&_t.dataset&&_t.dataset.act==="settings-snippet-match"){const v=_t.value; S.snippetMatchMode=["off","manual","auto"].includes(v)?v:"manual"; if(S.snippetMatchMode==="auto" && !["ask","skip"].includes(S.snippetAutoAmbiguous)) S.snippetAutoAmbiguous="ask"; try{localStorage.setItem(LS,JSON.stringify(S))}catch(err){} toast("Настройка распознавания сниппетов сохранена"); openSettings(); return;}
if(_t&&_t.dataset&&_t.dataset.act==="settings-snippet-auto-ambiguous"){const v=_t.value; S.snippetAutoAmbiguous=["ask","skip"].includes(v)?v:"ask"; try{localStorage.setItem(LS,JSON.stringify(S))}catch(err){} toast("Настройка распознавания сниппетов сохранена"); return;}
if(_t&&_t.dataset&&_t.dataset.act==="export-include-plugins"){ui.exportIncludePlugins=!!_t.checked; return;}
 const t=e.target;
 if(t.dataset.cphex){let v=t.value.trim();if(v&&!v.startsWith("#"))v="#"+v;
  if(/^#[0-9a-fA-F]{6}$/.test(v)){setPick(v.toUpperCase())}else{t.value=ui.pick;toast("Нужен HEX вида #FFAA00")}return}
 if(t.dataset.inp==="hsort"){ui.hsort=t.value;renderHome();return}
 if(t.dataset.inp==="tsort"){ui.tsort=t.value;renderTree();return}
 if(t.dataset.act==="combo-pick-q"){const q=activeQuest();if(!q)return;const k=t.dataset.qkeyTarget;const v=t.value;if(!k)return;commit(()=>{if(k.startsWith("gate.")){q.gate=q.gate||{quest:"",step:""};q.gate[k.split(".")[1]]=v;if(!q.gate.quest&&!q.gate.step)q.gate=null}else q[k]=v});t.value="";renderAll();return}
 if(t.dataset.act==="combo-pick"){const q=activeQuest();if(!q)return;const uid=t.dataset.targetUid,key=t.dataset.targetKey,v=t.value;if(!uid||!key)return;const f=findBlk(q.steps,uid);if(!f)return;commit(()=>{f.node.attrs[key]=v;if(f.node.tag==="image"&&key==="atlas")f.node.attrs.sprite=(SPRITES[v]||[""])[0]});t.value="";renderAll();return}
 if(t.dataset.qkey){const q=activeQuest();if(!q)return;const k=t.dataset.qkey;const v=t.type==="checkbox"?t.checked:(k==="title"&&t.dataset.raw!==undefined?t.dataset.raw:t.value);
  if(k==="title"){const old=q.title;if(old===v)return;commit(()=>{q.title=v;renameQuestRefs(old,v)});return}
  if(k==="file"){let f=v.trim();if(f&&!f.endsWith(".xml"))f+=".xml";
   if(!f||/[\\/:*?"<>|]/.test(f)){toast("Недопустимое имя файла");renderAll();return}
   if(allQuests(proj().tree).some(x=>x.q!==q&&x.q.file===f)){toast("Файл с таким именем уже есть");renderAll();return}
   commit(()=>{q.file=f});return}
  commit(()=>{if(k.startsWith("gate.")){q.gate=q.gate||{quest:"",step:""};q.gate[k.split(".")[1]]=v;if(!q.gate.quest&&!q.gate.step)q.gate=null}else q[k]=v});if(k==="gate.quest")renderAll();return}
 if(t.dataset.fkey){const q=activeQuest();if(!q)return;const f=findBlk(q.steps,t.dataset.fuid);if(!f)return;const n=f.node,k=t.dataset.fkey,v=t.value;
  if(k==="__text"){commit(()=>{n.text=t.dataset.raw??v});return}
  if(n.tag==="step"&&k==="id"){const old=n.attrs.id;
   if(!v.trim()||(SYS_STEPS.includes(v)&&!SYS_STEPS.includes(old))){toast("Недопустимый id");renderAll();return}
   if(q.steps.some(s=>s!==n&&s.attrs.id===v)){toast("Такой id уже есть в квесте");renderAll();return}
   commit(()=>{n.attrs.id=v;walkBlk(q.steps,x=>{if(x.tag==="option"){if(x.attrs.to===old)x.attrs.to=v;if(x.attrs.auto===old)x.attrs.auto=v}})});toast("id обновлён, ссылки переписаны");return}
  commit(()=>{n.attrs[k]=v;if(n.tag==="image"&&k==="atlas")n.attrs.sprite=(SPRITES[v]||[""])[0]});return}
});
document.addEventListener("input",e=>{const t=e.target;
 if(t.dataset.tafront){let raw=t.dataset.raw??t.value;
  if(ui.syms){raw=t.value;t.dataset.raw=raw}
  else{raw=applyVisibleEdit(raw,stripMarkers(raw),t.value);t.dataset.raw=raw;const shown=stripMarkers(raw);if(shown!==t.value){const pos=Math.min(t.selectionStart,shown.length);t.value=shown;t.setSelectionRange(pos,pos)}}
  const back=document.querySelector(`[data-taback="${t.dataset.tafront}"]`);if(back){back.innerHTML=paintText(raw)+(back.closest(".tawrap-title")?"":"\n");back.scrollTop=t.scrollTop}return}
 if(t.dataset.inp==="hq"){ui.hq=t.value;renderHome()}
 if(t.dataset.inp==="tq"){ui.tq=t.value;renderTree()}
 if(t.dataset.inp==="pq"){ui.pq=t.value;filterPalette(t.closest(".insp"))}
});
document.addEventListener("scroll",e=>{const t=e.target;
 if(t.dataset&&t.dataset.tafront){const back=document.querySelector(`[data-taback="${t.dataset.tafront}"]`);if(back){back.scrollTop=t.scrollTop;back.scrollLeft=t.scrollLeft}}
},true);
document.addEventListener("keydown",e=>{
 const kfField=e.target&&(["INPUT","TEXTAREA","SELECT"].includes(e.target.tagName)||!!e.target.isContentEditable);if(e.key.length===1&&!e.ctrlKey&&!e.metaKey&&!e.altKey&&!kfField){qfKeyBuf=(qfKeyBuf+e.key.toLowerCase()).slice(-5);if(qfKeyBuf==="iddqd"){qfKeyBuf="";openRegistry();return}}
 if(e.key==="Escape"){if(!$("#modalRoot").hidden){if(modalStack.length)cancelModalLayer();else requestModalClose()}else if(ui.sheet){closeSheet();renderAll()}return}
 if(e.target.id==="modalInput"&&e.key==="Enter"){if(newProjDraft){document.querySelector('[data-act="proj-create"]')?.click();return}const fn=promptFn;const v=e.target.value;closeModal();fn&&fn(v);return}
 if((e.target.id==="ri-title"||e.target.id==="ri-file")&&e.key==="Enter"){document.querySelector('[data-act="qrename-ok"]')?.click();return}
 if(e.target.dataset&&e.target.dataset.qkey==="title"&&e.key==="Enter"){e.preventDefault();e.target.blur();return}
});
/* HEX-палитра: hue хранится отдельно */
function cpMove(e,el){const r=el.getBoundingClientRect();
 if(cpDrag==="sv"){ui.hsv.s=clamp((e.clientX-r.left)/r.width,0,1);ui.hsv.v=1-clamp((e.clientY-r.top)/r.height,0,1)}
 else ui.hsv.h=clamp((e.clientX-r.left)/r.width,0,1)*359.99;
 ui.pick=hsvToHex(ui.hsv);refreshPicker()}
document.addEventListener("pointerdown",e=>{
 const sv=e.target.closest("#cp-sv"),hu=e.target.closest("#cp-hue");
 if(!sv&&!hu)return;e.preventDefault();
 cpDrag=sv?"sv":"hue";
 (sv||hu).setPointerCapture?.(e.pointerId);
 cpMove(e,sv||hu)});
document.addEventListener("pointermove",e=>{if(!cpDrag)return;const el=cpDrag==="sv"?$("#cp-sv"):$("#cp-hue");if(!el){cpDrag=null;return}e.preventDefault();cpMove(e,el)});
document.addEventListener("pointerup",()=>cpDrag=null);
document.addEventListener("pointercancel",()=>cpDrag=null);
/* тап по блоку → только выделение */
$("#canvas").addEventListener("click",e=>{
 if(suppressClick)return;
 if(e.target.closest("[data-act]"))return;
 const b=e.target.closest(".blk");
 if(b){sel={type:"block",id:b.dataset.uid};syncCanvasSel();renderSelbar()}
 else if(sel){sel=null;closeSheet();syncCanvasSel();renderSelbar()}
});
/* ══════════ TOUCH DRAG: папки/квесты в дереве (удержи и тяни) ══════════ */
const treeBody=$("#treeBody");
let treeTD=null, treeTDTimer=null;
function treeTDCleanup(){clearTimeout(treeTDTimer);treeTDTimer=null;if(treeTD){treeTD.ghost?.remove();treeTD.src?.classList.remove("dragging");}treeTD=null;treeBody.classList.remove("drop-hint");$$('#treeBody .drop-hint').forEach(x=>x.classList.remove('drop-hint'))}
function treeDropTarget(x,y){
 const el=document.elementFromPoint(x,y); if(!el) return {kind:"root"};
 const n=el.closest('[data-drop="node"]');
 if(n) return {kind:"node",el:n,id:n.dataset.node};
 if(el.closest('#treeBody')) return {kind:"root"};
 return null;
}
function updateTreeTDDrop(x,y){
 $$('#treeBody .drop-hint').forEach(z=>z.classList.remove('drop-hint')); treeBody.classList.remove('drop-hint');
 if(!treeTD) return;
 const t=treeDropTarget(x,y); treeTD.drop=t;
 if(t&&t.kind==="node"&&t.el) t.el.classList.add('drop-hint');
 else if(t&&t.kind==="root") treeBody.classList.add('drop-hint');
}
function startTreeTD(){
 if(!treeTD) return;
 const f=findTree(treeTD.id); if(!f){treeTDCleanup();return}
 treeTD.active=true;
 const r=treeTD.src.getBoundingClientRect();
 const g=treeTD.src.cloneNode(true); g.classList.add('touch-ghost'); g.style.width=r.width+'px'; g.style.left=r.left+'px'; g.style.top=r.top+'px';
 treeTD.dx=treeTD.x0-r.left; treeTD.dy=treeTD.y0-r.top;
 document.body.appendChild(g); treeTD.ghost=g;
 treeTD.src.classList.add('dragging');
 if(navigator.vibrate) try{navigator.vibrate(15)}catch(e){}
 updateTreeTDDrop(treeTD.x0,treeTD.y0);
}
treeBody.addEventListener('touchstart',e=>{
 if(e.touches.length!==1){treeTDCleanup();return}
 if(e.target.closest("button,input,select,textarea,[data-act='node-rename'],[data-act='node-move'],[data-act='node-del'],[data-act='new-quest']")) return;
 const row=e.target.closest('.tnode[data-drag-node]'); if(!row) return;
 const t=e.touches[0];
 treeTD={id:row.dataset.dragNode,src:row,x0:t.clientX,y0:t.clientY,active:false,ghost:null,drop:null};
 clearTimeout(treeTDTimer); treeTDTimer=setTimeout(startTreeTD,S.dragHoldMs||320);
},{passive:true});
treeBody.addEventListener('touchmove',e=>{
 if(!treeTD) return;
 if(e.touches.length!==1){treeTDCleanup();return}
 const t=e.touches[0];
 if(!treeTD.active){ if(Math.hypot(t.clientX-treeTD.x0,t.clientY-treeTD.y0)>10) treeTDCleanup(); return; }
 e.preventDefault();
 treeTD.ghost.style.left=(t.clientX-treeTD.dx)+'px';
 treeTD.ghost.style.top=(t.clientY-treeTD.dy)+'px';
 const r=treeBody.getBoundingClientRect();
 if(t.clientY<r.top+40) treeBody.scrollTop-=10; else if(t.clientY>r.bottom-40) treeBody.scrollTop+=10;
 updateTreeTDDrop(t.clientX,t.clientY);
},{passive:false});
treeBody.addEventListener('touchend',()=>{
 if(!treeTD) return;
 const was=treeTD.active, drop=treeTD.drop, id=treeTD.id;
 treeTDCleanup();
 if(!was) return;
 suppressClick=true; setTimeout(()=>suppressClick=false,350);
 if(!drop) return;
 const f=findTree(id); if(!f) return;
 const moving=f.node;
 if(drop.kind==='root'){
  if(f.arr===proj().tree){toast('Уже в корне проекта');return}
  commit(()=>{f.arr.splice(f.idx,1);proj().tree.push(moving)}); toast('Перемещено в корень'); return;
 }
 const tid=drop.id; if(!tid||tid===id) return;
 const t=findTree(tid); if(!t) return;
 if(t.node.type==='quest'){toast('Квест нельзя вложить в квест');return}
 if(moving.type==='folder'&&findIn([moving],tid)){toast('Нельзя вложить папку в саму себя');return}
 commit(()=>{f.arr.splice(f.idx,1);t.node.children.push(moving)});
 toast('Перемещено в «'+(t.node.name||'папку')+'»');
});
treeBody.addEventListener('touchcancel',()=>{treeTDCleanup()});

/* ══════════ TOUCH DRAG: удержи ~0.3с и тяни; шаги (включая #end) — между шагами ══════════ */
const scEl=$("#canvasScroll");
const dropLine=document.createElement("div");dropLine.id="dropLine";dropLine.hidden=true;scEl.appendChild(dropLine);
function showLineAt(y,left,width){const r=scEl.getBoundingClientRect();
 dropLine.style.left=(left-r.left+scEl.scrollLeft)+"px";
 dropLine.style.width=width+"px";
 dropLine.style.top=(y-r.top+scEl.scrollTop-1.5)+"px";
 dropLine.hidden=false}
function tdCleanup(){clearTimeout(tdTimer);tdTimer=null;AS.on=false;
 if(touchDrag){touchDrag.ghost?.remove();touchDrag.src?.classList.remove("dragging")}
 touchDrag=null;dropLine.hidden=true;$$(".drop-inside").forEach(x=>x.classList.remove("drop-inside"))}
function canNestPayload(ctx,parentNode,q){
 if(!parentNode) return false;
 const allow=TAGS[parentNode.tag]?.allow||[]; if(!allow.length) return false;
 const tags=[];
 if(ctx.type==="pal"){const e=PALETTE[ctx.i]; if(!e) return false; tags.push(pluginBaseTag(e.tag));}
 else{const ids=ctx.type==="multi"?ctx.uids:(ctx.uid?[ctx.uid]:[ctx.id]); for(const id of ids){if(!id) continue; const f=findBlk(q.steps,id); if(!f) return false; tags.push(pluginBaseTag(f.node.tag));}}
 return tags.length>0 && tags.every(t=>!STEP_TAGS.includes(t) && allow.includes(t));
}
function updateTouchDrop(x,y){
 const q=activeQuest();if(!q||!touchDrag)return;
 $$(".drop-inside").forEach(z=>z.classList.remove("drop-inside"));
 const f=findBlk(q.steps,touchDrag.id);if(!f)return;
 if(STEP_TAGS.includes(f.node.tag)){
  const els=q.steps.map(s=>document.querySelector(`#canvas [data-uid="${s.id}"]`)).filter(Boolean);
  let idx=els.length;
  for(let i=0;i<els.length;i++){const r=els[i].getBoundingClientRect();if(y<r.top+r.height/2){idx=i;break}}
  touchDrag.plan={arr:q.steps,idx,parentUid:null};
  const cvR=$("#canvas").getBoundingClientRect();
  if(idx<els.length){const r=els[idx].getBoundingClientRect();showLineAt(r.top-4,cvR.left,cvR.width)}
  else if(els.length){const r=els[els.length-1].getBoundingClientRect();showLineAt(r.bottom+6,cvR.left,cvR.width)}
  return}
 const el=document.elementFromPoint(x,y);
 const zone=el&&el.closest("[data-drop]");
 if(!zone)return;
 const zd=zone.dataset.drop;
 if(zd==="body"){const pf=findBlk(q.steps,zone.dataset.parent);if(!pf)return;
  if(pf.node.id===touchDrag.id||isDesc(touchDrag.id,pf.node.id)){touchDrag.plan=null;dropLine.hidden=true;return}
  const blkEl=document.querySelector(`#canvas [data-uid="${pf.node.id}"]`);
  const br=blkEl?blkEl.getBoundingClientRect():null;
  const mr=zone.getBoundingClientRect();
  const edge=14;
  const nearEdge=br&&(pf.node.children.length>0)&&(y<br.top+edge||y>br.bottom-edge);
  const indentOk=x>(mr.left+32);
  if(canNestPayload(touchDrag,pf.node,q) && !nearEdge && indentOk){
   touchDrag.plan={arr:pf.node.children,idx:pf.node.children.length,parentUid:pf.node.id};
   const emp=zone.children.length===1&&zone.firstElementChild.classList.contains("empty")?zone.firstElementChild:zone;
   emp.classList.add("drop-inside");dropLine.hidden=true;return}
  /* не внутрь: трактуем как до/после самого контейнера */
  const tf=pf; const r2=(blkEl||zone).getBoundingClientRect(); const boundary=r2.top+r2.height/2;
  let after;
  if(touchDrag.lastKey===tf.node.id&&Math.abs(y-boundary)<6)after=touchDrag.lastAfter;else after=y>=boundary;
  touchDrag.lastKey=tf.node.id;touchDrag.lastAfter=after;
  const idx=tf.idx+(after?1:0);
  const parentUid=tf.parent&&tf.parent.type!=="quest"?tf.parent.id:null;
  touchDrag.plan={arr:tf.arr,idx,parentUid};
  if(idx<tf.arr.length){const nxt=document.querySelector(`#canvas [data-uid="${tf.arr[idx].id}"]`);if(nxt){const nr=nxt.getBoundingClientRect();showLineAt(nr.top-3,nr.left,nr.width)}}
  else{const lastEl=document.querySelector(`#canvas [data-uid="${tf.arr[tf.arr.length-1].id}"]`);if(lastEl){const lr=lastEl.getBoundingClientRect();showLineAt(lr.bottom+4,lr.left,lr.width)}}
  return}
 const tf=findBlk(q.steps,zone.dataset.uid);if(!tf)return;
 const r=zone.getBoundingClientRect();const boundary=r.top+r.height/2;
 let after;
 if(touchDrag.lastKey===tf.node.id&&Math.abs(y-boundary)<6)after=touchDrag.lastAfter;else after=y>=boundary;
 touchDrag.lastKey=tf.node.id;touchDrag.lastAfter=after;
 const idx=tf.idx+(after?1:0);
 const parentUid=tf.parent&&tf.parent.type!=="quest"?tf.parent.id:null;
 touchDrag.plan={arr:tf.arr,idx,parentUid};
 if(idx<tf.arr.length){const nxt=document.querySelector(`#canvas [data-uid="${tf.arr[idx].id}"]`);if(nxt){const nr=nxt.getBoundingClientRect();showLineAt(nr.top-3,nr.left,nr.width)}}
 else{const lastEl=document.querySelector(`#canvas [data-uid="${tf.arr[tf.arr.length-1].id}"]`);if(lastEl){const lr=lastEl.getBoundingClientRect();showLineAt(lr.bottom+4,lr.left,lr.width)}}}
const AS={on:false};
function asTick(){if(!AS.on||!touchDrag)return;
 const r=scEl.getBoundingClientRect();let dy=0;
 if(touchDrag.cy<r.top+56)dy=-Math.min(14,(r.top+56-touchDrag.cy)*.3);
 else if(touchDrag.cy>r.bottom-56)dy=Math.min(14,(touchDrag.cy-(r.bottom-56))*.3);
 if(dy){scEl.scrollTop+=dy;updateTouchDrop(touchDrag.cx,touchDrag.cy)}
 requestAnimationFrame(asTick)}
function startTouchDrag(){if(!touchDrag)return;
 const q=activeQuest();const f=q&&findBlk(q.steps,touchDrag.id);if(!f){tdCleanup();return}
 touchDrag.active=true;
 const r=touchDrag.src.getBoundingClientRect();
 const g=touchDrag.src.cloneNode(true);g.classList.add("touch-ghost");g.classList.remove("sel");
 g.style.width=r.width+"px";g.style.left=r.left+"px";g.style.top=r.top+"px";
 touchDrag.dx=touchDrag.x0-r.left;touchDrag.dy=touchDrag.y0-r.top;
 document.body.appendChild(g);touchDrag.ghost=g;
 touchDrag.src.classList.add("dragging");
 if(navigator.vibrate)navigator.vibrate(15);
 AS.on=true;requestAnimationFrame(asTick);
 updateTouchDrop(touchDrag.x0,touchDrag.y0)}
scEl.addEventListener("touchstart",e=>{
 if(e.touches.length!==1){tdCleanup();return}
 if(e.target.closest("[data-act],button,input,select,textarea"))return;
 const blk=e.target.closest(".blk");if(!blk)return;
 const t=e.touches[0];
 touchDrag={id:blk.dataset.uid,src:blk,x0:t.clientX,y0:t.clientY,cx:t.clientX,cy:t.clientY,active:false,ghost:null,plan:null,lastKey:null,lastAfter:false};
 tdTimer=setTimeout(startTouchDrag,S.dragHoldMs||320);
},{passive:true});
scEl.addEventListener("touchmove",e=>{
 if(!touchDrag)return;
 if(e.touches.length!==1){tdCleanup();return}
 const t=e.touches[0];
 if(!touchDrag.active){if(Math.hypot(t.clientX-touchDrag.x0,t.clientY-touchDrag.y0)>10)tdCleanup();return}
 e.preventDefault();
 touchDrag.cx=t.clientX;touchDrag.cy=t.clientY;
 touchDrag.ghost.style.left=(t.clientX-touchDrag.dx)+"px";
 touchDrag.ghost.style.top=(t.clientY-touchDrag.dy)+"px";
 updateTouchDrop(t.clientX,t.clientY)},{passive:false});
scEl.addEventListener("touchend",()=>{
 if(!touchDrag)return;
 const wasActive=touchDrag.active,plan=touchDrag.plan,id=touchDrag.id;
 tdCleanup();
 if(!wasActive)return;
 suppressClick=true;setTimeout(()=>suppressClick=false,350);
 if(!plan)return;
 const q=activeQuest();if(!q)return;
 const f=findBlk(q.steps,id);if(!f)return;
 const{arr,idx,parentUid}=plan;
 if(parentUid&&(parentUid===id||isDesc(id,parentUid))){toast("Нельзя вложить блок в самого себя");return}
 if(parentUid){const pf=findBlk(q.steps,parentUid);if(!pf||!TAGS[pf.node.tag].allow.includes(pluginBaseTag(f.node.tag))){toast(`Нельзя вложить <${f.node.tag}> сюда`);return}}
 else if(!STEP_TAGS.includes(f.node.tag)){toast("Этот блок — только внутрь контейнера");return}
 if(arr===f.arr&&(idx===f.idx||idx===f.idx+1))return;
 commit(()=>{f.arr.splice(f.idx,1);let ins=idx;if(f.arr===arr&&f.idx<idx)ins--;arr.splice(Math.min(ins,arr.length),0,f.node)});
 sel={type:"block",id};renderAll();toast("Перемещено")});
scEl.addEventListener("touchcancel",tdCleanup);
scEl.addEventListener("contextmenu",e=>e.preventDefault());
/* ══════════ СВАЙПЫ МЕЖДУ РАЗДЕЛАМИ ══════════ */
const stageEl=$("#stage");
const TAB_ANIM_TYPES=["slide","parallax","fade","zoom"];
let tabSwipe=null,tabFx=null;
function navTabOrder(){return $$("#mnav button[data-tab]").filter(b=>!b.hidden&&!(S.uiPreset==="focus"&&b.dataset.tab==="check")).map(b=>b.dataset.tab)}
function tabPaneEl(tab){const sel=TAB_PANES[tab];return sel?$(sel):null}
function tabAnimType(){return TAB_ANIM_TYPES.includes(S.swipeAnimType)?S.swipeAnimType:"slide"}
function tabAnimMs(){const v=(typeof S.swipeAnimMs==="number"&&isFinite(S.swipeAnimMs))?S.swipeAnimMs:280;return Math.min(800,Math.max(80,Math.round(v/10)*10))}
function resetTabPane(pane){if(!pane)return;pane.style.transform="";pane.style.opacity="";pane.style.zIndex="";pane.style.willChange="";}
function tabMotionStyle(type,role,p,dir,edgeDx){
 p=Math.max(0,Math.min(1,p));
 const W=Math.max(1,stageEl.clientWidth||window.innerWidth||360);
 if(!dir){
  const raw=edgeDx||0,ep=Math.min(1,Math.abs(raw)/W);
  if(type==="fade")return{transform:"translate3d(0,0,0) scale(1)",opacity:String(1-0.12*ep)};
  if(type==="zoom")return{transform:`translate3d(0,0,0) scale(${(1-0.025*ep).toFixed(4)})`,opacity:String(1-0.1*ep)};
  if(type==="parallax")return{transform:`translate3d(${(raw*0.28).toFixed(2)}px,0,0) scale(${(1-0.02*ep).toFixed(4)})`,opacity:String(1-0.08*ep)};
  return{transform:`translate3d(${(raw*0.24).toFixed(2)}px,0,0) scale(${(1-0.015*ep).toFixed(4)})`,opacity:String(1-0.06*ep)};
 }
 const sdx=-dir*p*W;
 if(type==="fade"){
  if(role==="current")return{transform:`translate3d(0,0,0) scale(${(1-0.012*p).toFixed(4)})`,opacity:String(1-p)};
  return{transform:`translate3d(0,0,0) scale(${(0.988+0.012*p).toFixed(4)})`,opacity:String(p)};
 }
 if(type==="zoom"){
  if(role==="current")return{transform:`translate3d(0,0,0) scale(${(1-0.085*p).toFixed(4)})`,opacity:String(1-0.9*p)};
  return{transform:`translate3d(0,0,0) scale(${(1.085-0.085*p).toFixed(4)})`,opacity:String(p)};
 }
 if(type==="parallax"){
  if(role==="current")return{transform:`translate3d(${(sdx*0.35).toFixed(2)}px,0,0) scale(${(1-0.03*p).toFixed(4)})`,opacity:String(1-0.35*p)};
  return{transform:`translate3d(${(sdx+dir*W).toFixed(2)}px,0,0) scale(${(0.97+0.03*p).toFixed(4)})`,opacity:String(0.55+0.45*p)};
 }
 if(role==="current")return{transform:`translate3d(${sdx.toFixed(2)}px,0,0) scale(${(1-0.02*p).toFixed(4)})`,opacity:String(1-0.18*p)};
 return{transform:`translate3d(${(sdx+dir*W).toFixed(2)}px,0,0) scale(${(0.98+0.02*p).toFixed(4)})`,opacity:String(0.82+0.18*p)};
}
function applyTabPaneStyle(pane,st){if(!pane)return;pane.style.transform=st.transform;pane.style.opacity=st.opacity;}
function clearTabFxRender(fx){
 if(!fx)return;
 fx.renderScheduled=false;
 if(fx.renderFrame)cancelAnimationFrame(fx.renderFrame);
 if(fx.renderTimer)clearTimeout(fx.renderTimer);
 fx.renderFrame=0;fx.renderTimer=null;
}
function cancelTabFx(){
 if(!tabFx)return;
 const fx=tabFx;tabFx=null;fx.ended=true;
 clearTimeout(fx.timer);clearTabFxRender(fx);
 for(const a of fx.anims||[]){try{a.cancel()}catch(e){}}
 if(tabSwipe&&tabSwipe.fx===fx)tabSwipe=null;
 for(const[k,sel]of Object.entries(TAB_PANES)){const pane=$(sel);if(!pane)continue;resetTabPane(pane);pane.hidden=k!==ui.mtab;}
 stageEl.classList.remove("tab-swiping");
}
function beginTabFx(oldTab,targetTab,dir,type){
 const oldPane=tabPaneEl(oldTab);if(!oldPane)return null;
 let targetPane=null;
 if(targetTab&&targetTab!==oldTab){
  targetPane=tabPaneEl(targetTab);
  if(targetPane){resetTabPane(targetPane);targetPane.hidden=false;targetPane.style.zIndex="2";targetPane.style.willChange="transform,opacity";}
 }
 oldPane.hidden=false;oldPane.style.zIndex="1";oldPane.style.willChange="transform,opacity";
 stageEl.classList.add("tab-swiping");
 const fx={oldTab,targetTab,dir,type,oldPane,targetPane,lastOld:null,lastNew:null,anims:[],timer:null,ended:false,rendered:null,renderScheduled:false,renderFrame:0,renderTimer:null};
 tabFx=fx;
 fx.lastOld=tabMotionStyle(type,"current",0,dir,0);applyTabPaneStyle(oldPane,fx.lastOld);
 if(targetPane){fx.lastNew=tabMotionStyle(type,"target",0,dir,0);applyTabPaneStyle(targetPane,fx.lastNew);}
 return fx;
}
function updateTabFx(fx,p,edgeDx){
 if(!fx)return;
 fx.lastOld=tabMotionStyle(fx.type,"current",p,fx.dir,edgeDx||0);applyTabPaneStyle(fx.oldPane,fx.lastOld);
 if(fx.targetPane){fx.lastNew=tabMotionStyle(fx.type,"target",p,fx.dir,0);applyTabPaneStyle(fx.targetPane,fx.lastNew);}
}
function scheduleTabFxRender(fx){
 if(!fx||fx.ended||fx.rendered||fx.renderScheduled)return;
 fx.renderScheduled=true;
 const run=()=>{
  if(!fx.renderScheduled)return;
  fx.renderScheduled=false;
  if(fx.renderFrame)cancelAnimationFrame(fx.renderFrame);
  if(fx.renderTimer)clearTimeout(fx.renderTimer);
  fx.renderFrame=0;fx.renderTimer=null;
  if(fx.ended||tabFx!==fx)return;
  const tab=tabEffective(fx.targetTab);
  try{renderTabContent(tab)}finally{fx.rendered=tab}
 };
 fx.renderFrame=requestAnimationFrame(()=>{
  if(!fx.renderScheduled)return;
  fx.renderFrame=requestAnimationFrame(run);
 });
 fx.renderTimer=setTimeout(run,120);
}
function endTabFx(fx,commit){
 if(!fx||fx.ended)return;
 fx.ended=true;
 clearTimeout(fx.timer);clearTabFxRender(fx);
 for(const a of fx.anims||[]){try{a.cancel()}catch(e){}}
 if(commit&&fx.targetTab){ui.mtab=tabEffective(fx.targetTab);closeSheet();persistUiState();}
 if(tabFx===fx)tabFx=null;
 for(const p of $$(".tabpane"))resetTabPane(p);
 stageEl.classList.remove("tab-swiping");
 showTabPanes(ui.mtab);
 if(commit&&fx.targetTab&&fx.rendered!==ui.mtab){try{renderTabContent(ui.mtab)}finally{fx.rendered=ui.mtab}}
}
function settleTabFx(fx,commit){
 if(!fx||fx.ended||(fx.anims&&fx.anims.length))return;
 fx.pendingCommit=!!commit;
 const dur=tabAnimMs();
 const oldTo=commit?tabMotionStyle(fx.type,"current",1,fx.dir,0):{transform:"translate3d(0,0,0) scale(1)",opacity:"1"};
 const newTo=fx.targetPane?tabMotionStyle(fx.type,"target",commit?1:0,fx.dir,0):null;
 const oldFrom=fx.lastOld||oldTo,newFrom=fx.targetPane?(fx.lastNew||newTo):null;
 const ease=commit?(fx.type==="fade"?"cubic-bezier(.4,0,.2,1)":"cubic-bezier(.2,.86,.22,1)"):"cubic-bezier(.22,.61,.36,1)";
 const done=()=>{if(tabFx===fx&&!fx.ended)endTabFx(fx,commit)};
 if(typeof fx.oldPane.animate==="function"){
  try{
   fx.anims.push(fx.oldPane.animate([{transform:oldFrom.transform,opacity:oldFrom.opacity},{transform:oldTo.transform,opacity:oldTo.opacity}],{duration:dur,easing:ease,fill:"both"}));
   if(fx.targetPane&&newFrom&&newTo)fx.anims.push(fx.targetPane.animate([{transform:newFrom.transform,opacity:newFrom.opacity},{transform:newTo.transform,opacity:newTo.opacity}],{duration:dur,easing:ease,fill:"both"}));
   Promise.all(fx.anims.map(a=>a.finished.catch(()=>{}))).then(done);
   fx.timer=setTimeout(done,dur+80);
   if(commit&&fx.targetTab)scheduleTabFxRender(fx);
   return;
  }catch(e){fx.anims=[];}
 }
 applyTabPaneStyle(fx.oldPane,oldTo);if(fx.targetPane&&newTo)applyTabPaneStyle(fx.targetPane,newTo);
 fx.timer=setTimeout(done,dur);
 if(commit&&fx.targetTab)scheduleTabFxRender(fx);
}
stageEl.addEventListener("touchstart",e=>{
 if(tabSwipe){tabSwipe=null;}
 if(tabFx)endTabFx(tabFx,!!tabFx.pendingCommit);
 if(!S.swipeTabs || e.touches.length!==1) return;
 if(view!=="editor" || ui.sheet || !$("#modalRoot").hidden) return;
 if(e.target.closest("input,select,textarea,button,pre,.cp-sv,.cp-hue")) return;
 const t=e.touches[0];
 tabSwipe={sx:t.clientX,sy:t.clientY,active:false,fx:null};
},{passive:true});
stageEl.addEventListener("touchmove",e=>{
 if(!tabSwipe) return;
 if(e.touches.length!==1){if(tabSwipe.fx)cancelTabFx();tabSwipe=null;return}
 if((touchDrag&&touchDrag.active)||(treeTD&&treeTD.active)){if(tabSwipe.fx)cancelTabFx();tabSwipe=null;return}
 const t=e.touches[0],dx=t.clientX-tabSwipe.sx,dy=t.clientY-tabSwipe.sy;
 if(!tabSwipe.active){
  if(Math.abs(dy)>12&&Math.abs(dy)>Math.abs(dx)){if(tabSwipe.fx)cancelTabFx();tabSwipe=null;return}
  if(Math.abs(dx)<10||Math.abs(dx)<=Math.abs(dy)*1.1)return;
  tabSwipe.active=true;
  const dir=dx<0?1:-1;
  const tabs=navTabOrder(),idx=tabs.indexOf(ui.mtab);
  let target=null,fxDir=0;
  if(idx>=0){const ni=idx+dir;if(ni>=0&&ni<tabs.length){target=tabs[ni];fxDir=dir;}}
  tabSwipe.target=target;tabSwipe.dir=fxDir;
  if(S.swipeAnim&&S.swipeFollow!==false)tabSwipe.fx=beginTabFx(ui.mtab,target,fxDir,tabAnimType());
 }
 if(tabSwipe.fx){
  const fx=tabSwipe.fx;
  if(!fx||fx.ended)return;
  const W=Math.max(1,stageEl.clientWidth||window.innerWidth||360);
  if(fx.dir){
   const aligned=-fx.dir*dx;
   const p=Math.max(0,Math.min(1,aligned/W));
   fx.commitPending=aligned>=Math.max(20,(typeof S.swipeTabsPx==="number"&&isFinite(S.swipeTabsPx))?S.swipeTabsPx:60)&&Math.abs(dy)<=Math.abs(dx)*0.7;
   updateTabFx(fx,p,0);
  }else{
   fx.commitPending=false;
   updateTabFx(fx,0,dx);
  }
 }
},{passive:true});
stageEl.addEventListener("touchend",e=>{
 if(!tabSwipe) return;
 const s=tabSwipe;tabSwipe=null;
 const fxNow=s.fx;
 if(!S.swipeTabs || view!=="editor" || ui.sheet || !$("#modalRoot").hidden){if(fxNow)cancelTabFx();return;}
 const t=e.changedTouches&&e.changedTouches[0]; if(!t){if(fxNow)cancelTabFx();return;}
 const dx=t.clientX-s.sx,dy=t.clientY-s.sy;
 const minPx=Math.max(20,(typeof S.swipeTabsPx==="number"&&isFinite(S.swipeTabsPx))?S.swipeTabsPx:60);
 const horizontal=Math.abs(dx)>=minPx&&Math.abs(dy)<=Math.abs(dx)*0.7;
 const tabs=navTabOrder(),idx=tabs.indexOf(ui.mtab);
 const dir=dx<0?1:-1,nextIdx=idx+dir;
 const target=(horizontal&&idx>=0&&nextIdx>=0&&nextIdx<tabs.length)?tabs[nextIdx]:null;
 const wasActive=!!s.active||!!fxNow;
 if(wasActive||horizontal){suppressClick=true;setTimeout(()=>suppressClick=false,350);}
 if(fxNow){
  if(target&&fxNow.targetTab===target){fxNow.commitPending=true;settleTabFx(fxNow,true);}
  else{settleTabFx(fxNow,false);}
  return;
 }
 if(!target)return;
 if(!S.swipeAnim){goTab(target);return;}
 const fx=beginTabFx(ui.mtab,target,dir<0||dir>0?dir:0,tabAnimType());
 if(!fx){goTab(target);return;}
 fx.commitPending=true;
 settleTabFx(fx,true);
},{passive:true});
stageEl.addEventListener("touchcancel",()=>{if(tabSwipe){const fx=tabSwipe.fx;tabSwipe=null;if(fx)settleTabFx(fx,false);}},{passive:true});
window.addEventListener("beforeunload",()=>{syncUiState();try{localStorage.setItem(LS,JSON.stringify(S))}catch(e){}
const p=proj();if(p&&p.dir)syncProjectFolder(p).catch(()=>{});});
/* Android back button (Tauri WebView) */
function handleAndroidBack(){
  if(!$("#modalRoot").hidden){if(modalStack.length)cancelModalLayer();else requestModalClose();return true}
  if(ui.cpick){ui.cpick=false;renderAll();return true}
  if(ui.sheet){closeSheet();renderAll();return true}
  if(sel){sel=null;closeSheet();syncCanvasSel();renderSelbar();return true}
  if(view==="editor"){if(S.confirmGoHome===false){view="home";sel=null;closeSheet();closeModal();save();renderAll()}else openGoHomeConfirm();return true}
  return false;
}
function openGoHomeConfirm(){
  openModal(`<h3>Выйти в главное меню?</h3><p style="color:var(--dim);font-size:13px;line-height:1.55">Откроется список проектов. Несохранённые в файл изменения проекта останутся в локальном хранилище.</p><div class="dfoot"><button class="btn ghost" data-act="modal-close">Отмена</button><button class="btn primary" data-act="go-home-confirmed">Выйти</button></div>`);
}
window.__QF_ANDROID_BACK__=function(){
  if(handleAndroidBack()) return true;
  try{ if(window.__TAURI__?.core?.invoke){ window.__TAURI__.core.invoke('exit_app'); return true; } }catch(_){ }
  return false;
};
/* СТАРТ */
(async function(){
 const loaded=load();const fresh=!loaded;S=loaded||seed();const hadSettingsSeen=typeof S.settingsSeen==="boolean";normalizeSettings();if(!fresh&&!hadSettingsSeen)S.settingsSeen=true;trashPurge();normalizeAllProjectPlugins();loadPluginRegistry();if(PLUGIN_DIR)reloadPluginsFromNative(false).catch(()=>{});
 await restoreCustomFonts();
 await applyFont(S.font||'JetBrainsMono NF',false);
 const fill=(id,arr)=>{$("#"+id).innerHTML=arr.map(v=>`<option value="${escA(v)}">`).join("")};
 fill("dl-mob",MOBS);fill("dl-item",ITEMS);fill("dl-recipe",RECIPES);fill("dl-color",COLORS);fill("dl-ui",UIIDS);fill("dl-music",MUSIC);
 $("#dl-npc").innerHTML=NPC.map(([k,ru])=>`<option value="${k}">${ru}</option>`).join("");
 restoreUiState();
 renderAll();
 if(fresh)toast("Демо-проекты загружены. Всё сохраняется локально.");
  if(!NPC.length&&!MOBS.length&&!ITEMS.length&&!RECIPES.length)toast("Словари не загружены: пикеры будут пустыми");
 if(!S.settingsSeen){openSettings();}
})();

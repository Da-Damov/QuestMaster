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
   <div class="pbodyP"><h3>${esc(p.name)}${p.builtin?' <span class="plgtag">Встроенный</span>':""}</h3>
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
 if(typeof syncNavIndicator==="function") syncNavIndicator(tab,true);
}
function renderTabContent(tab){
 if(tab==="tree"){$("#treeQ").value=ui.tq;$('[data-inp="tsort"]').value=ui.tsort;renderTree()}
 else if(tab==="canvas")renderCanvas();
 else if(tab==="blocks"){const el=$("#palBody"),st=el.scrollTop;el.innerHTML=renderPalette();el.scrollTop=st}
 else if(tab==="xml"){const el=$("#xmlBody"),st=el.scrollTop;el.innerHTML=xmlTabHTML();el.scrollTop=st}
 else if(tab==="check"){const el=$("#checkBody"),st=el.scrollTop;el.innerHTML=problemsHTML();el.scrollTop=st}
}
/* Бейдж числа проблем в нижней навигации. */
function renderProbBadges(){const pb=$("#probBadge");if(!pb)return;const P=validate();pb.textContent=P.length;pb.classList.toggle("zero",!P.length)}
/* Пересборка шторки инспектора с сохранением фокуса/прокрутки. */
function renderSheet(){if(!ui.sheet)return;
 const t=sel?(sel.type==="quest"?"Квест":(()=>{const f=findBlk(activeQuest()?.steps||[],sel.id);return f?TAGS[f.node.tag].ru:"Свойства"})()):"Свойства";
 const sb=$("#sheetBody");if(!sb)return;
 const st=sb.scrollTop,snap=captureTextFocus();
 $("#sheetTitle").textContent=t;sb.innerHTML=inspectorHTML();sb.scrollTop=st;
 if(ui.cpick)refreshPicker();
 restoreTextFocus(snap)}
/* Отложенные вторичные обновления: бейдж + открытая вкладка XML/Проблемы.
   sheetSoft=true — отложенно перерисовать шторку (с сохранением фокуса). */
let _qfIdleSheet=false;
function renderIdleUpdates(){if(view!=="editor")return;
 renderProbBadges();
 if(ui.mtab==="xml")renderTabContent("xml");
 else if(ui.mtab==="check")renderTabContent("check");
 if(_qfIdleSheet){_qfIdleSheet=false;renderSheet()}}
/* Точечные регионы после commit(fn, opts) (mobile: sheet вместо right). */
function renderCommitRegions(o){
 if(o.block){if(!refreshBlock(o.block))renderCanvas()}
 else if(o.canvas)renderCanvas();
 else if(o.head)refreshCanvasHead();
 if(o.tree)renderTree();
 else if(o.treeRow&&!refreshTreeQuestRow(o.treeRow))renderTree();
 if(o.dlQuest)refreshDlQuest();
 if(o.sheet==="idle"){_qfIdleSheet=true}
 else if(o.sheet)renderSheet();
 if(o.badges)renderProbBadges();
}
function renderAll(){_valCache=null;_aqHas=false;qfApplyUiRootAttrs();qfCancelIdle();
 if(tabFx) cancelTabFx();
 if(view!=="home"&&!proj()) view="home";
 $("#home").hidden=view!=="home";
 $("#app").hidden=view!=="editor";
 $("#sheet").hidden=!(view==="editor"&&ui.sheet);
 if(view==="home"){renderHome();return}
 $("#projLabel").textContent=proj()?.name||"—";
 qfSyncUndoBtns();
 const showXml=!!S.showXmlTab;
 const xmlNavBtn=$('#mnav [data-tab="xml"]'); if(xmlNavBtn) xmlNavBtn.hidden=!showXml;
 ui.mtab=tabEffective(ui.mtab);
 renderProbBadges();
 showTabPanes(ui.mtab);
 refreshDlQuest();
 renderTabContent(ui.mtab);
 if(ui.sheet)renderSheet();
}
function closeSheet(){ui.sheet=false}
function goTab(t){ui.mtab=t;closeSheet();persistUiState();renderAll()}

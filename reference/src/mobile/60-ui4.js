/* СОБЫТИЯ */
document.addEventListener("click",e=>{
 if(suppressClick) return;
 const el=e.target.closest("[data-act]");if(!el)return;const act=el.dataset.act,d=el.dataset;
 if(el.closest(".tnode")&&["node-rename","node-del","node-move","new-quest"].includes(act))e.stopPropagation();
 switch(act){
  case"settings":{ if(view==="editor") openEditorSettingsChoice(); else openSettings(); break; }
  case"settings-program":closeModal();openSettings();break;
  case"settings-project":{ const p=proj(); closeModal(); if(p) openProjectSettings(p.id); else toast("Нет открытого проекта"); break; }
case"settings-theme":{S.theme=S.theme==="dark"?"light":"dark";S.themeAuto=false;save();renderAll();openSettings();break}
case"settings-reset-view":{confirmResetView(()=>{S.uiDensity="standard";qfSyncUiFontFromPct(100);S.uiPreset="standard";S.uiPanelLeft=264;S.uiPanelRight=352;S.uiCanvasScale=100;S.uiTileBd=1;S.uiTilePad=10;S.uiTileGap=10;S.uiCanvasW=740;S.showXmlTab=false;S.showSaveInd=true;S.showZoomControls=true;S.swipeTabs=true;S.swipeTabsPx=60;S.swipeAnim=true;S.swipeAnimType="slide";S.swipeAnimMs=280;S.swipeFollow=true;S.navIndAnim=true;S.navIndMs=240;S.navIndEase="smooth";ui.mtab="canvas";ui.zoom=1;ui.folded=[];persistUiState();renderAll();openSettings();toast("Настройки вида сброшены")});break}
  case"uied-open":closeModal();openUiEditorMobile();break;
  case"uied-reset":{confirmResetView(()=>{S.uiDensity="standard";qfSyncUiFontFromPct(100);S.uiPreset="standard";S.uiPanelLeft=264;S.uiPanelRight=352;S.uiCanvasScale=100;S.uiTileBd=1;S.uiTilePad=10;S.uiTileGap=10;S.uiCanvasW=740;S.showXmlTab=false;S.showSaveInd=true;S.showZoomControls=true;S.swipeTabs=true;S.swipeTabsPx=60;S.swipeAnim=true;S.swipeAnimType="slide";S.swipeAnimMs=280;S.swipeFollow=true;S.navIndAnim=true;S.navIndMs=240;S.navIndEase="smooth";ui.zoom=1;ui.folded=[];if(!S.showXmlTab&&ui.mtab==="xml")ui.mtab="canvas";if(typeof persistUiState==="function")persistUiState();else save();qfApplyUiRootAttrs();renderAll();openUiEditorMobile();toast("Настройки вида сброшены")});break}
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
  case"tree-more":{ui.tqLimit=(ui.tqLimit||200)+200;renderTree();break}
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
   if(!refreshBlock(d.id))renderCanvas();break}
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
   commit(()=>{f.arr.splice(f.idx,1);if(d.target==="root")proj().tree.push(n);else{const t=findTree(d.target);if(t&&t.node.type==="folder")t.node.children.push(n);else proj().tree.push(n)}});closeModal();toast("Перемещено");break}
  case"opt-mode":{const q=activeQuest();const f=findBlk(q.steps,sel.id);if(!f)break;const n=f.node;const toAuto=d.mode==="auto";
   commit(()=>{if(toAuto){delete n.attrs.to;delete n.attrs.text;n.attrs.auto=n.attrs.auto||"";n.attrs.check=n.attrs.check||"0.5"}else{delete n.attrs.auto;delete n.attrs.check;delete n.attrs.start;n.attrs.to="#close";n.attrs.text=n.attrs.text||"Ок"}},{block:n.id,sheet:true});break}
  case"rew-mode":{const q=activeQuest();const f=findBlk(q.steps,sel.id);if(!f)break;
   commit(()=>{f.node.attrs.mode=d.mode;if(d.mode==="exp"&&!f.node.attrs.exp)f.node.attrs.exp="100"},{block:f.node.id,sheet:true});break}
  case"ins-color":{const wrap=el.closest(".insp");const ta=wrap?.querySelector(".tafront");if(!ta)break;
   const hex=ui.pick.slice(1).toUpperCase();const s=ta.selectionStart,e2=ta.selectionEnd;const raw=ta.dataset.raw??ta.value;
   const nv=ui.syms?raw.slice(0,s)+`[${hex}]`+(raw.slice(s,e2)||"текст")+`[-]`+raw.slice(e2):wrapVisibleColor(raw,s,e2,hex);
   if(ta.dataset.qkey==="title"){const q=activeQuest();if(!q)break;const old=q.title;commit(()=>{q.title=nv;renameQuestRefs(old,nv)},{canvas:true,sheet:true,treeRow:q.id,dlQuest:true});break}
   const f=findBlk(activeQuest().steps,d.id);commit(()=>{f.node.text=nv},{block:f.node.id,sheet:true});break}
  case"ins-nl":{const wrap=el.closest(".insp");const ta=wrap.querySelector(".tafront");if(!ta)break;const s=ta.selectionStart,e2=ta.selectionEnd;
   const raw=ta.dataset.raw??ta.value;const nv=ui.syms?raw.slice(0,s)+"\n"+raw.slice(e2):replaceVisible(raw,s,e2,"\n");
   const f=findBlk(activeQuest().steps,d.id);commit(()=>{f.node.text=nv},{block:f.node.id,sheet:true});break}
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
   const c=clone(p);c.id=uid();c.name=p.name+" (копия)";c.modified=Date.now();delete c.dir;delete c.diskFiles;delete c.builtin;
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
   case"uied-nav-ind-anim":S.navIndAnim=!!_t.checked;break;
   case"uied-nav-ind-ms":{const v=Math.round(num(S.navIndMs||240,80,800)/10)*10;S.navIndMs=v;syncPair(ua,v);break}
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
 if(_t&&_t.dataset&&_t.dataset.act==="settings-draghold"){const v=Math.max(150,Math.min(2000,parseInt(_t.value,10)||320));S.dragHoldMs=v;const out=$("#setDragHoldVal");if(out)out.textContent=v;persistSNow(); return;}
 if(_t&&_t.dataset&&_t.dataset.act==="settings-toast-ms"){const v=Math.max(800,Math.min(10000,parseInt(_t.value,10)||2100));S.toastMs=v;const out=$("#setToastMsVal");if(out)out.textContent=v;persistSNow(); return;}
if(_t&&_t.dataset&&_t.dataset.act==="settings-trash-days"){const v=Math.max(1,Math.min(3650,parseInt(_t.value,10)||30));S.trashDays=v;persistSNow(); return;}
if(_t&&_t.dataset&&_t.dataset.act==="settings-theme-auto"){S.themeAuto=!!_t.checked;if(S.themeAuto&&typeof qfApplyThemeAuto==="function")qfApplyThemeAuto();persistSNow();renderAll();openSettings(); return;}
if(_t&&_t.dataset&&_t.dataset.act==="settings-open-create"){S.openQuestOnCreate=!!_t.checked;persistSNow(); return;}
if(_t&&_t.dataset&&_t.dataset.act==="settings-auto-open-quest"){S.autoOpenQuest=!!_t.checked;persistSNow(); return;}
if(_t&&_t.dataset&&_t.dataset.act==="settings-show-move"){S.showMoveButtons=!!_t.checked;persistSNow(); renderAll(); return;}
if(_t&&_t.dataset&&_t.dataset.act==="settings-show-side-tree"){S.showSideTreeButtons=!!_t.checked;persistSNow(); renderAll(); openSettings(); return;}
if(_t&&_t.dataset&&_t.dataset.act==="settings-show-bottom-tree"){S.showBottomTreeButtons=!!_t.checked;persistSNow(); renderAll(); openSettings(); return;}
if(_t&&_t.dataset&&_t.dataset.act==="settings-side-rename"){S.sideTreeRename=!!_t.checked;persistSNow(); renderAll(); return;}
if(_t&&_t.dataset&&_t.dataset.act==="settings-side-add"){S.sideTreeAdd=!!_t.checked;persistSNow(); renderAll(); return;}
if(_t&&_t.dataset&&_t.dataset.act==="settings-side-delete"){S.sideTreeDelete=!!_t.checked;persistSNow(); renderAll(); return;}
if(_t&&_t.dataset&&_t.dataset.act==="settings-confirm-delete"){S.confirmDelete=!!_t.checked;persistSNow(); return;}
if(_t&&_t.dataset&&_t.dataset.act==="settings-confirm-duplicate"){S.confirmDuplicate=!!_t.checked;persistSNow(); return;}
 if(_t&&_t.dataset&&_t.dataset.act==="settings-confirm-gohome"){S.confirmGoHome=!!_t.checked;persistSNow(); return;}
if(_t&&_t.dataset&&_t.dataset.act==="settings-confirm-rename-project"){S.confirmRenameProject=!!_t.checked;persistSNow(); return;}
if(_t&&_t.dataset&&_t.dataset.act==="settings-confirm-rename-folder"){S.confirmRenameFolder=!!_t.checked;persistSNow(); return;}
if(_t&&_t.dataset&&_t.dataset.act==="settings-confirm-rename-quest"){S.confirmRenameQuest=!!_t.checked;persistSNow(); return;}
if(_t&&_t.dataset&&_t.dataset.act==="settings-confirm-reset-view"){S.confirmResetView=!!_t.checked;persistSNow(); return;}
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
if(_t&&_t.dataset&&_t.dataset.act==="uied-nav-ind-ease"){S.navIndEase=["smooth","ease","linear","spring"].includes(_t.value)?_t.value:"smooth";normalizeUiEditorSettings();if(typeof persistUiState==="function")persistUiState();else save();return;}
if(_t&&_t.dataset&&_t.dataset.act==="settings-ui-preset"){const v=_t.value;if(qfSetUiPreset(v)){if(v==="focus"&&ui.mtab==="check")ui.mtab="canvas";persistUiState();renderAll();openSettings()}return;}
if(_t&&_t.dataset&&_t.dataset.act==="settings-density"){S.uiDensity=_t.value==="compact"?"compact":"standard";qfMarkUiCustom();persistUiState();renderAll();openSettings();return;}
if(_t&&_t.dataset&&_t.dataset.act==="settings-font-scale"){const v=_t.value;S.uiFontScale=["small","normal","large"].includes(v)?v:"normal";qfMarkUiCustom();persistUiState();renderAll();openSettings();return;}
if(_t&&_t.dataset&&_t.dataset.act==="settings-project-delete-mode"){const v=_t.value; S.projectDeleteMode=v==="delete"?"delete":"trash"; persistSNow(); return;}
if(_t&&_t.dataset&&_t.dataset.act==="settings-snippet-match"){const v=_t.value; S.snippetMatchMode=["off","manual","auto"].includes(v)?v:"manual"; if(S.snippetMatchMode==="auto" && !["ask","skip"].includes(S.snippetAutoAmbiguous)) S.snippetAutoAmbiguous="ask"; persistSNow(); toast("Настройка распознавания сниппетов сохранена"); openSettings(); return;}
if(_t&&_t.dataset&&_t.dataset.act==="settings-snippet-auto-ambiguous"){const v=_t.value; S.snippetAutoAmbiguous=["ask","skip"].includes(v)?v:"ask"; persistSNow(); toast("Настройка распознавания сниппетов сохранена"); return;}
if(_t&&_t.dataset&&_t.dataset.act==="export-include-plugins"){ui.exportIncludePlugins=!!_t.checked; return;}
 const t=e.target;
 if(t.dataset.cphex){let v=t.value.trim();if(v&&!v.startsWith("#"))v="#"+v;
  if(/^#[0-9a-fA-F]{6}$/.test(v)){setPick(v.toUpperCase())}else{t.value=ui.pick;toast("Нужен HEX вида #FFAA00")}return}
 if(t.dataset.inp==="hsort"){ui.hsort=t.value;renderHome();return}
 if(t.dataset.inp==="tsort"){ui.tsort=t.value;renderTree();return}
 if(t.dataset.act==="combo-pick-q"){const q=activeQuest();if(!q)return;const k=t.dataset.qkeyTarget;const v=t.value;if(!k)return;commit(()=>{if(k.startsWith("gate.")){q.gate=q.gate||{quest:"",step:""};q.gate[k.split(".")[1]]=v;if(!q.gate.quest&&!q.gate.step)q.gate=null}else q[k]=v},{head:true,sheet:true});t.value="";return}
 if(t.dataset.act==="combo-pick"){const q=activeQuest();if(!q)return;const uid=t.dataset.targetUid,key=t.dataset.targetKey,v=t.value;if(!uid||!key)return;const f=findBlk(q.steps,uid);if(!f)return;commit(()=>{f.node.attrs[key]=v;if(f.node.tag==="image"&&key==="atlas")f.node.attrs.sprite=(SPRITES[v]||[""])[0]},{block:uid,sheet:true});t.value="";return}
 if(t.dataset.qkey){const q=activeQuest();if(!q)return;const k=t.dataset.qkey;const v=t.type==="checkbox"?t.checked:(k==="title"&&t.dataset.raw!==undefined?t.dataset.raw:t.value);
  if(k==="title"){const old=q.title;if(old===v)return;commit(()=>{q.title=v;renameQuestRefs(old,v)},{canvas:true,treeRow:q.id,dlQuest:true});return}
  if(k==="file"){let f=v.trim();if(f&&!f.endsWith(".xml"))f+=".xml";
   if(!f||/[\\/:*?"<>|]/.test(f)){toast("Недопустимое имя файла");renderAll();return}
   if(allQuests(proj().tree).some(x=>x.q!==q&&x.q.file===f)){toast("Файл с таким именем уже есть");renderAll();return}
   commit(()=>{q.file=f},{head:true,treeRow:q.id});return}
  const isGateQuest=k==="gate.quest";
   commit(()=>{if(k.startsWith("gate.")){q.gate=q.gate||{quest:"",step:""};q.gate[k.split(".")[1]]=v;if(!q.gate.quest&&!q.gate.step)q.gate=null}else q[k]=v},{head:true,sheet:isGateQuest});return}
 if(t.dataset.fkey){const q=activeQuest();if(!q)return;const f=findBlk(q.steps,t.dataset.fuid);if(!f)return;const n=f.node,k=t.dataset.fkey,v=t.value;
  if(k==="__text"){commit(()=>{n.text=t.dataset.raw??v},{block:n.id});return}
  if(n.tag==="step"&&k==="id"){const old=n.attrs.id;
   if(!v.trim()||(SYS_STEPS.includes(v)&&!SYS_STEPS.includes(old))){toast("Недопустимый id");renderAll();return}
   if(q.steps.some(s=>s!==n&&s.attrs.id===v)){toast("Такой id уже есть в квесте");renderAll();return}
   commit(()=>{n.attrs.id=v;walkBlk(q.steps,x=>{if(x.tag==="option"){if(x.attrs.to===old)x.attrs.to=v;if(x.attrs.auto===old)x.attrs.auto=v}})},{canvas:true,sheet:true});toast("id обновлён, ссылки переписаны");return}
  const needSheet=(n.tag==="image"&&k==="atlas");
   commit(()=>{n.attrs[k]=v;if(n.tag==="image"&&k==="atlas")n.attrs.sprite=(SPRITES[v]||[""])[0]},{block:n.id,sheet:needSheet});return}
});
document.addEventListener("input",e=>{const t=e.target;
 if(t.dataset.tafront){let raw=t.dataset.raw??t.value;
  if(ui.syms){raw=t.value;t.dataset.raw=raw}
  else{const shown=stripMarkers(raw);if(shown!==t.value){raw=applyVisibleEdit(raw,shown,t.value);t.dataset.raw=raw;const shown2=stripMarkers(raw);if(shown2!==t.value){const pos=Math.min(t.selectionStart,shown2.length);t.value=shown2;t.setSelectionRange(pos,pos)}}else{t.dataset.raw=raw}}
  qfScheduleTaPaint(t.dataset.tafront,raw,t.scrollTop,!!t.closest(".tawrap-title"));return}
 if(t.dataset.inp==="hq"){ui.hq=t.value;if(!t.value){qfHomeSearchDeb.cancel();renderHome()}else qfHomeSearchDeb()}
 if(t.dataset.inp==="tq"){ui.tq=t.value;if(!t.value){qfTreeSearchDeb.cancel();renderTree()}else qfTreeSearchDeb()}
 if(t.dataset.inp==="pq"){ui.pq=t.value;filterPalette(t.closest(".insp"))}
});
document.addEventListener("focusout",e=>{const t=e.target;if(t&&t.dataset&&t.dataset.tafront)qfFlushTaPaint(t.dataset.tafront)},true);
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
let _tdInsideEl=null;
function clearTdInside(){if(_tdInsideEl){_tdInsideEl.classList.remove("drop-inside");_tdInsideEl=null}}
function setTdInside(el){if(_tdInsideEl===el)return;clearTdInside();if(el){el.classList.add("drop-inside");_tdInsideEl=el}}
function tdCleanup(){clearTimeout(tdTimer);tdTimer=null;AS.on=false;if(_tdMoveRaf){cancelAnimationFrame(_tdMoveRaf);_tdMoveRaf=0}_tdMoveXY=null;
 if(touchDrag){touchDrag.ghost?.remove();touchDrag.src?.classList.remove("dragging")}
 touchDrag=null;dropLine.hidden=true;clearTdInside();document.querySelectorAll(".drop-inside").forEach(x=>x.classList.remove("drop-inside"))}
function canNestPayload(ctx,parentNode,q){
 if(!parentNode) return false;
 const allow=TAGS[parentNode.tag]?.allow||[]; if(!allow.length) return false;
 const tags=[];
 if(ctx.type==="pal"){const e=PALETTE[ctx.i]; if(!e) return false; tags.push(e.tag);}
 else{const ids=ctx.type==="multi"?ctx.uids:(ctx.uid?[ctx.uid]:[ctx.id]); for(const id of ids){if(!id) continue; const f=findBlk(q.steps,id); if(!f) return false; tags.push(f.node.tag);}}
 return tags.length>0 && tags.every(t=>!STEP_TAGS.includes(pluginBaseTag(t)) && tagAllowedIn(allow,t));
}
function qfTouchDragBuildCache(q){
 const steps=q?q.steps:[]; const els=[],rects=[];
 for(let i=0;i<steps.length;i++){const el=document.querySelector(`#canvas [data-uid="${steps[i].id}"]`);if(el){els.push(el);rects.push(null)}}
 return {q,steps,els,rects,dirty:true,cvRect:null};
}
function qfTouchDragEnsureRects(cache){
 if(!cache||!cache.dirty) return;
 for(let i=0;i<cache.els.length;i++) cache.rects[i]=cache.els[i].getBoundingClientRect();
 cache.cvRect=$("#canvas").getBoundingClientRect();
 cache.dirty=false;
}
function invalidateTouchDragCache(){if(touchDrag&&touchDrag._cache)touchDrag._cache.dirty=true}
scEl.addEventListener("scroll",()=>{if(touchDrag)invalidateTouchDragCache()},{passive:true});
window.addEventListener("resize",()=>{if(touchDrag)invalidateTouchDragCache()});
let _tdMoveRaf=0,_tdMoveXY=null;
function flushTouchDragMove(){
 if(_tdMoveRaf){cancelAnimationFrame(_tdMoveRaf);_tdMoveRaf=0}
 if(!_tdMoveXY||!touchDrag||!touchDrag.active) return;
 const p=_tdMoveXY; _tdMoveXY=null; updateTouchDrop(p.x,p.y);
}
function scheduleTouchDragMove(x,y){
 _tdMoveXY={x,y};
 if(!_tdMoveRaf) _tdMoveRaf=requestAnimationFrame(()=>{_tdMoveRaf=0;flushTouchDragMove()});
}
function updateTouchDrop(x,y){
 const q=activeQuest();if(!q||!touchDrag)return;
 clearTdInside();
 const f=findBlk(q.steps,touchDrag.id);if(!f)return;
 if(STEP_TAGS.includes(f.node.tag)){
  const cache=touchDrag._cache&&touchDrag._cache.q===q?touchDrag._cache:(touchDrag._cache=qfTouchDragBuildCache(q));
  qfTouchDragEnsureRects(cache);
  const els=cache.els, rects=cache.rects;
  let idx=els.length;
  for(let i=0;i<els.length;i++){const r=rects[i];if(r&&y<r.top+r.height/2){idx=i;break}}
  touchDrag.plan={arr:q.steps,idx,parentUid:null};
  const cvR=cache.cvRect||$("#canvas").getBoundingClientRect();
  if(idx<els.length){const r=rects[idx];if(r)showLineAt(r.top-4,cvR.left,cvR.width);else dropLine.hidden=true}
  else if(els.length){const r=rects[els.length-1];if(r)showLineAt(r.bottom+6,cvR.left,cvR.width);else dropLine.hidden=true}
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
   setTdInside(emp);dropLine.hidden=true;return}
  /* не внутрь: трактуем как до/после самого контейнера */
  clearTdInside();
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
 clearTdInside();
 if(idx<tf.arr.length){const nxt=document.querySelector(`#canvas [data-uid="${tf.arr[idx].id}"]`);if(nxt){const nr=nxt.getBoundingClientRect();showLineAt(nr.top-3,nr.left,nr.width)}}
 else{const lastEl=document.querySelector(`#canvas [data-uid="${tf.arr[tf.arr.length-1].id}"]`);if(lastEl){const lr=lastEl.getBoundingClientRect();showLineAt(lr.bottom+4,lr.left,lr.width)}}}
const AS={on:false};
function asTick(){if(!AS.on||!touchDrag)return;
 const r=scEl.getBoundingClientRect();let dy=0;
 if(touchDrag.cy<r.top+56)dy=-Math.min(14,(r.top+56-touchDrag.cy)*.3);
 else if(touchDrag.cy>r.bottom-56)dy=Math.min(14,(touchDrag.cy-(r.bottom-56))*.3);
 if(dy){scEl.scrollTop+=dy;invalidateTouchDragCache();_tdMoveXY={x:touchDrag.cx,y:touchDrag.cy};flushTouchDragMove()}
 requestAnimationFrame(asTick)}
function startTouchDrag(){if(!touchDrag)return;
 const q=activeQuest();const f=q&&findBlk(q.steps,touchDrag.id);if(!f){tdCleanup();return}
 touchDrag.active=true;
 touchDrag._cache=(q&&STEP_TAGS.includes(f.node.tag))?qfTouchDragBuildCache(q):null;
 const r=touchDrag.src.getBoundingClientRect();
 const g=touchDrag.src.cloneNode(true);g.classList.add("touch-ghost");g.classList.remove("sel");
 g.style.width=r.width+"px";g.style.left=r.left+"px";g.style.top=r.top+"px";
 touchDrag.dx=touchDrag.x0-r.left;touchDrag.dy=touchDrag.y0-r.top;
 document.body.appendChild(g);touchDrag.ghost=g;
 touchDrag.src.classList.add("dragging");
 if(navigator.vibrate)try{navigator.vibrate(15)}catch(e){}
 AS.on=true;requestAnimationFrame(asTick);
 updateTouchDrop(touchDrag.x0,touchDrag.y0)}
scEl.addEventListener("touchstart",e=>{
 if(e.touches.length!==1){tdCleanup();return}
 if(e.target.closest("[data-act],button,input,select,textarea"))return;
 const blk=e.target.closest(".blk");if(!blk)return;
 const t=e.touches[0];
 touchDrag={id:blk.dataset.uid,src:blk,x0:t.clientX,y0:t.clientY,cx:t.clientX,cy:t.clientY,active:false,ghost:null,plan:null,lastKey:null,lastAfter:false,_cache:null};
 tdTimer=setTimeout(startTouchDrag,S.dragHoldMs||320);
},{passive:true});
scEl.addEventListener("touchmove",e=>{
 if(!touchDrag)return;
 if(e.touches.length!==1){tdCleanup();return}
 const t=e.touches[0];
 if(!touchDrag.active){if(Math.hypot(t.clientX-touchDrag.x0,t.clientY-touchDrag.y0)>10)tdCleanup();return}
 e.preventDefault();
 touchDrag.cx=t.clientX;touchDrag.cy=t.clientY;
 if(touchDrag.ghost){touchDrag.ghost.style.left=(t.clientX-touchDrag.dx)+"px";touchDrag.ghost.style.top=(t.clientY-touchDrag.dy)+"px";}
 scheduleTouchDragMove(t.clientX,t.clientY)},{passive:false});
scEl.addEventListener("touchend",()=>{
 if(!touchDrag)return;
 const wasActive=touchDrag.active,id=touchDrag.id;
 if(wasActive){
  if(_tdMoveRaf){cancelAnimationFrame(_tdMoveRaf);_tdMoveRaf=0}
  if(_tdMoveXY){const p=_tdMoveXY;_tdMoveXY=null;updateTouchDrop(p.x,p.y)}
  else if(touchDrag.cx!=null) updateTouchDrop(touchDrag.cx,touchDrag.cy);
 }
 const plan=touchDrag.plan;
 tdCleanup();
 if(!wasActive)return;
 suppressClick=true;setTimeout(()=>suppressClick=false,350);
 if(!plan)return;
 const q=activeQuest();if(!q)return;
 const f=findBlk(q.steps,id);if(!f)return;
 const{arr,idx,parentUid}=plan;
 if(parentUid&&(parentUid===id||isDesc(id,parentUid))){toast("Нельзя вложить блок в самого себя");return}
 if(parentUid){const pf=findBlk(q.steps,parentUid);if(!pf||!tagAllowedIn(TAGS[pf.node.tag].allow,f.node.tag)){toast(`Нельзя вложить <${f.node.tag}> сюда`);return}}
 else if(!STEP_TAGS.includes(f.node.tag)){toast("Этот блок — только внутрь контейнера");return}
 if(arr===f.arr&&(idx===f.idx||idx===f.idx+1))return;
 commit(()=>{f.arr.splice(f.idx,1);let ins=idx;if(f.arr===arr&&f.idx<idx)ins--;arr.splice(Math.min(ins,arr.length),0,f.node);sel={type:"block",id}});
 toast("Перемещено")});
scEl.addEventListener("touchcancel",tdCleanup);
scEl.addEventListener("contextmenu",e=>e.preventDefault());

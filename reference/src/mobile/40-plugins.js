/* ══════════ ПЛАГИНЫ ══════════ */
const PLUGIN_STORE_KEY="questforge_plugins_v1";
/*QF-BUNDLED-PLUGINS-BEGIN*/
const BUNDLED_PLUGINS=[];
/*QF-BUNDLED-PLUGINS-END*/
/*QF-BUNDLED-PROJECTS-BEGIN*/
const BUNDLED_PROJECTS=[];
/*QF-BUNDLED-PROJECTS-END*/
const PLUGINS=[];
const PLUGIN_BLOCK_INDEX=new Map();
const PLUGIN_DIAG=[];
let PLUGIN_DIR="";
const QF_TARGET_CAPS={swipeNav:true,holdDrag:true,blockMoveButton:true};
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
function resetUiEditorViewSettings(){
  S.uiPanelLeft=264; S.uiPanelRight=352; S.uiCanvasScale=100;
  S.uiTileBd=1; S.uiTilePad=10; S.uiTileGap=10; S.uiCanvasW=740;
  S.uiDensity="standard"; S.uiPreset="standard"; qfSyncUiFontFromPct(100);
  S.showXmlTab=false; S.showSaveInd=true; S.showZoomControls=true;
  S.showSideTreeButtons=true; S.sideTreeRename=true; S.sideTreeAdd=true; S.sideTreeDelete=true;
  S.showMoveButtons=false; S.showBottomTreeButtons=true; S.showBlockMoveButton=false;
  S.swipeTabs=true; S.swipeTabsPx=60; S.swipeAnim=true; S.swipeAnimType="slide"; S.swipeAnimMs=280; S.swipeFollow=true;
  S.navIndAnim=true; S.navIndMs=240; S.navIndEase="smooth";
  ui.mtab="canvas"; ui.zoom=1; ui.folded=[];
}
function resetAllSettings(){
  S.font="JetBrainsMono NF";
  S.theme="dark";
  S.themeAuto=true;
  S.dragHoldMs=320;
  S.toastMs=2100;
  S.openQuestOnCreate=true;
  S.autoOpenQuest=true;
  S.manualData=false;
  S.autoInfo=true;
  S.showMoveButtons=false;
  S.showSideTreeButtons=true;
  S.showBottomTreeButtons=true;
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
  S.navIndAnim=true;
  S.navIndMs=240;
  S.navIndEase="smooth";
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
  S.clearUndoOnExit=false;
  S.uiState=defaultUiState();
  ui.mtab="canvas"; if(typeof closeSheet==="function") closeSheet();
  ui.zoom=1; ui.folded=[]; ui.showAllTags=false; ui.projectFolderMode="quests"; ui.projectFolderQid=null;
  normalizeSettings();
  if(typeof qfUndoSettingChanged==="function")qfUndoSettingChanged();
  if(typeof qfApplyThemeAuto==="function")qfApplyThemeAuto();
  applyFont(); persistUiState(); save(); renderAll();
}
function normalizeSettings(){
  if(typeof S.font!=="string") S.font="JetBrainsMono NF";
  if(typeof S.settingsSeen!=="boolean") S.settingsSeen=false;
  if(typeof S.themeAuto!=="boolean") S.themeAuto=true;
  if(typeof S.dragHoldMs!=="number"||S.dragHoldMs<150||S.dragHoldMs>2000) S.dragHoldMs=320;
  if(typeof S.toastMs!=="number"||S.toastMs<800||S.toastMs>10000) S.toastMs=2100;
  if(typeof S.openQuestOnCreate!=="boolean") S.openQuestOnCreate=true;
  if(typeof S.autoOpenQuest!=="boolean") S.autoOpenQuest=true;
  if(typeof S.manualData!=="boolean") S.manualData=false;
  if(typeof S.autoInfo!=="boolean") S.autoInfo=true;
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
  if(typeof S.clearUndoOnExit!=="boolean") S.clearUndoOnExit=false;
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
  ${chk("uied-nav-ind-anim",S.navIndAnim!==false,"Анимация выделения раздела")}
  ${row("Длительность анимации выделения (мс)","uied-nav-ind-ms",80,800,S.navIndMs||240,10)}
  <div class="frow" style="margin-top:10px"><label>Кривая анимации выделения</label>
    <select data-act="uied-nav-ind-ease" style="margin-top:6px;min-width:220px">
      <option value="smooth" ${S.navIndEase==="smooth"?"selected":""}>Плавно</option>
      <option value="ease" ${S.navIndEase==="ease"?"selected":""}>Стандартно</option>
      <option value="linear" ${S.navIndEase==="linear"?"selected":""}>Линейно</option>
      <option value="spring" ${S.navIndEase==="spring"?"selected":""}>Пружинка</option>
    </select>
  </div>
  ${sec("Элементы")}
  ${chk("uied-show-xml",!!S.showXmlTab,"Показывать раздел XML")}
  ${chk("uied-show-saveind",S.showSaveInd!==false,"Показывать индикатор сохранения")}
  ${chk("uied-show-zoomctl",S.showZoomControls!==false,"Показывать кнопки масштаба")}
  ${chk("uied-show-side",S.showSideTreeButtons!==false,"Боковые кнопки у объектов")}
  <div id="uiedSideOpts" class="frow" style="margin:8px 0 0 28px;display:${S.showSideTreeButtons===false?"none":"block"}">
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
function syncCanvasSel(){$$("#canvas .blk").forEach(b=>b.classList.toggle("sel",!!(sel&&sel.type==="block"&&sel.id===b.dataset.uid)));const hat=document.querySelector("#canvas .hat");if(hat)hat.classList.toggle("selected",!!(sel&&sel.type==="quest"))}
function pruneSel(){if(sel&&sel.type==="block"&&!findBlk(activeQuest()?.steps||[],sel.id)){sel=null;closeSheet()}}
function walkSkip(arr,skipId,fn){for(const n of arr){if(n.id===skipId)continue;fn(n);if(n.children)walkSkip(n.children,skipId,fn)}}

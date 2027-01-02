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
const QF_TARGET_CAPS={swipeNav:false,holdDrag:false,blockMoveButton:false};
function defaultUiState(){return {rtab:"pal",zoom:1,folded:[]};}
function normalizeUiState(){
  if(!S.uiState||typeof S.uiState!=="object"||Array.isArray(S.uiState)) S.uiState={};
  const u=S.uiState;
  if(!["pal","ins","xml","prob"].includes(u.rtab)) u.rtab="pal";
  if(typeof u.zoom!=="number"||!isFinite(u.zoom)) u.zoom=1;
  u.zoom=Math.min(1.4,Math.max(0.7,Math.round(u.zoom*100)/100));
  if(!Array.isArray(u.folded)) u.folded=[];
  u.folded=u.folded.filter(x=>typeof x==="string");
}
function restoreUiState(){
  const u=S.uiState||{};
  ui.rtab=["pal","ins","xml","prob"].includes(u.rtab)?u.rtab:"pal";
  if(!S.showXmlTab&&ui.rtab==="xml") ui.rtab="pal";
  ui.zoom=(typeof u.zoom==="number"&&isFinite(u.zoom))?Math.min(1.4,Math.max(0.7,u.zoom)):1;
  ui.folded=Array.isArray(u.folded)?u.folded.filter(x=>typeof x==="string"):[];
}
function syncUiState(){
  if(!S.uiState||typeof S.uiState!=="object"||Array.isArray(S.uiState)) S.uiState={};
  S.uiState.rtab=ui.rtab;
  S.uiState.zoom=ui.zoom;
  S.uiState.folded=Array.isArray(ui.folded)?ui.folded.slice():[];
}
function resetUiEditorViewSettings(){
  S.uiPanelLeft=264; S.uiPanelRight=352; S.uiCanvasScale=100;
  S.uiTileBd=1; S.uiTilePad=10; S.uiTileGap=10; S.uiCanvasW=740;
  S.uiDensity="standard"; S.uiPreset="standard"; S.uiFontPct=100; S.uiFontScale=100;
  S.showXmlTab=false; S.showSaveInd=true; S.showZoomControls=true;
  S.showSideTreeButtons=true; S.sideTreeRename=true; S.sideTreeAdd=true; S.sideTreeDelete=true;
  S.showMoveButtons=false; S.showBottomTreeButtons=false; S.showBlockMoveButton=false;
  S.swipeTabs=true; S.swipeTabsPx=60; S.swipeAnim=true; S.swipeAnimType="slide"; S.swipeAnimMs=280; S.swipeFollow=true;
  S.navIndAnim=true; S.navIndMs=240; S.navIndEase="smooth";
  ui.rtab="pal"; ui.zoom=1; ui.folded=[]; ui.uiedParamsOpen=true;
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
  ui.rtab="pal";
  ui.zoom=1; ui.folded=[]; ui.showAllTags=false; ui.projectFolderMode="quests"; ui.projectFolderQid=null; ui.uiedParamsOpen=true;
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
  if(typeof S.showBottomTreeButtons!=="boolean") S.showBottomTreeButtons=false;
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
  openModal(`<h3 style="justify-content:center">Настройки</h3>
  <div class="dfoot" style="justify-content:center"><button class="btn primary" data-act="settings-program">Программы</button><button class="btn" data-act="settings-project">Проекта</button></div>`);
}
function topSelected(){const q=activeQuest();if(!q)return[];const out=[];
(function walk(arr,inside){for(const n of arr){const hit=selIds.has(n.id);if(hit&&!inside)out.push(n.id);if(n.children)walk(n.children,inside||hit)}})(q.steps,false);
return out}

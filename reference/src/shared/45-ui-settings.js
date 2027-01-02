/* ══════════ НАСТРОЙКИ ИНТЕРФЕЙСА ══════════ */
const QF_PROGRAM_SETTING_KEYS=["font","theme","themeAuto","dragHoldMs","toastMs","openQuestOnCreate","autoOpenQuest","manualData","autoInfo","showMoveButtons","showSideTreeButtons","showBottomTreeButtons","sideTreeRename","sideTreeAdd","sideTreeDelete","showBlockMoveButton","showXmlTab","confirmDelete","confirmDuplicate","confirmGoHome","confirmRenameProject","confirmRenameFolder","confirmRenameQuest","confirmResetView","projectDeleteMode","trashDays","snippetMatchMode","snippetAutoAmbiguous","showSaveInd","showZoomControls","uiDensity","uiFontScale","uiPreset","uiPanelLeft","uiPanelRight","uiCanvasScale","uiFontPct","uiTileBd","uiTilePad","uiTileGap","uiCanvasW","swipeTabs","swipeTabsPx","swipeAnim","swipeAnimType","swipeAnimMs","swipeFollow","navIndAnim","navIndMs","navIndEase","clearUndoOnExit"];
const QF_BOOL_SETTING_KEYS=["themeAuto","openQuestOnCreate","autoOpenQuest","manualData","autoInfo","showMoveButtons","showSideTreeButtons","showBottomTreeButtons","sideTreeRename","sideTreeAdd","sideTreeDelete","showBlockMoveButton","showXmlTab","confirmDelete","confirmDuplicate","confirmGoHome","confirmRenameProject","confirmRenameFolder","confirmRenameQuest","confirmResetView","showSaveInd","showZoomControls","swipeTabs","swipeAnim","swipeFollow","navIndAnim","clearUndoOnExit"];
const QF_THEME_MQ=(typeof window!=="undefined"&&typeof window.matchMedia==="function")?window.matchMedia("(prefers-color-scheme: light)"):null;
let _qfThemeAutoBound=false;
function qfDeviceTheme(){return QF_THEME_MQ&&QF_THEME_MQ.matches?"light":"dark"}
function qfApplyThemeAuto(){
  if(typeof S==="undefined"||!S||S.themeAuto===false)return false;
  const t=qfDeviceTheme();
  if(S.theme===t)return false;
  S.theme=t;
  return true;
}
function qfInitThemeAuto(){
  const changed=qfApplyThemeAuto();
  if(_qfThemeAutoBound||!QF_THEME_MQ)return changed;
  _qfThemeAutoBound=true;
  const onDeviceTheme=()=>{
    if(typeof S==="undefined"||!S||S.themeAuto===false)return;
    const t=qfDeviceTheme();
    if(S.theme===t)return;
    S.theme=t;
    if(typeof save==="function")save();else if(typeof persistSNow==="function")persistSNow();
    if(typeof renderAll==="function")renderAll();
    const mr=typeof document!=="undefined"?document.getElementById("modalRoot"):null;
    if(mr&&!mr.hidden&&mr.querySelector('[data-act="settings-theme"]')){try{openSettings()}catch(e){}}
  };
  if(QF_THEME_MQ.addEventListener)QF_THEME_MQ.addEventListener("change",onDeviceTheme);
  else if(QF_THEME_MQ.addListener)QF_THEME_MQ.addListener(onDeviceTheme);
  return changed;
}
function qfClampNum(v,def,min,max){v=typeof v==="number"?v:parseFloat(v);if(!isFinite(v))v=def;return Math.min(max,Math.max(min,Math.round(v)))}
function qfFontScaleBucket(v){
  if(typeof v==="number"&&isFinite(v)) return v<=92?"small":(v>=112?"large":"normal");
  return ["small","normal","large"].includes(v)?v:"normal";
}
function qfFontScalePct(v){
  if(typeof v==="number"&&isFinite(v)) return Math.max(80,Math.min(140,Math.round(v)));
  if(v==="small") return 90;
  if(v==="large") return 115;
  return 100;
}
function qfUiFontPct(){
  const v=(typeof S.uiFontPct==="number"&&isFinite(S.uiFontPct))?S.uiFontPct:qfFontScalePct(S.uiFontScale);
  return Math.max(80,Math.min(140,Math.round(v)));
}
function qfSyncUiFontFromPct(pct){
  S.uiFontPct=Math.max(80,Math.min(140,Math.round(pct)));
  S.uiFontScale=S.uiFontPct;
}
function qfApplyUiRootAttrs(){
  const r=document.documentElement;
  r.dataset.theme=S.theme==="light"?"light":"dark";
  r.dataset.uiDensity=S.uiDensity==="compact"?"compact":"standard";
  r.dataset.uiFontScale=qfFontScaleBucket(S.uiFontScale);
  r.dataset.uiPreset=["standard","compact","focus","custom"].includes(S.uiPreset)?S.uiPreset:"standard";
  r.dataset.uiSaveInd=S.showSaveInd===false?"0":"1";
  r.dataset.uiZoomCtl=S.showZoomControls===false?"0":"1";
  r.dataset.uiXml=S.showXmlTab?"1":"0";
  r.style.setProperty("--ui-panel-left",qfClampNum(S.uiPanelLeft,264,200,420)+"px");
  r.style.setProperty("--ui-panel-right",qfClampNum(S.uiPanelRight,352,260,520)+"px");
  r.style.setProperty("--canvas-scale",(qfClampNum(S.uiCanvasScale,100,70,140)/100).toString());
  r.style.setProperty("--ui-fs",(qfUiFontPct()/100).toString());
  r.style.setProperty("--ui-tile-bd",qfClampNum(S.uiTileBd,1,1,4)+"px");
  r.style.setProperty("--ui-tile-pad",qfClampNum(S.uiTilePad,10,6,20)+"px");
  r.style.setProperty("--ui-tile-gap",qfClampNum(S.uiTileGap,10,4,20)+"px");
  r.style.setProperty("--ui-canvas-w",qfClampNum(S.uiCanvasW,740,600,1000)+"px");
}
function qfSetUiPreset(name){
  if(name==="standard"){S.uiDensity="standard";qfSyncUiFontFromPct(100)}
  else if(name==="compact"){S.uiDensity="compact";qfSyncUiFontFromPct(90)}
  else if(name==="focus"){S.uiDensity="compact";qfSyncUiFontFromPct(100)}
  else return false;
  S.uiPreset=name;
  return true;
}
function qfMarkUiCustom(){
  if(S.uiPreset==="custom")return;
  S.uiPreset="custom";
  if(typeof document==="undefined") return;
  const sels=[...document.querySelectorAll('[data-act="uied-preset"],#uiedPreset')];
  for(const sel of sels){
    if(![...sel.options].some(o=>o.value==="custom")){
      const o=document.createElement("option");o.value="custom";o.textContent="Пользовательский";o.disabled=true;sel.appendChild(o);
    }
    sel.value="custom";
  }
}
function qfProjectTreeText(rootName, paths){
  const root={children:new Map()};
  for(const raw of (paths||[])){
    const p=String(raw||"").replace(/^\/+/, "");
    if(!p) continue;
    const isDir=/\/$/.test(p);
    const parts=p.split("/").filter(Boolean);
    let node=root;
    for(let i=0;i<parts.length;i++){
      const part=parts[i];
      const last=i===parts.length-1;
      const dir=!last || isDir;
      if(!node.children.has(part)) node.children.set(part,{name:part,children:new Map(),dir});
      node=node.children.get(part);
      if(dir) node.dir=true;
    }
  }
  const lines=[String(rootName||"Проект").replace(/\/+$/,"")+"/"]; 
  const walk=(map,prefix)=>{
    const items=[...map.values()].sort((a,b)=>{const ad=a.dir?0:1,bd=b.dir?0:1; if(ad!==bd) return ad-bd; return a.name.localeCompare(b.name,"ru",{sensitivity:"base"});});
    items.forEach((it,i)=>{
      const last=i===items.length-1;
      const branch=last?"└── ":"├── ";
      const next=prefix+(last?"    ":"│   ");
      lines.push(prefix+branch+it.name+(it.dir?"/":""));
      if(it.dir&&it.children.size) walk(it.children,next);
    });
  };
  walk(root.children,"");
  return lines.join("\n");
}
function qfSettingsSnapshot(){
  const out={};
  for(const k of QF_PROGRAM_SETTING_KEYS){if(S[k]!==undefined)out[k]=S[k]}
  return out;
}
function qfExportSettingsJSON(){
  const data={format:"questforge-settings",version:1,settings:qfSettingsSnapshot()};
  const text=JSON.stringify(data,null,2);
  const name="questforge-settings.json";
  const blob=new Blob([text],{type:"application/json"});
  const qf=window.QF;
  if(qf&&typeof qf.saveSettingsFile==="function"){
    try{
      const res=qf.saveSettingsFile(name,text);
      if(res&&typeof res.then==="function")res.then(v=>{if(v===false)download(name,blob)}).catch(()=>download(name,blob));
      return;
    }catch(e){}
  }
  download(name,blob);
}
function qfSettingsPatchFromImport(src){
  const patch={};
  const has=k=>Object.prototype.hasOwnProperty.call(src,k);
  if(has("font")&&typeof src.font==="string"&&allFonts().some(f=>f.id===src.font))patch.font=src.font;
  if(has("theme")&&(src.theme==="dark"||src.theme==="light"))patch.theme=src.theme;
  for(const k of QF_BOOL_SETTING_KEYS){if(has(k)&&typeof src[k]==="boolean")patch[k]=src[k]}
  if(has("dragHoldMs")&&typeof src.dragHoldMs==="number"&&isFinite(src.dragHoldMs)){
    const v=Math.round(src.dragHoldMs);if(v>=150&&v<=2000)patch.dragHoldMs=v;
  }
  if(has("toastMs")&&typeof src.toastMs==="number"&&isFinite(src.toastMs)){
    const v=Math.round(src.toastMs);if(v>=800&&v<=10000)patch.toastMs=v;
  }
  if(has("trashDays")&&typeof src.trashDays==="number"&&isFinite(src.trashDays)){
    const v=Math.round(src.trashDays);if(v>=1&&v<=3650)patch.trashDays=v;
  }
  if(has("projectDeleteMode")&&(src.projectDeleteMode==="trash"||src.projectDeleteMode==="delete"))patch.projectDeleteMode=src.projectDeleteMode;
  if(has("snippetMatchMode")&&["off","manual","auto"].includes(src.snippetMatchMode))patch.snippetMatchMode=src.snippetMatchMode;
  if(has("snippetAutoAmbiguous")&&["ask","skip"].includes(src.snippetAutoAmbiguous))patch.snippetAutoAmbiguous=src.snippetAutoAmbiguous;
  if(has("uiDensity")&&(src.uiDensity==="standard"||src.uiDensity==="compact"))patch.uiDensity=src.uiDensity;
  if(has("uiFontScale")){
    const v=src.uiFontScale;
    if(typeof v==="number"&&isFinite(v)&&v>=80&&v<=140) patch.uiFontScale=Math.round(v);
    else if(["small","normal","large"].includes(v)) patch.uiFontScale=v;
  }
  if(has("uiFontPct")&&typeof src.uiFontPct==="number"&&isFinite(src.uiFontPct)) patch.uiFontPct=Math.max(80,Math.min(140,Math.round(src.uiFontPct)));
  if(has("uiPreset")&&["standard","compact","focus","custom"].includes(src.uiPreset))patch.uiPreset=src.uiPreset;
  if(has("uiPanelLeft")&&typeof src.uiPanelLeft==="number"&&isFinite(src.uiPanelLeft)) patch.uiPanelLeft=Math.max(200,Math.min(420,Math.round(src.uiPanelLeft)));
  if(has("uiPanelRight")&&typeof src.uiPanelRight==="number"&&isFinite(src.uiPanelRight)) patch.uiPanelRight=Math.max(260,Math.min(520,Math.round(src.uiPanelRight)));
  if(has("uiCanvasScale")&&typeof src.uiCanvasScale==="number"&&isFinite(src.uiCanvasScale)) patch.uiCanvasScale=Math.max(70,Math.min(140,Math.round(src.uiCanvasScale)));
  if(has("uiTileBd")&&typeof src.uiTileBd==="number"&&isFinite(src.uiTileBd)) patch.uiTileBd=Math.max(1,Math.min(4,Math.round(src.uiTileBd)));
  if(has("uiTilePad")&&typeof src.uiTilePad==="number"&&isFinite(src.uiTilePad)) patch.uiTilePad=Math.max(6,Math.min(20,Math.round(src.uiTilePad)));
  if(has("uiTileGap")&&typeof src.uiTileGap==="number"&&isFinite(src.uiTileGap)) patch.uiTileGap=Math.max(4,Math.min(20,Math.round(src.uiTileGap)));
  if(has("uiCanvasW")&&typeof src.uiCanvasW==="number"&&isFinite(src.uiCanvasW)) patch.uiCanvasW=Math.max(600,Math.min(1000,Math.round(src.uiCanvasW/10)*10));
  if(has("swipeTabsPx")&&typeof src.swipeTabsPx==="number"&&isFinite(src.swipeTabsPx)) patch.swipeTabsPx=Math.max(20,Math.min(200,Math.round(src.swipeTabsPx)));
  if(has("swipeAnimType")&&["slide","parallax","fade","zoom"].includes(src.swipeAnimType)) patch.swipeAnimType=src.swipeAnimType;
  if(has("swipeAnimMs")&&typeof src.swipeAnimMs==="number"&&isFinite(src.swipeAnimMs)) patch.swipeAnimMs=Math.max(80,Math.min(800,Math.round(src.swipeAnimMs/10)*10));
  if(has("navIndMs")&&typeof src.navIndMs==="number"&&isFinite(src.navIndMs)) patch.navIndMs=Math.max(80,Math.min(800,Math.round(src.navIndMs/10)*10));
  if(has("navIndEase")&&["smooth","ease","linear","spring"].includes(src.navIndEase)) patch.navIndEase=src.navIndEase;
  return patch;
}
function qfImportSettingsFromText(text){
  let data;
  try{data=JSON.parse(String(text||"").replace(/^\uFEFF/,""))}catch(e){toast("Не удалось прочитать JSON настроек");return false}
  if(!data||typeof data!=="object"||Array.isArray(data)||data.format!=="questforge-settings"){toast("Это не файл настроек Quest Master");return false}
  if(data.version!==1){toast("Неподдерживаемая версия файла настроек");return false}
  if(!data.settings||typeof data.settings!=="object"||Array.isArray(data.settings)){toast("В файле нет секции settings");return false}
  const patch=qfSettingsPatchFromImport(data.settings);
  if(!Object.keys(patch).length){toast("В файле нет известных настроек");return false}
  const hasPreset=Object.prototype.hasOwnProperty.call(patch,"uiPreset");
  const hasLook=Object.prototype.hasOwnProperty.call(patch,"uiDensity")||Object.prototype.hasOwnProperty.call(patch,"uiFontScale");
  const fontChanged=Object.prototype.hasOwnProperty.call(patch,"font")&&patch.font!==S.font;
  const hasPct=Object.prototype.hasOwnProperty.call(patch,"uiFontPct");
  const hasScale=Object.prototype.hasOwnProperty.call(patch,"uiFontScale");
  Object.assign(S,patch);
  if(Object.prototype.hasOwnProperty.call(patch,"clearUndoOnExit")&&typeof qfUndoSettingChanged==="function") qfUndoSettingChanged();
  if(hasPct&&typeof S.uiFontPct==="number"&&isFinite(S.uiFontPct)) S.uiFontPct=Math.max(80,Math.min(140,Math.round(S.uiFontPct)));
  else if(hasScale&&typeof patch.uiFontScale==="string") S.uiFontPct=qfFontScalePct(patch.uiFontScale);
  else if(hasScale&&typeof patch.uiFontScale==="number"&&isFinite(patch.uiFontScale)) S.uiFontPct=Math.max(80,Math.min(140,Math.round(patch.uiFontScale)));
  else if(typeof S.uiFontPct==="number"&&isFinite(S.uiFontPct)) S.uiFontPct=Math.max(80,Math.min(140,Math.round(S.uiFontPct)));
  else S.uiFontPct=qfFontScalePct(S.uiFontScale);
  S.uiFontScale=S.uiFontPct;
  if(!hasPreset&&hasLook){
    const pct=qfUiFontPct();
    if(S.uiDensity==="standard"&&pct===100)S.uiPreset="standard";
    else if(S.uiDensity==="compact"&&pct===90)S.uiPreset="compact";
    else if(S.uiDensity==="compact"&&pct===100)S.uiPreset="focus";
    else S.uiPreset="custom";
  }
  if(S.uiPreset==="focus"&&typeof ui!=="undefined"&&"mtab" in ui&&ui.mtab==="check")ui.mtab="canvas";
  if(S.showXmlTab===false&&typeof ui!=="undefined"){
    if("rtab" in ui&&ui.rtab==="xml")ui.rtab="pal";
    if("mtab" in ui&&ui.mtab==="xml")ui.mtab="canvas";
  }
  normalizeSettings();
  if(typeof qfApplyThemeAuto==="function")qfApplyThemeAuto();
  if(typeof syncUiState==="function")syncUiState();
  if(typeof persistSNow==="function") persistSNow(); else try{localStorage.setItem(LS,JSON.stringify(S))}catch(e){}
  const done=()=>{renderAll();try{openSettings()}catch(e){}toast("Настройки импортированы")};
  if(fontChanged)Promise.resolve(applyFont(S.font,false)).then(done).catch(done);
  else done();
  return true;
}
function qfOpenImportSettingsInput(){
  const inp=document.createElement("input");
  inp.type="file";inp.accept=".json,application/json";
  inp.onchange=()=>{
    const f=inp.files&&inp.files[0];if(!f)return;
    const reader=new FileReader();
    reader.onerror=()=>toast("Не удалось прочитать файл настроек");
    reader.onload=()=>qfImportSettingsFromText(String(reader.result||""));
    reader.readAsText(f);
  };
  inp.click();
}

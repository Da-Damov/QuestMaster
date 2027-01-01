/* UI EDITOR */
let _uiedSnap=null;
function uiEditorVisible(){return view==="uied"}
function placeAppForView(){
  const app=$("#app"), host=$("#uiEdPreviewHost"), page=$("#uiEdPage");
  if(!app||!host||!page) return;
  if(view==="uied"){ if(app.parentElement!==host) host.appendChild(app); }
  else { if(app.parentElement!==document.body || app.nextElementSibling!==page){ document.body.insertBefore(app,page); } }
}
function enterUiEditorPreviewState(){
  if(ui._uiedPreview) return;
  _uiedSnap={projects:JSON.parse(JSON.stringify(S.projects||[])),pid:S.pid,qid:S.qid,undoStack:undoStack.slice(),redoStack:redoStack.slice(),sel:sel?JSON.parse(JSON.stringify(sel)):null,selIds:[...selIds],view:view==="uied"?"editor":view};
  ui._uiedPreview=true;
  const demo=typeof seed==="function"?seed():null;
  if(demo&&demo.projects){ S.projects=demo.projects; S.pid=demo.pid; S.qid=demo.qid; const p=proj(); if(p) p.name="Тестовый проект (визуальный редактор)"; }
  clearSel(); undoStack=[]; redoStack=[];
}
function exitUiEditorPreviewState(){
  if(!ui._uiedPreview) return;
  ui._uiedPreview=false;
  if(_uiedSnap){
    S.projects=_uiedSnap.projects; S.pid=_uiedSnap.pid; S.qid=_uiedSnap.qid;
    undoStack=_uiedSnap.undoStack||[]; redoStack=_uiedSnap.redoStack||[];
    sel=_uiedSnap.sel||null; selIds=new Set(_uiedSnap.selIds||[]);
  }
  const prev=_uiedSnap&&_uiedSnap.view? _uiedSnap.view : "editor";
  _uiedSnap=null;
  return prev;
}
function syncUiEditorControls(){
  const set=(id,val)=>{const el=$("#"+id); if(el) el.value=String(val);};
  set("uiedLeftR",S.uiPanelLeft); set("uiedLeftN",S.uiPanelLeft);
  set("uiedRightR",S.uiPanelRight); set("uiedRightN",S.uiPanelRight);
  set("uiedZoomR",S.uiCanvasScale); set("uiedZoomN",S.uiCanvasScale);
  set("uiedFontR",qfUiFontPct()); set("uiedFontN",qfUiFontPct());
  set("uiedBdR",S.uiTileBd); set("uiedBdN",S.uiTileBd);
  set("uiedPadR",S.uiTilePad); set("uiedPadN",S.uiTilePad);
  set("uiedGapR",S.uiTileGap); set("uiedGapN",S.uiTileGap);
  set("uiedCanvasWR",S.uiCanvasW); set("uiedCanvasWN",S.uiCanvasW);
  set("uiedSwipePxR",S.swipeTabsPx); set("uiedSwipePxN",S.swipeTabsPx);
  set("uiedSwipeAnimMsR",S.swipeAnimMs); set("uiedSwipeAnimMsN",S.swipeAnimMs);
  const sat=$("#uiedSwipeAnimType"); if(sat) sat.value=["slide","parallax","fade","zoom"].includes(S.swipeAnimType)?S.swipeAnimType:"slide";
  set("uiedNavIndMsR",S.navIndMs); set("uiedNavIndMsN",S.navIndMs);
  const nie=$("#uiedNavIndEase"); if(nie) nie.value=["smooth","ease","linear","spring"].includes(S.navIndEase)?S.navIndEase:"smooth";
  const preset=$("#uiedPreset"); if(preset){
    const v=["standard","compact","focus","custom"].includes(S.uiPreset)?S.uiPreset:"standard";
    if(v==="custom"&&![...preset.options].some(o=>o.value==="custom")){const o=document.createElement("option");o.value="custom";o.textContent="Пользовательский";o.disabled=true;preset.appendChild(o)}
    preset.value=v;
  }
  const dens=$("#uiedDensity"); if(dens) dens.value=S.uiDensity==="compact"?"compact":"standard";
  const chk=(id,on)=>{const el=$("#"+id); if(el) el.checked=!!on;};
  chk("uiedChkXml",!!S.showXmlTab); chk("uiedChkSaveInd",S.showSaveInd!==false); chk("uiedChkZoomCtl",S.showZoomControls!==false);
  chk("uiedChkSideBtns",S.showSideTreeButtons!==false); chk("uiedChkBottomBtns",!!S.showBottomTreeButtons); chk("uiedChkBlockMove",!!S.showBlockMoveButton);
  chk("uiedChkSwipe",S.swipeTabs!==false); chk("uiedChkSwipeAnim",S.swipeAnim!==false); chk("uiedChkSwipeFollow",S.swipeFollow!==false);
  chk("uiedChkNavIndAnim",S.navIndAnim!==false);
  chk("uiedChkSideRename",S.sideTreeRename!==false); chk("uiedChkSideAdd",S.sideTreeAdd!==false); chk("uiedChkSideMove",!!S.showMoveButtons); chk("uiedChkSideDelete",S.sideTreeDelete!==false);
  const sub=$("#uiedSideOpts"); if(sub) sub.style.display=S.showSideTreeButtons===false?"none":"flex";
  const top=$("#uiEdTop"); if(top) top.hidden = ui.uiedParamsOpen===false;
  const btn=$("#toggleParamsBtn"); if(btn){ btn.hidden=!uiEditorVisible(); btn.setAttribute("aria-expanded", ui.uiedParamsOpen===false?"false":"true"); btn.textContent=ui.uiedParamsOpen===false?"Показать параметры":"Свернуть параметры"; }
}
function applyUiEditorState(persist){
  normalizeUiEditorSettings();
  if(S.showXmlTab===false&&ui.rtab==="xml") ui.rtab="pal";
  qfApplyUiRootAttrs();
  if(persist){ if(typeof persistUiState==="function") persistUiState(); else save(); }
  else { if(typeof syncUiState==="function") syncUiState(); }
  renderAll();
  syncUiEditorControls();
}
function openUiEditor(){
  enterUiEditorPreviewState();
  view="uied";
  ui.uiedParamsOpen = ui.uiedParamsOpen!==false;
  placeAppForView();
  applyUiEditorState(false);
  closeModal();
}
function closeUiEditor(){
  if(view!=="uied") return;
  const prev=exitUiEditorPreviewState();
  view=prev||"editor";
  placeAppForView();
  renderAll();
}
function uiedBindPair(rangeId,numId,cb){
  const r=$("#"+rangeId), n=$("#"+numId); if(!r||!n) return;
  const h=()=>{ const v=r.value; n.value=v; cb(v); };
  const hn=()=>{ const v=n.value; r.value=v; cb(v); };
  r.addEventListener("input",h); n.addEventListener("input",hn);
}
let _uiSplit=null;
document.addEventListener("pointerdown",e=>{
  const sp=e.target.closest("#splitL,#splitR");
  if(!sp) return;
  if(view!=="uied") return;
  if(e.button!==0) return;
  e.preventDefault();
  _uiSplit={side:sp.id==="splitL"?"left":"right",startX:e.clientX,left:S.uiPanelLeft,right:S.uiPanelRight};
  document.body.classList.add("uied-dragging");
  sp.classList.add("on");
  sp.setPointerCapture?.(e.pointerId);
});
document.addEventListener("pointermove",e=>{
  if(!_uiSplit) return;
  const dx=e.clientX-_uiSplit.startX;
  if(_uiSplit.side==="left") S.uiPanelLeft=Math.min(420,Math.max(200,_uiSplit.left+dx));
  else S.uiPanelRight=Math.min(520,Math.max(260,_uiSplit.right-dx));
  normalizeUiEditorSettings();
  qfApplyUiRootAttrs();
  syncUiEditorControls();
});
document.addEventListener("pointerup",e=>{
  if(!_uiSplit) return;
  const sp=$("#"+(_uiSplit.side==="left"?"splitL":"splitR")); if(sp) sp.classList.remove("on");
  document.body.classList.remove("uied-dragging");
  _uiSplit=null;
  if(typeof persistUiState==="function")persistUiState(); else save();
  qfApplyUiRootAttrs();
  renderAll();
});

function confirmResetView(fn){
  if(S.confirmResetView===false){fn();return;}
  openLayerConfirm("Сбросить вид?","Настройки вида будут сброшены к значениям по умолчанию.","Сбросить",fn,null,"danger");
}

/* ══════════ СВАЙПЫ МЕЖДУ РАЗДЕЛАМИ ══════════ */
const stageEl=$("#stage");
const TAB_ANIM_TYPES=["slide","parallax","fade","zoom"];
const NAV_IND_EASES={smooth:"cubic-bezier(.22,.61,.36,1)",ease:"cubic-bezier(.4,0,.2,1)",linear:"linear",spring:"cubic-bezier(.2,.9,.25,1.15)"};
let tabSwipe=null,tabFx=null;
let mnavIndState={tab:"",x:0,w:0};
function navIndMs(){const v=(typeof S.navIndMs==="number"&&isFinite(S.navIndMs))?S.navIndMs:240;return Math.min(800,Math.max(80,Math.round(v/10)*10))}
function navIndEase(){return NAV_IND_EASES[S.navIndEase]||NAV_IND_EASES.smooth}
function navIndMetrics(tab){
 const nav=$("#mnav");
 const btn=nav&&tab?[...nav.querySelectorAll("button[data-tab]")].find(b=>b.dataset.tab===tab&&!b.hidden):null;
 if(!nav||!btn)return null;
 const nr=nav.getBoundingClientRect(),br=btn.getBoundingClientRect();
 if(!nr.width||!br.width)return null;
 const inset=br.width*0.24;
 return {x:br.left-nr.left+inset,w:Math.max(0,br.width-inset*2)};
}
function syncNavIndicator(tab,animate){
 const ind=$("#mnavInd"); if(!ind) return;
 const m=navIndMetrics(tab);
 if(!m){ind.style.transition="none";ind.style.opacity="0";ind.style.width="0px";mnavIndState={tab:"",x:0,w:0};return;}
 if(mnavIndState.tab===tab){
  const moved=m.w!==mnavIndState.w||Math.abs(m.x-mnavIndState.x)>=0.5||ind.style.opacity==="0";
  if(!moved) return;
  ind.style.transition="none";ind.style.opacity="1";ind.style.width=m.w+"px";ind.style.transform=`translate3d(${m.x}px,0,0)`;
  mnavIndState={tab,x:m.x,w:m.w};
  return;
 }
 const changed=!!mnavIndState.tab&&mnavIndState.w>0;
 const shouldAnimate=!!animate&&changed&&S.navIndAnim!==false;
 const dur=navIndMs(),ease=navIndEase();
 ind.style.transition=shouldAnimate?`transform ${dur}ms ${ease},width ${dur}ms ${ease}`:"none";
 ind.style.opacity="1";
 ind.style.width=m.w+"px";
 ind.style.transform=`translate3d(${m.x}px,0,0)`;
 mnavIndState={tab,x:m.x,w:m.w};
}
window.addEventListener("resize",()=>{if(typeof syncNavIndicator==="function") syncNavIndicator(ui.mtab,false)});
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
function _qfUnloadFlush(){if(typeof qfFlushSave==="function")qfFlushSave(true);else{syncUiState();try{localStorage.setItem(LS,JSON.stringify(S))}catch(e){}}const p=proj();if(p&&p.dir&&typeof syncProjectFolder==="function"){try{const r=syncProjectFolder(p);if(r&&typeof r.catch==="function")r.catch(()=>{})}catch(e){}}}
window.addEventListener("beforeunload",_qfUnloadFlush);
window.addEventListener("pagehide",_qfUnloadFlush);
document.addEventListener("visibilitychange",()=>{if(document.visibilityState==="hidden")_qfUnloadFlush()});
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

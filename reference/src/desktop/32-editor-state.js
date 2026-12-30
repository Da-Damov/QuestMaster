/* ══════════ STATE (desktop) ══════════ */
const ALL_CATS=[...new Set(Object.values(TAGS).map(d=>d.cat))];
let S,view="home",undoStack=[],redoStack=[],sel=null,selIds=new Set(),dragCtx=null,confirmFn=null,promptFn=null,toastN=0,saveT=null,folderSaveChain=Promise.resolve(),folderSaveGen=0,hovEl=null,lastDeleted=null,renameQ=null,suppressClick=false,marquee=null,cpDrag=null;
const ui={rtab:"pal",pcat:"all",pq:"",tq:"",tsort:"manual",hq:"",hsort:"recent",zoom:1,folded:[],colB:[],expB:[],regTag:"kill",regTab:"tags",exportDst:"pc",pick:"#FFAA00",hsv:hexToHsv("#FFAA00"),cpick:false,syms:false};
function setSel(id){sel=id?{type:"block",id}:null;selIds=new Set(id?[id]:[])}
function clearSel(){sel=null;selIds.clear()}
function syncCanvasSel(){$$("#canvas .blk").forEach(b=>b.classList.toggle("sel",selIds.has(b.dataset.uid)));const hat=document.querySelector("#canvas .hat");if(hat)hat.classList.toggle("selected",!!(sel&&sel.type==="quest"))}
function pruneSel(){const q=activeQuest();selIds=new Set([...selIds].filter(id=>q&&findBlk(q.steps,id)));if(sel&&sel.type==="block"&&!selIds.has(sel.id))sel=selIds.size?{type:"block",id:[...selIds].pop()}:null}

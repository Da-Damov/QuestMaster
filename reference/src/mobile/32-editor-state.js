/* ══════════ STATE (mobile) ══════════ */
let S,view="home",undoStack=[],redoStack=[],sel=null,confirmFn=null,promptFn=null,toastN=0,saveT=null,folderSaveChain=Promise.resolve(),folderSaveGen=0,lastDeleted=null,renameQ=null,cpDrag=null;
let touchDrag=null,tdTimer=null,suppressClick=false;
const ui={mtab:"canvas",pcat:"all",pq:"",tq:"",tsort:"manual",hq:"",hsort:"recent",zoom:1,folded:[],colB:[],expB:[],sheet:false,regTag:"kill",regTab:"tags",exportDst:"pc",pick:"#FFAA00",hsv:hexToHsv("#FFAA00"),cpick:false,syms:false};

"use strict";
/* ══════════ РЕЕСТР ТЕГОВ (XML). Новый тег = запись <tag> здесь, до сборки. ══════════ */
/*QF-REGISTRY-BEGIN*/
const REGISTRY_YAML=``;
/*QF-REGISTRY-END*/
const TAGS={};
function qfYamlParse(src){
  const lines=String(src||"").replace(/\r\n?/g,"\n").split("\n");
  let i=0;
  function indentOf(s){let n=0;while(n<s.length&&s[n]===" ")n++;return n}
  function stripComment(s){
    let q=null;
    for(let j=0;j<s.length;j++){
      const c=s[j];
      if(q){ if(c==="\\"){j++;continue;} if(c===q)q=null; continue; }
      if(c==='"'||c==="'"){q=c;continue;}
      if(c==="#"&&(j===0||/\s/.test(s[j-1]))) return s.slice(0,j).replace(/\s+$/,"");
    }
    return s.replace(/\s+$/,"");
  }
  function parseScalar(s){
    s=s.trim();
    if(s==="") return "";
    if(s==="null"||s==="~") return null;
    if(s==="true") return true;
    if(s==="false") return false;
    if((s.startsWith('"')&&s.endsWith('"'))||(s.startsWith("'")&&s.endsWith("'"))){
      const q=s[0]; let out="";
      for(let j=1;j<s.length-1;j++){
        const c=s[j];
        if(q==='"'&&c==="\\"){ const n=s[j+1]; if(n==='n'){out+='\n';j++;continue;} if(n==='r'){out+='\r';j++;continue;} if(n==='t'){out+='\t';j++;continue;} if(n==='"'||n==='\\'){out+=n;j++;continue;} }
        if(q==="'"&&c==="'"&&s[j+1]==="'"){out+="'";j++;continue;}
        out+=c;
      }
      return out;
    }
    if(/^-?(?:0|[1-9]\d*)(?:\.\d+)?$/.test(s)) return Number(s);
    return s;
  }
  function peek(){
    while(i<lines.length){
      const raw=lines[i];
      const t=stripComment(raw);
      if(t.trim()===""){i++;continue;}
      return {ind:indentOf(raw),text:t.trimStart(),raw:t};
    }
    return null;
  }
  function readBlock(ind,mode){
    let out=[];
    while(i<lines.length){
      const raw=lines[i];
      if(raw.trim()===""){out.push("");i++;continue;}
      const ind2=indentOf(raw);
      if(ind2<ind) break;
      out.push(raw.slice(ind));
      i++;
    }
    while(out.length && out[out.length-1]==="") out.pop();
    if(mode===">"){
      let res="",prevEmpty=false;
      for(let k=0;k<out.length;k++){
        const ln=out[k];
        if(ln===""){res+="\n";prevEmpty=true;continue;}
        if(res===""||prevEmpty) res+=ln; else res+=" "+ln.replace(/^\s+/,"");
        prevEmpty=false;
      }
      return res;
    }
    return out.join("\n");
  }
  function parseNode(minInd){
    const p=peek(); if(!p||p.ind<minInd) return null;
    if(p.text.startsWith("- ")) return parseList(p.ind);
    return parseMap(p.ind);
  }
  function parseList(ind){
    const arr=[];
    while(true){
      const p=peek(); if(!p||p.ind<ind) break;
      if(p.ind>ind || !p.text.startsWith("- ")) break;
      let rest=p.text.slice(2);
      i++;
      if(rest===""){
        const n=peek();
        if(n && n.ind>ind){ arr.push(parseNode(n.ind)); }
        else { arr.push(null); }
        continue;
      }
      if(rest==="|"||rest===">"){
        const mode=rest;
        arr.push(readBlock(ind+2,mode));
        continue;
      }
      const m=rest.match(/^([^:#\[\]{},]+):(?:\s+(.*))?$/);
      if(m){
        const key=m[1].trim();
        let valStr=(m[2]||"").trim();
        let obj={};
        if(valStr==="|"||valStr===">"){
          obj[key]=readBlock(ind+2,valStr);
        } else if(valStr===""){
          const n=peek();
          if(n && n.ind>ind) obj[key]=parseNode(n.ind);
          else obj[key]="";
        } else {
          obj[key]=parseScalar(valStr);
        }
        while(true){
          const n=peek();
          if(!n||n.ind<=ind) break;
          if(n.text.startsWith("- ")) break;
          if(n.ind < ind+2) break;
          const mm=n.text.match(/^([^:#\[\]{},]+):(?:\s+(.*))?$/);
          if(!mm) break;
          i++;
          const k2=mm[1].trim();
          let v2=(mm[2]||"").trim();
          if(v2==="|"||v2===">"){ obj[k2]=readBlock(n.ind+2,v2); }
          else if(v2===""){ const n2=peek(); if(n2 && n2.ind>n.ind) obj[k2]=parseNode(n2.ind); else obj[k2]=""; }
          else obj[k2]=parseScalar(v2);
        }
        arr.push(obj);
        continue;
      }
      arr.push(parseScalar(rest));
    }
    return arr;
  }
  function parseMap(ind){
    const obj={};
    while(true){
      const p=peek(); if(!p||p.ind<ind) break;
      if(p.ind>ind) break;
      if(p.text.startsWith("- ")) break;
      const m=p.text.match(/^([^:#\[\]{},]+):(?:\s+(.*))?$/);
      if(!m) break;
      i++;
      const key=m[1].trim();
      let valStr=(m[2]||"").trim();
      if(valStr==="|"||valStr===">"){
        obj[key]=readBlock(ind+2,valStr);
      } else if(valStr===""){
        const n=peek();
        if(n && n.ind>ind) obj[key]=parseNode(n.ind);
        else obj[key]="";
      } else {
        obj[key]=parseScalar(valStr);
      }
    }
    return obj;
  }
  const p=peek();
  if(!p) return {};
  return parseNode(p.ind) || {};
}
(function(){
const reg=qfYamlParse(REGISTRY_YAML);
(reg.tags||[]).forEach(t=>{
const attrs=(t.attributes||[]).map(a=>({k:a.key||"",ru:a.ru||a.key||"",t:a.type||"text",req:a.required===true,def:a.default!=null?String(a.default):"",ph:a.placeholder!=null?String(a.placeholder):"",list:a.list||"",opts:a.options!=null?String(a.options).split("|"):null}));
const al=Array.isArray(t.allowed)?t.allowed:(typeof t.allowed==="string"?t.allowed.trim().split(/\s+/):[]);
TAGS[t.name||""]={ru:t.ru||"",cat:t.category||"",fam:t.family||"",kind:t.kind||"",hasinside:t.hasinside===true,text:t.text===true,condAttr:t.condition||"",desc:(t.description||"").trim(),attrs,allow:al.filter(Boolean)};
});
})();
if(!Object.keys(TAGS).length){
const ov=document.createElement("div");
ov.style.cssText="position:fixed;inset:0;z-index:9999;display:flex;align-items:center;justify-content:center;background:var(--bg);color:var(--tx);font-size:15px;font-weight:600;text-align:center;padding:24px";
ov.textContent="Реестр тегов не загружен. Это исходник reference/ — откройте dist/index.html после bash scripts/prepare-web.sh (или запустите cargo tauri dev).";
document.body.appendChild(ov);
throw new Error("QF: empty registry");
}
const COND=Object.keys(TAGS).filter(k=>TAGS[k].fam==="cond");
const STEP_TAGS=Object.keys(TAGS).filter(k=>TAGS[k].fam==="step");
const PARAM_TAGS=new Set(["scale","position","rotation","color","persist","from","to"]);
const PARAM_INNER=new Set(["label","image","lerp","from","to","fade"]);
const TPL_COND={};STEP_TAGS.forEach(k=>{if(TAGS[k].condAttr)TPL_COND[k]=TAGS[k].condAttr});
const CATS={step:["Шаги","#FFAA00"],tpl:["Шаблоны","#FF7A1A"],option:["Опции","#3D8BFF"],cond:["Условия","#FF4D6D"],act:["Действия","#2FBF71"],text:["Текст и иконки","#00B8D4"],journal:["Журнал","#A855F7"],reward:["Награды","#FFD500"],fx:["Эффекты и HUD","#E452C8"]};
function catInfo(cat){
if(CATS[cat])return CATS[cat];
let h=0;for(let i=0;i<cat.length;i++)h=(h*31+cat.charCodeAt(i))&0x7fffffff;
return[cat,"hsl("+(h%360)+" 70% 55%)"];
}
/* Индивидуальные оттенки блоков внутри категории (авто-опция не трогаем — её задаёт класс) */
const TINT={
step:"#FFAA00",
killstep:"#FF7A1A",collectstep:"#FF8C2B",removestep:"#F0640F",craftstep:"#FF9838",consumestep:"#E86F1F",
notify:"#2E7CE6",
kill:"#FF4D6D",death:"#E63E5C",collect:"#FF6B71",remove:"#F0435F",place:"#FF5C86",breakblock:"#E85570",craft:"#FF7059",mount:"#F65E86",consume:"#FF8A70",pet:"#F2557D",speak:"#E94F8A",complete:"#FF6595",existmobs:"#D94A66",inverse:"#C94058",click:"#FF7A9A",window:"#E85C7A",useteleporter:"#F0688C",look:"#FF5F74",walk:"#EF5470",jump:"#FF6E82",condition:"#D9556F",
spawn:"#26B36A",clearmobs:"#37C97E",spawnmobs:"#1FA85F",start:"#45D08C",attention:"#29BB74",teleport:"#1E9E58",delay:"#3AD189",reward:"#2FBF71",
intro:"#00D9A6",desc:"#00B8D4",finish:"#009FC2",label:"#1FC4DE",row:"#0AA9C6",image:"#12B7D2",
info:"#A855F7",journal:"#9333EA",replace:"#B06AF5",append:"#9D4EDD",
rewards:"#FFD500",
fade:"#E452C8",lerp:"#D648C0",from:"#EE6AD2",to:"#C93FB4",scale:"#F05ED0",position:"#DA4AC4",rotation:"#E968CE",color:"#CF44BC",persist:"#F277D6"
};
const tagColor=t=>TINT[t]||catInfo(TAGS[t].cat)[1];
function buildPalette(){
const P=[];
for(const cat of Object.keys(CATS)){
for(const[name,d]of Object.entries(TAGS)){
if(d.cat!==cat)continue;
if(d.orphan)continue;
if(d.fam==="step"){
if(!d.condAttr){
P.push({tag:"step",ru:"Свой шаг",preset:{attrs:{id:"new_step"},kids:[["desc",{},"Текст шага"],["option",{to:"#close",text:"Ок"}]]}});
P.push({tag:"step",ru:"Шаг #start",sys:true,preset:{attrs:{id:"#start"},kids:[["desc",{},"Текст шага"],["option",{to:"#close",text:"Ок"}]]}});
P.push({tag:"step",ru:"Шаг #end",sys:true,preset:{attrs:{id:"#end"},kids:[["desc",{},"Текст шага"],["option",{to:"#close",text:"Ок"}]]}});
P.push({tag:"step",ru:"Шаг #end_dark_side",sys:true,preset:{attrs:{id:"#end_dark_side"},kids:[["desc",{},"Текст шага"],["option",{to:"#close",text:"Ок"}]]}});
}else{
P.push({tag:name,ru:d.ru,preset:{attrs:{id:"new_"+name},kids:[["intro",{},"Задание…"],["desc",{},"Ещё не выполнено…"],["finish",{},"Отлично!"],["__cond",{}],["__rewards",{}],["option",{to:"#end",text:"Ок"}]]}});
}
continue;
}
if(name==="option"){
P.push({tag:"option",ru:"Кнопка",preset:{attrs:{to:"#close",text:"Ок"}}});
P.push({tag:"option",ru:"Авто-опция",preset:{attrs:{auto:"",check:"0.5"}}});
continue;
}
if(name==="rewards"){P.push({tag:name,preset:{attrs:{type:"Display"}}});continue}
if(name==="reward"){P.push({tag:name,preset:{attrs:{mode:"exp",exp:"100"}}});continue}
P.push({tag:name});
}
}
return P;
}
let PALETTE=buildPalette();
const ALL_CATS=[...new Set(Object.values(TAGS).map(d=>d.cat))];
/*QF-DATA-BEGIN*/
const NPC=[];
const MOBS=[];
const ITEMS=[];
const RECIPES=[];
const COLORS=[];
const SPRITES={};
const UIIDS=[];
/*QF-DATA-END*/
const SYS_STEPS=["#close","#undef","#start","#end","#end_dark_side"];
const PRESET_HEX=["#FFFFFF","#000000","#FF0000","#00FF00","#0000FF","#FFFF00","#FFAA00","#00FFFF","#FF00FF","#AA00FF","#FF66CC","#AAAAAA"];
const npcRu=k=>{const f=NPC.find(x=>x[0]===k);return f?f[1]:k};
const plural=(n,a,b,c)=>{const m=n%100;if(m>10&&m<20)return c;const k=n%10;return k===1?a:k>1&&k<5?b:c};
const clamp=(n,a,b)=>Math.min(b,Math.max(a,n));
function hexToHsv(hex){const m=hex.replace("#","");const r=parseInt(m.slice(0,2),16)/255,g=parseInt(m.slice(2,4),16)/255,b=parseInt(m.slice(4,6),16)/255;
const mx=Math.max(r,g,b),mn=Math.min(r,g,b),d=mx-mn;let h=0;
if(d){if(mx===r)h=((g-b)/d)%6;else if(mx===g)h=(b-r)/d+2;else h=(r-g)/d+4;h*=60;if(h<0)h+=360}
return{h,s:mx?d/mx:0,v:mx}}
function hsvToHex(o){const{h,s,v}=o;const c=v*s,x=c*(1-Math.abs((h/60)%2-1)),m=v-c;let r,g,b;
if(h<60)[r,g,b]=[c,x,0];else if(h<120)[r,g,b]=[x,c,0];else if(h<180)[r,g,b]=[0,c,x];else if(h<240)[r,g,b]=[0,x,c];else if(h<300)[r,g,b]=[x,0,c];else[r,g,b]=[c,0,x];
const to=n=>Math.round((n+m)*255).toString(16).padStart(2,"0");return("#"+to(r)+to(g)+to(b)).toUpperCase()}
/* ══════════ STATE ══════════ */
const $=s=>document.querySelector(s),$$=s=>[...document.querySelectorAll(s)];
let qfKeyBuf="",_u=0;const uid=()=>"n"+(++_u).toString(36)+Math.random().toString(36).slice(2,7);
const esc=s=>String(s??"").replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;");
const escA=s=>esc(s).replace(/"/g,"&quot;");
function paintText(s){const raw=String(s??""),re=/\\n|\[([0-9a-fA-F]{6}|-)\]/g;let out="",last=0,colors=[],m;
while((m=re.exec(raw))){const seg=raw.slice(last,m.index);if(seg){const c=colors[colors.length-1];out+=c?`<span style="color:#${c}">${esc(seg)}</span>`:esc(seg)}
if(m[0]==="\\n"){out+=ui.syms?`<span class="tsym">\\n</span>`:"\n";last=re.lastIndex;continue}
if(ui.syms)out+=`<span class="tsym">${esc(m[0])}</span>`;
if(m[1]==="-")colors.pop();else colors.push(m[1].toUpperCase());last=re.lastIndex}
const tail=raw.slice(last);if(tail){const c=colors[colors.length-1];out+=c?`<span style="color:#${c}">${esc(tail)}</span>`:esc(tail)}
return out}
const stripMarkers=s=>String(s??"").replace(/\\n|\[([0-9a-fA-F]{6}|-)\]/g,m=>m==="\\n"?"\n":"");
function textTokens(raw){const s=String(raw??""),tokens=[],re=/\\n|\[([0-9a-fA-F]{6}|-)\]/g;let last=0,vi=0,m;
while((m=re.exec(s))){for(let i=last;i<m.index;i++)tokens.push({t:"c",ch:s[i],vi:vi++});if(m[0]==="\\n")tokens.push({t:"n",raw:"\\n",ch:"\n",vi:vi++});else tokens.push({t:"m",raw:m[0],col:m[1]==="-"?"-":m[1].toUpperCase()});last=re.lastIndex}
for(let i=last;i<s.length;i++)tokens.push({t:"c",ch:s[i],vi:vi++});
return{tokens,visLen:vi,vis:tokens.filter(x=>x.t==="c"||x.t==="n").map(x=>x.ch).join("")}}
function tokensRaw(tokens){return tokens.map(x=>x.t==="c"?x.ch:x.raw).join("")}
function stackAt(tokens,upto){const st=[];for(let i=0;i<upto;i++){const x=tokens[i];if(x.t==="m"){x.col==="-"?st.pop():st.push(x.col)}}return st}
function stackDiff(from,to){let k=0;while(k<from.length&&k<to.length&&from[k]===to[k])k++;
let out="";for(let i=from.length;i>k;i--)out+="[-]";for(let i=k;i<to.length;i++)out+=`[${to[i]}]`;return out}
function insertTokenIdx(tokens,visLen,pos){if(pos<visLen){const i=tokens.findIndex(x=>(x.t==="c"||x.t==="n")&&x.vi===pos);if(i>=0)return i}
for(let i=tokens.length-1;i>=0;i--)if(tokens[i].t==="c"||tokens[i].t==="n")return i+1;return tokens.length}
function replaceVisible(raw,s,e,insert){const {tokens,visLen}=textTokens(raw);s=Math.max(0,Math.min(s,visLen));e=Math.max(s,Math.min(e,visLen));
const ins=insertTokenIdx(tokens,visLen,s),f=arr=>arr.filter(x=>!((x.t==="c"||x.t==="n")&&x.vi>=s&&x.vi<e));
return tokensRaw(f(tokens.slice(0,ins)))+String(insert)+tokensRaw(f(tokens.slice(ins)))}
function applyVisibleEdit(raw,oldVis,newVis){if(oldVis===newVis)return raw;
let p=0;const lim=Math.min(oldVis.length,newVis.length);while(p<lim&&oldVis[p]===newVis[p])p++;
let suf=0;while(suf<oldVis.length-p&&suf<newVis.length-p&&oldVis[oldVis.length-1-suf]===newVis[newVis.length-1-suf])suf++;
return replaceVisible(raw,p,oldVis.length-suf,newVis.slice(p,newVis.length-suf))}
function visibleUnits(raw){const s=String(raw??""),units=[],re=/\\n|\[([0-9a-fA-F]{6}|-)\]/g,stack=[];let last=0,m;
const top=()=>stack.length?stack[stack.length-1]:null;
const pushStr=str=>{for(let i=0;i<str.length;i++)units.push({raw:str[i],color:top()})};
while((m=re.exec(s))){if(m.index>last)pushStr(s.slice(last,m.index));
if(m[0]==="\\n")units.push({raw:"\\n",color:top()});
else if(m[1]==="-")stack.pop();else stack.push(m[1].toUpperCase());last=re.lastIndex}
if(last<s.length)pushStr(s.slice(last));return units}
function serializeUnits(units){let out="",cur=null;
for(const u of units){if(u.color!==cur){if(cur!==null)out+="[-]";if(u.color!==null)out+=`[${u.color}]`;cur=u.color}out+=u.raw}
if(cur!==null)out+="[-]";return out}
function wrapVisibleColor(raw,s,e,hex){const units=visibleUnits(raw),len=units.length,H=String(hex||"").replace(/^#/,"").toUpperCase();
s=Math.max(0,Math.min(s,len));e=Math.max(s,Math.min(e,len));
if(s===e){const ins="текст".split("").map(ch=>({raw:ch,color:H}));units.splice(s,0,...ins)}
else for(let i=s;i<e;i++)units[i].color=H;
return serializeUnits(units)}
const clone=o=>JSON.parse(JSON.stringify(o));
const B=(tag,attrs={},children=[],text="")=>({id:uid(),tag,attrs,children,text});
const F=(name,children=[])=>({id:uid(),type:"folder",name,children});
const Q=(file,title,npc,steps,x={})=>Object.assign({id:uid(),type:"quest",file,title,npc,daily:false,gate:null,steps},x);
const LS="questforge_v5";
let S,view="home",undoStack=[],redoStack=[],sel=null,selIds=new Set(),dragCtx=null,confirmFn=null,promptFn=null,toastN=0,saveT=null,folderSaveChain=Promise.resolve(),folderSaveGen=0,hovEl=null,lastDeleted=null,renameQ=null,suppressClick=false,marquee=null,cpDrag=null;
let _aqHas=false,_aqCache=null;
const ui={rtab:"pal",pcat:"all",pq:"",tq:"",tsort:"manual",hq:"",hsort:"recent",zoom:1,folded:[],colB:[],expB:[],regTag:"kill",regTab:"tags",exportDst:"pc",pick:"#FFAA00",hsv:hexToHsv("#FFAA00"),cpick:false,syms:false};
let lastTa=null;
document.addEventListener("focusin",e=>{const t=e.target;if(t&&t.classList&&t.classList.contains("tafront"))lastTa=t;else if(t&&/^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName))lastTa=null});
function captureTextFocus(){const el=lastTa&&document.body.contains(lastTa)?lastTa:(document.activeElement&&document.activeElement.classList.contains("tafront")?document.activeElement:null);
if(!el)return null;return{tafront:el.dataset.tafront,raw:el.dataset.raw??"",value:el.value,s:el.selectionStart,e:el.selectionEnd,st:el.scrollTop,sl:el.scrollLeft}}
function restoreTextFocus(snap){if(!snap)return;const el=$$(".tafront").find(x=>x.dataset.tafront===snap.tafront);if(!el)return;
if((el.dataset.raw??"")!==snap.raw||el.value!==snap.value)return;
el.focus({preventScroll:true});const max=el.value.length;el.setSelectionRange(Math.min(snap.s,max),Math.min(snap.e,max));el.scrollTop=snap.st;el.scrollLeft=snap.sl}
function setSel(id){sel=id?{type:"block",id}:null;selIds=new Set(id?[id]:[])}
function clearSel(){sel=null;selIds.clear()}
function syncCanvasSel(){$$("#canvas .blk").forEach(b=>b.classList.toggle("sel",selIds.has(b.dataset.uid)));const hat=document.querySelector("#canvas .hat");if(hat)hat.classList.toggle("selected",!!(sel&&sel.type==="quest"))}
function pruneSel(){const q=activeQuest();selIds=new Set([...selIds].filter(id=>q&&findBlk(q.steps,id)));if(sel&&sel.type==="block"&&!selIds.has(sel.id))sel=selIds.size?{type:"block",id:[...selIds].pop()}:null}

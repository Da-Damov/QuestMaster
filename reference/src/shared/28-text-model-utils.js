/* ══════════ TEXT / MODEL UTILS ══════════ */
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
/* Подсветка .tafront: коалесцинг через rAF (этап 3 perf). */
const _taPaintMap=new Map(); let _taPaintRaf=0;
function qfFlushTaPaint(key){
 const paintOne=k=>{
  const p=_taPaintMap.get(k); if(!p) return; _taPaintMap.delete(k);
  const back=document.querySelector(`[data-taback="${CSS.escape(String(k))}"]`);
  if(!back||!back.isConnected) return;
  if(back._qfRaw===p.raw && !!back._qfTitle===!!p.title){ if(back.scrollTop!==p.st) back.scrollTop=p.st; return; }
  back.innerHTML=paintText(p.raw)+(p.title?"":"\n");
  back._qfRaw=p.raw; back._qfTitle=p.title;
  back.scrollTop=p.st;
 };
 if(key!=null){ paintOne(String(key)); return; }
 if(_taPaintRaf){cancelAnimationFrame(_taPaintRaf);_taPaintRaf=0}
 const keys=[..._taPaintMap.keys()]; for(const k of keys) paintOne(k);
}
function qfScheduleTaPaint(key,raw,st,title){
 if(key==null) return;
 _taPaintMap.set(String(key),{raw:String(raw??""),st:st|0,title:!!title});
 if(!_taPaintRaf) _taPaintRaf=requestAnimationFrame(()=>{_taPaintRaf=0;qfFlushTaPaint()});
}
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
// Fast path: no markers in raw => visible positions map 1:1 to raw chars.
if(raw===oldVis)return raw.slice(0,p)+newVis.slice(p,newVis.length-suf)+raw.slice(oldVis.length-suf);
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

let _u=0;const uid=()=>"n"+(++_u).toString(36)+Math.random().toString(36).slice(2,7);
const B=(tag,attrs={},children=[],text="")=>({id:uid(),tag,attrs,children,text});
const F=(name,children=[])=>({id:uid(),type:"folder",name,children});
const Q=(file,title,npc,steps,x={})=>Object.assign({id:uid(),type:"quest",file,title,npc,daily:false,gate:null,music:"",steps},x);

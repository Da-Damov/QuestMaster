/* ══════════ XML ══════════ */
function attrStr(n){const d=TAGS[n.tag];if(!d||d.plug)return"";const a=n.attrs,out=[];const isAuto=a.auto!==undefined;
for(const f of d.attrs){let v=a[f.k];if(v===undefined||v==="")continue;
if(n.tag==="option"){if(isAuto&&(f.k==="to"||f.k==="text"))continue;if(!isAuto&&(f.k==="auto"||f.k==="check"||f.k==="start"))continue}
if(n.tag==="complete"&&a.count!==undefined&&a.count!==""&&(f.k==="quest"||f.k==="step"))continue;
if(n.tag==="reward"){const m=a.mode||"exp";if(m==="exp"&&f.k!=="exp")continue;if(m==="item"&&!(f.k==="item"||f.k==="count"))continue;if(m==="recipe"&&!(f.k==="recipe"||f.k==="type"))continue;if(f.k==="mode")continue}
if(n.tag==="color"&&a.name&&(f.k==="r"||f.k==="g"||f.k==="b"||f.k==="a"))continue;
out.push(`${f.k}="${escA(v)}"`)}
return out.length?" "+out.join(" "):""}
function nodeXML(n,dep,diag){const d=TAGS[n.tag];if(!d){if(n.plugin)return pluginExpandNode(n,dep,diag);return""}if(d.plug)return pluginExpandNode(n,dep,diag);const pad="  ".repeat(dep),at=attrStr(n);
const sep=dep===1&&n.tag==="step"?"\n\n":"\n";
const kids=(n.children||[]).map(c=>nodeXML(c,dep+1,diag)).filter(Boolean).join(sep);
const txt=n.text||"";const tf=["intro","desc","finish"].includes(n.tag);
if(d.text){
if(tf&&txt&&!kids)return`${pad}<${n.tag}${at}>${esc(txt)}</${n.tag}>`;
const inner=tf?(txt?esc(txt):"")+(kids?(txt?"\n":"")+kids:""):(kids?kids+"\n":"")+(txt?esc(txt):"");
if(!inner)return`${pad}<${n.tag}${at}></${n.tag}>`;
return`${pad}<${n.tag}${at}>\n${inner.split("\n").map(l=>l?"  ".repeat(dep+1)+l:l).join("\n")}\n${pad}</${n.tag}>`}
if(!n.children||!n.children.length)return`${pad}<${n.tag}${at}/>`;
return`${pad}<${n.tag}${at}>\n${kids}\n${pad}</${n.tag}>`}
function questXML(q,diag){const out=diag||_pluginExportDiag;if(!diag)out.length=0;let L=['<?xml version="1.0" encoding="UTF-8"?>',`<quest npc="${escA(q.npc)}" title="${escA(q.title)}">`];
if(q.gate&&(q.gate.quest||q.gate.step))L.push(`  <complete${q.gate.quest?` quest="${escA(q.gate.quest)}"`:""}${q.gate.step?` step="${escA(q.gate.step)}"`:""}/>`);
if(q.daily)L.push("  <daily/>");
L.push("");
L.push(q.steps.map(s=>nodeXML(s,1,out)).join("\n\n"));
L.push("</quest>");return L.join("\n")}
function hlXML(src){let out="",i=0;
while(i<src.length){
if(src.startsWith("<!--",i)){let j=src.indexOf("-->",i);j=j<0?src.length:j+3;out+=`<span class="xp">${esc(src.slice(i,j))}</span>`;i=j;continue}
if(src[i]==="<"){let j=src.indexOf(">",i);if(j<0)j=src.length-1;const seg=src.slice(i,j+1);
const m=seg.match(/^<(\/?)([\w#?]+)/);if(!m){out+=esc(seg);i=j+1;continue}
let s=`<span class="xp">&lt;${m[1]}</span><span class="xt">${esc(m[2])}</span>`,k=m[0].length;
while(k<seg.length){const rest=seg.slice(k);const am=rest.match(/^\s+([\w:-]+)="([^"]*)"/);
if(am){s+=` <span class="xa">${am[1]}</span><span class="xp">=</span><span class="xv">"${esc(am[2])}"</span>`;k+=am[0].length;continue}
if(rest.startsWith("/>")){s+='<span class="xp">/&gt;</span>';break}
if(rest.startsWith(">")){s+='<span class="xp">&gt;</span>';break}
if(rest.startsWith("?>")){s+='<span class="xp">?&gt;</span>';break}
k++}
out+=s;i=j+1;continue}
let j=src.indexOf("<",i);if(j<0)j=src.length;out+=`<span class="xct">${esc(src.slice(i,j))}</span>`;i=j}
return out}
function xmlOfTag(name){const d=TAGS[name];const L=[`<tag name="${name}" ru="${escA(d.ru)}" category="${d.cat}" family="${d.fam}" kind="${d.kind}"${d.hasinside?' hasinside="true"':""}${d.text?' text="true"':""}${d.condAttr?` condition="${d.condAttr}"`:""}>`,`  <description>${esc(d.desc)}</description>`];
for(const a of d.attrs){let s=`  <attribute key="${a.k}" ru="${escA(a.ru)}" type="${a.t}"`;if(a.req)s+=' required="true"';if(a.def)s+=` default="${escA(a.def)}"`;if(a.ph)s+=` placeholder="${escA(a.ph)}"`;if(a.list)s+=` list="${a.list}"`;if(a.opts)s+=` options="${escA(a.opts.join("|"))}"`;L.push(s+"/>")}
if(d.allow.length)L.push(`  <allowed>${d.allow.join(" ")}</allowed>`);
L.push("</tag>");return L.join("\n")}
/* ══════════ ZIP ══════════ */
const CRC_T=(()=>{const t=new Uint32Array(256);for(let n=0;n<256;n++){let c=n;for(let k=0;k<8;k++)c=c&1?0xEDB88320^(c>>>1):c>>>1;t[n]=c>>>0}return t})();
function crc32(b){let c=0xFFFFFFFF;for(let i=0;i<b.length;i++)c=CRC_T[(c^b[i])&255]^(c>>>8);return(c^0xFFFFFFFF)>>>0}
function zipStore(files){const enc=new TextEncoder(),chunks=[],central=[];let off=0;const d=new Date();
const dt=((d.getFullYear()-1980)<<9)|((d.getMonth()+1)<<5)|d.getDate(),tm=(d.getHours()<<11)|(d.getMinutes()<<5)|(d.getSeconds()>>1);
for(const f of files){const nb=enc.encode(f.path),db=enc.encode(f.data||""),crc=crc32(db);
const lh=new DataView(new ArrayBuffer(30));lh.setUint32(0,0x04034b50,true);lh.setUint16(4,20,true);lh.setUint16(6,0x0800,true);lh.setUint16(8,0,true);lh.setUint16(10,tm,true);lh.setUint16(12,dt,true);lh.setUint32(14,crc,true);lh.setUint32(18,db.length,true);lh.setUint32(22,db.length,true);lh.setUint16(26,nb.length,true);lh.setUint16(28,0,true);
chunks.push(new Uint8Array(lh.buffer),nb,db);
const ch=new DataView(new ArrayBuffer(46));ch.setUint32(0,0x02014b50,true);ch.setUint16(4,20,true);ch.setUint16(6,20,true);ch.setUint16(8,0x0800,true);ch.setUint16(10,0,true);ch.setUint16(12,tm,true);ch.setUint16(14,dt,true);ch.setUint32(16,crc,true);ch.setUint32(20,db.length,true);ch.setUint32(24,db.length,true);ch.setUint16(28,nb.length,true);ch.setUint32(42,off,true);
central.push(new Uint8Array(ch.buffer),nb);off+=30+nb.length+db.length}
const cSize=central.reduce((s,c)=>s+c.length,0);
const eo=new DataView(new ArrayBuffer(22));eo.setUint32(0,0x06054b50,true);eo.setUint16(8,files.length,true);eo.setUint16(10,files.length,true);eo.setUint32(12,cSize,true);eo.setUint32(16,off,true);
return new Blob([...chunks,...central,new Uint8Array(eo.buffer)],{type:"application/zip"})}
function download(name,blob){const a=document.createElement("a");a.href=URL.createObjectURL(blob);a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(a.href),4000)}
const safeName=s=>s.replace(/[\\/:*?"<>|]/g,"_").trim()||"project";

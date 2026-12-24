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

/* ══════════ ВАЛИДАТОР ══════════ */
let _valCache=null;
function validate(){if(_valCache)return _valCache;const P=[];const qs=allQuests(proj().tree);const titles=new Set(qs.map(x=>x.q.title));
 const fileCounts=new Map();for(const{q}of qs)fileCounts.set(q.file,(fileCounts.get(q.file)||0)+1);
 const add=(sev,msg,q,u)=>P.push({sev,msg,q:q.id,file:q.file,uid:u});
 for(const{q}of qs){
  const ids=q.steps.map(s=>s.attrs.id);
  if(!q.title.trim())add("error","Пустой title квеста",q,null);
  if(!q.file.endsWith(".xml"))add("error","Имя файла должно заканчиваться на .xml",q,null);
  if(fileCounts.get(q.file)>1)add("error","Дубликат имени файла в проекте",q,null);
  if(!ids.includes("#start"))add("error","Нет обязательного шага #start",q,null);
  if(!ids.includes("#end")&&!ids.includes("#end_dark_side"))add("error","Нет шага-концовки: нужен #end или #end_dark_side",q,null);
  if(new Set(ids).size!==ids.length)add("error","Дубликаты id шагов",q,null);
  if(q.gate&&q.gate.quest&&q.gate.quest===q.title)add("warn",`Гейт ссылается на этот же квест («${q.gate.quest}») — квест зацикливается сам на себе и не сможет открыться`,q,null);
  if(q.gate&&q.gate.quest&&!titles.has(q.gate.quest))add("warn",`Гейт ссылается на неизвестный квест «${q.gate.quest}» (регистр важен)`,q,null);
  let hasKill=false;walkBlk(q.steps,n=>{if(n.tag==="kill")hasKill=true});
  walkBlk(q.steps,n=>{const d=TAGS[n.tag];
   if(!d){if(n.plugin)add("error",`Блок плагина «${n.plugin}» / «${n.pblock||"?"}» (${n.tag}): плагин не установлен — экспорт невозможен`,q,n.id);else add("error",`Неизвестный тег <${n.tag}> — нет в реестре`,q,n.id);return}
   if(d.plug){if(d.orphan)add("error",`Блок плагина «${d.plug.plugin}» / «${d.plug.block}» (${d.ru}): плагин не установлен`,q,n.id);
    else for(const x of pluginValidateNode(d,n))add(x.level,x.msg,q,n.id);return}
   for(const a of d.attrs)if(a.req&&!String(n.attrs[a.k]??"").trim())add("error",`<${n.tag}>: не заполнен обязательный атрибут «${a.k}»`,q,n.id);
   for(const c of n.children){if(TPL_COND[n.tag]&&COND.includes(c.tag))continue;const ct=pluginBaseTag(c.tag);if(!d.allow.includes(c.tag)&&!d.allow.includes(ct))add("error",`<${c.tag}> не может быть внутри <${n.tag}> (см. allowed в реестре)`,q,c.id)}
  });
  for(const s of q.steps){const sid=s.attrs.id;const opts=s.children.filter(c=>c.tag==="option");
   const buttons=opts.filter(o=>o.attrs.auto===undefined);
   if(buttons.length>4)add("error",`Шаг ${sid}: ${buttons.length} кнопок — игра покажет только 4`,q,s.id);
   const hasText=s.children.some(c=>["intro","desc","label"].includes(c.tag));
   const closeFirst=opts[0]&&opts[0].attrs.auto==="#close";
   if(!hasText&&!closeFirst&&!TPL_COND[s.tag])add("warn",`Шаг ${sid}: нет текста и нет авто-опции #close первой — будет «пустой экран»`,q,s.id);
   if(sid==="#end"&&hasKill&&buttons.some(b=>b.attrs.to&&b.attrs.to!=="#close"&&b.attrs.to!=="#end"))add("warn","Кнопка «Назад» из #end при заданиях на убийство ломает счётчики квеста",q,s.id);
   const spawns={};walkBlk([s],n=>{if(n.tag==="spawn"){const m=n.attrs.mob;spawns[m]=(spawns[m]||0)+1}});
   for(const m in spawns){if(spawns[m]>3)add("warn",`${m}: больше 3 за раз — остальные могут не появиться`,q,s.id)}
   const killIdx=opts.findIndex(o=>o.children.some(c=>c.tag==="kill"));
   const exIdx=opts.findIndex(o=>o.children.some(c=>c.tag==="existmobs"&&c.children.some(i=>i.tag==="inverse")));
   if(exIdx>=0&&killIdx>=0&&exIdx<killIdx)add("warn","Авто-опция existmobs+inverse должна быть НИЖЕ опции с kill",q,s.id);
   if(q.daily){let last=Infinity;for(const o of opts){const c=o.children.find(x=>x.tag==="complete"&&x.attrs.count);const v=c?+c.attrs.count:0;if(v>last){add("warn","Daily: опции с complete count должны идти по убыванию",q,s.id);break}last=v}}
   if(TPL_COND[s.tag]){const need=TPL_COND[s.tag];let btn=0;walkBlk([s],n=>{if(n.tag==="option")btn++;if(COND.includes(n.tag)&&n.tag!==need&&n.tag!=="complete")add("error",`${s.tag}: условие <${n.tag}> не подходит (нужно <${need}>)`,q,n.id);if(n.tag==="option"&&n.attrs.auto!==undefined)add("error",`${s.tag}: авто-опции запрещены в шаблонном шаге`,q,n.id)});if(btn>1)add("error",`${s.tag}: разрешена только одна кнопка`,q,s.id)}
   const info=s.children.find(c=>c.tag==="info");
   if(info){const autos=opts.filter(o=>o.attrs.auto!==undefined);
    const sig=n=>n.tag+"|"+JSON.stringify(n.attrs);
    const autoConds=new Set();autos.forEach(o=>o.children.forEach(c=>{if(COND.includes(c.tag))autoConds.add(sig(c))}));
    info.children.forEach(c=>{if(COND.includes(c.tag)&&!autoConds.has(sig(c)))add("warn",`Цель <${c.tag}> в info не совпадает ни с одной авто-опцией — счётчик в Журнале разойдётся с проверкой`,q,c.id)});
    if(info.children.some(c=>c.tag==="row"))add("error","row внутри info ломает вывод иконок в Журнале",q,info.id);
    if(info.children.some(c=>c.tag==="speak"))add("warn","speak не отображается в info — опиши цель через label",q,info.id);
    if(info.children.some(c=>c.tag==="consume"))add("warn","consume не работает в info — цель опиши через label",q,info.id)}
   walkBlk([s],n=>{const a=n.attrs;
    if(n.tag==="option"){const isAuto=a.auto!==undefined;
     if(isAuto&&a.to!==undefined)add("error","Опция: одновременно to и auto",q,n.id);
     const tgt=isAuto?a.auto:a.to;
     if(!tgt)add("error",isAuto?"Авто-опция: не указан шаг перехода":"Кнопка: не указан переход",q,n.id);
     else if(!SYS_STEPS.includes(tgt)&&!ids.includes(tgt))add("error",`Переход на несуществующий шаг «${tgt}»`,q,n.id);
     if(isAuto&&a.check&&String(a.check).includes(","))add("error","check: дробная часть через ТОЧКУ (0.5), не запятую",q,n.id);
     const dl=n.children.find(c=>c.tag==="delay");
     if(dl&&(!a.start||a.start!==dl.attrs.sec))add("warn","delay sec должен совпадать со start авто-опции (пара)",q,n.id);
     if(a.start&&!dl)add("warn","start без вложенного <delay sec> не работает — добавь пару",q,n.id);
     if(isAuto&&n.children.some(c=>c.tag==="remove"))add("warn","remove в авто-опции: предметы исчезнут незаметно. Используй шаг-прокладку с кнопкой",q,n.id);
     if(tgt===sid&&isAuto&&!dl)add("warn","Самоперезапуск шага без задержки (start+delay) уничтожает persist-label и зацикливает спавн",q,n.id)}
    if(["kill","collect","remove","place","breakblock","craft","consume"].includes(n.tag)&&a.count!==undefined&&a.count!==""&&(+a.count<=0||isNaN(+a.count)))add("error",`<${n.tag}>: count должен быть > 0`,q,n.id);
    if(n.tag==="complete"&&a.count&&a.quest)add("error","complete: count и quest/step взаимоисключающие",q,n.id);
    if(n.tag==="lerp"){const fr=n.children.find(c=>c.tag==="from"),to=n.children.find(c=>c.tag==="to");
     if(!fr||!to)add("error","lerp: нужны оба контейнера from и to",q,n.id);
     else for(const c of[fr,to])for(const rq of["rotation","scale","position"])if(!c.children.some(x=>x.tag===rq))add("error",`lerp/${c.tag}: нет <${rq}> — анимация не заработает`,q,c.id)}
   })}
 }
 const _plugSub=pluginExportSubdir();const _q0=qs[0]?.q;
 (function walkFolders(arr,path){for(const n of arr||[]){if(n.type==="folder"){const nm=String(n.name||"").trim();const full=path?path+"/"+nm:nm;const low=nm.toLowerCase(),fullLow=full.toLowerCase(),subLow=_plugSub.toLowerCase();if(low===subLow||fullLow===subLow||fullLow.startsWith(subLow+"/"))P.push({sev:"warn",msg:`Папка «${full}» использует зарезервированное имя «${_plugSub}» — оно используется для квестов плагинов при экспорте. Переименуйте папку, чтобы избежать конфликта.`,q:_q0?.id||"",file:full+"/",uid:n.id});walkFolders(n.children,full)}}})(proj().tree,"");
 const _seenPlugWarn=new Set();for(const r of ensureProjectPlugins(proj())){if(!r||!r.name||_seenPlugWarn.has(r.name))continue;_seenPlugWarn.add(r.name);if(!PLUGINS.find(x=>x.name===r.name))P.push({sev:"warn",msg:`Плагин «${r.name}» подключён к проекту, но не установлен локально — его квесты не будут добавлены в экспорт/синхронизацию, пока плагин не установлен.`,q:_q0?.id||"",file:"плагины",uid:null})}
 _valCache=P;return P}

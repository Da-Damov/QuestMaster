/* QuestForge perf bench (этап 0 плана оптимизации).
   Как использовать:
   1) bash scripts/prepare-web.sh (desktop) или QF_TARGET=android bash scripts/prepare-web.sh (mobile);
   2) открой dist/index.html в браузере/DevTools;
   3) вставь содержимое этого файла в консоль DevTools и дождись таблицы.
   Скрипт НИЧЕГО не сохраняет: не вызывает save(), не пишет localStorage; состояние S
   восстанавливается в конце. Результат — console.table + window.__QF_BENCH__.
   Для headless: скопируй dist/index.html во временный файл и допиши перед закрывающим body
   тег script с содержимым этого файла (без литерала закрывающего script в JS-комментарии!),
   затем chromium --headless --dump-dom … --virtual-time-budget=20000.
   Внимание: с --virtual-time-budget таймеры (performance.now/Date.now) виртуальные и могут
   показывать 0 — headless-прогон годится только для проверки выполнения; реальные цифры
   снимай в обычном Chromium/DevTools (или через CDP/Playwright без virtual time). */
(async () => {
  const sleep = ms => new Promise(r => setTimeout(r, ms));
  const raf = () => new Promise(r => requestAnimationFrame(r));
  const waitReady = async () => {
    for (let i = 0; i < 400; i++) {
      const grid = document.querySelector("#projGrid, #projList");
      if (typeof S !== "undefined" && S && Array.isArray(S.projects) && grid && grid.children.length) return;
      await sleep(25);
    }
    throw new Error("app not ready");
  };
  await waitReady();
  await raf(); await sleep(50);

  const med = a => a.slice().sort((x, y) => x - y)[Math.floor(a.length / 2)];
  const r2 = v => Math.round(v * 100) / 100;
  const measure = (fn, reps = 5) => {
    const ts = [];
    for (let i = 0; i < reps; i++) { const t0 = performance.now(); fn(); ts.push(performance.now() - t0); }
    return r2(med(ts));
  };

  const saved = {
    projects: S.projects, pid: S.pid, qid: S.qid, view,
    rtab: typeof ui.rtab !== "undefined" ? ui.rtab : undefined,
    mtab: typeof ui.mtab !== "undefined" ? ui.mtab : undefined,
    tq: ui.tq, pq: ui.pq
  };

  const baseProj = S.projects.find(p => p && allQuests(p.tree).length && !(p.plugins || []).length) ||
                   S.projects.find(p => p && allQuests(p.tree).length);
  if (!baseProj) throw new Error("no project with quests for bench");
  const baseQuest = allQuests(baseProj.tree)[0].q;
  const tplStep = clone(baseQuest.steps.find(s => s.tag === "step") || baseQuest.steps[0]);
  if (!tplStep) throw new Error("no step template");
  let seq = 0;
  const reid = n => { n.id = "b" + (++seq).toString(36); if (n.children) n.children.forEach(reid); };
  const countBlocks = steps => { let c = 0; walkBlk(steps, () => c++); return c; };
  const cloneStep = () => {
    const s = clone(tplStep); reid(s);
    if (s.attrs) s.attrs = Object.assign({}, s.attrs, { id: "bench_step_" + (++seq) });
    return s;
  };
  const mkQuest = (i, steps) => ({ id: "bq" + i, type: "quest", file: "Bench" + i + ".xml", title: "Квест " + i,
    npc: baseQuest.npc || "Wizard", daily: false, gate: null, music: "", steps });
  const mkProject = (label, nQuests, activeBlocks) => {
    const tree = [];
    for (let i = 0; i < nQuests; i++) {
      const steps = [];
      if (i === 0) { let guard = 0; while (countBlocks(steps) < activeBlocks && guard++ < 500) steps.push(cloneStep()); }
      else steps.push(cloneStep());
      tree.push(mkQuest(i, steps));
    }
    return { id: "bproj_" + label, name: "BENCH " + label, modified: Date.now(), plugins: [], tree };
  };

  const longText = "Длинный текст с маркером [FFAA00]цвет[-] и переносом\\n".repeat(250);
  const cases = [
    ["S (builtin)", baseProj, allQuests(baseProj.tree)[0].q.id, true],
    ["M (50q×~20blk)", mkProject("M", 50, 20), "bq0", true],
    ["L (200q×~100blk)", mkProject("L", 200, 100), "bq0", true]
  ];

  const rows = [];
  const result = {};
  try {
    for (const [name, proj, qid, isBuiltin] of cases) {
      S.projects = [proj]; S.pid = proj.id; S.qid = qid; view = "editor";
      renderAll(); await raf(); // warmup
      const act = activeQuest();
      const stepsCount = act ? countBlocks(act.steps) : 0;
      const ops = {
        renderAll: measure(() => renderAll(), 5),
        renderCanvas: measure(() => renderCanvas(), 3),
        renderTree: measure(() => renderTree(), 3),
        validate: measure(() => { _valCache = null; validate(); }, 3),
        snap: measure(() => snap(), 5),
        stringifyS: measure(() => JSON.stringify(S), 5),
        questXML: measure(() => questXML(act), 5),
        paintTextLong: measure(() => paintText(longText), 5),
        treeSearch: measure(() => { ui.tq = "Квест 1"; renderTree(); ui.tq = ""; renderTree(); }, 3)
      };
      if (typeof xmlTabHTML === "function") ops.xmlTabHTML = measure(() => xmlTabHTML(), 3);
      if (typeof renderRight === "function") {
        if (typeof ui.rtab !== "undefined") ui.rtab = "pal";
        ops.renderRightPal = measure(() => renderRight(), 3);
        if (typeof ui.rtab !== "undefined") {
          const oldShowXml = S.showXmlTab;
          S.showXmlTab = true; ui.rtab = "xml";
          ops.renderRightXml = measure(() => renderRight(), 3);
          ui.rtab = "pal"; S.showXmlTab = oldShowXml;
        }
      }
      result[name] = { blocks: stepsCount, quests: proj.tree.length, ops };
      for (const [op, ms] of Object.entries(ops)) rows.push({ case: name, blocks: stepsCount, op, ms });
      if (!isBuiltin) { S.projects = [proj]; } // keep next loop clean
    }
  } finally {
    S.projects = saved.projects; S.pid = saved.pid; S.qid = saved.qid; view = saved.view;
    if (typeof saved.rtab !== "undefined") ui.rtab = saved.rtab; else ui.rtab = "pal";
    if (typeof saved.mtab !== "undefined") ui.mtab = saved.mtab;
    ui.tq = saved.tq; ui.pq = saved.pq; _valCache = null; _aqHas = false;
    renderAll();
  }

  window.__QF_BENCH__ = result;
  console.log("QuestForge bench (ms, median):", result);
  console.table(rows);
  let pre = document.getElementById("qf-bench-out");
  if (!pre) { pre = document.createElement("pre"); pre.id = "qf-bench-out"; pre.hidden = true; document.body.appendChild(pre); }
  pre.textContent = JSON.stringify(result);
})();

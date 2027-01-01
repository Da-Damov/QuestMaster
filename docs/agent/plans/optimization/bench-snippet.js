/* QuestForge perf bench (этап 0 плана оптимизации).
   Как использовать:
   1) bash scripts/prepare-web.sh (desktop) или QF_TARGET=android bash scripts/prepare-web.sh (mobile);
   2) открой dist/index.html в браузере/DevTools;
   3) вставь содержимое этого файла в консоль DevTools и дождись таблицы.
   Скрипт НИЧЕГО не сохраняет: не вызывает save(), не пишет localStorage; состояние S
   восстанавливается в конце. Для замеров commit() save() временно подменяется на no-op,
   а syncFolder() — на мок window.QF.saveProjectFolder с восстановлением localStorage.
   Результат — console.table + window.__QF_BENCH__.
   Для headless с реальными таймерами удобнее CDP (Runtime.evaluate с awaitPromise),
   без --virtual-time-budget: виртуальное время обнуляет performance.now().
   Внимание: с --virtual-time-budget таймеры (performance.now/Date.now) виртуальные и могут
   показывать 0 — headless-прогон с ним годится только для проверки выполнения. */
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
  const measureAsync = async (fn, reps = 3) => {
    const ts = [];
    for (let i = 0; i < reps; i++) { const t0 = performance.now(); await fn(); ts.push(performance.now() - t0); }
    return r2(med(ts));
  };

  const saved = {
    projects: S.projects, pid: S.pid, qid: S.qid, view, sel,
    selIds: typeof selIds !== "undefined" ? selIds : undefined,
    selIdsCopy: typeof selIds !== "undefined" && selIds ? new Set(selIds) : null,
    rtab: typeof ui.rtab !== "undefined" ? ui.rtab : undefined,
    mtab: typeof ui.mtab !== "undefined" ? ui.mtab : undefined,
    sheet: typeof ui.sheet !== "undefined" ? ui.sheet : undefined,
    tq: ui.tq, pq: ui.pq, syms: ui.syms,
    undo: (typeof undoStack !== "undefined" ? undoStack.slice() : null),
    redo: (typeof redoStack !== "undefined" ? redoStack.slice() : null)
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

  const longText = "Длинный текст с маркером [FFAA00]цвет[-] и переносом\n".repeat(180);
  const cases = [
    ["S (builtin)", baseProj, allQuests(baseProj.tree)[0].q.id, true],
    ["M (50q×~20blk)", mkProject("M", 50, 20), "bq0", true],
    ["L (200q×~100blk)", mkProject("L", 200, 100), "bq0", true]
  ];

  const findFirstTextNode = (steps) => {
    let found = null;
    walkBlk(steps, n => { if (!found && n && TAGS[n.tag] && TAGS[n.tag].text) found = n; });
    return found;
  };

  const rows = [];
  const result = {};
  try {
    for (const [name, proj, qid] of cases) {
      S.projects = [proj]; S.pid = proj.id; S.qid = qid; view = "editor";
      if (typeof ui.rtab !== "undefined") ui.rtab = "pal";
      if (typeof ui.sheet !== "undefined") ui.sheet = false;
      if (typeof ui.mtab !== "undefined") ui.mtab = "canvas";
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
      /* Этап 1: реальный input-событийный путь поиска (после правки — дебаунс).
         На старом коде каждый dispatch синхронно делает renderTree. */
      {
        const tqInput = document.querySelector("#treeQ");
        if (tqInput) {
          const fireTq = val => { tqInput.value = val; tqInput.dispatchEvent(new Event("input", { bubbles: true })); };
          try { ops.treeSearchEvent = measure(() => fireTq("Квест 1"), 5); }
          catch (e) { ops.treeSearchEvent = "err: " + e.message; }
          fireTq("");
          if (typeof qfCancelIdle === "function") qfCancelIdle();
        }
      }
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

      /* commit() на правке атрибута/текста: save() на время замера — no-op,
         undo/redo и изменённые поля восстанавливаются, localStorage не трогается. */
      let attrKey = null, attrNode = null;
      if (act && act.steps && act.steps.length) {
        attrNode = act.steps[0];
        attrNode.attrs = attrNode.attrs || {};
        attrKey = Object.keys(attrNode.attrs)[0] || null;
        if (!attrKey) { attrKey = "__bench"; attrNode.attrs[attrKey] = "0"; }
        const oldSave = save;
        const oldVal = attrNode.attrs[attrKey];
        const oldUndoLen = undoStack.length, oldRedoLen = redoStack.length;
        const oldMod = proj.modified;
        save = () => {}; // не дебаунсим запись в localStorage/папку
        try {
          ops.commitAttr = measure(() => {
            commit(() => { attrNode.attrs[attrKey] = (attrNode.attrs[attrKey] === oldVal ? oldVal + "_b" : oldVal); });
            attrNode.attrs[attrKey] = oldVal;
            undoStack.length = oldUndoLen; redoStack.length = oldRedoLen; proj.modified = oldMod;
          }, 5);
          const textNode = findFirstTextNode(act.steps);
          if (textNode) {
            const oldText = textNode.text || "";
            ops.commitText = measure(() => {
              commit(() => { textNode.text = oldText + "!"; });
              textNode.text = oldText;
              undoStack.length = oldUndoLen; redoStack.length = oldRedoLen; proj.modified = oldMod;
            }, 5);
          }
          /* Этап 1: скоуп-коммиты (те же opts, что передают горячие change-обработчики).
             Для атрибута берём обычный не-id ключ: смена id шага в обработчике идёт
             через полный canvas (переписываются ссылки option/@to). */
          let genNode = null, genKey = null;
          walkBlk(act.steps, n => { if (!genNode && n.attrs) { const k = Object.keys(n.attrs).find(x => x !== "id"); if (k) { genNode = n; genKey = k; } } });
          if (genNode) {
            const genOld = genNode.attrs[genKey];
            try {
              ops.commitAttrScoped = measure(() => {
                commit(() => { genNode.attrs[genKey] = (genNode.attrs[genKey] === genOld ? genOld + "_s" : genOld); }, { block: genNode.id });
                genNode.attrs[genKey] = genOld;
                undoStack.length = oldUndoLen; redoStack.length = oldRedoLen; proj.modified = oldMod;
                if (typeof qfCancelIdle === "function") qfCancelIdle();
              }, 5);
            } catch (e) { ops.commitAttrScoped = "err: " + (e && e.message); }
          }
          const scopedTextNode = findFirstTextNode(act.steps);
          if (scopedTextNode) {
            const oldScopedText = scopedTextNode.text || "";
            try {
              ops.commitTextScoped = measure(() => {
                commit(() => { scopedTextNode.text = oldScopedText + "§"; }, { block: scopedTextNode.id });
                scopedTextNode.text = oldScopedText;
                undoStack.length = oldUndoLen; redoStack.length = oldRedoLen; proj.modified = oldMod;
                if (typeof qfCancelIdle === "function") qfCancelIdle();
              }, 5);
            } catch (e) { ops.commitTextScoped = "err: " + (e && e.message); }
          }
          if (typeof refreshBlock === "function") {
            try { ops.refreshBlock = measure(() => { refreshBlock(attrNode.id); }, 5); }
            catch (e) { ops.refreshBlock = "err: " + (e && e.message); }
          }
        } finally {
          save = oldSave;
          attrNode.attrs[attrKey] = oldVal;
          if (attrKey === "__bench") delete attrNode.attrs[attrKey];
          undoStack.length = oldUndoLen; redoStack.length = oldRedoLen; proj.modified = oldMod;
        }
      }

      /* Ввод в .tafront: событие input на длинном тексте (маркеры + переносы). */
      {
        const textNode = findFirstTextNode(act ? act.steps : []);
        const oldSel = sel;
        const oldSyms = ui.syms;
        ui.syms = false;
        sel = textNode ? { type: "block", id: textNode.id } : { type: "quest", id: act.id };
        if (typeof ui.rtab !== "undefined") ui.rtab = "ins";
        if (typeof ui.sheet !== "undefined") ui.sheet = true;
        try {
          if (typeof renderRight === "function") renderRight(); else renderAll();
          const ta = document.querySelector(".tafront");
          if (ta) {
            const base = longText;
            const shown = typeof stripMarkers === "function" ? stripMarkers(base) : base;
            const typed = shown + "a";
            ops.inputTafront = measure(() => {
              ta.dataset.raw = base;
              ta.value = typed;
              ta.setSelectionRange(typed.length, typed.length);
              ta.dispatchEvent(new Event("input", { bubbles: true }));
            }, 5);
          }
        } finally {
          sel = oldSel; ui.syms = oldSyms;
          if (typeof ui.rtab !== "undefined") ui.rtab = "pal";
          if (typeof ui.sheet !== "undefined") ui.sheet = false;
          renderAll();
        }
      }

      /* Кадр DnD: updateDrop (desktop) / updateTouchDrop (mobile). */
      {
        const dragFn = typeof updateDrop === "function" ? updateDrop :
                       typeof updateTouchDrop === "function" ? updateTouchDrop : null;
        if (dragFn && act && act.steps && act.steps.length) {
          const first = act.steps[0];
          const el = document.querySelector(`#canvas [data-uid="${first.id}"]`);
          const cv = document.querySelector("#canvas");
          const r = (el || cv || document.body).getBoundingClientRect();
          const x = r.left + Math.min(80, Math.max(10, r.width / 2));
          const y = r.top + Math.min(30, Math.max(5, r.height / 2));
          const oldDrag = typeof dragCtx !== "undefined" ? dragCtx : undefined;
          const oldTouch = typeof touchDrag !== "undefined" ? touchDrag : undefined;
          try {
            if (dragFn.name === "updateDrop" && typeof dragCtx !== "undefined") {
              dragCtx = { type: "blk", uid: first.id };
              if (typeof qfDragBuildCache === "function") dragCtx._cache = qfDragBuildCache(activeQuest());
            }
            if (dragFn.name === "updateTouchDrop" && typeof touchDrag !== "undefined") {
              touchDrag = { id: first.id, src: el, x0: x, y0: y, cx: x, cy: y, active: true, ghost: null, plan: null, lastKey: null, lastAfter: false };
              if (typeof qfTouchDragBuildCache === "function") touchDrag._cache = qfTouchDragBuildCache(activeQuest());
            }
            ops.dropFrame = measure(() => dragFn(x, y), 7);
            /* Этап 3: полный кадр DnD (код, без ожидания vsync). Desktop — реальный dragover + flush;
               Mobile — schedule + flush (TouchEvent синтетически хрупок в headless). */
            if (typeof updateDrop === "function" && typeof dragCtx !== "undefined" && typeof DragEvent !== "undefined") {
              dragCtx = { type: "blk", uid: first.id };
              if (typeof qfDragBuildCache === "function") dragCtx._cache = qfDragBuildCache(activeQuest());
              const target = el || cv || document.body;
              ops.dropFrameFull = measure(() => {
                target.dispatchEvent(new DragEvent("dragover", { clientX: x, clientY: y, bubbles: true, cancelable: true, dataTransfer: new DataTransfer() }));
                if (typeof flushDragOver === "function") flushDragOver();
              }, 7);
            } else if (typeof updateTouchDrop === "function" && typeof touchDrag !== "undefined") {
              touchDrag = { id: first.id, src: el, x0: x, y0: y, cx: x, cy: y, active: true, ghost: null, plan: null, lastKey: null, lastAfter: false };
              if (typeof qfTouchDragBuildCache === "function") touchDrag._cache = qfTouchDragBuildCache(activeQuest());
              ops.dropFrameFull = measure(() => {
                if (typeof scheduleTouchDragMove === "function") { scheduleTouchDragMove(x, y); if (typeof flushTouchDragMove === "function") flushTouchDragMove(); }
                else updateTouchDrop(x, y);
              }, 7);
            }
          } finally {
            if (typeof dragCtx !== "undefined") dragCtx = oldDrag;
            if (typeof touchDrag !== "undefined") touchDrag = oldTouch;
            if (typeof _dragOverRaf !== "undefined" && _dragOverRaf) { cancelAnimationFrame(_dragOverRaf); _dragOverRaf = 0; }
            if (typeof _dragOverXY !== "undefined") _dragOverXY = null;
            if (typeof dropLine !== "undefined" && dropLine) dropLine.hidden = true;
            document.querySelectorAll(".drop-inside").forEach(z => z.classList.remove("drop-inside"));
            if (typeof clearHints === "function") clearHints();
          }
        }
      }

      /* Запись в папку: syncProjectFolder с моком window.QF.saveProjectFolder. */
      if (typeof syncProjectFolder === "function") {
        const oldDir = proj.dir;
        proj.dir = proj.dir || "/mock/bench";
        const hadQF = !!window.QF;
        const oldQF = window.QF;
        const oldSaveFolder = window.QF && window.QF.saveProjectFolder;
        const oldDisk = proj.diskFiles ? proj.diskFiles.slice() : proj.diskFiles;
        const oldLs = localStorage.getItem(LS);
        let filesN = 0, dirsN = 0, staleN = 0;
        window.QF = window.QF || {};
        window.QF.saveProjectFolder = async (dir, files, dirs, stale) => {
          filesN = files.length; dirsN = dirs.length; staleN = stale.length;
        };
        try {
          ops.syncFolder = await measureAsync(async () => {
            proj.diskFiles = oldDisk ? oldDisk.slice() : oldDisk;
            await syncProjectFolder(proj);
          }, 3);
          ops.syncFolderFiles = filesN;
          ops.syncFolderDirs = dirsN;
          if (oldDisk === undefined) delete proj.diskFiles; else proj.diskFiles = oldDisk;
          if (oldLs === null) localStorage.removeItem(LS); else localStorage.setItem(LS, oldLs);
          if (hadQF) window.QF = oldQF; else delete window.QF;
          if (oldDir === undefined) delete proj.dir; else proj.dir = oldDir;
        } catch (e) {
          ops.syncFolder = "err: " + (e && e.message);
          try { if (oldDisk === undefined) delete proj.diskFiles; else proj.diskFiles = oldDisk; if (oldDir === undefined) delete proj.dir; else proj.dir = oldDir; } catch (_) {}
          if (hadQF) window.QF = oldQF; else delete window.QF;
        }
      }

      result[name] = { blocks: stepsCount, quests: proj.tree.length, ops };
      for (const [op, ms] of Object.entries(ops)) rows.push({ case: name, blocks: stepsCount, op, ms });
    }
  } finally {
    S.projects = saved.projects; S.pid = saved.pid; S.qid = saved.qid; view = saved.view;
    sel = saved.sel;
    if (typeof selIds !== "undefined") selIds = saved.selIdsCopy || saved.selIds;
    if (typeof saved.rtab !== "undefined") ui.rtab = saved.rtab; else if (typeof ui.rtab !== "undefined") ui.rtab = "pal";
    if (typeof saved.mtab !== "undefined") ui.mtab = saved.mtab;
    if (typeof saved.sheet !== "undefined") ui.sheet = saved.sheet;
    ui.tq = saved.tq; ui.pq = saved.pq; ui.syms = saved.syms;
    if (saved.undo && typeof undoStack !== "undefined") { undoStack.length = 0; undoStack.push(...saved.undo); }
    if (saved.redo && typeof redoStack !== "undefined") { redoStack.length = 0; redoStack.push(...saved.redo); }
    _valCache = null; _aqHas = false;
    renderAll();
  }

  window.__QF_BENCH__ = result;
  console.log("QuestForge bench (ms, median):", result);
  console.table(rows);
  let pre = document.getElementById("qf-bench-out");
  if (!pre) { pre = document.createElement("pre"); pre.id = "qf-bench-out"; pre.hidden = true; document.body.appendChild(pre); }
  pre.textContent = JSON.stringify(result);
})();

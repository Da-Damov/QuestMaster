/* Мост HTML → нативная оболочка. HTML не модифицируется. */
(() => {
  'use strict';
  const T = window.__TAURI__;

  /* 1. Перехват a.download: Android WebView и часть WebKitGTK его игнорируют. */
  const nativeSave = async (blob, name) => {
    if (!T?.dialog?.save || (!T?.fs?.writeFile && !T?.fs?.writeTextFile)) return false;
    const lower = String(name || '').toLowerCase();
    const filter = lower.endsWith('.zip')
      ? { name: 'ZIP', extensions: ['zip'] }
      : lower.endsWith('.json')
        ? { name: 'JSON', extensions: ['json'] }
        : { name: 'XML', extensions: ['xml'] };
    const path = await T.dialog.save({
      defaultPath: name,
      filters: [filter]
    });
    if (!path) return true;                       // пользователь отменил — это не ошибка
    if (lower.endsWith('.json') && T?.fs?.writeTextFile) {
      await T.fs.writeTextFile(path, await blob.text());
    } else {
      const buf = new Uint8Array(await blob.arrayBuffer());
      await T.fs.writeFile(path, buf);
    }
    return true;
  };

  const origClick = HTMLAnchorElement.prototype.click;
  HTMLAnchorElement.prototype.click = function () {
    if (this.download && this.href.startsWith('blob:')) {
      const name = this.download || 'file';
      fetch(this.href).then(r => r.blob()).then(async b => {
        const ok = await nativeSave(b, name).catch(() => false);
        if (!ok) origClick.call(this);            // фолбэк на обычное поведение
      });
      return;
    }
    return origClick.apply(this, arguments);
  };

  /* 2. Фолбэк для WebView без color-mix / calc внутри clip-path. */
  const supportsMix = CSS.supports('color', 'color-mix(in srgb, red, blue)');
  const supportsClipCalc = CSS.supports('clip-path', 'polygon(0 0, calc(100% - 3px) 0, 100% 100%)');

  if (!supportsMix) {
    const s = document.createElement('style');
    s.id = 'qf-compat-mix';
    s.textContent = `
.blk.hov{--cb:var(--c)}
.blk.hov>.shape>.bg{background-image:linear-gradient(rgba(255,255,255,.11),rgba(255,255,255,.11))}
.auto-opt>.shape>.bg{background:var(--c);background-image:repeating-linear-gradient(135deg,rgba(255,255,255,.16) 0 9px,rgba(255,255,255,0) 9px 18px)}
.auto-opt.hov>.shape>.bg{background-image:repeating-linear-gradient(135deg,rgba(255,255,255,.28) 0 9px,rgba(255,255,255,.12) 9px 18px)}
.mouth.drop-inside,.kids.drop-inside{background:rgba(255,170,0,.12)}
.empty{border-color:var(--dim)}
#dropLine{box-shadow:0 0 8px rgba(255,170,0,.6)}
.tafront::selection{background:rgba(255,170,0,.38)}`;
    document.head.appendChild(s);
  }

  if (!supportsClipCalc) {
    const s = document.createElement('style');
    s.id = 'qf-compat-clip';
    s.textContent = `.blk>.shape>.bg{clip-path:none!important;border-radius:8px}
.blk.c>.shape>.bg{border-radius:8px}
.blk{margin-bottom:2px!important}`;
    document.head.appendChild(s);
    console.warn('[QuestForge] WebView без calc() в clip-path: пазы блоков заменены скруглением.');
  }

  /* 3. Диагностика окружения — видна в консоли, не мешает работе. */
  console.info('[QuestForge] bridge', {
    tauri: !!T, colorMix: supportsMix, clipCalc: supportsClipCalc,
    ua: navigator.userAgent
  });

  /* 4. Доступ к папке проекта: импорт и запись XML обратно в выбранную папку. */
  if (T) {
    const dirSep = root => (root.includes('\\') && !root.includes('/') ? '\\' : '/');
    const absPath = (root, rel) => root.replace(/[\\/]+$/, '') + dirSep(root) +
      String(rel).split('/').filter(Boolean).join(dirSep(root));

    const pickImportFolder = async () => {
      if (!T?.dialog?.open || !T?.fs?.readDir || !T?.fs?.readTextFile) return null;
      const selected = await T.dialog.open({
        directory: true, multiple: false, recursive: true,
        title: 'Импорт проекта: выбери папку с квестами'
      });
      if (selected === null || selected === undefined || selected === '') return null;
      const root = typeof selected === 'string' ? selected : (selected.path || selected.file || '');
      if (!root) return null;
      const sep = dirSep(root);
      const clean = root.replace(/[\\/]+$/, '');
      const name = clean.split(/[\\/]/).filter(Boolean).pop() || 'Импортированный проект';
      const entries = [];
      const walk = async (abs, segs) => {
        const items = await T.fs.readDir(abs);
        for (const it of items || []) {
          const nm = it.name || String(it.path || '').split(/[\\/]/).filter(Boolean).pop();
          if (!nm) continue;
          const isDir = it.isDirectory === true || (it.isDirectory === undefined && Array.isArray(it.children));
          const child = abs.replace(/[\\/]+$/, '') + sep + nm;
          if (isDir) await walk(child, [...segs, nm]);
          else if (/\.xml$/i.test(nm)) {
            try { entries.push({ segments: [...segs, nm], text: await T.fs.readTextFile(child) }); } catch (e) {}
          }
        }
      };
      await walk(root, []);
      return { name, entries, dir: root };
    };

    const readPluginTree = async root => {
      if (!root || !T?.fs?.readDir || !T?.fs?.readTextFile) return [];
      const sep = dirSep(root);
      const entries = [];
      const walk = async (abs, segs) => {
        const items = await T.fs.readDir(abs);
        for (const it of items || []) {
          const nm = it.name || String(it.path || '').split(/[\\/]/).filter(Boolean).pop();
          if (!nm || nm.startsWith('.')) continue;
          const isDir = it.isDirectory === true || (it.isDirectory === undefined && Array.isArray(it.children));
          const child = abs.replace(/[\\/]+$/, '') + sep + nm;
          if (isDir) await walk(child, [...segs, nm]);
          else if (/\.(json|xml)$/i.test(nm)) {
            try { entries.push({ segments: [...segs, nm], text: await T.fs.readTextFile(child) }); } catch (e) {}
          }
        }
      };
      await walk(root, []);
      return entries;
    };

    const pickPluginsFolder = async () => {
      if (!T?.dialog?.open || !T?.fs?.readDir || !T?.fs?.readTextFile) return null;
      const selected = await T.dialog.open({
        directory: true, multiple: false, recursive: true,
        title: 'Импорт плагинов: выбери папку с плагинами'
      });
      if (selected === null || selected === undefined || selected === '') return null;
      const root = typeof selected === 'string' ? selected : (selected.path || selected.file || '');
      if (!root) return null;
      const clean = root.replace(/[\\/]+$/, '');
      const name = clean.split(/[\\/]/).filter(Boolean).pop() || 'Плагины';
      return { name, dir: root, entries: await readPluginTree(root) };
    };

    const readPluginsDir = async dir => {
      const root = String(dir || '');
      if (!root || !T?.fs?.readDir || !T?.fs?.readTextFile) return null;
      const clean = root.replace(/[\\/]+$/, '');
      const name = clean.split(/[\\/]/).filter(Boolean).pop() || 'Плагины';
      return { name, dir: root, entries: await readPluginTree(root) };
    };

    const saveProjectFolder = async (dir, files, dirs, stale) => {
      if (!dir || !T?.fs?.writeFile || !T?.fs?.mkdir) throw new Error('fs unavailable');
      for (const d of dirs || []) await T.fs.mkdir(absPath(dir, d), { recursive: true });
      const enc = new TextEncoder();
      for (const f of files || []) await T.fs.writeFile(absPath(dir, f.path), enc.encode(f.text));
      if (T.fs.remove) for (const s of stale || []) {
        try { await T.fs.remove(absPath(dir, s)); } catch (e) {}
      }
      return true;
    };

    const saveSettingsFile = async (name, text) => {
      if (!T?.dialog?.save || (!T?.fs?.writeFile && !T?.fs?.writeTextFile)) return false;
      const path = await T.dialog.save({
        defaultPath: name,
        filters: [{ name: 'JSON', extensions: ['json'] }]
      });
      if (!path) return true;
      const payload = String(text ?? '');
      if (T?.fs?.writeTextFile) await T.fs.writeTextFile(path, payload);
      else await T.fs.writeFile(path, new TextEncoder().encode(payload));
      return true;
    };

    window.QF = Object.assign(window.QF || {}, { pickImportFolder, saveProjectFolder, pickPluginsFolder, readPluginsDir, saveSettingsFile });
  }

  /* 5. Внешние ссылки не должны уводить из приложения. */
  document.addEventListener('click', e => {
    const a = e.target.closest?.('a[href^="http"]');
    if (a && !a.download) { e.preventDefault(); T?.shell?.open?.(a.href) ?? window.open(a.href, '_blank'); }
  }, true);
})();
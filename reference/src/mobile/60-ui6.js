/* СТАРТ */
(async function(){
 const loaded=load();const fresh=!loaded;S=loaded||seed();const hadSettingsSeen=typeof S.settingsSeen==="boolean";normalizeSettings();if(typeof qfUndoInit==="function")qfUndoInit(!!loaded);if(typeof qfInitThemeAuto==="function")qfInitThemeAuto();if(!fresh&&!hadSettingsSeen)S.settingsSeen=true;trashPurge();normalizeAllProjectPlugins();loadPluginRegistry();if(PLUGIN_DIR)reloadPluginsFromNative(false).catch(()=>{});
 await restoreCustomFonts();
 await applyFont(S.font||'JetBrainsMono NF',false);
 const fill=(id,arr)=>{$("#"+id).innerHTML=arr.map(v=>`<option value="${escA(v)}">`).join("")};
 fill("dl-mob",MOBS);fill("dl-item",ITEMS);fill("dl-recipe",RECIPES);fill("dl-color",COLORS);fill("dl-ui",UIIDS);fill("dl-music",MUSIC);
 $("#dl-npc").innerHTML=NPC.map(([k,ru])=>`<option value="${k}">${ru}</option>`).join("");
 restoreUiState();
 renderAll();
 if(fresh&&S.projects.length)toast("Встроенные проекты загружены. Всё сохраняется локально в браузере.");
  if(!NPC.length&&!MOBS.length&&!ITEMS.length&&!RECIPES.length)toast("Словари не загружены: пикеры будут пустыми");
 if(!S.settingsSeen){openSettings();}
})();

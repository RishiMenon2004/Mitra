/* =====================================================================
   10. INITIALIZE
   ===================================================================== */
updateApiStatusUI();
renderScenarioCards();
selectScenario(0);
setMode("live");
checkServerConfig();

// Live hot reload when running locally via server.js (skipped on file:// or production)
if (location.hostname === "localhost" || location.hostname === "127.0.0.1") {
  try {
    const es = new EventSource("/api/reload");
    es.onmessage = (e) => {
      if (e.data === "reload") location.reload();
    };
  } catch {}
}

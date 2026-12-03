/* =====================================================================
   3. STATE & DOM REFERENCES
   ===================================================================== */
const state = {
  mode: "live",              // "live" | "script"
  scenarioIndex: 0,
  // Scripted playback state
  shownCount: 0,
  isPlaying: false,
  speed: 1,
  playTimer: null,
  typingTimer: null,
  isTyping: false,
  // Live AI state (Google AI Studio / Gemini)
  liveHistory: [],           // [{ role: 'assistant'|'user', content: string, image?: { mimeType, data } }]
  liveBusy: false,
  linked: null,              // bank account linked during a Live Chat (see section 8)
  activeRM: null,            // e.g. "Snehal, FlexiLoans RM" once handed off, until RM hands back to Mitra
  // Stored Google AI Studio settings
  apiKey: localStorage.getItem("mitra_api_key") || "",
  model: localStorage.getItem("mitra_model") || "gemini-3.5-flash",
  hasServerKey: false
};

const $ = (id) => document.getElementById(id);
const els = {
  appShell: $("appShell"),
  phoneScreen: $("phoneScreen"),
  chatThemeBtn: $("chatThemeBtn"),
  themeSunIcon: $("themeSunIcon"),
  themeMoonIcon: $("themeMoonIcon"),
  chatBody: $("chatBody"),
  messagesContainer: $("messagesContainer"),
  headerSubtitle: $("headerSubtitle"),
  statusClock: $("statusClock"),
  langPill: $("langPill"),
  langPillText: $("langPillText"),
  chatInput: $("chatInput"),
  sendMicBtn: $("sendMicBtn"),
  micIcon: $("micIcon"),
  sendIcon: $("sendIcon"),
  attachBtn: $("attachBtn"),
  attachMenu: $("attachMenu"),
  photoUploadInput: $("photoUploadInput"),
  sourcesSheetBackdrop: $("sourcesSheetBackdrop"),
  sourcesSheetList: $("sourcesSheetList"),
  closeSourcesSheetBtn: $("closeSourcesSheetBtn"),
  emojiBtn: $("emojiBtn"),
  scenarioSection: $("scenarioSection"),
  scenarioGrid: $("scenarioGrid"),
  modeLiveBtn: $("modeLiveBtn"),
  modeScriptBtn: $("modeScriptBtn"),
  liveCard: $("liveCard"),
  scriptControlsCard: $("scriptControlsCard"),
  apiStatusDot: $("apiStatusDot"),
  apiStatusText: $("apiStatusText"),
  modelSelect: $("modelSelect"),
  refreshModelsBtn: $("refreshModelsBtn"),
  apiKeyRow: $("apiKeyRow"),
  apiKeyInput: $("apiKeyInput"),
  testKeyBtn: $("testKeyBtn"),
  testResultBanner: $("testResultBanner"),
  contextEditor: $("contextEditor"),
  liveRestartBtn: $("liveRestartBtn"),
  liveAiOpenerBtn: $("liveAiOpenerBtn"),
  prevBtn: $("prevBtn"),
  playPauseBtn: $("playPauseBtn"),
  nextBtn: $("nextBtn"),
  restartBtn: $("restartBtn"),
  progressLabel: $("progressLabel"),
  progressFill: $("progressFill"),
  mPrevBtn: $("mPrevBtn"),
  mPlayPauseBtn: $("mPlayPauseBtn"),
  mNextBtn: $("mNextBtn"),
  mRestartBtn: $("mRestartBtn"),
  mProgressLabel: $("mProgressLabel"),
  hidePanelBtn: $("hidePanelBtn"),
  showPanelFab: $("showPanelFab"),
  headerMenuBtn: $("headerMenuBtn"),
  headerBackBtn: $("headerBackBtn"),
  presenterPanel: $("presenterPanel"),
  drawerBackdrop: $("drawerBackdrop"),
  devSettings: $("devSettings"),
  bankFlow: $("bankFlow"),
  bankFlowBody: $("bankFlowBody"),
  bankFlowFooter: $("bankFlowFooter"),
  bankFlowTitle: $("bankFlowTitle"),
  bankFlowSub: $("bankFlowSub"),
  bankFlowBack: $("bankFlowBack"),
  bankFlowClose: $("bankFlowClose")
};

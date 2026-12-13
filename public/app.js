/* ============================================================================
   SUSKA HAFIDZ v2 — Mobile-First + Desktop-Pro Frontend
   OTP 6 Digit • Studio Rekam Sapaan • Mushaf Digital • Kartu Setoran PDF (KRS)
   ============================================================================ */

const STATE = {
  token: localStorage.getItem("shf_token") || null,
  user: null,
  progres: null,
  badges: [],
  antreanMenunggu: 0,
  fakultas: [],
  musyrifList: [],
  surahList: [],
  mySetoranList: [],
  surahFilter: "all",
  surahQuery: "",
  msrStatusFilter: "all",
  admRoleFilter: "all",
  admUsersCache: [],
  voiceEnabled: localStorage.getItem("shf_voice") !== "off",
  currentMushafSurah: null,
  currentMushafAyat: [],
  mushafBlurMode: false,
  mushafShowTrans: true,
  arabFontScale: 1,
  playingAyatIndex: -1,
  autoPlaySequence: false,
  activeView: null,
  kartuZoomed: false,

  // Muraja'ah Hub state (Kuis Sambung Ayat + Target Khatam + Rapor Pribadi)
  murajaahSubtab: "quiz",
  ayatCache: {},
  quizSource: "random_all",
  quizCurrent: null,
  quizAnswered: false,
  quizShowTrans: false,
  quizScoreOk: 0,
  quizScoreTotal: 0,
  quizStreak: 0,
  targetOrder: "short",

  // OTP state
  pendingRegForm: null,
  otpExpiryTimer: null,
  otpResendTimer: null,
  otpDevCode: null,
  forgotDevCode: null,

  // Studio Rekam Sapaan state
  mediaRecorder: null,
  mediaStream: null,
  recChunks: [],
  recBlobUrl: null,
  recBase64: null,
  recInterval: null,
  recSeconds: 0,
  recAnimFrame: null,
  recAudioCtx: null,
};

const $ = (sel) => document.querySelector(sel);
const $$ = (sel) => Array.from(document.querySelectorAll(sel));

// ============================================================================
// CRISP UNIFIED SVG ICONS (Consistent Across Android, iOS & Desktop)
// ============================================================================
const ICONS = {
  home: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="m3 9 9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/><polyline points="9 22 9 12 15 12 15 22"/></svg>`,
  book: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M2 3h6a4 4 0 0 1 4 4v14a3 3 0 0 0-3-3H2z"/><path d="M22 3h-6a4 4 0 0 0-4 4v14a3 3 0 0 1 3-3h7z"/></svg>`,
  ticket: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M2 9a3 3 0 0 1 0 6v2a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2v-2a3 3 0 0 1 0-6V7a2 2 0 0 0-2-2H4a2 2 0 0 0-2 2Z"/><path d="M13 5v2"/><path d="M13 17v2"/><path d="M13 11v2"/></svg>`,
  trophy: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M6 9H4.5a2.5 2.5 0 0 1 0-5H6"/><path d="M18 9h1.5a2.5 2.5 0 0 0 0-5H18"/><path d="M4 22h16"/><path d="M10 14.66V17c0 .55-.47.98-.97 1.21C7.85 18.75 7 20.24 7 22"/><path d="M14 14.66V17c0 .55.47.98.97 1.21C16.15 18.75 17 20.24 17 22"/><path d="M18 2H6v7a6 6 0 0 0 12 0V2Z"/></svg>`,
  clipboard: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect width="8" height="4" x="8" y="2" rx="1" ry="1"/><path d="M16 4h2a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2h2"/><path d="M12 11h4"/><path d="M12 16h4"/><path d="M8 11h.01"/><path d="M8 16h.01"/></svg>`,
  chart: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><line x1="18" x2="18" y1="20" y2="10"/><line x1="12" x2="12" y1="20" y2="4"/><line x1="6" x2="6" y1="20" y2="14"/></svg>`,
  users: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M22 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/></svg>`,
  shield: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10"/></svg>`,
  volumeOn: `<svg class="ico-svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"/><path d="M15.54 8.46a5 5 0 0 1 0 7.07"/><path d="M19.07 4.93a10 10 0 0 1 0 14.14"/></svg>`,
  volumeOff: `<svg class="ico-svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"/><line x1="22" x2="16" y1="9" y2="15"/><line x1="16" x2="22" y1="9" y2="15"/></svg>`,
  sprout: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M7 20h10"/><path d="M10 20c5.5-2.5.8-6.4 3-10"/><path d="M9.5 9.4c1.1.8 1.8 2.2 2.3 3.7-2 .4-3.5.4-4.8-.3-1.2-.6-2.3-1.9-3-4.2 2.8-.5 4.4 0 5.5.8z"/><path d="M14.1 6a7 7 0 0 0-1.1 4c1.9-.1 3.3-.6 4.3-1.4 1-1 1.6-2.3 1.7-4.6-2.7.1-4 1-4.9 2z"/></svg>`,
  flame: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M8.5 14.5A2.5 2.5 0 0 0 11 12c0-1.38-.5-2-1-3-1.072-2.143-.224-4.054 2-6 .5 2.5 2 4.9 4 6.5 2 1.6 3 3.5 3 5.5a7 7 0 1 1-14 0c0-1.153.433-2.294 1-3a2.5 2.5 0 0 0 2.5 2.5z"/></svg>`,
  crown: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="m2 4 3 12h14l3-12-6 7-4-7-4 7-6-7zm3 16h14"/></svg>`,
  sparkles: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M9.937 15.5A2 2 0 0 0 8.5 14.063l-6.135-1.582a.5.5 0 0 1 0-.962L8.5 9.936A2 2 0 0 0 9.937 8.5l1.582-6.135a.5.5 0 0 1 .963 0L14.063 8.5A2 2 0 0 0 15.5 9.937l6.135 1.581a.5.5 0 0 1 0 .964L15.5 14.063a2 2 0 0 0-1.437 1.437l-1.582 6.135a.5.5 0 0 1-.963 0z"/></svg>`,
  award: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="8" r="6"/><path d="M15.477 12.89 17 22l-5-3-5 3 1.523-9.11"/></svg>`,
};

// ============================================================================
// 1. CHIME, SAPAAN SUARA (REKAMAN SENDIRI / AI OTOMATIS id-ID)
// ============================================================================
let chimeCtx = null;
function playChime(type = "welcome") {
  if (!STATE.voiceEnabled) return;
  try {
    const AudioContext = window.AudioContext || window.webkitAudioContext;
    if (!chimeCtx) chimeCtx = new AudioContext();
    if (chimeCtx.state === "suspended") chimeCtx.resume();

    const notes =
      type === "success"
        ? [523.25, 659.25, 783.99, 1046.5]
        : type === "tap"
        ? [587.33]
        : [392.0, 493.88, 587.33, 783.99];

    notes.forEach((freq, i) => {
      const osc = chimeCtx.createOscillator();
      const gain = chimeCtx.createGain();
      osc.type = "sine";
      osc.frequency.value = freq;
      const start = chimeCtx.currentTime + i * 0.085;
      gain.gain.setValueAtTime(0.001, start);
      gain.gain.exponentialRampToValueAtTime(0.07, start + 0.025);
      gain.gain.exponentialRampToValueAtTime(0.0001, start + 0.4);
      osc.connect(gain);
      gain.connect(chimeCtx.destination);
      osc.start(start);
      osc.stop(start + 0.44);
    });
  } catch (_) {}
}

let cachedIndonesianVoice = null;
function loadIndonesianVoice() {
  if (!("speechSynthesis" in window)) return null;
  const voices = window.speechSynthesis.getVoices() || [];
  cachedIndonesianVoice =
    voices.find((v) => /id[-_]ID/i.test(v.lang) && /google|gadis|damayanti|ardi/i.test(v.name)) ||
    voices.find((v) => /^id/i.test(v.lang)) ||
    voices.find((v) => /indonesia/i.test(v.name)) ||
    null;
  return cachedIndonesianVoice;
}
if ("speechSynthesis" in window) {
  loadIndonesianVoice();
  window.speechSynthesis.onvoiceschanged = loadIndonesianVoice;
}

function setSpeakingUI(isSpeaking) {
  const eq = $("#welcome-eq");
  const orb = $("#voice-orb-box");
  const txt = $("#voice-status-txt");
  if (eq) eq.classList.toggle("active", isSpeaking);
  if (orb) orb.classList.toggle("speaking", isSpeaking);
  if (txt) txt.textContent = isSpeaking ? "Menyapa..." : "Putar Sapaan";
}

function buildGreetingText(user) {
  const nama = user?.nama_lengkap || "Sahabat";
  if (user?.role === "musyrif") {
    const q = STATE.antreanMenunggu || 0;
    const extra = q > 0 ? `Saat ini ada ${q} antrean setoran mahasiswa yang menunggu penilaian Anda.` : "Semua antrean setoran saat ini sudah tertangani.";
    return `Halo ${nama}, selamat datang di Suska Hafidz. ${extra}`;
  }
  if (user?.role === "admin") {
    return `Halo ${nama}, selamat datang di panel admin Suska Hafidz. Semua sistem berjalan normal.`;
  }
  const lulus = STATE.progres?.total_surah_lulus || 0;
  return `Halo ${nama}, selamat datang di Suska Hafidz. Semangat menjaga hafalan Juz 30 hari ini! Progres Anda saat ini ${lulus} dari 37 surah.`;
}

const welcomeAudioPlayer = $("#welcome-audio-player");
if (welcomeAudioPlayer) {
  welcomeAudioPlayer.addEventListener("ended", () => setSpeakingUI(false));
  welcomeAudioPlayer.addEventListener("error", () => setSpeakingUI(false));
}

function stopWelcomeVoice() {
  if ("speechSynthesis" in window) window.speechSynthesis.cancel();
  if (welcomeAudioPlayer) {
    welcomeAudioPlayer.pause();
    welcomeAudioPlayer.currentTime = 0;
  }
  setSpeakingUI(false);
}

function speakWelcome(user, force = false) {
  if (!user) return;
  if (!STATE.voiceEnabled && !force) return;
  stopWelcomeVoice();

  if (user.welcome_audio && welcomeAudioPlayer) {
    try {
      welcomeAudioPlayer.src = user.welcome_audio;
      setSpeakingUI(true);
      welcomeAudioPlayer.play().catch(() => {
        setSpeakingUI(false);
        speakTTSFallback(user);
      });
      return;
    } catch (_) {
      setSpeakingUI(false);
    }
  }
  speakTTSFallback(user);
}

function speakTTSFallback(user) {
  if (!("speechSynthesis" in window)) return;
  try {
    const utter = new SpeechSynthesisUtterance(buildGreetingText(user));
    const voice = loadIndonesianVoice();
    if (voice) utter.voice = voice;
    utter.lang = "id-ID";
    utter.rate = 0.98;
    utter.pitch = 1.03;
    utter.volume = 1;
    utter.onstart = () => setSpeakingUI(true);
    utter.onend = () => setSpeakingUI(false);
    utter.onerror = () => setSpeakingUI(false);
    setSpeakingUI(true);
    window.speechSynthesis.speak(utter);
    setTimeout(() => {
      if (!window.speechSynthesis.speaking) setSpeakingUI(false);
    }, 11000);
  } catch {
    setSpeakingUI(false);
  }
}

function updateVoiceModeIndicators() {
  const hasCustom = Boolean(STATE.user?.welcome_audio);
  const badge = $("#welcome-voice-badge");
  const sideMode = $("#sidebar-voice-mode");
  const studioMode = $("#studio-current-mode");
  const delBtn = $("#btn-rec-delete");

  if (badge) badge.textContent = hasCustom ? "Suara Pribadi" : "Suara Otomatis";
  if (sideMode) sideMode.textContent = hasCustom ? "Suara Sapaan Pribadi" : "Suara Sapaan Otomatis";
  if (studioMode) studioMode.textContent = hasCustom ? "Rekaman Pribadi ✓" : "Suara Otomatis";
  if (delBtn) delBtn.classList.toggle("hidden", !hasCustom);
}

function updateVoiceToggleUI() {
  const icon = $("#voice-icon");
  const lbl = $("#voice-label");
  if (icon) icon.innerHTML = STATE.voiceEnabled ? ICONS.volumeOn : ICONS.volumeOff;
  if (lbl) lbl.textContent = STATE.voiceEnabled ? "Suara Aktif" : "Suara Mati";
}

// ============================================================================
// 2. STUDIO REKAM SAPAAN MASUK (MEDIARECORDER + LIVE CANVAS VISUALIZER)
// ============================================================================
function drawIdleVisualizer() {
  const canvas = $("#rec-visualizer");
  if (!canvas) return;
  const ctx = canvas.getContext("2d");
  const w = canvas.width;
  const h = canvas.height;
  ctx.clearRect(0, 0, w, h);

  const bars = 42;
  const gap = w / bars;
  for (let i = 0; i < bars; i++) {
    const bh = 8 + Math.sin(i * 0.45) * 4;
    ctx.fillStyle = "rgba(52, 211, 153, 0.28)";
    ctx.fillRect(i * gap + 2, (h - bh) / 2, gap - 5, bh);
  }
}

function openVoiceStudio() {
  resetStudioState();
  const nama = STATE.user?.nama_lengkap || "Fulan";
  $("#studio-script-text").textContent = `"Halo ${nama}, selamat datang di SUSKA HAFIDZ! Semangat menjaga hafalan Juz 30 hari ini!"`;
  updateVoiceModeIndicators();
  openModal("modal-voice-studio");
  drawIdleVisualizer();
}

function stopMediaTracks() {
  if (STATE.recInterval) clearInterval(STATE.recInterval);
  if (STATE.recAnimFrame) cancelAnimationFrame(STATE.recAnimFrame);
  if (STATE.mediaStream) {
    STATE.mediaStream.getTracks().forEach((t) => t.stop());
    STATE.mediaStream = null;
  }
  if (STATE.recAudioCtx) {
    STATE.recAudioCtx.close().catch(() => {});
    STATE.recAudioCtx = null;
  }
}

function resetStudioState() {
  stopMediaTracks();
  STATE.mediaRecorder = null;
  STATE.recChunks = [];
  STATE.recBase64 = null;
  STATE.recSeconds = 0;
  if (STATE.recBlobUrl) {
    URL.revokeObjectURL(STATE.recBlobUrl);
    STATE.recBlobUrl = null;
  }
  $("#rec-timer").textContent = "00:00 / 00:12";
  $("#rec-state-badge").className = "status-badge badge-menunggu";
  $("#rec-state-badge").textContent = "SIAP MEREKAM";
  $("#btn-rec-start").classList.remove("hidden");
  $("#btn-rec-start").textContent = "Mulai Rekam";
  $("#btn-rec-stop").classList.add("hidden");
  $("#btn-rec-preview").classList.add("hidden");
  $("#btn-rec-save").classList.add("hidden");
}

async function startWelcomeRecording() {
  if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
    showToast("Mikrofon membutuhkan akses HTTPS atau localhost.", "error");
    return;
  }

  try {
    resetStudioState();
    const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
    STATE.mediaStream = stream;

    const mimeCandidates = ["audio/webm;codecs=opus", "audio/webm", "audio/mp4", "audio/ogg"];
    const mimeType = mimeCandidates.find((m) => window.MediaRecorder && MediaRecorder.isTypeSupported(m)) || "";

    const recorder = mimeType ? new MediaRecorder(stream, { mimeType }) : new MediaRecorder(stream);
    STATE.mediaRecorder = recorder;
    STATE.recChunks = [];

    recorder.ondataavailable = (e) => {
      if (e.data && e.data.size > 0) STATE.recChunks.push(e.data);
    };

    recorder.onstop = () => {
      stopMediaTracks();
      const blob = new Blob(STATE.recChunks, { type: recorder.mimeType || "audio/webm" });
      STATE.recBlobUrl = URL.createObjectURL(blob);

      const reader = new FileReader();
      reader.onloadend = () => { STATE.recBase64 = reader.result; };
      reader.readAsDataURL(blob);

      $("#rec-state-badge").className = "status-badge badge-lulus";
      $("#rec-state-badge").textContent = "REKAMAN SIAP ✓";
      $("#btn-rec-start").classList.remove("hidden");
      $("#btn-rec-start").textContent = "Rekam Ulang";
      $("#btn-rec-stop").classList.add("hidden");
      $("#btn-rec-preview").classList.remove("hidden");
      $("#btn-rec-save").classList.remove("hidden");
      drawIdleVisualizer();
    };

    const AudioContext = window.AudioContext || window.webkitAudioContext;
    const actx = new AudioContext();
    STATE.recAudioCtx = actx;
    const src = actx.createMediaStreamSource(stream);
    const analyser = actx.createAnalyser();
    analyser.fftSize = 128;
    src.connect(analyser);

    const freqData = new Uint8Array(analyser.frequencyBinCount);
    const canvas = $("#rec-visualizer");
    const ctx = canvas.getContext("2d");

    function renderWave() {
      STATE.recAnimFrame = requestAnimationFrame(renderWave);
      analyser.getByteFrequencyData(freqData);
      const w = canvas.width;
      const h = canvas.height;
      ctx.clearRect(0, 0, w, h);

      const count = 42;
      const gap = w / count;
      for (let i = 0; i < count; i++) {
        const val = freqData[i] || 0;
        const barH = Math.max(8, (val / 255) * (h - 14));
        const grad = ctx.createLinearGradient(0, (h - barH) / 2, 0, (h + barH) / 2);
        grad.addColorStop(0, "#fef08a");
        grad.addColorStop(0.5, "#f5c451");
        grad.addColorStop(1, "#34d399");
        ctx.fillStyle = grad;
        ctx.beginPath();
        if (ctx.roundRect) ctx.roundRect(i * gap + 2, (h - barH) / 2, gap - 5, barH, 4);
        else ctx.fillRect(i * gap + 2, (h - barH) / 2, gap - 5, barH);
        ctx.fill();
      }
    }
    renderWave();

    recorder.start();
    $("#rec-state-badge").className = "status-badge badge-revisi";
    $("#rec-state-badge").textContent = "● SEDANG MEREKAM...";
    $("#btn-rec-start").classList.add("hidden");
    $("#btn-rec-stop").classList.remove("hidden");

    STATE.recSeconds = 0;
    STATE.recInterval = setInterval(() => {
      STATE.recSeconds++;
      const s = String(STATE.recSeconds).padStart(2, "0");
      $("#rec-timer").textContent = `00:${s} / 00:12`;
      if (STATE.recSeconds >= 12) stopWelcomeRecording();
    }, 1000);
  } catch (err) {
    showToast("Izin mikrofon ditolak atau mikrofon tidak ditemukan.", "error");
    resetStudioState();
  }
}

function stopWelcomeRecording() {
  if (STATE.mediaRecorder && STATE.mediaRecorder.state === "recording") {
    STATE.mediaRecorder.stop();
  }
}

// ============================================================================
// 3. VISUAL ENGINES: CANVAS CONSTELLATION, SPOTLIGHT, HOLOGRAPHIC 3D, CONFETTI
// ============================================================================
function initBackgroundCanvas() {
  const canvas = $("#bg-canvas");
  if (!canvas) return;
  const ctx = canvas.getContext("2d");
  let w = (canvas.width = window.innerWidth);
  let h = (canvas.height = window.innerHeight);

  const count = w < 768 ? 24 : 58;
  const pointer = { x: -999, y: -999 };

  const particles = Array.from({ length: count }, () => ({
    x: Math.random() * w,
    y: Math.random() * h,
    vx: (Math.random() - 0.5) * 0.35,
    vy: (Math.random() - 0.5) * 0.35,
    r: Math.random() * 2 + 0.7,
    gold: Math.random() > 0.48,
    twinkle: Math.random() * Math.PI * 2,
  }));

  window.addEventListener("resize", () => {
    w = canvas.width = window.innerWidth;
    h = canvas.height = window.innerHeight;
    scaleKartuPreview();
  });
  window.addEventListener("mousemove", (e) => {
    pointer.x = e.clientX;
    pointer.y = e.clientY;
  });

  function draw() {
    ctx.clearRect(0, 0, w, h);
    for (let i = 0; i < particles.length; i++) {
      const p = particles[i];
      p.x += p.vx;
      p.y += p.vy;
      p.twinkle += 0.025;
      if (p.x < 0 || p.x > w) p.vx *= -1;
      if (p.y < 0 || p.y > h) p.vy *= -1;

      const dx = p.x - pointer.x;
      const dy = p.y - pointer.y;
      const dist = Math.hypot(dx, dy);
      if (dist < 120 && dist > 1) {
        p.x += (dx / dist) * 0.9;
        p.y += (dy / dist) * 0.9;
      }

      const alpha = 0.35 + Math.sin(p.twinkle) * 0.2;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
      ctx.fillStyle = p.gold ? `rgba(245, 196, 81, ${alpha})` : `rgba(52, 211, 153, ${alpha})`;
      ctx.fill();

      for (let j = i + 1; j < particles.length; j++) {
        const q = particles[j];
        const d = Math.hypot(p.x - q.x, p.y - q.y);
        if (d < 125) {
          ctx.beginPath();
          ctx.moveTo(p.x, p.y);
          ctx.lineTo(q.x, q.y);
          ctx.strokeStyle = `rgba(52, 211, 153, ${(1 - d / 125) * 0.11})`;
          ctx.lineWidth = 0.7;
          ctx.stroke();
        }
      }
    }
    requestAnimationFrame(draw);
  }
  draw();
}

function launchConfetti(amount = 85) {
  const canvas = $("#confetti-canvas");
  if (!canvas) return;
  const ctx = canvas.getContext("2d");
  canvas.width = window.innerWidth;
  canvas.height = window.innerHeight;
  const colors = ["#34d399", "#f5c451", "#10b981", "#fef08a", "#ffffff", "#38bdf8"];

  const pieces = Array.from({ length: amount }, () => ({
    x: canvas.width * (0.2 + Math.random() * 0.6),
    y: canvas.height * 0.28,
    vx: (Math.random() - 0.5) * 14,
    vy: Math.random() * -12 - 4,
    size: Math.random() * 7 + 4,
    color: colors[Math.floor(Math.random() * colors.length)],
    rot: Math.random() * 360,
    vrot: (Math.random() - 0.5) * 12,
    alpha: 1,
  }));

  let frame = 0;
  function step() {
    frame++;
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    let alive = false;
    for (const c of pieces) {
      c.x += c.vx;
      c.y += c.vy;
      c.vy += 0.35;
      c.rot += c.vrot;
      c.alpha -= 0.0085;
      if (c.alpha > 0) {
        alive = true;
        ctx.save();
        ctx.globalAlpha = Math.max(0, c.alpha);
        ctx.translate(c.x, c.y);
        ctx.rotate((c.rot * Math.PI) / 180);
        ctx.fillStyle = c.color;
        ctx.fillRect(-c.size / 2, -c.size / 2, c.size, c.size * 0.58);
        ctx.restore();
      }
    }
    if (alive && frame < 190) requestAnimationFrame(step);
    else ctx.clearRect(0, 0, canvas.width, canvas.height);
  }
  step();
}

function bindInteractiveEffects() {
  if (window.innerWidth < 768) return;

  $$(".spotlight-card").forEach((el) => {
    if (el.dataset.spotBound) return;
    el.dataset.spotBound = "1";
    el.addEventListener("mousemove", (e) => {
      const r = el.getBoundingClientRect();
      el.style.setProperty("--mx", `${e.clientX - r.left}px`);
      el.style.setProperty("--my", `${e.clientY - r.top}px`);
    });
  });

  $$(".holo-card").forEach((el) => {
    if (el.dataset.holoBound) return;
    el.dataset.holoBound = "1";
    el.addEventListener("mousemove", (e) => {
      const r = el.getBoundingClientRect();
      el.style.setProperty("--gx", `${((e.clientX - r.left) / r.width) * 100}%`);
      el.style.setProperty("--gy", `${((e.clientY - r.top) / r.height) * 100}%`);
    });
  });

  $$(".tilt-card").forEach((card) => {
    if (card.dataset.tiltBound) return;
    card.dataset.tiltBound = "1";
    card.addEventListener("mousemove", (e) => {
      const rect = card.getBoundingClientRect();
      const x = (e.clientX - rect.left) / rect.width - 0.5;
      const y = (e.clientY - rect.top) / rect.height - 0.5;
      card.style.transform = `perspective(800px) rotateX(${(-y * 6).toFixed(2)}deg) rotateY(${(x * 6).toFixed(2)}deg) translateY(-2px)`;
    });
    card.addEventListener("mouseleave", () => { card.style.transform = ""; });
  });
}

let typewriterTimer = null;
function animateTypewriter(el, text) {
  if (!el) return;
  if (typewriterTimer) clearInterval(typewriterTimer);
  el.textContent = "";
  let i = 0;
  typewriterTimer = setInterval(() => {
    el.textContent += text[i] || "";
    i++;
    if (i >= text.length) clearInterval(typewriterTimer);
  }, 20);
}

function animateNumber(el, target, suffix = "", decimals = 0) {
  if (!el) return;
  const dur = 680;
  const t0 = performance.now();
  function tick(now) {
    const p = Math.min(1, (now - t0) / dur);
    const eased = 1 - Math.pow(1 - p, 3);
    const val = Number(target || 0) * eased;
    el.textContent = (decimals ? val.toFixed(decimals) : Math.round(val)) + suffix;
    if (p < 1) requestAnimationFrame(tick);
  }
  requestAnimationFrame(tick);
}

// ============================================================================
// 4. API HELPER, TOAST & UTILS
// ============================================================================
function showToast(msg, type = "ok") {
  const box = $("#toast-container");
  if (!box) return;
  const div = document.createElement("div");
  div.className = `toast ${type === "error" ? "error" : type === "gold" ? "gold" : ""}`;
  div.textContent = msg;
  box.appendChild(div);
  setTimeout(() => {
    div.style.opacity = "0";
    div.style.transform = "translateX(30px)";
    div.style.transition = "all 0.28s ease";
    setTimeout(() => div.remove(), 290);
  }, 3800);
}

async function api(url, opts = {}) {
  const headers = { "Content-Type": "application/json", ...(opts.headers || {}) };
  if (STATE.token) headers.Authorization = `Bearer ${STATE.token}`;
  const res = await fetch(url, { ...opts, headers });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    if (res.status === 401 && STATE.token) logout(false);
    throw new Error(data.error || "Permintaan gagal diproses.");
  }
  return data;
}

function escapeHtml(str) {
  return String(str ?? "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
}

function formatDateID(iso) {
  if (!iso) return "-";
  try {
    return new Date(iso).toLocaleString("id-ID", { day: "2-digit", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit" });
  } catch {
    return iso;
  }
}

function formatShortDateID(iso) {
  if (!iso) return "";
  try {
    return new Date(iso).toLocaleDateString("id-ID", { day: "2-digit", month: "short", year: "2-digit" });
  } catch {
    return "";
  }
}

function formatFullDateTodayID() {
  return new Date().toLocaleDateString("id-ID", { day: "numeric", month: "long", year: "numeric" });
}

// ============================================================================
// 5. AUTH FLOW + 6-DIGIT OTP UX ENGINE
// ============================================================================
function showAuthPanel(panelName) {
  const showTabs = panelName === "login" || panelName === "register";
  $("#auth-tabs-wrap").classList.toggle("hidden", !showTabs);

  if (showTabs) {
    $$("[data-auth-tab]").forEach((b) => b.classList.toggle("active", b.dataset.authTab === panelName));
    $("#auth-tab-slider").classList.toggle("right", panelName === "register");
  }

  ["form-login", "form-register", "form-otp", "form-forgot"].forEach((id) => {
    $(`#${id}`).classList.toggle("active", id === `form-${panelName}`);
  });
}

function getOtpInputValue() {
  return $$(".otp-digit").map((i) => i.value.trim()).join("");
}

function clearOtpBoxes() {
  $$(".otp-digit").forEach((inp) => {
    inp.value = "";
    inp.classList.remove("filled");
  });
}

function fillOtpBoxes(code) {
  const digits = String(code || "").replace(/\D/g, "").slice(0, 6);
  const inputs = $$(".otp-digit");
  inputs.forEach((inp, idx) => {
    inp.value = digits[idx] || "";
    inp.classList.toggle("filled", Boolean(digits[idx]));
  });
  if (digits.length > 0) inputs[Math.min(digits.length - 1, 5)].focus();
}

function startOtpTimers(expirySec = 300) {
  if (STATE.otpExpiryTimer) clearInterval(STATE.otpExpiryTimer);
  if (STATE.otpResendTimer) clearInterval(STATE.otpResendTimer);

  let rem = expirySec;
  const updateExp = () => {
    const m = String(Math.floor(rem / 60)).padStart(2, "0");
    const s = String(rem % 60).padStart(2, "0");
    $("#otp-expiry-timer").textContent = `${m}:${s}`;
  };
  updateExp();
  STATE.otpExpiryTimer = setInterval(() => {
    rem = Math.max(0, rem - 1);
    updateExp();
    if (rem === 0) clearInterval(STATE.otpExpiryTimer);
  }, 1000);

  let cool = 60;
  const btnResend = $("#btn-resend-otp");
  btnResend.disabled = true;
  btnResend.textContent = `Kirim ulang (${cool}d)`;
  STATE.otpResendTimer = setInterval(() => {
    cool--;
    if (cool <= 0) {
      clearInterval(STATE.otpResendTimer);
      btnResend.disabled = false;
      btnResend.textContent = "Kirim ulang kode";
    } else {
      btnResend.textContent = `Kirim ulang (${cool}d)`;
    }
  }, 1000);
}

function initOtpBoxesBehavior() {
  const inputs = $$(".otp-digit");
  inputs.forEach((inp, idx) => {
    inp.addEventListener("input", (e) => {
      const val = e.target.value.replace(/\D/g, "");
      if (val.length > 1) {
        fillOtpBoxes(val);
        return;
      }
      inp.value = val;
      inp.classList.toggle("filled", Boolean(val));
      if (val && idx < 5) inputs[idx + 1].focus();
    });

    inp.addEventListener("keydown", (e) => {
      if (e.key === "Backspace" && !inp.value && idx > 0) inputs[idx - 1].focus();
    });

    inp.addEventListener("paste", (e) => {
      e.preventDefault();
      const pasted = (e.clipboardData || window.clipboardData).getData("text");
      fillOtpBoxes(pasted);
    });
  });
}

async function loadMetaFakultas() {
  try {
    const list = await api("/api/meta/fakultas");
    STATE.fakultas = list;
    const optsHtml = list.map((f) => `<option value="${f.id}">${escapeHtml(f.kode)} — ${escapeHtml(f.nama_fakultas)}</option>`).join("");
    $("#reg-fakultas").innerHTML = optsHtml;
    $("#adm-u-fakultas").innerHTML = `<option value="">-- Pilih Fakultas --</option>` + optsHtml;
  } catch {
    $("#reg-fakultas").innerHTML = `<option value="">Gagal memuat daftar fakultas</option>`;
  }
}

async function loadMetaMusyrif() {
  try {
    const list = await api("/api/meta/musyrif");
    STATE.musyrifList = list;
    const sel = $("#setor-musyrif");
    if (sel) {
      sel.innerHTML = list.length
        ? list.map((m) => `<option value="${m.id}">${escapeHtml(m.nama_lengkap)}</option>`).join("")
        : `<option value="">Otomatis (Musyrif Tersedia)</option>`;
    }
  } catch (_) {}
}

async function enterDashboard(shouldSpeak = true) {
  try {
    const me = await api("/api/auth/me");
    STATE.user = me.user;
    STATE.progres = me.progres;
    STATE.badges = me.badges || [];
    STATE.antreanMenunggu = me.antreanMenunggu || 0;

    $("#auth-screen").classList.add("hidden");
    $("#app-shell").classList.remove("hidden");

    renderHeaderAndSidebar();
    setupRoleNavigation();
    updateWelcomeBanner();
    updateVoiceModeIndicators();

    if (shouldSpeak) {
      playChime("welcome");
      setTimeout(() => speakWelcome(STATE.user), 360);
    }

    await loadMetaMusyrif();
    bindInteractiveEffects();
  } catch (err) {
    showToast(err.message, "error");
    logout(false);
  }
}

function logout(notify = true) {
  stopWelcomeVoice();
  stopQuranAudio();
  STATE.token = null;
  STATE.user = null;
  STATE.quizCurrent = null;
  STATE.quizScoreOk = 0;
  STATE.quizScoreTotal = 0;
  STATE.quizStreak = 0;
  if ($("#quiz-score-ok")) $("#quiz-score-ok").textContent = "0";
  if ($("#quiz-score-total")) $("#quiz-score-total").textContent = "0";
  if ($("#quiz-score-streak")) $("#quiz-score-streak").textContent = "0";
  localStorage.removeItem("shf_token");
  $("#app-shell").classList.add("hidden");
  $("#auth-screen").classList.remove("hidden");
  showAuthPanel("login");
  if (notify) showToast("Anda telah keluar dari akun.");
}

const VIEW_TITLES = {
  "view-mhs-beranda": "Beranda Mahasiswa",
  "view-mhs-surah": "Peta 37 Surah Juz 30",
  "view-mhs-setoran": "Riwayat & Tiket Setoran",
  "view-mhs-murajaah": "Ruang Muraja'ah & Evaluasi",
  "view-mhs-peringkat": "Pantauan Capaian Hafidz",
  "view-msr-antrean": "Antrean Penilaian Setoran",
  "view-adm-overview": "Statistik & Ringkasan Kampus",
  "view-adm-users": "Manajemen Pengguna",
  "view-adm-logs": "Riwayat Aktivitas Sistem",
};

function getTimeGreetingID() {
  const h = new Date().getHours();
  if (h >= 4 && h < 11) return "Selamat Pagi";
  if (h >= 11 && h < 15) return "Selamat Siang";
  if (h >= 15 && h < 18) return "Selamat Sore";
  return "Selamat Malam";
}

function renderHeaderAndSidebar() {
  const u = STATE.user;
  const roleLabel = u.role === "admin" ? "ADMIN SISTEM" : u.role === "musyrif" ? "MUSYRIF / DOSEN" : "MAHASISWA";
  $("#top-role-badge").textContent = roleLabel;
  $("#side-name").textContent = u.nama_lengkap;
  $("#side-meta").textContent = `${u.nim_nip}${u.kode_fakultas ? " • " + u.kode_fakultas : ""}`;

  // Tampilkan shortcut Kartu PDF di topbar & halaman 37 surah khusus mahasiswa
  const isMhs = u.role === "mahasiswa";
  $("#btn-topbar-kartu")?.classList.toggle("hidden", !isMhs);
  $("#btn-open-kartu-2")?.classList.toggle("hidden", !isMhs);

  const dateChip = $("#topbar-date-chip");
  if (dateChip) {
    dateChip.textContent = new Date().toLocaleDateString("id-ID", { weekday: "long", day: "numeric", month: "short", year: "numeric" });
  }
  const initials = u.nama_lengkap.split(" ").filter(Boolean).slice(0, 2).map((w) => w[0].toUpperCase()).join("");
  $("#side-avatar").textContent = initials || "SH";
}

function updateWelcomeBanner() {
  const u = STATE.user;
  animateTypewriter($("#welcome-headline"), `${getTimeGreetingID()}, ${u.nama_lengkap}!`);
  if (u.role === "mahasiswa") {
    const p = STATE.progres || {};
    $("#welcome-subchip").textContent = `Portal Mahasiswa • ${u.prodi || "UIN Suska Riau"}`;
    $("#welcome-subtext").textContent = `Progres Juz 30: ${p.total_surah_lulus || 0} dari 37 surah (${p.total_ayat_lulus || 0} dari 564 ayat).`;
  } else if (u.role === "musyrif") {
    $("#welcome-subchip").textContent = "Portal Pembimbing Tahfidz";
    $("#welcome-subtext").textContent = `Ada ${STATE.antreanMenunggu} antrean setoran mahasiswa yang menunggu penilaian Anda hari ini.`;
  } else {
    $("#welcome-subchip").textContent = "Pusat Kendali Administrator";
    $("#welcome-subtext").textContent = "Pantau statistik capaian hafalan seluruh fakultas dan kelola akun pengguna.";
  }
}

// ============================================================================
// 6. NAVIGATION & VIEWS (MAHASISWA, MUSYRIF, ADMIN)
// ============================================================================
const NAV_CONFIG = {
  mahasiswa: [
    { id: "view-mhs-beranda", icon: ICONS.home, label: "Beranda" },
    { id: "view-mhs-surah", icon: ICONS.book, label: "37 Surah" },
    { id: "view-mhs-setoran", icon: ICONS.ticket, label: "Setoran" },
    { id: "view-mhs-murajaah", icon: ICONS.sparkles, label: "Muraja'ah" },
  ],
  musyrif: [
    { id: "view-msr-antrean", icon: ICONS.clipboard, label: "Antrean" },
    { id: "view-mhs-surah", icon: ICONS.book, label: "Mushaf" },
    { id: "view-mhs-peringkat", icon: ICONS.trophy, label: "Peringkat" },
  ],
  admin: [
    { id: "view-adm-overview", icon: ICONS.chart, label: "Statistik" },
    { id: "view-adm-users", icon: ICONS.users, label: "Akun" },
    { id: "view-msr-antrean", icon: ICONS.clipboard, label: "Setoran" },
    { id: "view-adm-logs", icon: ICONS.shield, label: "Log" },
  ],
};

function setupRoleNavigation() {
  const items = NAV_CONFIG[STATE.user.role] || NAV_CONFIG.mahasiswa;
  $("#desktop-nav").innerHTML = items.map((it) => `<button type="button" class="nav-item" data-view="${it.id}">${it.icon}<span>${it.label}</span></button>`).join("");
  $("#mobile-nav").innerHTML = items.map((it) => `<button type="button" class="mob-nav-btn" data-view="${it.id}">${it.icon}<span>${it.label}</span></button>`).join("");
  $$("[data-view]").forEach((btn) => btn.addEventListener("click", () => switchView(btn.dataset.view)));
  switchView(items[0].id);
}

async function switchView(viewId) {
  stopQuranAudio();
  STATE.activeView = viewId;
  $$(".view-section").forEach((s) => s.classList.add("hidden"));
  const target = $(`#${viewId}`);
  if (target) target.classList.remove("hidden");
  $$("[data-view]").forEach((b) => b.classList.toggle("active", b.dataset.view === viewId));
  const titleEl = $("#topbar-page-title");
  if (titleEl) titleEl.textContent = VIEW_TITLES[viewId] || "SUSKA HAFIDZ";

  if (viewId === "view-mhs-beranda") await renderMhsBeranda();
  if (viewId === "view-mhs-surah") await loadAndRenderSurah();
  if (viewId === "view-mhs-setoran") await loadAndRenderMhsSetoran();
  if (viewId === "view-mhs-murajaah") await loadAndRenderMurajaah();
  if (viewId === "view-mhs-peringkat") await loadAndRenderLeaderboard();
  if (viewId === "view-msr-antrean") await loadAndRenderMusyrifQueue();
  if (viewId === "view-adm-overview") await loadAndRenderAdminOverview();
  if (viewId === "view-adm-users") await loadAndRenderAdminUsers();
  if (viewId === "view-adm-logs") await loadAndRenderAdminLogs();
  bindInteractiveEffects();
}

async function refreshMeData() {
  const me = await api("/api/auth/me");
  STATE.user = me.user;
  STATE.progres = me.progres;
  STATE.badges = me.badges || [];
  STATE.antreanMenunggu = me.antreanMenunggu || 0;
  updateVoiceModeIndicators();
}

async function renderMhsBeranda() {
  await refreshMeData();
  const u = STATE.user;
  const p = STATE.progres || {};

  $("#card-mhs-name").textContent = u.nama_lengkap;
  $("#card-mhs-detail").textContent = `NIM ${u.nim_nip} • ${u.kode_fakultas || "UIN Suska"} — ${u.prodi || "Mahasiswa"}`;

  const pct = Number(p.persen_surah || 0);
  const circle = $("#mhs-ring-circle");
  if (circle) {
    setTimeout(() => {
      circle.style.strokeDashoffset = 314.16 - (314.16 * Math.min(100, pct)) / 100;
    }, 90);
  }
  animateNumber($("#mhs-persen-surah"), pct, "%", 1);
  $("#mhs-surah-count").textContent = `${p.total_surah_lulus || 0} / 37`;
  $("#mhs-ayat-count").textContent = `${p.total_ayat_lulus || 0} / 564`;
  $("#mhs-avg-score").textContent = Number(p.rata_rata_nilai || 0).toFixed(1);
  $("#mhs-poin-total").textContent = u.poin_total || 0;
  $("#mhs-streak").textContent = `${u.streak_hari || 0} Hari`;

  const badgeIconMap = { sprout: ICONS.sprout, shield: ICONS.shield, flame: ICONS.flame, crown: ICONS.crown };
  $("#mhs-badges-grid").innerHTML = STATE.badges
    .map(
      (b) => `<div class="badge-item ${b.unlocked ? "unlocked" : ""}" title="${escapeHtml(b.deskripsi)}">
        ${badgeIconMap[b.ikon] || ICONS.award}
        <div><div style="font-weight:700">${escapeHtml(b.nama_badge)}</div><div style="font-size:0.66rem;color:var(--text-soft)">${b.unlocked ? "Terbuka ✓" : `Syarat ${b.syarat_surah} surah`}</div></div>
      </div>`
    )
    .join("");

  const list = await api("/api/setoran/saya");
  STATE.mySetoranList = list;
  renderSetoranList("#mhs-recent-setoran", list.slice(0, 4), true);

  if (STATE.surahList.length === 0) {
    STATE.surahList = await api("/api/surah");
    populateSurahDropdown();
  }
}

async function loadAndRenderSurah() {
  STATE.surahList = await api("/api/surah");
  populateSurahDropdown();
  renderSurahGrid();
}

function populateSurahDropdown() {
  const sel = $("#setor-surah");
  if (!sel) return;
  sel.innerHTML = STATE.surahList
    .map((s) => `<option value="${s.nomor_surah}" data-max="${s.jumlah_ayat}">${s.nomor_surah}. ${escapeHtml(s.nama_latin)} (${s.jumlah_ayat} ayat)</option>`)
    .join("");
  syncSetoranMaxAyat();
}

function syncSetoranMaxAyat() {
  const sel = $("#setor-surah");
  if (!sel || !sel.selectedOptions[0]) return;
  const max = Number(sel.selectedOptions[0].dataset.max || 1);
  $("#setor-mulai").value = 1;
  $("#setor-mulai").max = max;
  $("#setor-selesai").value = max;
  $("#setor-selesai").max = max;
}

function renderSurahGrid() {
  const grid = $("#surah-grid");
  if (!grid) return;
  const q = STATE.surahQuery.trim().toLowerCase();
  const filtered = STATE.surahList.filter((s) => {
    const matchQ = !q || s.nama_latin.toLowerCase().includes(q) || s.arti.toLowerCase().includes(q) || String(s.nomor_surah).includes(q);
    if (!matchQ) return false;
    if (STATE.surahFilter === "lulus") return s.status_saya === "lulus";
    if (STATE.surahFilter === "menunggu") return s.status_saya === "menunggu";
    if (STATE.surahFilter === "belum") return !s.status_saya || s.status_saya === "dibatalkan";
    return true;
  });

  if (!filtered.length) {
    grid.innerHTML = `<div class="empty-state">Tidak ada surah yang cocok dengan pencarian Anda.</div>`;
    return;
  }

  const isMhs = STATE.user.role === "mahasiswa";
  grid.innerHTML = filtered
    .map((s, idx) => {
      const st = s.status_saya;
      const badgeHtml =
        st === "lulus"
          ? `<span class="status-badge badge-lulus">✓ Lulus ${s.nilai_terbaik ? "(" + s.nilai_terbaik + ")" : ""}</span>`
          : st === "menunggu"
          ? `<span class="status-badge badge-menunggu">Menunggu</span>`
          : st === "revisi"
          ? `<span class="status-badge badge-revisi">Revisi</span>`
          : `<span class="muted-text" style="font-size:0.75rem">${s.jumlah_ayat} Ayat • ${s.tempat_turun}</span>`;

      return `<div class="surah-card ${st ? "status-" + st : ""}" style="animation-delay:${Math.min(idx * 18, 280)}ms">
        <div class="surah-card-top">
          <span class="surah-num-badge">${s.nomor_surah}</span>
          <span class="surah-arab">${escapeHtml(s.nama_arab)}</span>
        </div>
        <div><div class="surah-latin">${escapeHtml(s.nama_latin)}</div><div class="surah-arti">${escapeHtml(s.arti)}</div></div>
        <div>${badgeHtml}</div>
        <div class="surah-actions">
          <button type="button" class="btn btn-outline btn-sm" onclick="openMushaf(${s.nomor_surah})">Mushaf</button>
          ${isMhs ? `<button type="button" class="btn btn-gold-soft btn-sm" onclick="openSetoranForSurah(${s.nomor_surah})">Setor</button>` : `<button type="button" class="btn btn-primary btn-sm" onclick="openMushaf(${s.nomor_surah})">Audio</button>`}
        </div>
      </div>`;
    })
    .join("");
}

async function loadAndRenderMhsSetoran() {
  const list = await api("/api/setoran/saya");
  STATE.mySetoranList = list;
  renderSetoranList("#mhs-all-setoran", list, false);
}

function renderSetoranList(selector, list, compact = false) {
  const el = $(selector);
  if (!el) return;
  if (!list || !list.length) {
    el.innerHTML = `<div class="empty-state">Belum ada riwayat setoran. Klik <strong>Ajukan Setoran Baru</strong> untuk memulai!</div>`;
    return;
  }

  el.innerHTML = list
    .map((st, idx) => {
      const metodeLbl = st.metode === "audio_online" ? "Online / Tasmi'" : "Tatap Muka";
      const scoreHtml = st.nilai_akhir != null ? `<div class="score-pill"><strong>${st.nilai_akhir}</strong><span>${escapeHtml(st.predikat || "-")}</span></div>` : "";
      const cancelBtn = !compact && st.status === "menunggu" ? `<button type="button" class="btn btn-danger-soft btn-sm" onclick="batalSetoran('${st.id}')">Batalkan</button>` : "";

      return `<div class="item-card" style="animation-delay:${idx * 35}ms">
        <div class="item-main">
          <div class="item-title-row">
            <span class="card-chip" style="margin:0">${escapeHtml(st.kode_tiket)}</span>
            <span class="item-title">${st.nomor_surah}. ${escapeHtml(st.nama_latin)} (${escapeHtml(st.nama_arab)})</span>
            <span class="status-badge badge-${st.status}">${escapeHtml(st.status)}</span>
          </div>
          <div class="item-meta">Ayat ${st.ayat_mulai}–${st.ayat_selesai} • ${metodeLbl} • Musyrif: ${escapeHtml(st.nama_musyrif || "Menunggu")} • ${formatDateID(st.created_at)}</div>
          ${st.nilai_tajwid != null ? `<div class="item-meta" style="margin-top:4px;color:var(--emerald-bright)">Tajwid: ${st.nilai_tajwid} | Kelancaran: ${st.nilai_kelancaran} | Makhraj: ${st.nilai_makhraj}</div>` : ""}
          ${st.catatan_musyrif ? `<div class="item-note">${escapeHtml(st.catatan_musyrif)}</div>` : ""}
        </div>
        <div class="item-right">
          ${scoreHtml}
          <button type="button" class="btn btn-outline btn-sm" onclick="openMushaf(${st.nomor_surah})">Lihat Ayat</button>
          ${cancelBtn}
        </div>
      </div>`;
    })
    .join("");
}

window.batalSetoran = async function (id) {
  if (!confirm("Batalkan pengajuan setoran ini?")) return;
  try {
    const r = await api(`/api/setoran/${id}`, { method: "DELETE" });
    showToast(r.message);
    await loadAndRenderMhsSetoran();
  } catch (err) {
    showToast(err.message, "error");
  }
};

async function loadAndRenderLeaderboard() {
  const rows = await api("/api/leaderboard");
  const podiumEl = $("#leaderboard-podium");
  podiumEl.classList.toggle("has-3", rows.length >= 3);
  podiumEl.innerHTML = rows
    .slice(0, 3)
    .map(
      (r, idx) => `<div class="podium-card rank-${idx + 1}">
        <div class="podium-rank-badge">#${idx + 1}</div>
        <div style="font-weight:800;font-size:1rem">${escapeHtml(r.nama_lengkap)}</div>
        <div class="muted-text" style="font-size:0.78rem">${escapeHtml(r.kode_fakultas || "UIN Suska")} • ${escapeHtml(r.prodi || "")}</div>
        <div style="margin-top:10px;font-family:'Outfit',sans-serif;font-size:1.28rem;color:var(--gold-light);font-weight:900">${r.total_surah_lulus}/37 Surah</div>
        <div class="muted-text" style="font-size:0.76rem">${r.total_ayat_lulus} Ayat • ${r.poin_total || 0} Poin</div>
      </div>`
    )
    .join("");

  $("#leaderboard-list").innerHTML = rows
    .map(
      (r, idx) => `<div class="item-card">
        <div class="item-main">
          <div class="item-title-row">
            <span class="surah-num-badge">#${idx + 1}</span>
            <span class="item-title">${escapeHtml(r.nama_lengkap)}</span>
            <span class="card-chip" style="margin:0">${escapeHtml(r.kode_fakultas || "-")}</span>
          </div>
          <div class="item-meta">NIM ${escapeHtml(r.nim_nip)} • ${escapeHtml(r.prodi || "-")} • Rata-rata: ${r.rata_rata_nilai}</div>
        </div>
        <div class="item-right"><div class="score-pill"><strong>${r.total_surah_lulus}/37</strong><span>${r.persen_surah}% Juz 30</span></div></div>
      </div>`
    )
    .join("");
}

// ============================================================================
// 6B. RUANG MURAJA'AH MAHASISWA (KUIS SAMBUNG AYAT • TARGET KHATAM • RAPOR)
// ============================================================================
function getTargetStorageKey() {
  return `shf_target_date_${STATE.user?.id || "mhs"}`;
}

function addDaysIso(days) {
  const d = new Date();
  d.setDate(d.getDate() + Number(days || 30));
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

async function loadAndRenderMurajaah() {
  try {
    const [surahs, setorans] = await Promise.all([
      STATE.surahList.length ? Promise.resolve(STATE.surahList) : api("/api/surah"),
      api("/api/setoran/saya"),
    ]);
    STATE.surahList = surahs;
    STATE.mySetoranList = setorans;
    populateSurahDropdown();
    populateQuizSurahSelect();
    renderTargetKhatam();
    renderRaporPribadi();
    if (!STATE.quizCurrent) {
      await loadNextQuizQuestion();
    }
  } catch (err) {
    showToast(err.message, "error");
  }
}

function switchMurajaahSubtab(tab) {
  STATE.murajaahSubtab = tab;
  $$("#murajaah-subtabs .m-tab-btn").forEach((b) => b.classList.toggle("active", b.dataset.mtab === tab));
  ["quiz", "target", "rapor"].forEach((t) => {
    $(`#mtab-${t}`)?.classList.toggle("active", t === tab);
  });
  if (tab !== "quiz") stopQuranAudio();
  if (tab === "target") renderTargetKhatam();
  if (tab === "rapor") renderRaporPribadi();
}

function populateQuizSurahSelect() {
  const sel = $("#quiz-surah-select");
  if (!sel) return;
  const lulusCount = STATE.surahList.filter((s) => s.status_saya === "lulus").length;
  const sorted = [...STATE.surahList].sort((a, b) => a.nomor_surah - b.nomor_surah);
  const currentVal = STATE.quizSource || "random_all";

  sel.innerHTML =
    `<option value="random_all">Acak (Seluruh 37 Surah Juz 30)</option>` +
    `<option value="random_lulus">Acak (Surah Lulus Saya — ${lulusCount} surah)</option>` +
    `<optgroup label="Pilih Surah Tertentu">` +
    sorted
      .map(
        (s) =>
          `<option value="${s.nomor_surah}">${s.nomor_surah}. ${escapeHtml(s.nama_latin)} (${s.jumlah_ayat} ayat)${s.status_saya === "lulus" ? " ✓" : ""}</option>`
      )
      .join("") +
    `</optgroup>`;

  if ([...sel.options].some((o) => o.value === currentVal)) {
    sel.value = currentVal;
  }
}

async function fetchSurahAyatCached(nomorSurah) {
  const key = Number(nomorSurah);
  if (STATE.ayatCache[key]) return STATE.ayatCache[key];
  const data = await api(`/api/surah/${key}/ayat`);
  STATE.ayatCache[key] = data;
  return data;
}

function shuffleArr(arr) {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

async function loadNextQuizQuestion() {
  stopQuranAudio();
  STATE.quizAnswered = false;
  STATE.quizShowTrans = false;

  const grid = $("#quiz-options-grid");
  const fb = $("#quiz-feedback");
  const transEl = $("#quiz-prompt-trans");
  if (fb) fb.classList.add("hidden");
  if (transEl) transEl.classList.add("hidden");
  $("#quiz-prompt-arab").textContent = "Menyiapkan ayat...";
  if (grid) grid.innerHTML = `<div class="empty-state" style="grid-column:1/-1">Memuat pilihan sambung ayat...</div>`;

  if (!STATE.surahList.length) {
    STATE.surahList = await api("/api/surah");
  }

  let targetSurahNo = 78;
  const src = STATE.quizSource || "random_all";

  if (src === "random_lulus") {
    const lulusPool = STATE.surahList.filter((s) => s.status_saya === "lulus" && s.jumlah_ayat >= 3);
    if (lulusPool.length > 0) {
      targetSurahNo = lulusPool[Math.floor(Math.random() * lulusPool.length)].nomor_surah;
    } else {
      showToast("Belum ada surah lulus, otomatis memakai soal acak Juz 30.", "gold");
      const allPool = STATE.surahList.filter((s) => s.jumlah_ayat >= 4);
      targetSurahNo = allPool[Math.floor(Math.random() * allPool.length)]?.nomor_surah || 78;
    }
  } else if (src === "random_all") {
    const allPool = STATE.surahList.filter((s) => s.jumlah_ayat >= 4);
    targetSurahNo = allPool[Math.floor(Math.random() * allPool.length)]?.nomor_surah || 78;
  } else {
    targetSurahNo = Number(src) || 78;
  }

  try {
    const data = await fetchSurahAyatCached(targetSurahNo);
    const ayats = data.ayat || [];
    if (ayats.length < 2) {
      $("#quiz-prompt-arab").textContent = "Data ayat tidak mencukupi.";
      return;
    }

    const promptIdx = Math.floor(Math.random() * (ayats.length - 1));
    const promptAyat = ayats[promptIdx];
    const correctAyat = ayats[promptIdx + 1];

    // Kumpulkan pengecoh dari surah yang sama terlebih dahulu
    let distractorPool = ayats.filter((_, i) => i !== promptIdx && i !== promptIdx + 1);

    // Jika surah sangat pendek (3–4 ayat seperti Al-Kautsar/Al-Asr), ambil pengecoh tambahan dari Al-Ikhlas/Al-Falaq/An-Nas
    if (distractorPool.length < 3) {
      const backupNo = targetSurahNo === 114 ? 113 : 114;
      const backupData = await fetchSurahAyatCached(backupNo).catch(() => null);
      if (backupData?.ayat) {
        distractorPool = distractorPool.concat(
          backupData.ayat.filter((a) => a.teks_arab !== correctAyat.teks_arab && a.teks_arab !== promptAyat.teks_arab)
        );
      }
    }

    const pickedDistractors = shuffleArr(distractorPool).slice(0, 3);
    const options = shuffleArr([
      { text: correctAyat.teks_arab, nomor: correctAyat.nomor_ayat, isCorrect: true },
      ...pickedDistractors.map((d) => ({ text: d.teks_arab, nomor: d.nomor_ayat, isCorrect: false })),
    ]);

    STATE.quizCurrent = {
      surah: data.surah,
      promptAyat,
      correctAyat,
      options,
    };

    $("#quiz-surah-chip").textContent = `${data.surah.nomor_surah}. ${data.surah.nama_latin.toUpperCase()} • AYAT ${promptAyat.nomor_ayat}`;
    $("#quiz-prompt-arab").textContent = promptAyat.teks_arab;
    $("#quiz-prompt-trans").textContent = `${promptAyat.teks_latin ? promptAyat.teks_latin + " — " : ""}"${promptAyat.terjemahan_id || ""}"`;
    $("#quiz-ask-label").textContent = `Pilih lanjutan ayat berikutnya (Ayat ${correctAyat.nomor_ayat}):`;

    const audioBtn = $("#btn-quiz-audio");
    if (audioBtn) audioBtn.classList.toggle("hidden", !promptAyat.audio_url);

    const letters = ["A", "B", "C", "D"];
    grid.innerHTML = options
      .map(
        (opt, i) => `<button type="button" class="quiz-opt-btn" data-opt-idx="${i}" onclick="answerQuizOption(${i})">
          <span class="quiz-opt-key">${letters[i]}</span>
          <span class="quiz-opt-arab">${escapeHtml(opt.text)}</span>
        </button>`
      )
      .join("");
  } catch (err) {
    $("#quiz-prompt-arab").textContent = "Gagal memuat soal latihan.";
    grid.innerHTML = `<div class="empty-state" style="grid-column:1/-1">${escapeHtml(err.message)}</div>`;
  }
}

window.answerQuizOption = function (optIdx) {
  if (STATE.quizAnswered || !STATE.quizCurrent) return;
  STATE.quizAnswered = true;
  STATE.quizScoreTotal++;

  const chosen = STATE.quizCurrent.options[optIdx];
  const btns = $$("#quiz-options-grid .quiz-opt-btn");
  btns.forEach((btn, i) => {
    btn.disabled = true;
    const opt = STATE.quizCurrent.options[i];
    if (opt.isCorrect) btn.classList.add("is-correct");
    else if (i === optIdx && !opt.isCorrect) btn.classList.add("is-wrong");
  });

  const fb = $("#quiz-feedback");
  if (chosen.isCorrect) {
    STATE.quizScoreOk++;
    STATE.quizStreak++;
    playChime("success");
    if (STATE.quizStreak > 0 && STATE.quizStreak % 5 === 0) launchConfetti(60);
    fb.className = "quiz-feedback ok";
    fb.textContent = `MasyaAllah, tepat! Lanjutan Ayat ${STATE.quizCurrent.promptAyat.nomor_ayat} adalah Ayat ${STATE.quizCurrent.correctAyat.nomor_ayat} Surah ${STATE.quizCurrent.surah.nama_latin}.`;
  } else {
    STATE.quizStreak = 0;
  if ($("#quiz-score-ok")) $("#quiz-score-ok").textContent = "0";
  if ($("#quiz-score-total")) $("#quiz-score-total").textContent = "0";
  if ($("#quiz-score-streak")) $("#quiz-score-streak").textContent = "0";
    fb.className = "quiz-feedback bad";
    fb.textContent = `Belum tepat — jawaban benar ditandai hijau (Ayat ${STATE.quizCurrent.correctAyat.nomor_ayat}). Coba muroja'ah lagi ya!`;
  }

  $("#quiz-score-ok").textContent = STATE.quizScoreOk;
  $("#quiz-score-total").textContent = STATE.quizScoreTotal;
  $("#quiz-score-streak").textContent = STATE.quizStreak;
};

function renderTargetKhatam() {
  const dateInput = $("#target-date-input");
  if (!dateInput) return;

  const minDate = addDaysIso(1);
  dateInput.min = minDate;

  let savedDate = localStorage.getItem(getTargetStorageKey());
  if (!savedDate || new Date(savedDate) <= new Date()) {
    savedDate = addDaysIso(30);
    localStorage.setItem(getTargetStorageKey(), savedDate);
  }
  dateInput.value = savedDate;

  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const tgt = new Date(savedDate + "T00:00:00");
  const diffDays = Math.max(1, Math.ceil((tgt - today) / (1000 * 60 * 60 * 24)));

  // Highlight preset button if matches roughly
  $$("#target-presets .filter-pill").forEach((b) => {
    b.classList.toggle("active", Math.abs(Number(b.dataset.days) - diffDays) <= 1);
  });

  const remaining = STATE.surahList.filter((s) => s.status_saya !== "lulus");
  const sisaSurah = remaining.length;
  const sisaAyat = remaining.reduce((acc, s) => acc + Number(s.jumlah_ayat || 0), 0);

  $("#tgt-sisa-surah").textContent = sisaSurah === 0 ? "Khatam ★" : `${sisaSurah} Surah`;
  $("#tgt-sisa-ayat").textContent = sisaSurah === 0 ? "Seluruh 564 ayat tuntas!" : `${sisaAyat} ayat tersisa`;
  $("#tgt-sisa-hari").textContent = `${diffDays} hari menuju target`;

  if (sisaSurah === 0) {
    $("#tgt-ayat-hari").textContent = "Muraja'ah";
    $("#tgt-pace-label").textContent = "Jaga Hafalan 37/37";
    $("#tgt-surah-minggu").textContent = "Tuntas";
  } else {
    const ayatPerDay = Math.max(1, Math.ceil(sisaAyat / diffDays));
    const surahPerWeek = Math.max(1, Math.ceil((sisaSurah / diffDays) * 7));
    $("#tgt-ayat-hari").textContent = `${ayatPerDay} ayat/hari`;
    $("#tgt-surah-minggu").textContent = `~${surahPerWeek} surah/mgg`;
    $("#tgt-pace-label").textContent =
      ayatPerDay <= 8 ? "Ritme Santai & Ringan" : ayatPerDay <= 20 ? "Ritme Ideal & Konsisten" : "Ritme Intensif";
  }

  const ordered = [...remaining].sort((a, b) =>
    STATE.targetOrder === "short" ? b.nomor_surah - a.nomor_surah : a.nomor_surah - b.nomor_surah
  );

  const listEl = $("#target-next-list");
  if (!ordered.length) {
    listEl.innerHTML = `<div class="empty-state">Alhamdulillah! Seluruh 37 surah Juz 30 sudah berstatus <strong>Lulus</strong>. Gunakan tab <strong>Kuis Ayat</strong> untuk menjaga kelancaran hafalan Anda.</div>`;
    return;
  }

  const ayatPerDaySafe = Math.max(1, Math.ceil(sisaAyat / diffDays));
  let cumAyat = 0;

  listEl.innerHTML = ordered
    .slice(0, 6)
    .map((s, idx) => {
      cumAyat += Number(s.jumlah_ayat || 0);
      const estDay = Math.min(diffDays, Math.max(1, Math.ceil(cumAyat / ayatPerDaySafe)));
      const stBadge =
        s.status_saya === "menunggu"
          ? `<span class="status-badge badge-menunggu">Menunggu</span>`
          : s.status_saya === "revisi"
          ? `<span class="status-badge badge-revisi">Revisi</span>`
          : `<span class="card-chip" style="margin:0">Hari ke-${estDay}</span>`;

      return `<div class="item-card" style="animation-delay:${idx * 30}ms">
        <div class="item-main">
          <div class="item-title-row">
            <span class="surah-num-badge">${s.nomor_surah}</span>
            <span class="item-title">${escapeHtml(s.nama_latin)} (${escapeHtml(s.nama_arab)})</span>
            ${stBadge}
          </div>
          <div class="item-meta">${s.jumlah_ayat} Ayat • ${escapeHtml(s.arti)} • ${escapeHtml(s.tempat_turun)}</div>
        </div>
        <div class="item-right">
          <button type="button" class="btn btn-outline btn-sm" onclick="openMushaf(${s.nomor_surah})">Mushaf</button>
          <button type="button" class="btn btn-gold-soft btn-sm" onclick="openSetoranForSurah(${s.nomor_surah})">Setor</button>
        </div>
      </div>`;
    })
    .join("");
}

function renderRaporPribadi() {
  const list = STATE.mySetoranList || [];
  const activeList = list.filter((s) => s.status !== "dibatalkan");
  const graded = activeList.filter((s) => s.nilai_tajwid != null && s.nilai_kelancaran != null && s.nilai_makhraj != null);

  const cntLulus = activeList.filter((s) => s.status === "lulus").length;
  const cntWait = activeList.filter((s) => s.status === "menunggu").length;
  const cntRev = activeList.filter((s) => s.status === "revisi").length;

  $("#rapor-cnt-total").textContent = activeList.length;
  $("#rapor-cnt-lulus").textContent = cntLulus;
  $("#rapor-cnt-wait").textContent = cntWait;
  $("#rapor-cnt-rev").textContent = cntRev;

  if (graded.length === 0) {
    ["tajwid", "kelancaran", "makhraj"].forEach((k) => {
      $(`#rapor-avg-${k}`).textContent = "-";
      $(`#rapor-fill-${k}`).style.width = "0%";
    });
    $("#rapor-avg-overall").textContent = "0.0";
    $("#rapor-predikat-badge").textContent = "Belum Dinilai";
    $("#rapor-insight-box").innerHTML =
      "Belum ada setoran yang dinilai Musyrif. Ajukan setoran pertama Anda untuk melihat analisis rata-rata Tajwid, Kelancaran, dan Makhraj secara pribadi.";
  } else {
    const avg = (arr) => arr.reduce((a, b) => a + Number(b || 0), 0) / arr.length;
    const avgT = avg(graded.map((s) => s.nilai_tajwid));
    const avgK = avg(graded.map((s) => s.nilai_kelancaran));
    const avgM = avg(graded.map((s) => s.nilai_makhraj));
    const avgAll = avg(graded.map((s) => s.nilai_akhir ?? (s.nilai_tajwid * 0.35 + s.nilai_kelancaran * 0.4 + s.nilai_makhraj * 0.25)));

    $("#rapor-avg-tajwid").textContent = avgT.toFixed(1);
    $("#rapor-fill-tajwid").style.width = `${Math.min(100, Math.round(avgT))}%`;
    $("#rapor-avg-kelancaran").textContent = avgK.toFixed(1);
    $("#rapor-fill-kelancaran").style.width = `${Math.min(100, Math.round(avgK))}%`;
    $("#rapor-avg-makhraj").textContent = avgM.toFixed(1);
    $("#rapor-fill-makhraj").style.width = `${Math.min(100, Math.round(avgM))}%`;

    $("#rapor-avg-overall").textContent = avgAll.toFixed(1);
    let pred = "Maqbul";
    if (avgAll >= 90) pred = "Mumtaz";
    else if (avgAll >= 80) pred = "Jayyid Jiddan";
    else if (avgAll >= 70) pred = "Jayyid";
    $("#rapor-predikat-badge").textContent = pred;

    const comps = [
      { name: "Tajwid", val: avgT },
      { name: "Kelancaran", val: avgK },
      { name: "Makharijul Huruf", val: avgM },
    ].sort((a, b) => b.val - a.val);

    const best = comps[0];
    const focus = comps[comps.length - 1];
    $("#rapor-insight-box").innerHTML =
      `Berdasarkan <strong>${graded.length} setoran</strong> yang dinilai: kekuatan utama Anda ada pada <strong>${best.name} (${best.val.toFixed(1)})</strong>. Untuk setoran berikutnya, fokus perkuat aspek <strong>${focus.name} (${focus.val.toFixed(1)})</strong>.`;
  }

  // Kumpulkan catatan evaluasi Musyrif (utamakan yang sudah dinilai atau punya catatan)
  const notes = activeList.filter((s) => s.catatan_musyrif && !s.catatan_musyrif.startsWith("[Catatan Mahasiswa]:"));
  const notesEl = $("#rapor-notes-list");
  if (!notes.length) {
    notesEl.innerHTML = `<div class="empty-state">Belum ada catatan koreksi dari Musyrif. Setiap masukan tajwid/makhraj setelah setoran dinilai akan otomatis terkumpul di sini.</div>`;
    return;
  }

  notesEl.innerHTML = notes
    .map(
      (st) => `<div class="item-card">
        <div class="item-main">
          <div class="item-title-row">
            <span class="surah-num-badge">${st.nomor_surah}</span>
            <span class="item-title">${escapeHtml(st.nama_latin)} (Ayat ${st.ayat_mulai}–${st.ayat_selesai})</span>
            <span class="status-badge badge-${st.status}">${escapeHtml(st.status)}</span>
          </div>
          <div class="item-meta">Musyrif: ${escapeHtml(st.nama_musyrif || "-")} • ${formatDateID(st.dinilai_at || st.created_at)}</div>
          <div class="item-note">${escapeHtml(st.catatan_musyrif)}</div>
        </div>
        <div class="item-right">
          ${st.nilai_akhir != null ? `<div class="score-pill"><strong>${st.nilai_akhir}</strong><span>${escapeHtml(st.predikat || "-")}</span></div>` : ""}
          <button type="button" class="btn btn-outline btn-sm" onclick="openMushaf(${st.nomor_surah})">Buka Mushaf</button>
        </div>
      </div>`
    )
    .join("");
}

// ============================================================================
// 7. KARTU KONTROL SETORAN JUZ 30 (KRS STYLE + DOWNLOAD PDF [Nama].pdf)
// ============================================================================
function getKartuPdfFilename() {
  const rawName = (STATE.user?.nama_lengkap || "Kartu Setoran").trim();
  const safeName = rawName.replace(/[<>:"/\\|?*]+/g, "").replace(/\s+/g, " ") || "Kartu Setoran";
  return `${safeName}.pdf`;
}

function buildVerificationMatrixSvg(seedStr) {
  let hash = 2166136261;
  for (let i = 0; i < seedStr.length; i++) {
    hash ^= seedStr.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  const cells = [];
  const size = 9;
  for (let r = 0; r < size; r++) {
    for (let c = 0; c < size; c++) {
      const isFinder =
        (r < 3 && c < 3) || (r < 3 && c >= size - 3) || (r >= size - 3 && c < 3);
      let filled = false;
      if (isFinder) {
        const lr = r < 3 ? r : r - (size - 3);
        const lc = c < 3 ? c : c - (size - 3);
        filled = lr === 0 || lr === 2 || lc === 0 || lc === 2 || (lr === 1 && lc === 1);
      } else {
        const bit = ((hash >>> ((r * 5 + c * 3) % 28)) ^ (r * 7 + c * 11)) & 1;
        filled = bit === 1;
      }
      if (filled) {
        cells.push(`<rect x="${c * 4 + 2}" y="${r * 4 + 2}" width="3.4" height="3.4" rx="0.6" fill="#064e3b"/>`);
      }
    }
  }
  return `<svg class="ks-qr-svg" viewBox="0 0 40 40" xmlns="http://www.w3.org/2000/svg">${cells.join("")}</svg>`;
}

function buildKartuSheetHtml(user, progres, surahList, setoranList) {
  const setoranBySurah = new Map();
  for (const st of setoranList || []) {
    const no = Number(st.nomor_surah);
    const existing = setoranBySurah.get(no);
    if (!existing) {
      setoranBySurah.set(no, st);
    } else if (st.status === "lulus" && existing.status !== "lulus") {
      setoranBySurah.set(no, st);
    } else if (st.status === "lulus" && existing.status === "lulus" && Number(st.nilai_akhir || 0) > Number(existing.nilai_akhir || 0)) {
      setoranBySurah.set(no, st);
    }
  }

  const latestMusyrif =
    (setoranList || []).find((s) => s.nama_musyrif)?.nama_musyrif ||
    STATE.musyrifList[0]?.nama_lengkap ||
    "Musyrif Pembimbing Tahfidz";

  const sorted = [...(surahList || [])].sort((a, b) => a.nomor_surah - b.nomor_surah);
  const leftList = sorted.slice(0, 19);
  const rightList = sorted.slice(19, 37);

  const totalLulus = Number(progres?.total_surah_lulus || sorted.filter((s) => s.status_saya === "lulus").length);
  const totalAyat = Number(progres?.total_ayat_lulus || 0);
  const persen = Math.min(100, Number(progres?.persen_surah || ((totalLulus / 37) * 100).toFixed(1)));
  const avgNilai = Number(progres?.rata_rata_nilai || 0).toFixed(1);
  const isKhatam = totalLulus >= 37;
  const cardCode = `SHF-${new Date().getFullYear()}-${String(user?.nim_nip || "000").slice(-6).toUpperCase()}`;

  const ringCirc = 150.8;
  const ringOffset = (ringCirc - (ringCirc * persen) / 100).toFixed(1);
  const qrSvg = buildVerificationMatrixSvg(`${cardCode}-${user?.nim_nip || ""}-${totalLulus}`);

  const renderSurahRow = (s) => {
    const st = s.status_saya;
    const rec = setoranBySurah.get(Number(s.nomor_surah));
    const tgl = rec ? formatShortDateID(rec.dinilai_at || rec.created_at) : "";
    let rowCls = "";
    let statusHtml = `<span class="ks-pill-empty"><span class="ks-box-empty"></span>Belum</span>`;

    if (st === "lulus") {
      rowCls = "is-lulus";
      const nilaiTxt = s.nilai_terbaik ? `${Number(s.nilai_terbaik).toFixed(0)}` : "Lulus";
      const predTxt = s.predikat_terbaik || (tgl ? tgl : "Tuntas");
      statusHtml = `<span class="ks-stamp-lulus"><b>✓ LULUS · ${escapeHtml(nilaiTxt)}</b><span>${escapeHtml(predTxt)}${tgl ? " · " + escapeHtml(tgl) : ""}</span></span>`;
    } else if (st === "menunggu") {
      rowCls = "is-menunggu";
      statusHtml = `<span class="ks-pill-wait">⏳ Antrean</span>`;
    } else if (st === "revisi") {
      rowCls = "is-revisi";
      statusHtml = `<span class="ks-pill-rev">↺ Revisi</span>`;
    }

    return `<div class="ks-tr ${rowCls}">
      <span class="ks-num">${s.nomor_surah}</span>
      <div class="ks-surah-name">
        <strong>${escapeHtml(s.nama_latin)}</strong>
        <small>${s.jumlah_ayat} ayat • ${escapeHtml(s.arti)}</small>
      </div>
      <span class="ks-arab">${escapeHtml(s.nama_arab)}</span>
      <div class="ks-status-cell">${statusHtml}</div>
    </div>`;
  };

  return `
  <div class="kartu-sheet" id="kartu-sheet-node">
    <span class="ks-corner tl"></span>
    <span class="ks-corner tr"></span>
    <span class="ks-corner bl"></span>
    <span class="ks-corner br"></span>

    <div class="ks-header">
      <div class="ks-crest">
        <strong>30</strong>
        <span>JUZ AMMA</span>
      </div>
      <div class="ks-kop">
        <div class="ks-kop-min">Kementerian Agama Republik Indonesia</div>
        <div class="ks-kop-univ">UIN SULTAN SYARIF KASIM RIAU</div>
        <div class="ks-kop-doc">KARTU KONTROL SETORAN HAFALAN JUZ 30 • SUSKA HAFIDZ</div>
      </div>
      <div class="ks-ring-box">
        <svg viewBox="0 0 60 60">
          <circle cx="30" cy="30" r="24" fill="none" stroke="rgba(255,255,255,0.16)" stroke-width="5" />
          <circle cx="30" cy="30" r="24" fill="none" stroke="#f4c95d" stroke-width="5" stroke-linecap="round" stroke-dasharray="${ringCirc}" stroke-dashoffset="${ringOffset}" />
        </svg>
        <div class="ks-ring-txt">
          <b>${totalLulus}/37</b>
          <span>${isKhatam ? "KHATAM" : `${Math.round(persen)}%`}</span>
        </div>
      </div>
    </div>

    <div class="ks-bio-card">
      <div class="ks-bio-grid">
        <div class="ks-bio-row"><span class="ks-bio-lbl">Nama Mahasiswa</span><span class="ks-bio-val">: ${escapeHtml(user?.nama_lengkap || "-")}</span></div>
        <div class="ks-bio-row"><span class="ks-bio-lbl">NIM</span><span class="ks-bio-val">: ${escapeHtml(user?.nim_nip || "-")}</span></div>
        <div class="ks-bio-row"><span class="ks-bio-lbl">Fakultas</span><span class="ks-bio-val">: ${escapeHtml(user?.nama_fakultas || user?.kode_fakultas || "UIN Suska Riau")}</span></div>
        <div class="ks-bio-row"><span class="ks-bio-lbl">Angkatan</span><span class="ks-bio-val">: ${escapeHtml(user?.angkatan || "-")}</span></div>
        <div class="ks-bio-row"><span class="ks-bio-lbl">Program Studi</span><span class="ks-bio-val">: ${escapeHtml(user?.prodi || "-")}</span></div>
        <div class="ks-bio-row"><span class="ks-bio-lbl">Rata-rata / Status</span><span class="ks-bio-val">: ${avgNilai} • ${isKhatam ? "KHATAM JUZ 30 ★" : "Aktif Setoran"}</span></div>
      </div>
      <div class="ks-bar-wrap">
        <div class="ks-bar-track"><div class="ks-bar-fill" style="width:${Math.max(persen, totalLulus > 0 ? 3 : 0)}%"></div></div>
        <div class="ks-bar-meta">${totalLulus}/37 Surah • ${totalAyat}/564 Ayat (${persen}%)</div>
      </div>
    </div>

    <div class="ks-columns">
      <div class="ks-col-table">
        <div class="ks-th">
          <span>No</span>
          <span>Surah (78–96)</span>
          <span style="text-align:right">Arab</span>
          <span>Status &amp; Nilai</span>
        </div>
        ${leftList.map(renderSurahRow).join("")}
      </div>

      <div class="ks-col-table">
        <div class="ks-th">
          <span>No</span>
          <span>Surah (97–114)</span>
          <span style="text-align:right">Arab</span>
          <span>Status &amp; Nilai</span>
        </div>
        ${rightList.map(renderSurahRow).join("")}
        <div class="ks-summary-slot ${isKhatam ? "khatam" : ""}">
          <b>${isKhatam ? "★ STATUS: KHATAM JUZ 30" : "TARGET CAPAIAN JUZ 30"}</b>
          <span>${isKhatam ? "Tuntas 37/37 Surah" : `Sisa ${Math.max(0, 37 - totalLulus)} Surah Lagi`}</span>
        </div>
      </div>
    </div>

    <div class="ks-footer">
      <div class="ks-verify-box">
        ${qrSvg}
        <div>
          <div class="ks-verify-code">ID: ${escapeHtml(cardCode)}</div>
          <div class="ks-legend">
            <span>✓ Lulus</span>
            <span>⏳ Antrean</span>
            <span>↺ Revisi</span>
            <span>☐ Belum</span>
          </div>
          <div class="ks-verify-note">
            Terverifikasi digital di Portal <strong>SUSKA HAFIDZ</strong> (${escapeHtml(formatFullDateTodayID())}).
          </div>
        </div>
      </div>

      <div class="ks-sign-col">
        <div class="ks-sign-role">Mahasiswa Pemegang Kartu,<br />&nbsp;</div>
        <div class="ks-sign-name">${escapeHtml(user?.nama_lengkap || "-")}</div>
        <div class="ks-sign-id">NIM. ${escapeHtml(user?.nim_nip || "-")}</div>
      </div>

      <div class="ks-sign-col">
        <svg class="ks-official-seal" viewBox="0 0 80 80" xmlns="http://www.w3.org/2000/svg">
          <circle cx="40" cy="40" r="36" fill="none" stroke="#059669" stroke-width="2" stroke-dasharray="3 2"/>
          <circle cx="40" cy="40" r="30" fill="none" stroke="#059669" stroke-width="1.3"/>
          <text x="40" y="34" text-anchor="middle" font-family="Outfit,sans-serif" font-size="8.5" font-weight="900" fill="#059669">SUSKA</text>
          <text x="40" y="44" text-anchor="middle" font-family="Outfit,sans-serif" font-size="8.5" font-weight="900" fill="#059669">HAFIDZ</text>
          <text x="40" y="53" text-anchor="middle" font-family="Outfit,sans-serif" font-size="5.5" font-weight="800" fill="#047857">UIN SUSKA RIAU</text>
        </svg>
        <div class="ks-sign-role">Pekanbaru, ${escapeHtml(formatFullDateTodayID())}<br />Musyrif / Pembimbing Tahfidz,</div>
        <div class="ks-sign-name">${escapeHtml(latestMusyrif)}</div>
        <div class="ks-sign-id">Pusat Tahfidz UIN Suska Riau</div>
      </div>
    </div>
  </div>`;
}

function scaleKartuPreview() {
  const modal = $("#modal-kartu");
  if (!modal || modal.classList.contains("hidden")) return;
  const viewport = $("#kartu-preview-viewport") || $(".kartu-preview-viewport");
  const frame = $("#kartu-preview-frame");
  const host = $("#kartu-preview-host");
  if (!viewport || !frame || !host) return;

  const pad = window.innerWidth <= 640 ? 20 : 28;
  const availW = Math.max(240, viewport.clientWidth - pad);
  const fitScale = Math.min(1, availW / 794);
  const scale = STATE.kartuZoomed ? Math.max(fitScale, window.innerWidth <= 640 ? 0.78 : 1) : fitScale;

  viewport.classList.toggle("zoomed", STATE.kartuZoomed && scale > fitScale);
  const zoomBtn = $("#btn-toggle-kartu-zoom");
  if (zoomBtn) zoomBtn.classList.toggle("hidden", fitScale >= 0.94);
  const zoomTxt = $("#btn-kartu-zoom-txt");
  if (zoomTxt) zoomTxt.textContent = STATE.kartuZoomed ? "Pas Layar" : "Perbesar";

  const sheet = host.querySelector(".kartu-sheet");
  const naturalH = sheet ? Math.max(1123, sheet.offsetHeight) : 1123;

  host.style.width = "794px";
  host.style.transform = `scale(${scale})`;
  frame.style.width = `${Math.round(794 * scale)}px`;
  frame.style.height = `${Math.round(naturalH * scale)}px`;
}

async function openKartuSetoranModal() {
  STATE.kartuZoomed = false;
  openModal("modal-kartu");
  const fileName = getKartuPdfFilename();
  $("#kartu-filename-label").textContent = fileName;
  $("#btn-download-kartu-txt").textContent = `Unduh ${fileName}`;
  $("#kartu-preview-host").innerHTML = `<div class="empty-state" style="width:794px;background:#08221c">Menyiapkan kartu kontrol 37 surah...</div>`;
  scaleKartuPreview();

  try {
    const [me, surahs, setorans] = await Promise.all([
      api("/api/auth/me"),
      api("/api/surah"),
      api("/api/setoran/saya"),
    ]);
    STATE.user = me.user;
    STATE.progres = me.progres;
    STATE.surahList = surahs;
    STATE.mySetoranList = setorans;

    const html = buildKartuSheetHtml(me.user, me.progres, surahs, setorans);
    $("#kartu-preview-host").innerHTML = html;
    $("#pdf-render-sandbox").innerHTML = html;

    const freshFileName = getKartuPdfFilename();
    $("#kartu-filename-label").textContent = freshFileName;
    $("#btn-download-kartu-txt").textContent = `Unduh ${freshFileName}`;

    requestAnimationFrame(() => {
      scaleKartuPreview();
      setTimeout(scaleKartuPreview, 160);
    });
    if (document.fonts && document.fonts.ready) {
      document.fonts.ready.then(() => scaleKartuPreview());
    }
  } catch (err) {
    $("#kartu-preview-host").innerHTML = `<div class="empty-state" style="width:794px">${escapeHtml(err.message)}</div>`;
    scaleKartuPreview();
  }
}

async function downloadKartuPdf() {
  const btn = $("#btn-download-kartu-pdf");
  const txt = $("#btn-download-kartu-txt");
  const fileName = getKartuPdfFilename();
  const sandboxSheet = $("#pdf-render-sandbox .kartu-sheet");

  if (!sandboxSheet) {
    showToast("Kartu sedang dimuat, tunggu sebentar...", "error");
    return;
  }

  if (typeof window.html2canvas !== "function" || !window.jspdf?.jsPDF) {
    showToast("Pustaka PDF sedang dimuat, membuka mode cetak langsung...", "gold");
    window.print();
    return;
  }

  btn.disabled = true;
  const prevText = txt.textContent;
  txt.textContent = "Membuat PDF...";

  try {
    if (document.fonts && document.fonts.ready) {
      await document.fonts.ready;
    }
    await new Promise((r) => setTimeout(r, 120));

    const canvas = await window.html2canvas(sandboxSheet, {
      scale: 2,
      useCORS: true,
      backgroundColor: "#fcfdfb",
      width: 794,
      windowWidth: 794,
      logging: false,
    });

    const imgData = canvas.toDataURL("image/jpeg", 0.96);
    const { jsPDF } = window.jspdf;
    const pdf = new jsPDF({ orientation: "portrait", unit: "mm", format: "a4", compress: true });

    const pageW = 210;
    const pageH = 297;
    const ratio = canvas.height / canvas.width;
    let renderW = pageW;
    let renderH = pageW * ratio;
    if (renderH > pageH) {
      renderH = pageH;
      renderW = pageH / ratio;
    }
    const offsetX = (pageW - renderW) / 2;

    pdf.addImage(imgData, "JPEG", offsetX, 0, renderW, renderH, undefined, "FAST");
    pdf.save(fileName);

    playChime("success");
    launchConfetti(80);
    showToast(`Berhasil mengunduh ${fileName}!`, "gold");
  } catch (err) {
    console.error("PDF export error:", err);
    showToast("Gagal membuat PDF otomatis, gunakan tombol Cetak Langsung.", "error");
  } finally {
    btn.disabled = false;
    txt.textContent = prevText;
  }
}

// ============================================================================
// 8. MUSHAF DIGITAL & AUDIO MURATTAL
// ============================================================================
const quranAudio = $("#quran-audio");

function stopQuranAudio() {
  STATE.autoPlaySequence = false;
  STATE.playingAyatIndex = -1;
  if (quranAudio) {
    quranAudio.pause();
    quranAudio.currentTime = 0;
  }
  $$(".ayat-card.playing").forEach((c) => c.classList.remove("playing"));
  const btn = $("#btn-play-all-ayat");
  if (btn) btn.textContent = "▶ Putar Semua";
}

window.openMushaf = async function (nomorSurah) {
  stopQuranAudio();
  openModal("modal-mushaf");
  $("#mushaf-title").textContent = "Memuat Surah...";
  $("#mushaf-ayat-list").innerHTML = `<div class="empty-state">Memuat ayat surah...</div>`;

  try {
    const data = await api(`/api/surah/${nomorSurah}/ayat`);
    STATE.currentMushafSurah = data.surah;
    STATE.currentMushafAyat = data.ayat || [];
    STATE.mushafBlurMode = false;

    $("#mushaf-badge").textContent = `SURAH KE-${data.surah.nomor_surah} • ${data.surah.tempat_turun.toUpperCase()}`;
    $("#mushaf-title").textContent = `${data.surah.nama_latin} (${data.surah.nama_arab})`;
    $("#mushaf-subtitle").textContent = `${data.surah.arti} • ${data.surah.jumlah_ayat} Ayat • Bobot ${data.surah.bobot_poin} Poin`;
    $("#btn-setor-from-mushaf").classList.toggle("hidden", STATE.user.role !== "mahasiswa");
    renderMushafAyatList();
  } catch (err) {
    $("#mushaf-ayat-list").innerHTML = `<div class="empty-state">${escapeHtml(err.message)}</div>`;
  }
};

function renderMushafAyatList() {
  const container = $("#mushaf-ayat-list");
  if (!STATE.currentMushafAyat.length) {
    container.innerHTML = `<div class="empty-state">Belum ada data ayat untuk surah ini.</div>`;
    return;
  }
  const fontPx = Math.round(30 * STATE.arabFontScale);
  container.innerHTML = STATE.currentMushafAyat
    .map(
      (a, idx) => `<div class="ayat-card" id="ayat-card-${idx}">
        <div class="ayat-top">
          <span class="ayat-num">Ayat ${a.nomor_ayat}</span>
          ${a.audio_url ? `<button type="button" class="btn btn-outline btn-sm" onclick="playSingleAyat(${idx})">▶ Putar Audio</button>` : ""}
        </div>
        <div class="ayat-arab ${STATE.mushafBlurMode ? "blurred" : ""}" style="font-size:${fontPx}px" onclick="this.classList.toggle('revealed')">
          ${escapeHtml(a.teks_arab)}
        </div>
        ${STATE.mushafShowTrans ? `<div class="ayat-latin">${escapeHtml(a.teks_latin || "")}</div><div class="ayat-indo">${escapeHtml(a.terjemahan_id || "")}</div>` : ""}
      </div>`
    )
    .join("");
}

window.playSingleAyat = function (idx, isAuto = false) {
  const ayat = STATE.currentMushafAyat[idx];
  if (!ayat || !ayat.audio_url) {
    showToast("Audio untuk ayat ini tidak tersedia.", "error");
    return;
  }
  STATE.autoPlaySequence = isAuto;
  STATE.playingAyatIndex = idx;
  $$(".ayat-card.playing").forEach((c) => c.classList.remove("playing"));
  const card = $(`#ayat-card-${idx}`);
  if (card) {
    card.classList.add("playing");
    card.scrollIntoView({ behavior: "smooth", block: "center" });
  }
  quranAudio.src = ayat.audio_url;
  quranAudio.play().catch(() => showToast("Gagal memutar audio murattal (cek koneksi internet).", "error"));
};

quranAudio.addEventListener("ended", () => {
  if (STATE.autoPlaySequence && STATE.playingAyatIndex + 1 < STATE.currentMushafAyat.length) {
    window.playSingleAyat(STATE.playingAyatIndex + 1, true);
  } else {
    stopQuranAudio();
  }
});

// ============================================================================
// 9. MUSYRIF & ADMIN VIEWS
// ============================================================================
async function loadAndRenderMusyrifQueue() {
  const qs = STATE.msrStatusFilter === "all" ? "" : `?status=${STATE.msrStatusFilter}`;
  const allRows = await api("/api/musyrif/setoran");
  animateNumber($("#msr-stat-menunggu"), allRows.filter((r) => r.status === "menunggu").length);
  animateNumber($("#msr-stat-lulus"), allRows.filter((r) => r.status === "lulus").length);
  animateNumber($("#msr-stat-revisi"), allRows.filter((r) => r.status === "revisi").length);

  const filtered = qs ? await api(`/api/musyrif/setoran${qs}`) : allRows;
  const container = $("#msr-setoran-list");
  if (!filtered.length) {
    container.innerHTML = `<div class="empty-state">Tidak ada data setoran pada kategori ini.</div>`;
    return;
  }

  container.innerHTML = filtered
    .map(
      (st, idx) => `<div class="item-card" style="animation-delay:${idx * 30}ms">
        <div class="item-main">
          <div class="item-title-row">
            <span class="card-chip" style="margin:0">${escapeHtml(st.kode_tiket)}</span>
            <span class="item-title">${escapeHtml(st.nama_mahasiswa)} (${escapeHtml(st.nim_nip)})</span>
            <span class="status-badge badge-${st.status}">${escapeHtml(st.status)}</span>
          </div>
          <div class="item-meta"><strong>${st.nomor_surah}. ${escapeHtml(st.nama_latin)}</strong> (Ayat ${st.ayat_mulai}–${st.ayat_selesai}) • ${escapeHtml(st.kode_fakultas || "-")} ${escapeHtml(st.prodi || "")} • ${st.metode === "audio_online" ? "Online" : "Tatap Muka"}</div>
          ${st.catatan_musyrif ? `<div class="item-note">${escapeHtml(st.catatan_musyrif)}</div>` : ""}
        </div>
        <div class="item-right">
          ${st.nilai_akhir != null ? `<div class="score-pill"><strong>${st.nilai_akhir}</strong><span>${escapeHtml(st.predikat)}</span></div>` : ""}
          <button type="button" class="btn btn-gold btn-sm" onclick='openNilaiModal(${JSON.stringify({
            id: st.id,
            kode_tiket: st.kode_tiket,
            nama_mahasiswa: st.nama_mahasiswa,
            nomor_surah: st.nomor_surah,
            nama_latin: st.nama_latin,
            ayat_mulai: st.ayat_mulai,
            ayat_selesai: st.ayat_selesai,
            nilai_tajwid: st.nilai_tajwid || 92,
            nilai_kelancaran: st.nilai_kelancaran || 92,
            nilai_makhraj: st.nilai_makhraj || 90,
            catatan_musyrif: st.catatan_musyrif || "",
            status: st.status === "revisi" ? "revisi" : "lulus",
          }).replace(/'/g, "&#39;")})'>Simak &amp; Nilai</button>
        </div>
      </div>`
    )
    .join("");
}

let activeNilaiSurahNo = 114;
window.openNilaiModal = function (st) {
  activeNilaiSurahNo = st.nomor_surah;
  $("#nilai-setoran-id").value = st.id;
  $("#nilai-tiket-chip").textContent = st.kode_tiket;
  $("#nilai-title").textContent = `${st.nama_mahasiswa} — ${st.nama_latin}`;
  $("#nilai-subtitle").textContent = `Surah ke-${st.nomor_surah} • Ayat ${st.ayat_mulai} s.d. ${st.ayat_selesai}`;
  $("#slider-tajwid").value = st.nilai_tajwid;
  $("#slider-kelancaran").value = st.nilai_kelancaran;
  $("#slider-makhraj").value = st.nilai_makhraj;
  $("#nilai-status").value = st.status;
  $("#nilai-catatan").value = st.catatan_musyrif || "";
  recalcPreviewNilai();
  openModal("modal-nilai");
};

function recalcPreviewNilai() {
  const t = Number($("#slider-tajwid").value);
  const k = Number($("#slider-kelancaran").value);
  const m = Number($("#slider-makhraj").value);
  $("#val-tajwid").textContent = t;
  $("#val-kelancaran").textContent = k;
  $("#val-makhraj").textContent = m;
  const akhir = (t * 0.35 + k * 0.4 + m * 0.25).toFixed(1);
  let pred = "Maqbul";
  if (akhir >= 90) pred = "Mumtaz";
  else if (akhir >= 80) pred = "Jayyid Jiddan";
  else if (akhir >= 70) pred = "Jayyid";
  $("#preview-nilai-akhir").textContent = akhir;
  $("#preview-predikat").textContent = pred;
}

async function loadAndRenderAdminOverview() {
  const data = await api("/api/admin/overview");
  const s = data.stats;
  animateNumber($("#adm-stat-mhs"), s.total_mahasiswa);
  animateNumber($("#adm-stat-msr"), s.total_musyrif);
  animateNumber($("#adm-stat-lulus"), s.setoran_lulus);
  animateNumber($("#adm-stat-avg"), s.rata_rata_kampus, "", 1);

  const maxScore = Math.max(1, ...data.fakultas.map((f) => Number(f.jumlah_mahasiswa) + Number(f.total_lulus)));
  $("#adm-fakultas-bars").innerHTML = data.fakultas
    .map((f) => {
      const totalActivity = Number(f.jumlah_mahasiswa) + Number(f.total_lulus);
      const pct = totalActivity > 0 ? Math.max(8, Math.min(100, Math.round((totalActivity / maxScore) * 100))) : 0;
      return `<div class="fak-row">
        <div class="fak-row-top">
          <div class="fak-name-wrap">
            <span class="fak-code-badge">${escapeHtml(f.kode)}</span>
            <span class="fak-fullname">${escapeHtml(f.nama_fakultas)}</span>
          </div>
          <span class="fak-stat-chip">${f.jumlah_mahasiswa} Mhs · ${f.total_lulus} Lulus</span>
        </div>
        <div class="fak-track"><div class="fak-fill" style="width:${pct}%"></div></div>
      </div>`;
    })
    .join("");
}

async function loadAndRenderAdminUsers() {
  STATE.admUsersCache = await api("/api/admin/users");
  renderAdminUsersList();
}

function renderAdminUsersList() {
  const list = STATE.admUsersCache.filter((u) => STATE.admRoleFilter === "all" || u.role === STATE.admRoleFilter);
  const el = $("#adm-users-list");
  if (!list.length) {
    el.innerHTML = `<div class="empty-state">Tidak ada akun pada peran ini.</div>`;
    return;
  }

  el.innerHTML = list
    .map(
      (u) => `<div class="item-card">
        <div class="item-main">
          <div class="item-title-row">
            <span class="card-chip" style="margin:0">${escapeHtml(u.role.toUpperCase())}</span>
            <span class="item-title">${escapeHtml(u.nama_lengkap)}</span>
            <span class="status-badge ${u.is_active ? "badge-lulus" : "badge-revisi"}">${u.is_active ? "Aktif" : "Nonaktif"}</span>
            ${u.email_verified ? `<span class="status-badge badge-lulus">✓ OTP</span>` : ""}
          </div>
          <div class="item-meta">${escapeHtml(u.nim_nip)} • ${escapeHtml(u.email)} ${u.kode_fakultas ? "• " + escapeHtml(u.kode_fakultas) : ""} ${u.role === "mahasiswa" ? `• Lulus ${u.total_surah_lulus}/37 surah` : ""}</div>
        </div>
        <div class="item-right">
          ${
            u.id !== STATE.user.id
              ? `<select class="btn btn-outline btn-sm" onchange="adminChangeRole('${u.id}', this.value)">
                  <option value="mahasiswa" ${u.role === "mahasiswa" ? "selected" : ""}>Mahasiswa</option>
                  <option value="musyrif" ${u.role === "musyrif" ? "selected" : ""}>Musyrif</option>
                  <option value="admin" ${u.role === "admin" ? "selected" : ""}>Admin</option>
                </select>
                <button type="button" class="btn ${u.is_active ? "btn-danger-soft" : "btn-primary"} btn-sm" onclick="adminToggleUser('${u.id}')">${u.is_active ? "Nonaktifkan" : "Aktifkan"}</button>`
              : `<span class="muted-text" style="font-size:0.78rem">(Akun Anda)</span>`
          }
        </div>
      </div>`
    )
    .join("");
}

window.adminToggleUser = async function (id) {
  try {
    const r = await api(`/api/admin/users/${id}/toggle`, { method: "PATCH" });
    showToast(r.message);
    await loadAndRenderAdminUsers();
  } catch (err) {
    showToast(err.message, "error");
  }
};

window.adminChangeRole = async function (id, role) {
  try {
    const r = await api(`/api/admin/users/${id}/role`, { method: "PATCH", body: JSON.stringify({ role }) });
    showToast(r.message, "gold");
    await loadAndRenderAdminUsers();
  } catch (err) {
    showToast(err.message, "error");
  }
};

async function loadAndRenderAdminLogs() {
  const logs = await api("/api/admin/logs");
  $("#adm-logs-list").innerHTML = logs.length
    ? logs
        .map(
          (l) => `<div class="log-row">
            <div class="log-main">
              <div class="log-top-line">
                <span class="log-action-pill">${escapeHtml(l.aksi)}</span>
                <span class="log-time-chip">${formatDateID(l.created_at)}</span>
              </div>
              <div class="log-detail-txt">${escapeHtml(l.detail)}</div>
              <div class="log-actor-txt">Oleh: ${escapeHtml(l.nama_lengkap || "Sistem")} (${escapeHtml(l.role || "-")})</div>
            </div>
          </div>`
        )
        .join("")
    : `<div class="empty-state">Belum ada log aktivitas.</div>`;
}

// ============================================================================
// 10. MODALS & ALL EVENT BINDINGS
// ============================================================================
function openModal(id) {
  const m = $(`#${id}`);
  if (m) {
    m.classList.remove("hidden");
    const card = m.querySelector(".modal-card");
    if (card) card.scrollTop = 0;
    document.body.classList.add("modal-open");
  }
}
function closeModal(id) {
  const m = $(`#${id}`);
  if (m) m.classList.add("hidden");
  if (id === "modal-mushaf") stopQuranAudio();
  if (id === "modal-voice-studio") stopMediaTracks();
  const anyOpen = $$(".modal-backdrop").some((el) => !el.classList.contains("hidden"));
  if (!anyOpen) document.body.classList.remove("modal-open");
}

window.openSetoranForSurah = async function (nomorSurah) {
  if (STATE.surahList.length === 0) {
    STATE.surahList = await api("/api/surah");
    populateSurahDropdown();
  }
  if (nomorSurah) $("#setor-surah").value = String(nomorSurah);
  syncSetoranMaxAyat();
  openModal("modal-setoran");
};

async function submitRegisterOtpRequest(payload) {
  const res = await api("/api/auth/register-request", {
    method: "POST",
    body: JSON.stringify(payload),
  });
  STATE.pendingRegForm = payload;
  STATE.otpDevCode = res.dev_otp || null;

  $("#otp-target-email").textContent = res.email;
  clearOtpBoxes();

  if (res.dev_otp) {
    $("#otp-dev-banner").classList.remove("hidden");
    $("#btn-autofill-otp").textContent = res.dev_otp;
  } else {
    $("#otp-dev-banner").classList.add("hidden");
  }

  showAuthPanel("otp");
  startOtpTimers(res.expires_in_sec || 300);
  playChime("tap");
  showToast(res.message, "gold");
  setTimeout(() => $(".otp-digit")?.focus(), 120);
}

function initEvents() {
  initOtpBoxesBehavior();

  // Auth Tabs & Panels
  $$("[data-auth-tab]").forEach((btn) => {
    btn.addEventListener("click", () => showAuthPanel(btn.dataset.authTab));
  });
  $("#btn-goto-forgot").addEventListener("click", () => {
    $("#forgot-step-2").classList.add("hidden");
    showAuthPanel("forgot");
  });
  $("#btn-forgot-back").addEventListener("click", () => showAuthPanel("login"));
  $("#btn-otp-back")?.addEventListener("click", () => showAuthPanel("register"));
  $("#btn-inline-register")?.addEventListener("click", () => showAuthPanel("register"));

  $$(".toggle-pass").forEach((btn) => {
    btn.addEventListener("click", () => {
      const inp = $(`#${btn.dataset.target}`);
      if (inp) inp.type = inp.type === "password" ? "text" : "password";
    });
  });

  // Login Submit
  $("#form-login").addEventListener("submit", async (e) => {
    e.preventDefault();
    const btn = $("#btn-login-submit");
    btn.disabled = true;
    try {
      const res = await api("/api/auth/login", {
        method: "POST",
        body: JSON.stringify({
          identifier: $("#login-identifier").value.trim(),
          password: $("#login-password").value,
        }),
      });
      STATE.token = res.token;
      localStorage.setItem("shf_token", res.token);
      launchConfetti(65);
      showToast(`Selamat datang kembali, ${res.user.nama_lengkap}!`, "gold");
      await enterDashboard(true);
    } catch (err) {
      showToast(err.message, "error");
    } finally {
      btn.disabled = false;
    }
  });

  // Register Step 1: Request OTP 6 Digit
  $("#form-register").addEventListener("submit", async (e) => {
    e.preventDefault();
    const btn = $("#btn-reg-submit");
    btn.disabled = true;
    try {
      const payload = {
        nim_nip: $("#reg-nim").value.trim(),
        angkatan: Number($("#reg-angkatan").value),
        nama_lengkap: $("#reg-nama").value.trim(),
        email: $("#reg-email").value.trim(),
        fakultas_id: Number($("#reg-fakultas").value),
        prodi: $("#reg-prodi").value.trim(),
        password: $("#reg-password").value,
      };
      await submitRegisterOtpRequest(payload);
    } catch (err) {
      showToast(err.message, "error");
    } finally {
      btn.disabled = false;
    }
  });

  $("#btn-autofill-otp").addEventListener("click", () => {
    if (STATE.otpDevCode) {
      fillOtpBoxes(STATE.otpDevCode);
      playChime("tap");
    }
  });

  $("#btn-resend-otp").addEventListener("click", async () => {
    if (!STATE.pendingRegForm) return;
    try {
      await submitRegisterOtpRequest(STATE.pendingRegForm);
    } catch (err) {
      showToast(err.message, "error");
    }
  });

  // Register Step 2: Verify 6-Digit OTP
  $("#form-otp").addEventListener("submit", async (e) => {
    e.preventDefault();
    const kode = getOtpInputValue();
    if (kode.length !== 6) {
      const boxes = $("#otp-boxes");
      boxes.classList.remove("shake");
      void boxes.offsetWidth;
      boxes.classList.add("shake");
      showToast("Lengkapi seluruh 6 digit kode verifikasi.", "error");
      return;
    }

    const btn = $("#btn-verify-otp");
    btn.disabled = true;
    try {
      const res = await api("/api/auth/register-verify", {
        method: "POST",
        body: JSON.stringify({
          email: STATE.pendingRegForm?.email,
          kode_otp: kode,
        }),
      });
      STATE.token = res.token;
      localStorage.setItem("shf_token", res.token);
      if (STATE.otpExpiryTimer) clearInterval(STATE.otpExpiryTimer);
      if (STATE.otpResendTimer) clearInterval(STATE.otpResendTimer);
      launchConfetti(110);
      showToast(res.message, "gold");
      await enterDashboard(true);
    } catch (err) {
      const boxes = $("#otp-boxes");
      boxes.classList.remove("shake");
      void boxes.offsetWidth;
      boxes.classList.add("shake");
      showToast(err.message, "error");
    } finally {
      btn.disabled = false;
    }
  });

  // Lupa Password OTP
  $("#btn-send-forgot-otp").addEventListener("click", async () => {
    const email = $("#forgot-email").value.trim();
    if (!email) return showToast("Masukkan email Anda terlebih dahulu.", "error");
    try {
      const res = await api("/api/auth/forgot-request", {
        method: "POST",
        body: JSON.stringify({ email }),
      });
      $("#forgot-step-2").classList.remove("hidden");
      if (res.dev_otp) {
        STATE.forgotDevCode = res.dev_otp;
        $("#forgot-dev-banner").classList.remove("hidden");
        $("#btn-autofill-forgot").textContent = res.dev_otp;
      } else {
        $("#forgot-dev-banner").classList.add("hidden");
      }
      showToast(res.message, "gold");
    } catch (err) {
      showToast(err.message, "error");
    }
  });

  $("#btn-autofill-forgot").addEventListener("click", () => {
    if (STATE.forgotDevCode) $("#forgot-otp").value = STATE.forgotDevCode;
  });

  $("#form-forgot").addEventListener("submit", async (e) => {
    e.preventDefault();
    try {
      const res = await api("/api/auth/forgot-verify", {
        method: "POST",
        body: JSON.stringify({
          email: $("#forgot-email").value.trim(),
          kode_otp: $("#forgot-otp").value.trim(),
          password_baru: $("#forgot-newpass").value,
        }),
      });
      playChime("success");
      showToast(res.message, "gold");
      $("#login-identifier").value = $("#forgot-email").value.trim();
      showAuthPanel("login");
    } catch (err) {
      showToast(err.message, "error");
    }
  });

  // Topbar, Banner & Studio Rekam Sapaan
  $("#btn-logout").addEventListener("click", () => logout(true));
  $("#btn-voice-toggle").addEventListener("click", () => {
    STATE.voiceEnabled = !STATE.voiceEnabled;
    localStorage.setItem("shf_voice", STATE.voiceEnabled ? "on" : "off");
    if (!STATE.voiceEnabled) stopWelcomeVoice();
    updateVoiceToggleUI();
    showToast(STATE.voiceEnabled ? "Sapaan suara diaktifkan." : "Suara dimatikan.");
  });

  $("#btn-banner-replay")?.addEventListener("click", () => speakWelcome(STATE.user, true));
  ["#btn-open-voice-studio", "#btn-sidebar-studio", "#btn-banner-record"].forEach((id) => {
    $(id)?.addEventListener("click", openVoiceStudio);
  });

  // Kartu Setoran PDF triggers
  ["#btn-topbar-kartu", "#btn-open-kartu-1", "#btn-open-kartu-2", "#btn-open-kartu-3"].forEach((id) => {
    $(id)?.addEventListener("click", openKartuSetoranModal);
  });
  $("#btn-download-kartu-pdf")?.addEventListener("click", downloadKartuPdf);
  $("#btn-print-kartu")?.addEventListener("click", () => window.print());
  $("#btn-toggle-kartu-zoom")?.addEventListener("click", () => {
    STATE.kartuZoomed = !STATE.kartuZoomed;
    scaleKartuPreview();
  });

  $("#btn-rec-start").addEventListener("click", startWelcomeRecording);
  $("#btn-rec-stop").addEventListener("click", stopWelcomeRecording);
  $("#btn-rec-preview").addEventListener("click", () => {
    if (STATE.recBlobUrl) {
      welcomeAudioPlayer.src = STATE.recBlobUrl;
      welcomeAudioPlayer.play().catch(() => {});
    }
  });
  $("#btn-rec-save").addEventListener("click", async () => {
    if (!STATE.recBase64) return showToast("Rekaman belum siap.", "error");
    const btn = $("#btn-rec-save");
    btn.disabled = true;
    try {
      const res = await api("/api/auth/welcome-audio", {
        method: "PUT",
        body: JSON.stringify({ audio_data: STATE.recBase64 }),
      });
      STATE.user.welcome_audio = STATE.recBase64;
      updateVoiceModeIndicators();
      closeModal("modal-voice-studio");
      launchConfetti(75);
      showToast(res.message, "gold");
      setTimeout(() => speakWelcome(STATE.user, true), 400);
    } catch (err) {
      showToast(err.message, "error");
    } finally {
      btn.disabled = false;
    }
  });
  $("#btn-rec-delete").addEventListener("click", async () => {
    if (!confirm("Hapus rekaman suara pribadi dan kembali ke suara sapaan otomatis?")) return;
    try {
      const res = await api("/api/auth/welcome-audio", { method: "DELETE" });
      STATE.user.welcome_audio = null;
      updateVoiceModeIndicators();
      showToast(res.message);
    } catch (err) {
      showToast(err.message, "error");
    }
  });

  // 3D Flip Mutaba'ah Card
  $("#mutabaah-card-scene").addEventListener("click", () => {
    $("#mutabaah-card").classList.toggle("flipped");
    playChime("tap");
  });

  // Quick Buttons Mahasiswa
  $("#btn-open-setoran").addEventListener("click", () => window.openSetoranForSurah(114));
  $("#btn-open-setoran-2").addEventListener("click", () => window.openSetoranForSurah(114));
  $("#btn-goto-surah").addEventListener("click", () => switchView("view-mhs-surah"));
  $("#btn-see-all-setoran").addEventListener("click", () => switchView("view-mhs-setoran"));
  $("#btn-quick-mushaf-78").addEventListener("click", () => window.openMushaf(78));


  // Muraja'ah Hub Controls (Subtabs, Kuis Sambung Ayat, Target Khatam)
  $$("#murajaah-subtabs .m-tab-btn").forEach((btn) => {
    btn.addEventListener("click", () => switchMurajaahSubtab(btn.dataset.mtab));
  });
  $("#quiz-surah-select")?.addEventListener("change", (e) => {
    STATE.quizSource = e.target.value;
    loadNextQuizQuestion();
  });
  $("#btn-quiz-next")?.addEventListener("click", () => loadNextQuizQuestion());
  $("#btn-quiz-trans")?.addEventListener("click", () => {
    STATE.quizShowTrans = !STATE.quizShowTrans;
    $("#quiz-prompt-trans")?.classList.toggle("hidden", !STATE.quizShowTrans);
  });
  $("#btn-quiz-audio")?.addEventListener("click", () => {
    const url = STATE.quizCurrent?.promptAyat?.audio_url;
    if (!url) return showToast("Audio ayat ini tidak tersedia.", "error");
    stopQuranAudio();
    quranAudio.src = url;
    quranAudio.play().catch(() => showToast("Gagal memutar audio ayat.", "error"));
  });
  $("#btn-quiz-open-mushaf")?.addEventListener("click", () => {
    const no = STATE.quizCurrent?.surah?.nomor_surah;
    if (no) window.openMushaf(no);
  });
  $$("#target-presets .filter-pill").forEach((btn) => {
    btn.addEventListener("click", () => {
      const targetIso = addDaysIso(Number(btn.dataset.days || 30));
      localStorage.setItem(getTargetStorageKey(), targetIso);
      renderTargetKhatam();
      playChime("tap");
    });
  });
  $("#target-date-input")?.addEventListener("change", (e) => {
    if (e.target.value) {
      localStorage.setItem(getTargetStorageKey(), e.target.value);
      renderTargetKhatam();
    }
  });
  $$("#target-order-pills .filter-pill").forEach((pill) => {
    pill.addEventListener("click", () => {
      $$("#target-order-pills .filter-pill").forEach((p) => p.classList.remove("active"));
      pill.classList.add("active");
      STATE.targetOrder = pill.dataset.order;
      renderTargetKhatam();
    });
  });

  // Surah search & filter
  $("#surah-search").addEventListener("input", (e) => {
    STATE.surahQuery = e.target.value;
    renderSurahGrid();
  });
  $$("#surah-filter-pills .filter-pill").forEach((pill) => {
    pill.addEventListener("click", () => {
      $$("#surah-filter-pills .filter-pill").forEach((p) => p.classList.remove("active"));
      pill.classList.add("active");
      STATE.surahFilter = pill.dataset.filter;
      renderSurahGrid();
    });
  });

  // Modal Close
  $$("[data-close]").forEach((btn) => btn.addEventListener("click", () => closeModal(btn.dataset.close)));
  $$(".modal-backdrop").forEach((bg) => bg.addEventListener("click", (e) => { if (e.target === bg) closeModal(bg.id); }));

  // Mushaf Controls
  $("#btn-play-all-ayat").addEventListener("click", () => {
    if (STATE.autoPlaySequence) stopQuranAudio();
    else if (STATE.currentMushafAyat.length > 0) {
      $("#btn-play-all-ayat").textContent = "⏹ Hentikan";
      window.playSingleAyat(0, true);
    }
  });
  $("#btn-toggle-blur").addEventListener("click", () => {
    STATE.mushafBlurMode = !STATE.mushafBlurMode;
    $("#btn-toggle-blur").textContent = STATE.mushafBlurMode ? "Tampilkan Semua" : "Uji Hafalan";
    renderMushafAyatList();
  });
  $("#btn-toggle-trans").addEventListener("click", () => {
    STATE.mushafShowTrans = !STATE.mushafShowTrans;
    renderMushafAyatList();
  });
  $("#btn-arab-inc").addEventListener("click", () => {
    STATE.arabFontScale = Math.min(1.5, +(STATE.arabFontScale + 0.12).toFixed(2));
    renderMushafAyatList();
  });
  $("#btn-arab-dec").addEventListener("click", () => {
    STATE.arabFontScale = Math.max(0.75, +(STATE.arabFontScale - 0.12).toFixed(2));
    renderMushafAyatList();
  });
  $("#btn-setor-from-mushaf").addEventListener("click", () => {
    const no = STATE.currentMushafSurah?.nomor_surah;
    closeModal("modal-mushaf");
    window.openSetoranForSurah(no);
  });

  // Form Setoran
  $("#setor-surah").addEventListener("change", syncSetoranMaxAyat);
  $("#form-setoran").addEventListener("submit", async (e) => {
    e.preventDefault();
    try {
      const res = await api("/api/setoran", {
        method: "POST",
        body: JSON.stringify({
          nomor_surah: Number($("#setor-surah").value),
          ayat_mulai: Number($("#setor-mulai").value),
          ayat_selesai: Number($("#setor-selesai").value),
          metode: $("#setor-metode").value,
          musyrif_id: $("#setor-musyrif").value || null,
          catatan_awal: $("#setor-catatan").value.trim(),
        }),
      });
      closeModal("modal-setoran");
      $("#setor-catatan").value = "";
      playChime("success");
      launchConfetti(85);
      showToast(res.message, "gold");
      await switchView(STATE.activeView || "view-mhs-beranda");
    } catch (err) {
      showToast(err.message, "error");
    }
  });

  // Musyrif Controls
  $$("#msr-filter-pills .filter-pill").forEach((pill) => {
    pill.addEventListener("click", () => {
      $$("#msr-filter-pills .filter-pill").forEach((p) => p.classList.remove("active"));
      pill.classList.add("active");
      STATE.msrStatusFilter = pill.dataset.msrStatus;
      loadAndRenderMusyrifQueue();
    });
  });
  ["#slider-tajwid", "#slider-kelancaran", "#slider-makhraj"].forEach((id) => $(id).addEventListener("input", recalcPreviewNilai));
  $("#btn-intip-ayat").addEventListener("click", () => window.openMushaf(activeNilaiSurahNo));
  $("#form-nilai").addEventListener("submit", async (e) => {
    e.preventDefault();
    const id = $("#nilai-setoran-id").value;
    try {
      const res = await api(`/api/musyrif/setoran/${id}/nilai`, {
        method: "PATCH",
        body: JSON.stringify({
          status: $("#nilai-status").value,
          nilai_tajwid: Number($("#slider-tajwid").value),
          nilai_kelancaran: Number($("#slider-kelancaran").value),
          nilai_makhraj: Number($("#slider-makhraj").value),
          catatan_musyrif: $("#nilai-catatan").value.trim(),
        }),
      });
      closeModal("modal-nilai");
      playChime("success");
      if ($("#nilai-status").value === "lulus") launchConfetti(85);
      showToast(res.message, "gold");
      await loadAndRenderMusyrifQueue();
      await refreshMeData();
      if (STATE.user?.role === "musyrif") {
        $("#welcome-subtext").textContent = `Ada ${STATE.antreanMenunggu} antrean setoran mahasiswa yang menunggu penilaian Anda hari ini.`;
      }
    } catch (err) {
      showToast(err.message, "error");
    }
  });

  // Admin Controls
  $$("#adm-user-filters .filter-pill").forEach((pill) => {
    pill.addEventListener("click", () => {
      $$("#adm-user-filters .filter-pill").forEach((p) => p.classList.remove("active"));
      pill.classList.add("active");
      STATE.admRoleFilter = pill.dataset.role;
      renderAdminUsersList();
    });
  });
  $("#btn-open-add-user").addEventListener("click", () => openModal("modal-add-user"));
  $("#btn-refresh-logs").addEventListener("click", loadAndRenderAdminLogs);
  $("#form-add-user").addEventListener("submit", async (e) => {
    e.preventDefault();
    try {
      const res = await api("/api/admin/users", {
        method: "POST",
        body: JSON.stringify({
          role: $("#adm-u-role").value,
          nim_nip: $("#adm-u-nim").value.trim(),
          nama_lengkap: $("#adm-u-nama").value.trim(),
          email: $("#adm-u-email").value.trim(),
          fakultas_id: $("#adm-u-fakultas").value ? Number($("#adm-u-fakultas").value) : null,
          prodi: $("#adm-u-prodi").value.trim(),
          password: $("#adm-u-pass").value,
        }),
      });
      closeModal("modal-add-user");
      $("#form-add-user").reset();
      playChime("success");
      showToast(res.message, "gold");
      await loadAndRenderAdminUsers();
      await loadMetaMusyrif();
    } catch (err) {
      showToast(err.message, "error");
    }
  });
}

// ============================================================================
// 11. STARTUP
// ============================================================================
window.addEventListener("DOMContentLoaded", async () => {
  initBackgroundCanvas();
  updateVoiceToggleUI();
  initEvents();
  await loadMetaFakultas();

  setTimeout(() => {
    const pre = $("#preloader");
    if (pre) pre.classList.add("fade-out");
  }, 750);

  if (STATE.token) {
    await enterDashboard(true);
  }
  bindInteractiveEffects();
});

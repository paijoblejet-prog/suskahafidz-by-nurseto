/* ============================================================================
   SUSKA HAFIDZ — Ultra-Animation Frontend + OTP 6 Digit + Studio Rekam Sapaan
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
      gain.gain.exponentialRampToValueAtTime(0.075, start + 0.025);
      gain.gain.exponentialRampToValueAtTime(0.0001, start + 0.42);
      osc.connect(gain);
      gain.connect(chimeCtx.destination);
      osc.start(start);
      osc.stop(start + 0.45);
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

  // Jika user sudah merekam suara sapaannya sendiri, putar rekaman tersebut!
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

  if (badge) badge.textContent = hasCustom ? "🎙 Suara Pribadi" : "🔊 Suara Otomatis";
  if (sideMode) sideMode.textContent = hasCustom ? "Suara Sapaan Pribadi" : "Suara Sapaan Otomatis";
  if (studioMode) studioMode.textContent = hasCustom ? "Rekaman Pribadi ✓" : "Suara Otomatis";
  if (delBtn) delBtn.classList.toggle("hidden", !hasCustom);
}

function updateVoiceToggleUI() {
  const icon = $("#voice-icon");
  const lbl = $("#voice-label");
  if (icon) icon.textContent = STATE.voiceEnabled ? "🔊" : "🔇";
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
    ctx.fillStyle = "rgba(52, 211, 153, 0.25)";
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
  $("#btn-rec-start").textContent = "🎙 Mulai Rekam";
  $("#btn-rec-stop").classList.add("hidden");
  $("#btn-rec-preview").classList.add("hidden");
  $("#btn-rec-save").classList.add("hidden");
}

async function startWelcomeRecording() {
  if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
    showToast("Mikrofon membutuhkan akses localhost atau HTTPS. Gunakan dari localhost:5000 di laptop.", "error");
    return;
  }

  try {
    resetStudioState();
    const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
    STATE.mediaStream = stream;

    // Pilih mimeType terbaik yang didukung browser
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
      reader.onloadend = () => {
        STATE.recBase64 = reader.result;
      };
      reader.readAsDataURL(blob);

      $("#rec-state-badge").className = "status-badge badge-lulus";
      $("#rec-state-badge").textContent = "REKAMAN SIAP ✓";
      $("#btn-rec-start").classList.remove("hidden");
      $("#btn-rec-start").textContent = "↻ Rekam Ulang";
      $("#btn-rec-stop").classList.add("hidden");
      $("#btn-rec-preview").classList.remove("hidden");
      $("#btn-rec-save").classList.remove("hidden");
      drawIdleVisualizer();
    };

    // Live Canvas Audio Frequency Visualizer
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
        ctx.roundRect(i * gap + 2, (h - barH) / 2, gap - 5, barH, 4);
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
      if (STATE.recSeconds >= 12) {
        stopWelcomeRecording();
      }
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

  const count = w < 768 ? 36 : 74;
  const pointer = { x: -999, y: -999 };

  const particles = Array.from({ length: count }, () => ({
    x: Math.random() * w,
    y: Math.random() * h,
    vx: (Math.random() - 0.5) * 0.42,
    vy: (Math.random() - 0.5) * 0.42,
    r: Math.random() * 2.2 + 0.8,
    gold: Math.random() > 0.48,
    twinkle: Math.random() * Math.PI * 2,
  }));

  window.addEventListener("resize", () => {
    w = canvas.width = window.innerWidth;
    h = canvas.height = window.innerHeight;
  });
  window.addEventListener("mousemove", (e) => {
    pointer.x = e.clientX;
    pointer.y = e.clientY;
  });
  window.addEventListener("touchmove", (e) => {
    if (e.touches[0]) {
      pointer.x = e.touches[0].clientX;
      pointer.y = e.touches[0].clientY;
    }
  }, { passive: true });

  function draw() {
    ctx.clearRect(0, 0, w, h);
    for (let i = 0; i < particles.length; i++) {
      const p = particles[i];
      p.x += p.vx;
      p.y += p.vy;
      p.twinkle += 0.03;
      if (p.x < 0 || p.x > w) p.vx *= -1;
      if (p.y < 0 || p.y > h) p.vy *= -1;

      const dx = p.x - pointer.x;
      const dy = p.y - pointer.y;
      const dist = Math.hypot(dx, dy);
      if (dist < 130 && dist > 1) {
        p.x += (dx / dist) * 1.15;
        p.y += (dy / dist) * 1.15;
      }

      const alpha = 0.42 + Math.sin(p.twinkle) * 0.25;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
      ctx.fillStyle = p.gold ? `rgba(245, 196, 81, ${alpha})` : `rgba(52, 211, 153, ${alpha})`;
      ctx.fill();

      for (let j = i + 1; j < particles.length; j++) {
        const q = particles[j];
        const d = Math.hypot(p.x - q.x, p.y - q.y);
        if (d < 130) {
          ctx.beginPath();
          ctx.moveTo(p.x, p.y);
          ctx.lineTo(q.x, q.y);
          ctx.strokeStyle = `rgba(52, 211, 153, ${(1 - d / 130) * 0.14})`;
          ctx.lineWidth = 0.75;
          ctx.stroke();
        }
      }
    }
    requestAnimationFrame(draw);
  }
  draw();
}

function launchConfetti(amount = 90) {
  const canvas = $("#confetti-canvas");
  if (!canvas) return;
  const ctx = canvas.getContext("2d");
  canvas.width = window.innerWidth;
  canvas.height = window.innerHeight;
  const colors = ["#34d399", "#f5c451", "#10b981", "#fef08a", "#ffffff", "#38bdf8"];

  const pieces = Array.from({ length: amount }, () => ({
    x: canvas.width * (0.2 + Math.random() * 0.6),
    y: canvas.height * 0.28,
    vx: (Math.random() - 0.5) * 15,
    vy: Math.random() * -13 - 4,
    size: Math.random() * 7 + 4,
    color: colors[Math.floor(Math.random() * colors.length)],
    rot: Math.random() * 360,
    vrot: (Math.random() - 0.5) * 13,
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
      c.vy += 0.36;
      c.rot += c.vrot;
      c.alpha -= 0.008;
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
    if (alive && frame < 195) requestAnimationFrame(step);
    else ctx.clearRect(0, 0, canvas.width, canvas.height);
  }
  step();
}

function bindInteractiveEffects() {
  // Cursor spotlight on glass cards
  $$(".spotlight-card").forEach((el) => {
    if (el.dataset.spotBound) return;
    el.dataset.spotBound = "1";
    el.addEventListener("mousemove", (e) => {
      const r = el.getBoundingClientRect();
      el.style.setProperty("--mx", `${e.clientX - r.left}px`);
      el.style.setProperty("--my", `${e.clientY - r.top}px`);
    });
  });

  // Holographic foil sheen on 3D Mutaba'ah Card
  $$(".holo-card").forEach((el) => {
    if (el.dataset.holoBound) return;
    el.dataset.holoBound = "1";
    el.addEventListener("mousemove", (e) => {
      const r = el.getBoundingClientRect();
      const px = ((e.clientX - r.left) / r.width) * 100;
      const py = ((e.clientY - r.top) / r.height) * 100;
      el.style.setProperty("--gx", `${px}%`);
      el.style.setProperty("--gy", `${py}%`);
    });
  });

  // 3D Tilt on desktop
  if (window.innerWidth >= 768) {
    $$(".tilt-card").forEach((card) => {
      if (card.dataset.tiltBound) return;
      card.dataset.tiltBound = "1";
      card.addEventListener("mousemove", (e) => {
        const rect = card.getBoundingClientRect();
        const x = (e.clientX - rect.left) / rect.width - 0.5;
        const y = (e.clientY - rect.top) / rect.height - 0.5;
        card.style.transform = `perspective(800px) rotateX(${(-y * 7).toFixed(2)}deg) rotateY(${(x * 7).toFixed(2)}deg) translateY(-3px)`;
      });
      card.addEventListener("mouseleave", () => {
        card.style.transform = "";
      });
    });
  }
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
  }, 24);
}

function animateNumber(el, target, suffix = "", decimals = 0) {
  if (!el) return;
  const dur = 720;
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
    div.style.transform = "translateX(35px)";
    div.style.transition = "all 0.3s ease";
    setTimeout(() => div.remove(), 300);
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
  if (digits.length > 0) {
    inputs[Math.min(digits.length - 1, 5)].focus();
  }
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
      if (e.key === "Backspace" && !inp.value && idx > 0) {
        inputs[idx - 1].focus();
      }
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
  localStorage.removeItem("shf_token");
  $("#app-shell").classList.add("hidden");
  $("#auth-screen").classList.remove("hidden");
  showAuthPanel("login");
  if (notify) showToast("Anda telah keluar dari akun.");
}

function renderHeaderAndSidebar() {
  const u = STATE.user;
  const roleLabel = u.role === "admin" ? "ADMIN SISTEM" : u.role === "musyrif" ? "MUSYRIF / DOSEN" : "MAHASISWA";
  $("#top-role-badge").textContent = roleLabel;
  $("#side-name").textContent = u.nama_lengkap;
  $("#side-meta").textContent = `${u.nim_nip}${u.kode_fakultas ? " • " + u.kode_fakultas : ""}`;

  const initials = u.nama_lengkap.split(" ").filter(Boolean).slice(0, 2).map((w) => w[0].toUpperCase()).join("");
  $("#side-avatar").textContent = initials || "SH";
}

function updateWelcomeBanner() {
  const u = STATE.user;
  animateTypewriter($("#welcome-headline"), `Halo ${u.nama_lengkap}, selamat datang di SUSKA HAFIDZ!`);
  if (u.role === "mahasiswa") {
    const p = STATE.progres || {};
    $("#welcome-subchip").textContent = `Portal Mahasiswa • ${u.prodi || "UIN Suska Riau"}`;
    $("#welcome-subtext").textContent = `Progres Juz 30 Anda saat ini: ${p.total_surah_lulus || 0} dari 37 surah (${p.total_ayat_lulus || 0} dari 564 ayat).`;
  } else if (u.role === "musyrif") {
    $("#welcome-subchip").textContent = "Portal Pembimbing Tahfidz";
    $("#welcome-subtext").textContent = `Terdapat ${STATE.antreanMenunggu} antrean setoran mahasiswa yang menunggu penilaian Anda hari ini.`;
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
    { id: "view-mhs-beranda", icon: "🏠", label: "Beranda" },
    { id: "view-mhs-surah", icon: "📖", label: "37 Surah" },
    { id: "view-mhs-setoran", icon: "🎫", label: "Setoranku" },
    { id: "view-mhs-peringkat", icon: "🏆", label: "Peringkat" },
  ],
  musyrif: [
    { id: "view-msr-antrean", icon: "📋", label: "Antrean" },
    { id: "view-mhs-surah", icon: "📖", label: "Mushaf" },
    { id: "view-mhs-peringkat", icon: "🏆", label: "Peringkat" },
  ],
  admin: [
    { id: "view-adm-overview", icon: "📊", label: "Statistik" },
    { id: "view-adm-users", icon: "👥", label: "Akun" },
    { id: "view-msr-antrean", icon: "📋", label: "Setoran" },
    { id: "view-adm-logs", icon: "🛡", label: "Log" },
  ],
};

function setupRoleNavigation() {
  const items = NAV_CONFIG[STATE.user.role] || NAV_CONFIG.mahasiswa;
  $("#desktop-nav").innerHTML = items.map((it) => `<button type="button" class="nav-item" data-view="${it.id}"><span>${it.icon}</span><span>${it.label}</span></button>`).join("");
  $("#mobile-nav").innerHTML = items.map((it) => `<button type="button" class="mob-nav-btn" data-view="${it.id}"><span class="mob-ico">${it.icon}</span><span>${it.label}</span></button>`).join("");
  $$("[data-view]").forEach((btn) => btn.addEventListener("click", () => switchView(btn.dataset.view)));
  switchView(items[0].id);
}

async function switchView(viewId) {
  STATE.activeView = viewId;
  $$(".view-section").forEach((s) => s.classList.add("hidden"));
  const target = $(`#${viewId}`);
  if (target) target.classList.remove("hidden");
  $$("[data-view]").forEach((b) => b.classList.toggle("active", b.dataset.view === viewId));

  if (viewId === "view-mhs-beranda") await renderMhsBeranda();
  if (viewId === "view-mhs-surah") await loadAndRenderSurah();
  if (viewId === "view-mhs-setoran") await loadAndRenderMhsSetoran();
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
    }, 100);
  }
  animateNumber($("#mhs-persen-surah"), pct, "%", 1);
  $("#mhs-surah-count").textContent = `${p.total_surah_lulus || 0} / 37`;
  $("#mhs-ayat-count").textContent = `${p.total_ayat_lulus || 0} / 564`;
  $("#mhs-avg-score").textContent = Number(p.rata_rata_nilai || 0).toFixed(1);
  $("#mhs-poin-total").textContent = u.poin_total || 0;
  $("#mhs-streak").textContent = `${u.streak_hari || 0} Hari`;

  const badgeIconMap = { sprout: "🌱", shield: "🛡", flame: "🔥", crown: "👑" };
  $("#mhs-badges-grid").innerHTML = STATE.badges
    .map(
      (b) => `<div class="badge-item ${b.unlocked ? "unlocked" : ""}" title="${escapeHtml(b.deskripsi)}">
        <span>${badgeIconMap[b.ikon] || "🏅"}</span>
        <div><div style="font-weight:700">${escapeHtml(b.nama_badge)}</div><div style="font-size:0.67rem;color:var(--text-soft)">${b.unlocked ? "Terbuka ✓" : `Syarat ${b.syarat_surah} surah`}</div></div>
      </div>`
    )
    .join("");

  const list = await api("/api/setoran/saya");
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
          ? `<span class="status-badge badge-menunggu">⏳ Menunggu</span>`
          : st === "revisi"
          ? `<span class="status-badge badge-revisi">↺ Revisi</span>`
          : `<span class="muted-text" style="font-size:0.75rem">${s.jumlah_ayat} Ayat • ${s.tempat_turun}</span>`;

      return `<div class="surah-card ${st ? "status-" + st : ""}" style="animation-delay:${Math.min(idx * 22, 340)}ms">
        <div class="surah-card-top">
          <span class="surah-num-badge">${s.nomor_surah}</span>
          <span class="surah-arab">${escapeHtml(s.nama_arab)}</span>
        </div>
        <div><div class="surah-latin">${escapeHtml(s.nama_latin)}</div><div class="surah-arti">${escapeHtml(s.arti)}</div></div>
        <div>${badgeHtml}</div>
        <div class="surah-actions">
          <button type="button" class="btn btn-outline btn-sm" onclick="openMushaf(${s.nomor_surah})">📖 Mushaf</button>
          ${isMhs ? `<button type="button" class="btn btn-gold-soft btn-sm" onclick="openSetoranForSurah(${s.nomor_surah})">✦ Setor</button>` : `<button type="button" class="btn btn-primary btn-sm" onclick="openMushaf(${s.nomor_surah})">🎧 Audio</button>`}
        </div>
      </div>`;
    })
    .join("");
}

async function loadAndRenderMhsSetoran() {
  const list = await api("/api/setoran/saya");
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
      const metodeLbl = st.metode === "audio_online" ? "🎧 Online / Tasmi'" : "🏫 Tatap Muka";
      const scoreHtml = st.nilai_akhir != null ? `<div class="score-pill"><strong>${st.nilai_akhir}</strong><span>${escapeHtml(st.predikat || "-")}</span></div>` : "";
      const cancelBtn = !compact && st.status === "menunggu" ? `<button type="button" class="btn btn-danger-soft btn-sm" onclick="batalSetoran('${st.id}')">Batalkan</button>` : "";

      return `<div class="item-card" style="animation-delay:${idx * 40}ms">
        <div class="item-main">
          <div class="item-title-row">
            <span class="card-chip" style="margin:0">${escapeHtml(st.kode_tiket)}</span>
            <span class="item-title">${st.nomor_surah}. ${escapeHtml(st.nama_latin)} (${escapeHtml(st.nama_arab)})</span>
            <span class="status-badge badge-${st.status}">${escapeHtml(st.status)}</span>
          </div>
          <div class="item-meta">Ayat ${st.ayat_mulai}–${st.ayat_selesai} • ${metodeLbl} • Musyrif: ${escapeHtml(st.nama_musyrif || "Menunggu")} • ${formatDateID(st.created_at)}</div>
          ${st.nilai_tajwid != null ? `<div class="item-meta" style="margin-top:4px;color:var(--emerald-bright)">Tajwid: ${st.nilai_tajwid} | Kelancaran: ${st.nilai_kelancaran} | Makhraj: ${st.nilai_makhraj}</div>` : ""}
          ${st.catatan_musyrif ? `<div class="item-note">💬 ${escapeHtml(st.catatan_musyrif)}</div>` : ""}
        </div>
        <div class="item-right">
          ${scoreHtml}
          <button type="button" class="btn btn-outline btn-sm" onclick="openMushaf(${st.nomor_surah})">📖 Ayat</button>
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
  const medals = ["🥇", "🥈", "🥉"];
  $("#leaderboard-podium").innerHTML = rows
    .slice(0, 3)
    .map(
      (r, idx) => `<div class="podium-card rank-${idx + 1}">
        <div class="podium-medal">${medals[idx]}</div>
        <div style="font-weight:800;font-size:1.05rem">${escapeHtml(r.nama_lengkap)}</div>
        <div class="muted-text" style="font-size:0.79rem">${escapeHtml(r.kode_fakultas || "UIN Suska")} • ${escapeHtml(r.prodi || "")}</div>
        <div style="margin-top:10px;font-family:'Outfit',sans-serif;font-size:1.3rem;color:var(--gold-light);font-weight:900">${r.total_surah_lulus}/37 Surah</div>
        <div class="muted-text" style="font-size:0.77rem">${r.total_ayat_lulus} Ayat • ⭐ ${r.poin_total || 0} Poin</div>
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
          <div class="item-meta">NIM ${escapeHtml(r.nim_nip)} • ${escapeHtml(r.prodi || "-")} • Rata-rata Nilai: ${r.rata_rata_nilai}</div>
        </div>
        <div class="item-right"><div class="score-pill"><strong>${r.total_surah_lulus}/37</strong><span>${r.persen_surah}% Juz 30</span></div></div>
      </div>`
    )
    .join("");
}

// ============================================================================
// 7. MUSHAF DIGITAL & AUDIO MURATTAL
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
  if (btn) btn.textContent = "▶ Putar Murattal Semua";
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
  const fontPx = Math.round(32 * STATE.arabFontScale);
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
// 8. MUSYRIF & ADMIN VIEWS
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
      (st, idx) => `<div class="item-card" style="animation-delay:${idx * 35}ms">
        <div class="item-main">
          <div class="item-title-row">
            <span class="card-chip" style="margin:0">${escapeHtml(st.kode_tiket)}</span>
            <span class="item-title">${escapeHtml(st.nama_mahasiswa)} (${escapeHtml(st.nim_nip)})</span>
            <span class="status-badge badge-${st.status}">${escapeHtml(st.status)}</span>
          </div>
          <div class="item-meta"><strong>${st.nomor_surah}. ${escapeHtml(st.nama_latin)}</strong> (Ayat ${st.ayat_mulai}–${st.ayat_selesai}) • ${escapeHtml(st.kode_fakultas || "-")} ${escapeHtml(st.prodi || "")} • ${st.metode === "audio_online" ? "🎧 Online" : "🏫 Tatap Muka"}</div>
          ${st.catatan_musyrif ? `<div class="item-note">💬 ${escapeHtml(st.catatan_musyrif)}</div>` : ""}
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
          }).replace(/'/g, "&#39;")})'>✦ Simak &amp; Nilai</button>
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

  const maxVal = Math.max(1, ...data.fakultas.map((f) => Math.max(f.jumlah_mahasiswa, f.total_lulus)));
  $("#adm-fakultas-bars").innerHTML = data.fakultas
    .map((f) => {
      const pct = Math.min(100, Math.round(((f.total_lulus + f.jumlah_mahasiswa) / (maxVal * 2)) * 100));
      return `<div class="fak-row">
        <div class="fak-row-top">
          <span><strong>${escapeHtml(f.kode)}</strong> — ${escapeHtml(f.nama_fakultas)}</span>
          <span class="gold-text">${f.jumlah_mahasiswa} Mhs • ${f.total_lulus} Lulus</span>
        </div>
        <div class="fak-track"><div class="fak-fill" style="width:${Math.max(4, pct)}%"></div></div>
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
            <div><strong style="color:var(--gold-light)">[${escapeHtml(l.aksi)}]</strong> <span>${escapeHtml(l.detail)}</span><div class="muted-text" style="font-size:0.75rem">Oleh: ${escapeHtml(l.nama_lengkap || "Sistem")} (${escapeHtml(l.role || "-")})</div></div>
            <div class="muted-text" style="font-size:0.75rem">${formatDateID(l.created_at)}</div>
          </div>`
        )
        .join("")
    : `<div class="empty-state">Belum ada log aktivitas.</div>`;
}

// ============================================================================
// 9. MODALS & ALL EVENT BINDINGS
// ============================================================================
function openModal(id) {
  const m = $(`#${id}`);
  if (m) m.classList.remove("hidden");
}
function closeModal(id) {
  const m = $(`#${id}`);
  if (m) m.classList.add("hidden");
  if (id === "modal-mushaf") stopQuranAudio();
  if (id === "modal-voice-studio") stopMediaTracks();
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
      launchConfetti(70);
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

  // Autofill Dev OTP Button
  $("#btn-autofill-otp").addEventListener("click", () => {
    if (STATE.otpDevCode) {
      fillOtpBoxes(STATE.otpDevCode);
      playChime("tap");
    }
  });

  // Resend OTP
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
      launchConfetti(125);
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

  ["#voice-orb-box", "#btn-banner-replay"].forEach((id) => {
    $(id)?.addEventListener("click", () => speakWelcome(STATE.user, true));
  });
  ["#btn-open-voice-studio", "#btn-sidebar-studio", "#btn-banner-record"].forEach((id) => {
    $(id)?.addEventListener("click", openVoiceStudio);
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
      launchConfetti(80);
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
      $("#btn-play-all-ayat").textContent = "⏹ Hentikan Murattal";
      window.playSingleAyat(0, true);
    }
  });
  $("#btn-toggle-blur").addEventListener("click", () => {
    STATE.mushafBlurMode = !STATE.mushafBlurMode;
    $("#btn-toggle-blur").textContent = STATE.mushafBlurMode ? "👁 Tampilkan Semua" : "👁 Mode Uji Hafalan";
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
      launchConfetti(90);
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
      if ($("#nilai-status").value === "lulus") launchConfetti(90);
      showToast(res.message, "gold");
      await loadAndRenderMusyrifQueue();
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
    } catch (err) {
      showToast(err.message, "error");
    }
  });
}

// ============================================================================
// 10. STARTUP
// ============================================================================
window.addEventListener("DOMContentLoaded", async () => {
  initBackgroundCanvas();
  updateVoiceToggleUI();
  initEvents();
  await loadMetaFakultas();

  setTimeout(() => {
    const pre = $("#preloader");
    if (pre) pre.classList.add("fade-out");
  }, 850);

  if (STATE.token) {
    await enterDashboard(true);
  }
  bindInteractiveEffects();
});

require("dotenv").config();
const express = require("express");
const cors = require("cors");
const path = require("path");
const os = require("os");
const crypto = require("crypto");
const jwt = require("jsonwebtoken");
const nodemailer = require("nodemailer");
const { Pool } = require("pg");

const app = express();
const PORT = process.env.PORT || 5000;
const JWT_SECRET = process.env.JWT_SECRET || "suska_hafidz_secret_2026";

app.use(cors());
app.use(express.json({ limit: "6mb" }));
app.use(express.static(path.join(__dirname, "public")));

// ============================================================================
// 1. KONEKSI POSTGRESQL & AUTO-MIGRATION  (OTP + REKAM SAPAAN SUARA)
// ============================================================================
const poolConfig = process.env.DATABASE_URL
  ? {
      connectionString: process.env.DATABASE_URL,
      ssl: { rejectUnauthorized: false },
    }
  : {
      host: process.env.PG_HOST || "localhost",
      port: Number(process.env.PG_PORT || 5432),
      user: process.env.PG_USER || "postgres",
      password: process.env.PG_PASSWORD || "",
      database: process.env.PG_DATABASE || "db_suska_hafidz",
    };

const pool = new Pool(poolConfig);

pool.on("error", (err) => {
  console.error("Database pool error:", err.message);
});

async function autoMigrate() {
  await pool.query(`
    ALTER TABLE users ADD COLUMN IF NOT EXISTS email_verified BOOLEAN NOT NULL DEFAULT TRUE;
    ALTER TABLE users ADD COLUMN IF NOT EXISTS welcome_audio TEXT;

    CREATE TABLE IF NOT EXISTS otp_verifications (
      id          SERIAL PRIMARY KEY,
      email       VARCHAR(120) NOT NULL,
      kode_otp    VARCHAR(6) NOT NULL,
      tujuan      VARCHAR(24) NOT NULL DEFAULT 'register',
      payload     JSONB,
      expires_at  TIMESTAMPTZ NOT NULL,
      used        BOOLEAN NOT NULL DEFAULT FALSE,
      created_at  TIMESTAMPTZ NOT NULL DEFAULT NOW()
    );

    CREATE INDEX IF NOT EXISTS idx_otp_lookup ON otp_verifications(email, tujuan, used);
  `);
}

// ============================================================================
// 2. MESIN PENGIRIM EMAIL OTP 6 DIGIT (NODEMAILER + FALLBACK SIMULASI LOKAL)
// ============================================================================
const smtpConfigured = Boolean(process.env.SMTP_USER && process.env.SMTP_PASS);
let mailer = null;

if (smtpConfigured) {
  mailer = nodemailer.createTransport({
    host: process.env.SMTP_HOST || "smtp.gmail.com",
    port: Number(process.env.SMTP_PORT || 465),
    secure: Number(process.env.SMTP_PORT || 465) === 465,
    auth: {
      user: process.env.SMTP_USER,
      pass: String(process.env.SMTP_PASS).replace(/\s+/g, ""),
    },
  });
}

function generateOtp6() {
  return String(crypto.randomInt(100000, 1000000));
}

function buildOtpEmailHtml({ nama, kode, tujuan }) {
  const isReset = tujuan === "reset_password";
  const judul = isReset ? "Reset Password Akun Anda" : "Verifikasi Pendaftaran Akun";
  const pesan = isReset
    ? "Kami menerima permintaan untuk mengatur ulang password akun SUSKA HAFIDZ Anda. Masukkan kode 6 digit di bawah ini untuk melanjutkan:"
    : "Terima kasih telah mendaftar di <strong>SUSKA HAFIDZ</strong> (Platform Setoran Hafalan Juz 30 UIN Suska Riau). Masukkan kode verifikasi 6 digit berikut untuk mengaktifkan akun Anda:";

  return `
  <div style="margin:0;padding:28px 16px;background:#04120f;font-family:'Segoe UI',Arial,sans-serif;color:#ecfdf5;">
    <div style="max-width:520px;margin:0 auto;background:#08221c;border:1px solid #1e5c4a;border-radius:20px;overflow:hidden;box-shadow:0 20px 50px rgba(0,0,0,0.45);">
      <div style="padding:26px 24px;text-align:center;background:linear-gradient(135deg,#0c3b2e,#14422c 60%,#3b2e0e);border-bottom:1px solid rgba(245,196,81,0.3);">
        <div style="display:inline-block;padding:6px 14px;border-radius:99px;background:rgba(245,196,81,0.16);border:1px solid rgba(245,196,81,0.45);color:#f5c451;font-size:11px;font-weight:700;letter-spacing:1.4px;">UIN SULTAN SYARIF KASIM RIAU</div>
        <h1 style="margin:12px 0 4px;font-size:26px;letter-spacing:1px;color:#ffffff;">SUSKA <span style="color:#f5c451;">HAFIDZ</span></h1>
        <p style="margin:0;font-size:13px;color:#a7c4bc;">${judul}</p>
      </div>
      <div style="padding:28px 24px;">
        <p style="margin:0 0 12px;font-size:15px;">Assalamu'alaikum, <strong>${nama || "Sahabat Hafidz"}</strong></p>
        <p style="margin:0 0 22px;font-size:14px;line-height:1.6;color:#c7ded7;">${pesan}</p>
        <div style="text-align:center;margin:22px 0;padding:18px;border-radius:16px;background:#041612;border:1px dashed #f5c451;">
          <div style="font-size:11px;letter-spacing:1.5px;color:#a7c4bc;margin-bottom:8px;">KODE VERIFIKASI 6 DIGIT</div>
          <div style="font-size:36px;font-weight:800;letter-spacing:10px;color:#f5c451;font-family:'Courier New',monospace;">${kode}</div>
        </div>
        <p style="margin:0;font-size:12.5px;color:#8cb3a8;text-align:center;">
          Kode ini berlaku selama <strong>5 menit</strong>. Jangan bagikan kode ini kepada siapa pun.
        </p>
      </div>
      <div style="padding:14px 20px;background:#041511;text-align:center;font-size:11.5px;color:#6e948b;">
        © ${new Date().getFullYear()} SUSKA HAFIDZ • Portal Tahfidz Juz 'Amma UIN Suska Riau
      </div>
    </div>
  </div>`;
}

async function kirimEmailOtp({ email, nama, kode, tujuan }) {
  const isReset = tujuan === "reset_password";
  const subject = isReset
    ? `[${kode}] Kode Reset Password — SUSKA HAFIDZ`
    : `[${kode}] Kode Verifikasi Akun — SUSKA HAFIDZ`;

  if (mailer && smtpConfigured) {
    await mailer.sendMail({
      from: `"${process.env.SMTP_FROM_NAME || "SUSKA HAFIDZ"}" <${process.env.SMTP_USER}>`,
      to: email,
      subject,
      html: buildOtpEmailHtml({ nama, kode, tujuan }),
    });
    return { mode: "email_terkirim" };
  }

  // Mode Simulasi Lokal jika SMTP_USER / SMTP_PASS belum diisi di .env
  console.log("\n--------------------------------------------------------------");
  console.log(`  [OTP SIMULASI LOKAL] Tujuan : ${tujuan.toUpperCase()}`);
  console.log(`  Email Penerima              : ${email}`);
  console.log(`  KODE OTP 6 DIGIT            : ${kode}  (berlaku 5 menit)`);
  console.log("  (Isi SMTP_USER & SMTP_PASS di .env agar terkirim ke Gmail asli)");
  console.log("--------------------------------------------------------------\n");
  return { mode: "simulasi_lokal", dev_otp: kode };
}

// ============================================================================
// 3. HELPER LOG, TIKET, REWARDS & MIDDLEWARE
// ============================================================================
async function catatLog(userId, aksi, detail) {
  try {
    await pool.query(
      "INSERT INTO log_aktivitas (user_id, aksi, detail) VALUES ($1, $2, $3)",
      [userId || null, aksi, detail]
    );
  } catch (err) {
    console.warn("Gagal mencatat log:", err.message);
  }
}

function buatKodeTiket() {
  const tahun = new Date().getFullYear();
  const acak = Math.floor(1000 + Math.random() * 9000);
  const stamp = String(Date.now()).slice(-3);
  return `SHF-${tahun}-${acak}${stamp}`;
}

async function prosesRewardMahasiswa(mahasiswaId, nomorSurah) {
  const surahRes = await pool.query("SELECT bobot_poin FROM surah WHERE nomor_surah = $1", [nomorSurah]);
  const poin = surahRes.rows[0]?.bobot_poin || 15;

  const lulusRes = await pool.query(
    `SELECT DISTINCT nomor_surah FROM setoran WHERE mahasiswa_id = $1 AND status = 'lulus'`,
    [mahasiswaId]
  );
  const surahLulusSet = new Set(lulusRes.rows.map((r) => Number(r.nomor_surah)));
  const totalLulus = surahLulusSet.size;

  await pool.query(
    `UPDATE users
     SET poin_total = poin_total + $1,
         streak_hari = GREATEST(streak_hari, 1) + 1,
         updated_at = NOW()
     WHERE id = $2`,
    [poin, mahasiswaId]
  );

  const kandidatBadge = [];
  if (totalLulus >= 1) kandidatBadge.push("FIRST_STEP");
  if (surahLulusSet.has(112) && surahLulusSet.has(113) && surahLulusSet.has(114)) kandidatBadge.push("TRIO_QUL");
  if (totalLulus >= 19) kandidatBadge.push("HALF_JUZ30");
  if (totalLulus >= 37) kandidatBadge.push("KHATAM_JUZ30");

  for (const kode of kandidatBadge) {
    await pool.query(
      `INSERT INTO user_badges (user_id, badge_id)
       SELECT $1, id FROM badges WHERE kode_badge = $2
       ON CONFLICT (user_id, badge_id) DO NOTHING`,
      [mahasiswaId, kode]
    );
  }
}

function authRequired(req, res, next) {
  const header = req.headers.authorization || "";
  const token = header.startsWith("Bearer ") ? header.slice(7) : null;
  if (!token) {
    return res.status(401).json({ error: "Sesi belum login. Silakan masuk terlebih dahulu." });
  }
  try {
    req.user = jwt.verify(token, JWT_SECRET);
    next();
  } catch {
    return res.status(401).json({ error: "Sesi tidak valid atau kedaluwarsa. Silakan login ulang." });
  }
}

function allowRoles(...roles) {
  return (req, res, next) => {
    if (!req.user || !roles.includes(req.user.role)) {
      return res.status(403).json({ error: "Akses ditolak untuk peran akun Anda." });
    }
    next();
  };
}

// ============================================================================
// 4. ENDPOINT META & HEALTH
// ============================================================================
app.get("/api/health", async (req, res) => {
  try {
    const r = await pool.query("SELECT NOW() AS waktu, (SELECT COUNT(*) FROM surah) AS surah, (SELECT COUNT(*) FROM ayat) AS ayat");
    res.json({ ok: true, smtp_ready: smtpConfigured, db: r.rows[0] });
  } catch (err) {
    res.status(500).json({ ok: false, error: err.message });
  }
});

app.get("/api/meta/fakultas", async (req, res) => {
  try {
    const { rows } = await pool.query("SELECT id, kode, nama_fakultas FROM fakultas ORDER BY id ASC");
    res.json(rows);
  } catch {
    res.status(500).json({ error: "Gagal memuat daftar fakultas." });
  }
});

app.get("/api/meta/musyrif", async (req, res) => {
  try {
    const { rows } = await pool.query(
      `SELECT u.id, u.nim_nip, u.nama_lengkap, u.prodi, f.kode AS kode_fakultas
       FROM users u
       LEFT JOIN fakultas f ON f.id = u.fakultas_id
       WHERE u.role = 'musyrif' AND u.is_active = TRUE
       ORDER BY u.nama_lengkap ASC`
    );
    res.json(rows);
  } catch {
    res.status(500).json({ error: "Gagal memuat daftar musyrif." });
  }
});

// ============================================================================
// 5. AUTH: REGISTER DENGAN OTP 6 DIGIT, LOGIN, LUPA PASSWORD OTP, WELCOME AUDIO
// ============================================================================
app.post("/api/auth/register-request", async (req, res) => {
  const { nim_nip, nama_lengkap, email, password, fakultas_id, prodi, angkatan, no_hp } = req.body || {};

  if (!nim_nip || !nama_lengkap || !email || !password) {
    return res.status(400).json({ error: "NIM, Nama Lengkap, Email, dan Password wajib diisi." });
  }
  if (String(password).length < 6) {
    return res.status(400).json({ error: "Password minimal 6 karakter." });
  }

  const cleanEmail = String(email).trim().toLowerCase();
  const cleanNim = String(nim_nip).trim();
  const cleanNama = String(nama_lengkap).trim();

  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
    return res.status(400).json({ error: "Format alamat email tidak valid." });
  }

  try {
    // Pastikan NIM dan Email belum terdaftar
    const dup = await pool.query(
      "SELECT email, nim_nip FROM users WHERE LOWER(email) = $1 OR nim_nip = $2 LIMIT 1",
      [cleanEmail, cleanNim]
    );
    if (dup.rows.length > 0) {
      const sameEmail = dup.rows[0].email.toLowerCase() === cleanEmail;
      return res.status(409).json({
        error: sameEmail
          ? "Email tersebut sudah terdaftar. Silakan langsung Masuk Akun."
          : "NIM tersebut sudah terdaftar pada akun lain.",
      });
    }

    // Hash password terlebih dahulu di PostgreSQL agar password polos tidak pernah disimpan
    const hashRes = await pool.query("SELECT crypt($1, gen_salt('bf')) AS h", [String(password)]);
    const passwordHash = hashRes.rows[0].h;

    const kodeOtp = generateOtp6();
    const payload = {
      nim_nip: cleanNim,
      nama_lengkap: cleanNama,
      email: cleanEmail,
      password_hash: passwordHash,
      fakultas_id: fakultas_id ? Number(fakultas_id) : null,
      prodi: prodi ? String(prodi).trim() : null,
      angkatan: angkatan ? Number(angkatan) : new Date().getFullYear(),
      no_hp: no_hp ? String(no_hp).trim() : null,
    };

    // Nonaktifkan OTP register lama untuk email ini
    await pool.query(
      "UPDATE otp_verifications SET used = TRUE WHERE email = $1 AND tujuan = 'register' AND used = FALSE",
      [cleanEmail]
    );

    await pool.query(
      `INSERT INTO otp_verifications (email, kode_otp, tujuan, payload, expires_at)
       VALUES ($1, $2, 'register', $3::jsonb, NOW() + INTERVAL '5 minutes')`,
      [cleanEmail, kodeOtp, JSON.stringify(payload)]
    );

    const delivery = await kirimEmailOtp({
      email: cleanEmail,
      nama: cleanNama,
      kode: kodeOtp,
      tujuan: "register",
    });

    res.json({
      message:
        delivery.mode === "email_terkirim"
          ? `Kode OTP 6 digit telah dikirim ke ${cleanEmail}. Cek Inbox atau folder Spam.`
          : `Kode verifikasi 6 digit telah dibuat. Silakan masukkan kode untuk melanjutkan.`,
      email: cleanEmail,
      delivery_mode: delivery.mode,
      dev_otp: delivery.dev_otp || null,
      expires_in_sec: 300,
    });
  } catch (err) {
    console.error("Register OTP request error:", err);
    res.status(500).json({
      error: smtpConfigured
        ? `Gagal mengirim email OTP (${err.message}). Periksa SMTP_USER & App Password di .env.`
        : "Terjadi kesalahan saat membuat kode OTP.",
    });
  }
});

app.post("/api/auth/register-verify", async (req, res) => {
  const { email, kode_otp } = req.body || {};
  const cleanEmail = String(email || "").trim().toLowerCase();
  const cleanKode = String(kode_otp || "").trim();

  if (!cleanEmail || !/^\d{6}$/.test(cleanKode)) {
    return res.status(400).json({ error: "Masukkan 6 digit kode verifikasi yang valid." });
  }

  try {
    const otpRes = await pool.query(
      `SELECT id, payload, expires_at
       FROM otp_verifications
       WHERE email = $1 AND kode_otp = $2 AND tujuan = 'register' AND used = FALSE
       ORDER BY created_at DESC LIMIT 1`,
      [cleanEmail, cleanKode]
    );

    if (otpRes.rows.length === 0) {
      return res.status(400).json({ error: "Kode OTP 6 digit salah. Periksa kembali kode Anda." });
    }

    const rec = otpRes.rows[0];
    if (new Date(rec.expires_at) < new Date()) {
      return res.status(400).json({ error: "Kode OTP sudah kedaluwarsa (lebih dari 5 menit). Silakan kirim ulang kode." });
    }

    const p = rec.payload;
    const defaultMusyrif = await pool.query(
      "SELECT id FROM users WHERE role = 'musyrif' AND is_active = TRUE ORDER BY created_at ASC LIMIT 1"
    );
    const musyrifId = defaultMusyrif.rows[0]?.id || null;

    const { rows } = await pool.query(
      `INSERT INTO users (
         nim_nip, nama_lengkap, email, password_hash, role,
         fakultas_id, prodi, angkatan, no_hp, musyrif_id, email_verified
       )
       VALUES ($1, $2, $3, $4, 'mahasiswa', $5, $6, $7, $8, $9, TRUE)
       RETURNING id, nim_nip, nama_lengkap, email, role, fakultas_id, prodi, angkatan, poin_total, streak_hari, email_verified`,
      [
        p.nim_nip,
        p.nama_lengkap,
        p.email,
        p.password_hash,
        p.fakultas_id,
        p.prodi,
        p.angkatan,
        p.no_hp,
        musyrifId,
      ]
    );

    await pool.query("UPDATE otp_verifications SET used = TRUE WHERE id = $1", [rec.id]);

    const user = rows[0];
    await catatLog(user.id, "REGISTER_OTP", `Akun terverifikasi OTP: ${user.nama_lengkap} (${user.nim_nip})`);

    const token = jwt.sign(
      { id: user.id, role: user.role, nama_lengkap: user.nama_lengkap, email: user.email },
      JWT_SECRET,
      { expiresIn: "7d" }
    );

    res.status(201).json({
      message: "Email terverifikasi! Selamat datang di SUSKA HAFIDZ.",
      token,
      user,
    });
  } catch (err) {
    if (err.code === "23505") {
      return res.status(409).json({ error: "Akun dengan NIM atau Email ini sudah aktif sebelumnya." });
    }
    console.error("Register verify error:", err);
    res.status(500).json({ error: "Gagal menyelesaikan verifikasi akun." });
  }
});

// Lupa Password via OTP 6 Digit
app.post("/api/auth/forgot-request", async (req, res) => {
  const cleanEmail = String(req.body?.email || "").trim().toLowerCase();
  if (!cleanEmail) return res.status(400).json({ error: "Masukkan email akun Anda." });

  try {
    const uRes = await pool.query("SELECT id, nama_lengkap, email FROM users WHERE LOWER(email) = $1 LIMIT 1", [cleanEmail]);
    if (uRes.rows.length === 0) {
      return res.status(404).json({ error: "Email tersebut tidak ditemukan di database SUSKA HAFIDZ." });
    }
    const user = uRes.rows[0];
    const kodeOtp = generateOtp6();

    await pool.query(
      "UPDATE otp_verifications SET used = TRUE WHERE email = $1 AND tujuan = 'reset_password' AND used = FALSE",
      [cleanEmail]
    );
    await pool.query(
      `INSERT INTO otp_verifications (email, kode_otp, tujuan, expires_at)
       VALUES ($1, $2, 'reset_password', NOW() + INTERVAL '5 minutes')`,
      [cleanEmail, kodeOtp]
    );

    const delivery = await kirimEmailOtp({
      email: cleanEmail,
      nama: user.nama_lengkap,
      kode: kodeOtp,
      tujuan: "reset_password",
    });

    res.json({
      message:
        delivery.mode === "email_terkirim"
          ? `Kode reset 6 digit dikirim ke ${cleanEmail}.`
          : "Kode reset 6 digit telah dibuat. Silakan masukkan kode untuk mengatur ulang password.",
      delivery_mode: delivery.mode,
      dev_otp: delivery.dev_otp || null,
    });
  } catch (err) {
    console.error("Forgot request error:", err);
    res.status(500).json({ error: "Gagal mengirim kode reset password." });
  }
});

app.post("/api/auth/forgot-verify", async (req, res) => {
  const { email, kode_otp, password_baru } = req.body || {};
  const cleanEmail = String(email || "").trim().toLowerCase();
  const cleanKode = String(kode_otp || "").trim();

  if (!cleanEmail || !/^\d{6}$/.test(cleanKode) || !password_baru || String(password_baru).length < 6) {
    return res.status(400).json({ error: "Isi kode OTP 6 digit dan password baru minimal 6 karakter." });
  }

  try {
    const otpRes = await pool.query(
      `SELECT id, expires_at FROM otp_verifications
       WHERE email = $1 AND kode_otp = $2 AND tujuan = 'reset_password' AND used = FALSE
       ORDER BY created_at DESC LIMIT 1`,
      [cleanEmail, cleanKode]
    );
    if (otpRes.rows.length === 0) {
      return res.status(400).json({ error: "Kode OTP reset password salah." });
    }
    if (new Date(otpRes.rows[0].expires_at) < new Date()) {
      return res.status(400).json({ error: "Kode OTP sudah kedaluwarsa. Minta kode baru." });
    }

    const uRes = await pool.query(
      `UPDATE users SET password_hash = crypt($1, gen_salt('bf')), updated_at = NOW()
       WHERE LOWER(email) = $2 RETURNING id, nama_lengkap`,
      [String(password_baru), cleanEmail]
    );
    await pool.query("UPDATE otp_verifications SET used = TRUE WHERE id = $1", [otpRes.rows[0].id]);

    if (uRes.rows[0]) {
      await catatLog(uRes.rows[0].id, "RESET_PASSWORD", `Password direset via OTP 6 digit (${cleanEmail})`);
    }
    res.json({ message: "Password berhasil diperbarui! Silakan masuk dengan password baru Anda." });
  } catch (err) {
    console.error("Forgot verify error:", err);
    res.status(500).json({ error: "Gagal memperbarui password." });
  }
});

app.post("/api/auth/login", async (req, res) => {
  const { identifier, email, password } = req.body || {};
  const loginKey = String(identifier || email || "").trim();

  if (!loginKey || !password) {
    return res.status(400).json({ error: "Email/NIM dan Password wajib diisi." });
  }

  try {
    const { rows } = await pool.query(
      `SELECT u.id, u.nim_nip, u.nama_lengkap, u.email, u.role, u.fakultas_id,
              f.kode AS kode_fakultas, f.nama_fakultas,
              u.prodi, u.angkatan, u.no_hp, u.poin_total, u.streak_hari, u.is_active,
              (u.welcome_audio IS NOT NULL) AS has_welcome_audio
       FROM users u
       LEFT JOIN fakultas f ON f.id = u.fakultas_id
       WHERE (LOWER(u.email) = LOWER($1) OR u.nim_nip = $1)
         AND u.password_hash = crypt($2, u.password_hash)
       LIMIT 1`,
      [loginKey, String(password)]
    );

    if (rows.length === 0) {
      return res.status(401).json({ error: "Email/NIM atau Password salah." });
    }

    const user = rows[0];
    if (!user.is_active) {
      return res.status(403).json({ error: "Akun Anda sedang dinonaktifkan oleh Admin." });
    }

    await catatLog(user.id, "LOGIN", `${user.nama_lengkap} (${user.role}) masuk ke sistem`);

    const token = jwt.sign(
      { id: user.id, role: user.role, nama_lengkap: user.nama_lengkap, email: user.email },
      JWT_SECRET,
      { expiresIn: "7d" }
    );

    res.json({ message: "Login berhasil.", token, user });
  } catch (err) {
    console.error("Login error:", err);
    res.status(500).json({ error: "Layanan sedang mengalami gangguan koneksi. Silakan coba beberapa saat lagi." });
  }
});

app.get("/api/auth/me", authRequired, async (req, res) => {
  try {
    const userRes = await pool.query(
      `SELECT u.id, u.nim_nip, u.nama_lengkap, u.email, u.role, u.fakultas_id,
              f.kode AS kode_fakultas, f.nama_fakultas,
              u.prodi, u.angkatan, u.no_hp, u.poin_total, u.streak_hari,
              u.email_verified, u.welcome_audio, u.created_at
       FROM users u
       LEFT JOIN fakultas f ON f.id = u.fakultas_id
       WHERE u.id = $1`,
      [req.user.id]
    );
    if (userRes.rows.length === 0) {
      return res.status(404).json({ error: "Pengguna tidak ditemukan." });
    }
    const user = userRes.rows[0];

    let progres = null;
    let badges = [];
    if (user.role === "mahasiswa") {
      const progRes = await pool.query("SELECT * FROM v_progres_mahasiswa WHERE mahasiswa_id = $1", [user.id]);
      progres = progRes.rows[0] || {
        total_surah_lulus: 0,
        target_surah: 37,
        total_ayat_lulus: 0,
        target_ayat: 564,
        persen_surah: 0,
        persen_ayat: 0,
        rata_rata_nilai: 0,
      };

      const badgeRes = await pool.query(
        `SELECT b.kode_badge, b.nama_badge, b.deskripsi, b.ikon, b.syarat_surah,
                ub.diperoleh_at, (ub.id IS NOT NULL) AS unlocked
         FROM badges b
         LEFT JOIN user_badges ub ON ub.badge_id = b.id AND ub.user_id = $1
         ORDER BY b.syarat_surah ASC`,
        [user.id]
      );
      badges = badgeRes.rows;
    }

    let antreanMenunggu = 0;
    if (user.role === "musyrif" || user.role === "admin") {
      const qRes = await pool.query("SELECT COUNT(*)::INT AS c FROM setoran WHERE status = 'menunggu'");
      antreanMenunggu = qRes.rows[0]?.c || 0;
    }

    res.json({ user, progres, badges, antreanMenunggu });
  } catch (err) {
    console.error("Me error:", err);
    res.status(500).json({ error: "Gagal memuat profil pengguna." });
  }
});

// Simpan / Hapus Rekaman Suara Sapaan Masuk ("Halo ... selamat datang di SUSKA HAFIDZ")
app.put("/api/auth/welcome-audio", authRequired, async (req, res) => {
  const { audio_data } = req.body || {};
  if (!audio_data || typeof audio_data !== "string" || !audio_data.startsWith("data:audio/")) {
    return res.status(400).json({ error: "Format rekaman audio tidak valid." });
  }
  if (audio_data.length > 3_500_000) {
    return res.status(413).json({ error: "Durasi rekaman terlalu besar. Maksimal 12 detik agar ringan diputar." });
  }

  try {
    await pool.query("UPDATE users SET welcome_audio = $1, updated_at = NOW() WHERE id = $2", [audio_data, req.user.id]);
    await catatLog(req.user.id, "REKAM_SAPAAN", "Memperbarui rekaman suara sapaan masuk dashboard");
    res.json({ message: "Suara sapaan berhasil disimpan dan akan otomatis diputar saat Anda masuk." });
  } catch (err) {
    console.error("Save welcome audio error:", err);
    res.status(500).json({ error: "Gagal menyimpan rekaman suara sapaan." });
  }
});

app.delete("/api/auth/welcome-audio", authRequired, async (req, res) => {
  try {
    await pool.query("UPDATE users SET welcome_audio = NULL, updated_at = NOW() WHERE id = $1", [req.user.id]);
    res.json({ message: "Rekaman suara dihapus. Kembali menggunakan suara sapaan otomatis." });
  } catch {
    res.status(500).json({ error: "Gagal menghapus rekaman suara." });
  }
});

// ============================================================================
// 6. ENDPOINT SURAH & 564 AYAT JUZ 30
// ============================================================================
app.get("/api/surah", authRequired, async (req, res) => {
  try {
    const { rows } = await pool.query(
      `SELECT s.*,
              (
                SELECT st.status
                FROM setoran st
                WHERE st.mahasiswa_id = $1 AND st.nomor_surah = s.nomor_surah
                ORDER BY
                  CASE st.status
                    WHEN 'lulus' THEN 1
                    WHEN 'menunggu' THEN 2
                    WHEN 'revisi' THEN 3
                    ELSE 4
                  END,
                  st.created_at DESC
                LIMIT 1
              ) AS status_saya,
              (
                SELECT st.nilai_akhir
                FROM setoran st
                WHERE st.mahasiswa_id = $1 AND st.nomor_surah = s.nomor_surah AND st.status = 'lulus'
                ORDER BY st.nilai_akhir DESC NULLS LAST
                LIMIT 1
              ) AS nilai_terbaik,
              (
                SELECT st.predikat
                FROM setoran st
                WHERE st.mahasiswa_id = $1 AND st.nomor_surah = s.nomor_surah AND st.status = 'lulus'
                ORDER BY st.nilai_akhir DESC NULLS LAST
                LIMIT 1
              ) AS predikat_terbaik
       FROM surah s
       ORDER BY s.nomor_surah ASC`,
      [req.user.id]
    );
    res.json(rows);
  } catch (err) {
    console.error("Surah error:", err);
    res.status(500).json({ error: "Gagal memuat daftar surah Juz 30." });
  }
});

app.get("/api/surah/:nomor/ayat", authRequired, async (req, res) => {
  const nomor = Number(req.params.nomor);
  if (!nomor || nomor < 78 || nomor > 114) {
    return res.status(400).json({ error: "Nomor surah harus antara 78 (An-Naba) sampai 114 (An-Nas)." });
  }
  try {
    const surahRes = await pool.query("SELECT * FROM surah WHERE nomor_surah = $1", [nomor]);
    if (surahRes.rows.length === 0) return res.status(404).json({ error: "Surah tidak ditemukan." });
    const ayatRes = await pool.query(
      "SELECT id, nomor_surah, nomor_ayat, teks_arab, teks_latin, terjemahan_id, audio_url FROM ayat WHERE nomor_surah = $1 ORDER BY nomor_ayat ASC",
      [nomor]
    );
    res.json({ surah: surahRes.rows[0], ayat: ayatRes.rows });
  } catch (err) {
    console.error("Ayat error:", err);
    res.status(500).json({ error: "Gagal memuat ayat surah." });
  }
});

// ============================================================================
// 7. ENDPOINT SETORAN (MAHASISWA) & LEADERBOARD
// ============================================================================
app.get("/api/setoran/saya", authRequired, async (req, res) => {
  try {
    const { rows } = await pool.query(
      `SELECT st.*, s.nama_latin, s.nama_arab, s.jumlah_ayat, s.arti,
              m.nama_lengkap AS nama_musyrif
       FROM setoran st
       JOIN surah s ON s.nomor_surah = st.nomor_surah
       LEFT JOIN users m ON m.id = st.musyrif_id
       WHERE st.mahasiswa_id = $1
       ORDER BY st.created_at DESC`,
      [req.user.id]
    );
    res.json(rows);
  } catch {
    res.status(500).json({ error: "Gagal memuat riwayat setoran." });
  }
});

app.post("/api/setoran", authRequired, allowRoles("mahasiswa", "admin"), async (req, res) => {
  const { nomor_surah, ayat_mulai, ayat_selesai, metode, jadwal_setor, musyrif_id, catatan_awal } = req.body || {};
  const noSurah = Number(nomor_surah);

  if (!noSurah || noSurah < 78 || noSurah > 114) {
    return res.status(400).json({ error: "Pilih surah Juz 30 yang valid (An-Naba s.d. An-Nas)." });
  }

  try {
    const surahRes = await pool.query("SELECT nama_latin, jumlah_ayat FROM surah WHERE nomor_surah = $1", [noSurah]);
    if (surahRes.rows.length === 0) return res.status(404).json({ error: "Surah tidak ditemukan." });

    const maxAyat = surahRes.rows[0].jumlah_ayat;
    const mulai = Math.max(1, Number(ayat_mulai || 1));
    const selesai = Math.min(maxAyat, Number(ayat_selesai || maxAyat));
    if (selesai < mulai) return res.status(400).json({ error: "Rentang ayat tidak valid." });

    let targetMusyrif = musyrif_id || null;
    if (!targetMusyrif) {
      const mRes = await pool.query("SELECT id FROM users WHERE role = 'musyrif' AND is_active = TRUE ORDER BY created_at ASC LIMIT 1");
      targetMusyrif = mRes.rows[0]?.id || null;
    }

    const kodeTiket = buatKodeTiket();
    const metodeValid = metode === "audio_online" ? "audio_online" : "tatap_muka";

    const { rows } = await pool.query(
      `INSERT INTO setoran (
         kode_tiket, mahasiswa_id, musyrif_id, nomor_surah,
         ayat_mulai, ayat_selesai, metode, jadwal_setor, status, catatan_musyrif
       )
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, 'menunggu', $9)
       RETURNING *`,
      [
        kodeTiket,
        req.user.id,
        targetMusyrif,
        noSurah,
        mulai,
        selesai,
        metodeValid,
        jadwal_setor || new Date().toISOString(),
        catatan_awal ? `[Catatan Mahasiswa]: ${String(catatan_awal).trim()}` : null,
      ]
    );

    await catatLog(req.user.id, "AJUKAN_SETORAN", `Tiket ${kodeTiket} — Surah ${surahRes.rows[0].nama_latin} (Ayat ${mulai}-${selesai})`);
    res.status(201).json({ message: `Tiket setoran ${kodeTiket} berhasil diajukan!`, setoran: rows[0] });
  } catch (err) {
    console.error("Create setoran error:", err);
    res.status(500).json({ error: "Gagal mengajukan setoran hafalan." });
  }
});

app.delete("/api/setoran/:id", authRequired, async (req, res) => {
  try {
    const { rowCount } = await pool.query(
      `UPDATE setoran SET status = 'dibatalkan' WHERE id = $1 AND mahasiswa_id = $2 AND status = 'menunggu'`,
      [req.params.id, req.user.id]
    );
    if (rowCount === 0) return res.status(404).json({ error: "Setoran tidak ditemukan atau sudah dinilai." });
    await catatLog(req.user.id, "BATAL_SETORAN", `Membatalkan setoran ID ${req.params.id}`);
    res.json({ message: "Pengajuan setoran dibatalkan." });
  } catch {
    res.status(500).json({ error: "Gagal membatalkan setoran." });
  }
});

app.get("/api/leaderboard", authRequired, async (req, res) => {
  try {
    const { rows } = await pool.query(
      `SELECT v.*, u.poin_total, u.streak_hari
       FROM v_progres_mahasiswa v
       JOIN users u ON u.id = v.mahasiswa_id
       WHERE u.is_active = TRUE
       ORDER BY v.total_surah_lulus DESC, v.total_ayat_lulus DESC, v.rata_rata_nilai DESC, u.poin_total DESC
       LIMIT 15`
    );
    res.json(rows);
  } catch {
    res.status(500).json({ error: "Gagal memuat papan peringkat." });
  }
});

// ============================================================================
// 8. ENDPOINT MUSYRIF & ADMIN
// ============================================================================
app.get("/api/musyrif/setoran", authRequired, allowRoles("musyrif", "admin"), async (req, res) => {
  const { status } = req.query;
  try {
    const params = [];
    let whereClause = "WHERE st.status <> 'dibatalkan'";
    if (status && ["menunggu", "lulus", "revisi"].includes(status)) {
      params.push(status);
      whereClause = `WHERE st.status = $1`;
    }

    const { rows } = await pool.query(
      `SELECT st.*, s.nama_latin, s.nama_arab, s.jumlah_ayat,
              mhs.nim_nip, mhs.nama_lengkap AS nama_mahasiswa, mhs.prodi,
              f.kode AS kode_fakultas, msr.nama_lengkap AS nama_musyrif
       FROM setoran st
       JOIN surah s ON s.nomor_surah = st.nomor_surah
       JOIN users mhs ON mhs.id = st.mahasiswa_id
       LEFT JOIN fakultas f ON f.id = mhs.fakultas_id
       LEFT JOIN users msr ON msr.id = st.musyrif_id
       ${whereClause}
       ORDER BY
         CASE st.status WHEN 'menunggu' THEN 1 WHEN 'revisi' THEN 2 ELSE 3 END,
         st.created_at DESC`,
      params
    );
    res.json(rows);
  } catch {
    res.status(500).json({ error: "Gagal memuat daftar antrean setoran." });
  }
});

app.patch("/api/musyrif/setoran/:id/nilai", authRequired, allowRoles("musyrif", "admin"), async (req, res) => {
  const { status, nilai_tajwid, nilai_kelancaran, nilai_makhraj, catatan_musyrif } = req.body || {};
  if (!["lulus", "revisi"].includes(status)) return res.status(400).json({ error: "Status harus 'lulus' atau 'revisi'." });

  const tajwid = Number(nilai_tajwid);
  const lancar = Number(nilai_kelancaran);
  const makhraj = Number(nilai_makhraj);
  if ([tajwid, lancar, makhraj].some((n) => Number.isNaN(n) || n < 0 || n > 100)) {
    return res.status(400).json({ error: "Nilai harus antara 0 sampai 100." });
  }

  try {
    const prevRes = await pool.query("SELECT id, kode_tiket, mahasiswa_id, nomor_surah, status FROM setoran WHERE id = $1", [req.params.id]);
    if (prevRes.rows.length === 0) return res.status(404).json({ error: "Data setoran tidak ditemukan." });
    const prev = prevRes.rows[0];

    const { rows } = await pool.query(
      `UPDATE setoran
       SET status = $1, nilai_tajwid = $2, nilai_kelancaran = $3, nilai_makhraj = $4,
           catatan_musyrif = $5, musyrif_id = $6, dinilai_at = NOW()
       WHERE id = $7 RETURNING *`,
      [status, tajwid, lancar, makhraj, catatan_musyrif || "", req.user.id, req.params.id]
    );
    const updated = rows[0];

    if (status === "lulus" && prev.status !== "lulus") {
      await prosesRewardMahasiswa(prev.mahasiswa_id, prev.nomor_surah);
    }

    await catatLog(req.user.id, "NILAI_SETORAN", `Tiket ${prev.kode_tiket} dinilai ${status.toUpperCase()} (${updated.nilai_akhir} - ${updated.predikat})`);
    res.json({ message: `Penilaian tersimpan! Predikat: ${updated.predikat} (${updated.nilai_akhir}).`, setoran: updated });
  } catch (err) {
    console.error("Nilai setoran error:", err);
    res.status(500).json({ error: "Gagal menyimpan penilaian setoran." });
  }
});

app.get("/api/admin/overview", authRequired, allowRoles("admin"), async (req, res) => {
  try {
    const statsRes = await pool.query(`
      SELECT
        (SELECT COUNT(*)::INT FROM users WHERE role = 'mahasiswa') AS total_mahasiswa,
        (SELECT COUNT(*)::INT FROM users WHERE role = 'musyrif') AS total_musyrif,
        (SELECT COUNT(*)::INT FROM users WHERE role = 'admin') AS total_admin,
        (SELECT COUNT(*)::INT FROM setoran WHERE status = 'menunggu') AS setoran_menunggu,
        (SELECT COUNT(*)::INT FROM setoran WHERE status = 'lulus') AS setoran_lulus,
        (SELECT COUNT(*)::INT FROM setoran WHERE status = 'revisi') AS setoran_revisi,
        (SELECT COALESCE(ROUND(AVG(nilai_akhir), 1), 0) FROM setoran WHERE status = 'lulus') AS rata_rata_kampus
    `);
    const fakultasRes = await pool.query(`
      SELECT f.kode, f.nama_fakultas,
             COUNT(DISTINCT u.id)::INT AS jumlah_mahasiswa,
             COUNT(DISTINCT CASE WHEN st.status = 'lulus' THEN st.id END)::INT AS total_lulus
      FROM fakultas f
      LEFT JOIN users u ON u.fakultas_id = f.id AND u.role = 'mahasiswa'
      LEFT JOIN setoran st ON st.mahasiswa_id = u.id
      GROUP BY f.id, f.kode, f.nama_fakultas
      ORDER BY total_lulus DESC, jumlah_mahasiswa DESC, f.id ASC
    `);
    res.json({ stats: statsRes.rows[0], fakultas: fakultasRes.rows });
  } catch {
    res.status(500).json({ error: "Gagal memuat statistik admin." });
  }
});

app.get("/api/admin/users", authRequired, allowRoles("admin"), async (req, res) => {
  try {
    const { rows } = await pool.query(`
      SELECT u.id, u.nim_nip, u.nama_lengkap, u.email, u.role, u.prodi, u.angkatan,
             u.poin_total, u.is_active, u.email_verified, u.created_at, f.kode AS kode_fakultas,
             COALESCE(v.total_surah_lulus, 0)::INT AS total_surah_lulus
      FROM users u
      LEFT JOIN fakultas f ON f.id = u.fakultas_id
      LEFT JOIN v_progres_mahasiswa v ON v.mahasiswa_id = u.id
      ORDER BY CASE u.role WHEN 'admin' THEN 1 WHEN 'musyrif' THEN 2 ELSE 3 END, u.created_at DESC
    `);
    res.json(rows);
  } catch {
    res.status(500).json({ error: "Gagal memuat daftar pengguna." });
  }
});

app.post("/api/admin/users", authRequired, allowRoles("admin"), async (req, res) => {
  const { nim_nip, nama_lengkap, email, password, role, fakultas_id, prodi } = req.body || {};
  if (!nim_nip || !nama_lengkap || !email || !password || !["admin", "musyrif", "mahasiswa"].includes(role)) {
    return res.status(400).json({ error: "Lengkapi seluruh data akun." });
  }
  try {
    const { rows } = await pool.query(
      `INSERT INTO users (nim_nip, nama_lengkap, email, password_hash, role, fakultas_id, prodi, email_verified)
       VALUES ($1, $2, LOWER($3), crypt($4, gen_salt('bf')), $5, $6, $7, TRUE)
       RETURNING id, nim_nip, nama_lengkap, email, role`,
      [String(nim_nip).trim(), String(nama_lengkap).trim(), String(email).trim(), String(password), role, fakultas_id ? Number(fakultas_id) : null, prodi ? String(prodi).trim() : null]
    );
    await catatLog(req.user.id, "TAMBAH_USER", `Admin membuat akun ${role}: ${rows[0].nama_lengkap}`);
    res.status(201).json({ message: `Akun ${role} berhasil ditambahkan.`, user: rows[0] });
  } catch (err) {
    if (err.code === "23505") return res.status(409).json({ error: "NIM/NIP atau Email sudah dipakai." });
    res.status(500).json({ error: "Gagal menambahkan akun baru." });
  }
});

app.patch("/api/admin/users/:id/toggle", authRequired, allowRoles("admin"), async (req, res) => {
  if (req.params.id === req.user.id) return res.status(400).json({ error: "Tidak dapat menonaktifkan akun sendiri." });
  try {
    const { rows } = await pool.query(`UPDATE users SET is_active = NOT is_active, updated_at = NOW() WHERE id = $1 RETURNING id, nama_lengkap, is_active`, [req.params.id]);
    if (rows.length === 0) return res.status(404).json({ error: "User tidak ditemukan." });
    await catatLog(req.user.id, "TOGGLE_USER", `Status ${rows[0].nama_lengkap} -> ${rows[0].is_active ? "AKTIF" : "NONAKTIF"}`);
    res.json({ message: `Akun ${rows[0].nama_lengkap} kini ${rows[0].is_active ? "Aktif" : "Nonaktif"}.`, user: rows[0] });
  } catch {
    res.status(500).json({ error: "Gagal mengubah status akun." });
  }
});

app.patch("/api/admin/users/:id/role", authRequired, allowRoles("admin"), async (req, res) => {
  const { role } = req.body || {};
  if (!["admin", "musyrif", "mahasiswa"].includes(role)) return res.status(400).json({ error: "Role tidak valid." });
  if (req.params.id === req.user.id) return res.status(400).json({ error: "Tidak dapat mengubah role akun sendiri." });
  try {
    const { rows } = await pool.query(`UPDATE users SET role = $1, updated_at = NOW() WHERE id = $2 RETURNING id, nama_lengkap, role`, [role, req.params.id]);
    if (rows.length === 0) return res.status(404).json({ error: "User tidak ditemukan." });
    await catatLog(req.user.id, "UBAH_ROLE", `Role ${rows[0].nama_lengkap} -> ${role}`);
    res.json({ message: `Role ${rows[0].nama_lengkap} diubah menjadi ${role}.`, user: rows[0] });
  } catch {
    res.status(500).json({ error: "Gagal mengubah role akun." });
  }
});

app.get("/api/admin/logs", authRequired, allowRoles("admin"), async (req, res) => {
  try {
    const { rows } = await pool.query(`
      SELECT l.id, l.aksi, l.detail, l.created_at, u.nama_lengkap, u.role
      FROM log_aktivitas l LEFT JOIN users u ON u.id = l.user_id
      ORDER BY l.created_at DESC LIMIT 45
    `);
    res.json(rows);
  } catch {
    res.status(500).json({ error: "Gagal memuat log aktivitas." });
  }
});

app.get("*", (req, res) => {
  res.sendFile(path.join(__dirname, "public", "index.html"));
});

function getLocalIPv4() {
  const nets = os.networkInterfaces();
  const ips = [];
  for (const name of Object.keys(nets)) {
    for (const net of nets[name]) {
      if (net.family === "IPv4" && !net.internal) ips.push(net.address);
    }
  }
  return ips;
}

app.listen(PORT, "0.0.0.0", async () => {
  console.log("\n==============================================================");
  console.log("  SUSKA HAFIDZ — Portal Tahfidz UIN Sultan Syarif Kasim Riau");
  console.log("==============================================================");
  console.log(`  Buka di Laptop : http://localhost:${PORT}`);
  getLocalIPv4().forEach((ip) => console.log(`  Buka di HP     : http://${ip}:${PORT}  (Wi-Fi/Hotspot sama)`));
  console.log(`  Email OTP SMTP : ${smtpConfigured ? "AKTIF (" + process.env.SMTP_USER + ")" : "MODE SIMULASI LOKAL (isi SMTP_USER di .env untuk Gmail asli)"}`);
  try {
    await autoMigrate();
    const check = await pool.query("SELECT (SELECT COUNT(*) FROM surah) AS s, (SELECT COUNT(*) FROM ayat) AS a");
    console.log(`  Database PG    : TERHUBUNG (${check.rows[0].s} surah, ${check.rows[0].a} ayat)`);
  } catch (err) {
    console.log("  Database PG    : BELUM TERHUBUNG ->", err.message);
  }
  console.log("==============================================================\n");
});

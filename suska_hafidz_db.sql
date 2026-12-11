-- ============================================================================
-- SUSKA HAFIDZ - Platform Setoran Hafalan Al-Qur'an Juz 30 (UIN Suska Riau)
-- Database Engine : PostgreSQL 19.0 & Supabase Ready
-- Cakupan Surah   : Juz 30 (An-Naba [78] s.d. An-Nas [114] - 37 Surah, 564 Ayat)
-- Role Pengguna   : admin, musyrif, mahasiswa (bisa register mandiri)
-- ============================================================================

SET client_encoding = 'UTF8';

-- Aktifkan ekstensi enkripsi password & UUID (bawaan PostgreSQL & Supabase)
CREATE EXTENSION IF NOT EXISTS pgcrypto;

-- ----------------------------------------------------------------------------
-- 1. TIPE ENUM (Peran, Status Setoran, Predikat Nilai, Metode)
-- ----------------------------------------------------------------------------
DO $$ BEGIN
    CREATE TYPE user_role AS ENUM ('admin', 'musyrif', 'mahasiswa');
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
    CREATE TYPE status_setoran AS ENUM ('menunggu', 'lulus', 'revisi', 'dibatalkan');
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
    CREATE TYPE predikat_nilai AS ENUM ('Mumtaz', 'Jayyid Jiddan', 'Jayyid', 'Maqbul');
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
    CREATE TYPE metode_setoran AS ENUM ('tatap_muka', 'audio_online');
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

-- ----------------------------------------------------------------------------
-- 2. TABEL FAKULTAS (UIN Suska Riau)
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS fakultas (
    id              SERIAL PRIMARY KEY,
    kode            VARCHAR(10) UNIQUE NOT NULL,
    nama_fakultas   VARCHAR(120) NOT NULL
);

INSERT INTO fakultas (kode, nama_fakultas) VALUES
('FTK',  'Fakultas Tarbiyah dan Keguruan'),
('FSK',  'Fakultas Syariah dan Hukum'),
('FUSH', 'Fakultas Ushuluddin'),
('FDK',  'Fakultas Dakwah dan Komunikasi'),
('FST',  'Fakultas Sains dan Teknologi'),
('FPSI', 'Fakultas Psikologi'),
('FEIS', 'Fakultas Ekonomi dan Ilmu Sosial'),
('FPP',  'Fakultas Pertanian dan Peternakan')
ON CONFLICT (kode) DO NOTHING;

-- ----------------------------------------------------------------------------
-- 3. TABEL USERS (Admin, Musyrif/Dosen, dan Mahasiswa)
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS users (
    id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    nim_nip         VARCHAR(30) UNIQUE NOT NULL,
    nama_lengkap    VARCHAR(120) NOT NULL,
    email           VARCHAR(120) UNIQUE NOT NULL,
    password_hash   TEXT NOT NULL,
    role            user_role NOT NULL DEFAULT 'mahasiswa',
    fakultas_id     INT REFERENCES fakultas(id) ON DELETE SET NULL,
    prodi           VARCHAR(100),
    angkatan        SMALLINT,
    no_hp           VARCHAR(20),
    foto_url        TEXT,
    musyrif_id      UUID REFERENCES users(id) ON DELETE SET NULL,
    poin_total      INT NOT NULL DEFAULT 0,
    streak_hari     INT NOT NULL DEFAULT 0,
    is_active       BOOLEAN NOT NULL DEFAULT TRUE,
    created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at      TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_users_role ON users(role);
CREATE INDEX IF NOT EXISTS idx_users_email ON users(email);

-- ----------------------------------------------------------------------------
-- 4. TABEL SURAH (Khusus Juz 30: An-Naba s.d. An-Nas)
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS surah (
    nomor_surah     SMALLINT PRIMARY KEY CHECK (nomor_surah BETWEEN 78 AND 114),
    nama_latin      VARCHAR(60) NOT NULL,
    nama_arab       VARCHAR(60) NOT NULL,
    arti            VARCHAR(100) NOT NULL,
    jumlah_ayat     SMALLINT NOT NULL,
    tempat_turun    VARCHAR(15) NOT NULL CHECK (tempat_turun IN ('Makkiyah', 'Madaniyah')),
    juz             SMALLINT NOT NULL DEFAULT 30,
    urutan_juz30    SMALLINT UNIQUE NOT NULL,
    bobot_poin      INT NOT NULL DEFAULT 10
);

INSERT INTO surah (nomor_surah, nama_latin, nama_arab, arti, jumlah_ayat, tempat_turun, juz, urutan_juz30, bobot_poin) VALUES
(78, 'An-Naba''', 'النبأ', 'Berita Besar', 40, 'Makkiyah', 30, 1, 80),
(79, 'An-Nazi''at', 'النازعات', 'Malaikat yang Mencabut', 46, 'Makkiyah', 30, 2, 92),
(80, '''Abasa', 'عبس', 'Bermuka Masam', 42, 'Makkiyah', 30, 3, 84),
(81, 'At-Takwir', 'التكوير', 'Penggulungan', 29, 'Makkiyah', 30, 4, 58),
(82, 'Al-Infitar', 'الانفطار', 'Terbelah', 19, 'Makkiyah', 30, 5, 38),
(83, 'Al-Mutaffifin', 'المطففين', 'Orang-orang yang Curang', 36, 'Makkiyah', 30, 6, 72),
(84, 'Al-Insyiqaq', 'الانشقاق', 'Terbelah', 25, 'Makkiyah', 30, 7, 50),
(85, 'Al-Buruj', 'البروج', 'Gugusan Bintang', 22, 'Makkiyah', 30, 8, 44),
(86, 'At-Tariq', 'الطارق', 'Yang Datang di Malam Hari', 17, 'Makkiyah', 30, 9, 34),
(87, 'Al-A''la', 'الأعلى', 'Yang Paling Tinggi', 19, 'Makkiyah', 30, 10, 38),
(88, 'Al-Gasyiyah', 'الغاشية', 'Hari Kiamat', 26, 'Makkiyah', 30, 11, 52),
(89, 'Al-Fajr', 'الفجر', 'Fajar', 30, 'Makkiyah', 30, 12, 60),
(90, 'Al-Balad', 'البلد', 'Negeri', 20, 'Makkiyah', 30, 13, 40),
(91, 'Asy-Syams', 'الشمس', 'Matahari', 15, 'Makkiyah', 30, 14, 30),
(92, 'Al-Lail', 'الليل', 'Malam', 21, 'Makkiyah', 30, 15, 42),
(93, 'Ad-Duha', 'الضحى', 'Waktu Duha', 11, 'Makkiyah', 30, 16, 22),
(94, 'Asy-Syarh', 'الشرح', 'Lapang', 8, 'Makkiyah', 30, 17, 16),
(95, 'At-Tin', 'التين', 'Buah Tin', 8, 'Makkiyah', 30, 18, 16),
(96, 'Al-''Alaq', 'العلق', 'Segumpal Darah', 19, 'Makkiyah', 30, 19, 38),
(97, 'Al-Qadr', 'القدر', 'Kemuliaan', 5, 'Makkiyah', 30, 20, 10),
(98, 'Al-Bayyinah', 'البينة', 'Bukti Nyata', 8, 'Madaniyah', 30, 21, 16),
(99, 'Az-Zalzalah', 'الزلزلة', 'Kegoncangan', 8, 'Madaniyah', 30, 22, 16),
(100, 'Al-''Adiyat', 'العاديات', 'Kuda Perang yang Berlari Kencang', 11, 'Makkiyah', 30, 23, 22),
(101, 'Al-Qari''ah', 'القارعة', 'Hari Kiamat', 11, 'Makkiyah', 30, 24, 22),
(102, 'At-Takasur', 'التكاثر', 'Bermegah-megahan', 8, 'Makkiyah', 30, 25, 16),
(103, 'Al-''Asr', 'العصر', 'Masa', 3, 'Makkiyah', 30, 26, 10),
(104, 'Al-Humazah', 'الهمزة', 'Pengumpat', 9, 'Makkiyah', 30, 27, 18),
(105, 'Al-Fil', 'الفيل', 'Gajah', 5, 'Makkiyah', 30, 28, 10),
(106, 'Quraisy', 'قريش', 'Suku Quraisy', 4, 'Makkiyah', 30, 29, 10),
(107, 'Al-Ma''un', 'الماعون', 'Barang yang Berguna', 7, 'Makkiyah', 30, 30, 14),
(108, 'Al-Kausar', 'الكوثر', 'Nikmat yang Banyak', 3, 'Makkiyah', 30, 31, 10),
(109, 'Al-Kafirun', 'الكافرون', 'Orang-orang Kafir', 6, 'Makkiyah', 30, 32, 12),
(110, 'An-Nasr', 'النصر', 'Pertolongan', 3, 'Madaniyah', 30, 33, 10),
(111, 'Al-Lahab', 'المسد', 'Gejolak Api', 5, 'Makkiyah', 30, 34, 10),
(112, 'Al-Ikhlas', 'الإخلاص', 'Ikhlas', 4, 'Makkiyah', 30, 35, 10),
(113, 'Al-Falaq', 'الفلق', 'Waktu Subuh', 5, 'Makkiyah', 30, 36, 10),
(114, 'An-Nas', 'الناس', 'Manusia', 6, 'Makkiyah', 30, 37, 12)
ON CONFLICT (nomor_surah) DO NOTHING;

-- ----------------------------------------------------------------------------
-- 5. TABEL AYAT AL-QUR'AN (564 Ayat Juz 30)
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS ayat (
    id              SERIAL PRIMARY KEY,
    nomor_surah     SMALLINT NOT NULL REFERENCES surah(nomor_surah) ON DELETE CASCADE,
    nomor_ayat      SMALLINT NOT NULL,
    teks_arab       TEXT NOT NULL,
    teks_latin      TEXT,
    terjemahan_id   TEXT NOT NULL,
    audio_url       TEXT,
    UNIQUE (nomor_surah, nomor_ayat)
);

CREATE INDEX IF NOT EXISTS idx_ayat_surah ON ayat(nomor_surah, nomor_ayat);

INSERT INTO ayat (nomor_surah, nomor_ayat, teks_arab, teks_latin, terjemahan_id) VALUES
(112, 1, 'قُلْ هُوَ اللَّهُ أَحَدٌ', 'Qul huwallāhu aḥad', 'Katakanlah (Muhammad), "Dialah Allah, Yang Maha Esa."'),
(112, 2, 'اللَّهُ الصَّمَدُ', 'Allāhuṣ-ṣamad', 'Allah tempat meminta segala sesuatu.'),
(112, 3, 'لَمْ يَلِدْ وَلَمْ يُولَدْ', 'Lam yalid wa lam yūlad', '(Allah) tidak beranak dan tidak pula diperanakkan.'),
(112, 4, 'وَلَمْ يَكُنْ لَهُ كُفُوًا أَحَدٌ', 'Wa lam yakul lahū kufuwan aḥad', 'Dan tidak ada sesuatu yang setara dengan Dia.'),

(113, 1, 'قُلْ أَعُوذُ بِرَبِّ الْفَلَقِ', 'Qul a''ūżu birabbil-falaq', 'Katakanlah, "Aku berlindung kepada Tuhan yang menguasai subuh (fajar),'),
(113, 2, 'مِنْ شَرِّ مَا خَلَقَ', 'Min syarri mā khalaq', 'dari kejahatan (makhluk yang) Dia ciptakan,'),
(113, 3, 'وَمِنْ شَرِّ غَاسِقٍ إِذَا وَقَبَ', 'Wa min syarri gāsiqin iżā waqab', 'dan dari kejahatan malam apabila telah gelap gulita,'),
(113, 4, 'وَمِنْ شَرِّ النَّفَّاثَاتِ فِي الْعُقَدِ', 'Wa min syarrin-naffāṡāti fil-''uqad', 'dan dari kejahatan (perempuan-perempuan) penyihir yang meniup pada buhul-buhul (talinya),'),
(113, 5, 'وَمِنْ شَرِّ حَاسِدٍ إِذَا حَسَدَ', 'Wa min syarri ḥāsidin iżā ḥasad', 'dan dari kejahatan orang yang dengki apabila dia dengki."'),

(114, 1, 'قُلْ أَعُوذُ بِرَبِّ النَّاسِ', 'Qul a''ūżu birabbin-nās', 'Katakanlah, "Aku berlindung kepada Tuhannya manusia,'),
(114, 2, 'مَلِكِ النَّاسِ', 'Malikin-nās', 'Raja manusia,'),
(114, 3, 'إِلَهِ النَّاسِ', 'Ilāhin-nās', 'sembahan manusia,'),
(114, 4, 'مِنْ شَرِّ الْوَسْوَاسِ الْخَنَّاسِ', 'Min syarril-waswāsil-khannās', 'dari kejahatan (bisikan) setan yang bersembunyi,'),
(114, 5, 'الَّذِي يُوَسْوِسُ فِي صُدُورِ النَّاسِ', 'Allażī yuwaswisu fī ṣudūrin-nās', 'yang membisikkan (kejahatan) ke dalam dada manusia,'),
(114, 6, 'مِنَ الْجِنَّةِ وَالنَّاسِ', 'Minal-jinnati wan-nās', 'dari (golongan) jin dan manusia."')
ON CONFLICT (nomor_surah, nomor_ayat) DO NOTHING;

-- ----------------------------------------------------------------------------
-- 6. TABEL SETORAN HAFALAN
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS setoran (
    id                  UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    kode_tiket          VARCHAR(25) UNIQUE NOT NULL,
    mahasiswa_id        UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    musyrif_id          UUID REFERENCES users(id) ON DELETE SET NULL,
    nomor_surah         SMALLINT NOT NULL REFERENCES surah(nomor_surah),
    ayat_mulai          SMALLINT NOT NULL DEFAULT 1,
    ayat_selesai        SMALLINT NOT NULL,
    metode              metode_setoran NOT NULL DEFAULT 'tatap_muka',
    audio_setoran_url   TEXT,
    jadwal_setor        TIMESTAMPTZ,
    status              status_setoran NOT NULL DEFAULT 'menunggu',
    nilai_tajwid        SMALLINT CHECK (nilai_tajwid BETWEEN 0 AND 100),
    nilai_kelancaran    SMALLINT CHECK (nilai_kelancaran BETWEEN 0 AND 100),
    nilai_makhraj       SMALLINT CHECK (nilai_makhraj BETWEEN 0 AND 100),
    nilai_akhir         NUMERIC(5,2),
    predikat            predikat_nilai,
    catatan_musyrif     TEXT,
    created_at          TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    dinilai_at          TIMESTAMPTZ,
    CHECK (ayat_mulai >= 1 AND ayat_selesai >= ayat_mulai)
);

CREATE INDEX IF NOT EXISTS idx_setoran_mahasiswa ON setoran(mahasiswa_id);
CREATE INDEX IF NOT EXISTS idx_setoran_musyrif ON setoran(musyrif_id);
CREATE INDEX IF NOT EXISTS idx_setoran_status ON setoran(status);

-- ----------------------------------------------------------------------------
-- 7. TABEL BADGES / PENCAPAIAN
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS badges (
    id              SERIAL PRIMARY KEY,
    kode_badge      VARCHAR(40) UNIQUE NOT NULL,
    nama_badge      VARCHAR(80) NOT NULL,
    deskripsi       TEXT NOT NULL,
    ikon            VARCHAR(40) NOT NULL,
    syarat_surah    SMALLINT NOT NULL DEFAULT 1
);

CREATE TABLE IF NOT EXISTS user_badges (
    id              SERIAL PRIMARY KEY,
    user_id         UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    badge_id        INT NOT NULL REFERENCES badges(id) ON DELETE CASCADE,
    diperoleh_at    TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    UNIQUE (user_id, badge_id)
);

INSERT INTO badges (kode_badge, nama_badge, deskripsi, ikon, syarat_surah) VALUES
('FIRST_STEP',   'Langkah Pertama',   'Berhasil lulus setoran surah pertama di Juz 30.', 'sprout', 1),
('TRIO_QUL',     'Penjaga Tiga Qul',  'Lulus setoran Al-Ikhlas, Al-Falaq, dan An-Nas.',  'shield', 3),
('HALF_JUZ30',   'Separuh Jalan',     'Berhasil menyelesaikan minimal 19 surah Juz 30.', 'flame',  19),
('KHATAM_JUZ30', 'Hafidz Juz Amma',   'Lulus seluruh 37 surah dari An-Naba sampai An-Nas.', 'crown', 37)
ON CONFLICT (kode_badge) DO NOTHING;

-- ----------------------------------------------------------------------------
-- 8. TABEL LOG AKTIVITAS (Audit Trail Admin)
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS log_aktivitas (
    id              BIGSERIAL PRIMARY KEY,
    user_id         UUID REFERENCES users(id) ON DELETE SET NULL,
    aksi            VARCHAR(80) NOT NULL,
    detail          TEXT,
    created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ----------------------------------------------------------------------------
-- 9. TRIGGER OTOMATIS HITUNG NILAI AKHIR & PREDIKAT
-- ----------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION fn_hitung_nilai_setoran()
RETURNS TRIGGER AS $$
BEGIN
    IF NEW.nilai_tajwid IS NOT NULL AND NEW.nilai_kelancaran IS NOT NULL AND NEW.nilai_makhraj IS NOT NULL THEN
        NEW.nilai_akhir := ROUND((NEW.nilai_tajwid * 0.35) + (NEW.nilai_kelancaran * 0.40) + (NEW.nilai_makhraj * 0.25), 2);
        IF NEW.nilai_akhir >= 90 THEN
            NEW.predikat := 'Mumtaz';
        ELSIF NEW.nilai_akhir >= 80 THEN
            NEW.predikat := 'Jayyid Jiddan';
        ELSIF NEW.nilai_akhir >= 70 THEN
            NEW.predikat := 'Jayyid';
        ELSE
            NEW.predikat := 'Maqbul';
        END IF;

        IF NEW.status IN ('lulus', 'revisi') AND NEW.dinilai_at IS NULL THEN
            NEW.dinilai_at := NOW();
        END IF;
    END IF;
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS trg_hitung_nilai_setoran ON setoran;
CREATE TRIGGER trg_hitung_nilai_setoran
BEFORE INSERT OR UPDATE ON setoran
FOR EACH ROW EXECUTE FUNCTION fn_hitung_nilai_setoran();

-- ----------------------------------------------------------------------------
-- 10. VIEW PROGRES HAFALAN MAHASISWA
-- ----------------------------------------------------------------------------
CREATE OR REPLACE VIEW v_progres_mahasiswa AS
WITH surah_lulus AS (
    SELECT DISTINCT st.mahasiswa_id, st.nomor_surah
    FROM setoran st
    WHERE st.status = 'lulus'
)
SELECT
    u.id AS mahasiswa_id,
    u.nim_nip,
    u.nama_lengkap,
    f.kode AS kode_fakultas,
    u.prodi,
    COUNT(sl.nomor_surah) AS total_surah_lulus,
    37 AS target_surah,
    COALESCE(SUM(s.jumlah_ayat), 0) AS total_ayat_lulus,
    564 AS target_ayat,
    ROUND((COUNT(sl.nomor_surah)::NUMERIC / 37) * 100, 1) AS persen_surah,
    ROUND((COALESCE(SUM(s.jumlah_ayat), 0)::NUMERIC / 564) * 100, 1) AS persen_ayat,
    COALESCE((
        SELECT ROUND(AVG(st2.nilai_akhir), 2)
        FROM setoran st2
        WHERE st2.mahasiswa_id = u.id AND st2.status = 'lulus'
    ), 0) AS rata_rata_nilai
FROM users u
LEFT JOIN fakultas f ON f.id = u.fakultas_id
LEFT JOIN surah_lulus sl ON sl.mahasiswa_id = u.id
LEFT JOIN surah s ON s.nomor_surah = sl.nomor_surah
WHERE u.role = 'mahasiswa'
GROUP BY u.id, u.nim_nip, u.nama_lengkap, f.kode, u.prodi;

-- ----------------------------------------------------------------------------
-- 11. DATA AWAL SUSKA HAFIDZ (Akun Demo 3 Role, Password semua akun: "123456")
-- ----------------------------------------------------------------------------
INSERT INTO users (nim_nip, nama_lengkap, email, password_hash, role, fakultas_id, prodi, angkatan)
VALUES
('ADM001', 'Admin Suska Hafidz', 'admin@suskahafidz.uin-suska.ac.id', crypt('123456', gen_salt('bf')), 'admin', 5, 'Pusat Tahfidz', NULL),
('NIP19850101', 'Ust. Ahmad Fauzi, M.Ag', 'musyrif@suskahafidz.uin-suska.ac.id', crypt('123456', gen_salt('bf')), 'musyrif', 3, 'Ilmu Al-Qur''an dan Tafsir', NULL),
('12250110001', 'Rizki Ramadhan', 'mahasiswa@suskahafidz.uin-suska.ac.id', crypt('123456', gen_salt('bf')), 'mahasiswa', 5, 'Teknik Informatika', 2024)
ON CONFLICT (email) DO NOTHING;

WITH mhs AS (SELECT id FROM users WHERE email = 'mahasiswa@suskahafidz.uin-suska.ac.id' LIMIT 1),
     msr AS (SELECT id FROM users WHERE email = 'musyrif@suskahafidz.uin-suska.ac.id' LIMIT 1)
INSERT INTO setoran (kode_tiket, mahasiswa_id, musyrif_id, nomor_surah, ayat_mulai, ayat_selesai, metode, status, nilai_tajwid, nilai_kelancaran, nilai_makhraj, catatan_musyrif)
SELECT 'SHF-2026-0001', mhs.id, msr.id, 114, 1, 6, 'tatap_muka', 'lulus', 95, 92, 90, 'Bacaan lancar, perhatikan ghunnah pada ayat 1-3.'
FROM mhs, msr
ON CONFLICT (kode_tiket) DO NOTHING;

WITH mhs AS (SELECT id FROM users WHERE email = 'mahasiswa@suskahafidz.uin-suska.ac.id' LIMIT 1),
     msr AS (SELECT id FROM users WHERE email = 'musyrif@suskahafidz.uin-suska.ac.id' LIMIT 1)
INSERT INTO setoran (kode_tiket, mahasiswa_id, musyrif_id, nomor_surah, ayat_mulai, ayat_selesai, metode, status)
SELECT 'SHF-2026-0002', mhs.id, msr.id, 78, 1, 40, 'audio_online', 'menunggu'
FROM mhs, msr
ON CONFLICT (kode_tiket) DO NOTHING;

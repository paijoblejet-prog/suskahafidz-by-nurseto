"""
SUSKA HAFIDZ - Script Pengambil 564 Ayat Resmi Juz 30 (An-Naba [78] s.d. An-Nas [114])
Sumber: API Terbuka EQuran.id v2 (Teks Arab, Latin, Terjemahan Kemenag RI, Audio Misyari Rasyid)
Cukup jalankan: python ambil_ayat_juz30.py
"""

import json
import time
import urllib.request

OUTPUT_FILE = "seed_ayat_juz30.sql"
HEADERS = {"User-Agent": "SuskaHafidz-Seeder/1.0"}


def sql_escape(text: str) -> str:
    if text is None:
        return ""
    return str(text).replace("'", "''").strip()


def fetch_surah(nomor: int) -> dict:
    url = f"https://equran.id/api/v2/surat/{nomor}"
    req = urllib.request.Request(url, headers=HEADERS)
    with urllib.request.urlopen(req, timeout=20) as resp:
        payload = json.loads(resp.read().decode("utf-8"))
        return payload["data"]


def main():
    print("SUSKA HAFIDZ: Mengambil 37 surah Juz 30 (An-Naba sampai An-Nas)...")
    rows = []
    total_ayat = 0

    for nomor in range(78, 115):
        data = fetch_surah(nomor)
        nama_latin = data.get("namaLatin", f"Surah {nomor}")
        ayat_list = data.get("ayat", [])
        print(f"  [{nomor}/114] {nama_latin:<18} -> {len(ayat_list)} ayat")

        for a in ayat_list:
            no_ayat = int(a["nomorAyat"])
            arab = sql_escape(a.get("teksArab", ""))
            latin = sql_escape(a.get("teksLatin", ""))
            indo = sql_escape(a.get("teksIndonesia", ""))
            audio_dict = a.get("audio") or {}
            audio_url = sql_escape(audio_dict.get("05") or next(iter(audio_dict.values()), ""))

            rows.append(
                f"({nomor}, {no_ayat}, '{arab}', '{latin}', '{indo}', '{audio_url}')"
            )
            total_ayat += 1

        time.sleep(0.25)

    sql_out = (
        "-- SUSKA HAFIDZ Auto-generated: 564 Ayat Resmi Juz 30 (An-Naba s.d. An-Nas)\n"
        "SET client_encoding = 'UTF8';\n\n"
        "INSERT INTO ayat (nomor_surah, nomor_ayat, teks_arab, teks_latin, terjemahan_id, audio_url) VALUES\n"
        + ",\n".join(rows)
        + "\nON CONFLICT (nomor_surah, nomor_ayat) DO UPDATE SET\n"
        "    teks_arab = EXCLUDED.teks_arab,\n"
        "    teks_latin = EXCLUDED.teks_latin,\n"
        "    terjemahan_id = EXCLUDED.terjemahan_id,\n"
        "    audio_url = EXCLUDED.audio_url;\n"
    )

    with open(OUTPUT_FILE, "w", encoding="utf-8") as f:
        f.write(sql_out)

    print(f"\nSELESAI! Total {total_ayat} ayat berhasil disimpan ke: {OUTPUT_FILE}")
    print("Sekarang masukkan ke PostgreSQL dengan perintah:")
    print(f"  psql -U postgres -d db_suska_hafidz -f {OUTPUT_FILE}")


if __name__ == "__main__":
    main()

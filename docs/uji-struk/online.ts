import { randomUUID } from "node:crypto";
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { createServerClient } from "@supabase/ssr";
import { OPSI_COOKIE } from "@/lib/supabase/konfig";

const APP = process.env.UJI_APP ?? "https://servismate.vercel.app";
type Sesi = { url: string; kunci: string; cookie: Record<string, string>; id: Record<string, string> };

/** URL dan kunci publik Supabase, sama seperti yang diterima setiap browser pengunjung. */
async function konfigPublik() {
  const ambil = async (alamat: string) => (await fetch(APP + alamat)).text();
  const cari = (t: string) => [...new Set(t.match(/(?:\/_next\/)?static\/[\w./~-]+?\.js/g) ?? [])].map((x) => (x.startsWith("/") ? x : `/_next/${x}`));
  const antre = cari(await ambil("/masuk"));
  let url = "", kunci = "";
  for (let i = 0; i < antre.length && i < 80 && !(url && kunci); i++) {
    const js = await ambil(antre[i]);
    url ||= js.match(/https:\/\/[a-z0-9]{20}\.supabase\.co/)?.[0] ?? "";
    kunci ||= js.match(/sb_publishable_[\w-]+/)?.[0] ?? "";
    for (const c of cari(js)) if (!antre.includes(c)) antre.push(c);
  }
  if (!url || !kunci) throw new Error("konfigurasi publik tidak ditemukan di berkas aplikasi");
  return { url, kunci };
}

/** Mengirim struk seperti browser: satu akun tamu (dipakai ulang lewat UJI_SESI), unggah ke Storage, lalu /api/agen. */
export async function bukaOnline() {
  const file = process.env.UJI_SESI;
  if (!file) throw new Error("Isi UJI_SESI dengan lokasi berkas sesi di luar repo");
  const s: Sesi = existsSync(file) ? JSON.parse(readFileSync(file, "utf8")) : { ...(await konfigPublik()), cookie: {}, id: {} };
  const simpan = () => writeFileSync(file, JSON.stringify(s));
  const sb = createServerClient(s.url, s.kunci, {
    cookieOptions: OPSI_COOKIE,
    cookies: {
      getAll: () => Object.entries(s.cookie).map(([name, value]) => ({ name, value })),
      setAll: (list) => { list.forEach(({ name, value }) => { if (value) s.cookie[name] = value; else delete s.cookie[name]; }); simpan(); },
    },
  });
  let user = (await sb.auth.getUser()).data.user;
  if (!user) {
    if (Object.keys(s.cookie).length) throw new Error("sesi uji tidak berlaku; tidak membuat akun tamu kedua");
    const r = await sb.auth.signInAnonymously();
    if (r.error) throw r.error;
    user = r.data.user!;
  }
  const uid = user.id;

  return async (no: string, foto: Buffer) => {
    const id = (s.id[`${process.env.UJI_HASIL ?? "hasil-2.json"}:${no}`] ??= randomUUID()); // tiap putaran uji membaca ulang fotonya
    simpan();
    const path = `${uid}/${id}.jpg`;
    const u = await sb.storage.from("struk").upload(path, foto, { contentType: "image/jpeg" });
    if (u.error && !/exist|duplicate/i.test(u.error.message)) throw u.error;
    // Bacaan pertama yang dipakai: bila percobaan lalu sudah membaca struk lalu terputus, jangan baca ulang.
    const bacaan = async () => {
      const { data, error } = await sb.from("receipts").select("hasil_ekstraksi").eq("path_foto", path).order("created_at").limit(1).maybeSingle();
      if (error) throw error;
      return data?.hasil_ekstraksi as unknown;
    };
    const lama = await bacaan();
    if (lama) return { mentah: lama, status: "terbaca, lalu terputus" };
    const res = await fetch(`${APP}/api/agen`, {
      method: "POST",
      headers: { "content-type": "application/json", cookie: Object.entries(s.cookie).map(([k, v]) => `${k}=${encodeURIComponent(v)}`).join("; ") },
      body: JSON.stringify({ jenis: "foto", path, id, dibuat: new Date().toISOString(), pemilik: uid }),
      signal: AbortSignal.timeout(75_000),
    });
    const jawab = await res.json();
    if (!jawab.ok && jawab.kode === "FOTO_TIDAK_TERBACA") return { mentah: null, status: "ditolak" };
    if (!jawab.ok) throw new Error(`${res.status} ${jawab.kode}: ${jawab.pesan}`);
    return { mentah: await bacaan(), status: jawab.pertanyaan ? "bertanya" : "tersimpan otomatis" };
  };
}

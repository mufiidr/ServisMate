import type { IsiForm, JenisForm } from "@/lib/domain/form-tambah";

/** Antrean data yang ditulis tanpa internet, disimpan di HP (spec catat-offline). */
export type Catatan = {
  /** Menjadi id baris di server, supaya kiriman ulang tidak tercatat dua kali. */
  id: string;
  /** Kosong pada catatan teks yang disimpan versi lama. */
  jenis?: "teks" | "struk" | JenisForm;
  teks?: string;
  isi?: IsiForm;
  /** Foto struk, atau foto barang untuk pekerjaan baru. */
  foto?: Blob;
  dibuat: string;
  pemilik: string;
  /** Ditolak server: tidak dikirim ulang otomatis. */
  gagal: boolean;
  alasan?: string;
};
export type CatatanBaru = Omit<Catatan, "pemilik" | "gagal" | "alasan">;

export const adalahTeks = (c: Pick<Catatan, "jenis">) => !c.jenis || c.jenis === "teks";
const butuhAi = (c: Catatan) => adalahTeks(c) || c.jenis === "struk";

const DB = "servismate";
const TOKO = "catatan";
const KUNCI_AKUN = "servismate-akun";
const BATAS_KIRIM_MS = 70_000; // sedikit di atas maxDuration /api/agen
const MAKS_FOTO = 20;
export const PESAN_GAGAL_SIMPAN = "Catatan belum tersimpan. Jangan tutup halaman ini, lalu coba lagi saat online.";

class FotoPenuh extends Error {
  constructor() {
    super(`Sudah ada ${MAKS_FOTO} foto yang menunggu. Sambungkan internet dulu, atau ketik catatannya.`);
  }
}

function buka(): Promise<IDBDatabase> {
  return new Promise((ok, gagal) => {
    const r = indexedDB.open(DB, 1);
    r.onupgradeneeded = () => r.result.createObjectStore(TOKO, { keyPath: "id" });
    r.onsuccess = () => ok(r.result);
    r.onerror = () => gagal(r.error);
  });
}

async function jalankan<T>(mode: IDBTransactionMode, perintah: (s: IDBObjectStore) => IDBRequest<T>): Promise<T> {
  const db = await buka();
  try {
    return await new Promise<T>((ok, gagal) => {
      const tx = db.transaction(TOKO, mode);
      const r = perintah(tx.objectStore(TOKO));
      tx.oncomplete = () => ok(r.result);
      tx.onabort = () => gagal(tx.error);
    });
  } finally {
    db.close();
  }
}

const NAMA_KANAL = "servismate-antrean";

let idDikirim: string | null = null;
/** Id data yang sedang dikirim; tidak bisa dibatalkan lagi. */
export const sedangDikirim = () => idDikirim;

type Kabar = { terkirim: number; idDikirim: string | null };

function kabari(terkirim = 0) {
  const kanal = new BroadcastChannel(NAMA_KANAL);
  kanal.postMessage({ terkirim, idDikirim } satisfies Kabar);
  kanal.close();
}

/** Dipanggil setiap antrean berubah, dari komponen atau tab mana pun. `terkirim` > 0 saat satu putaran pengiriman selesai. */
export function dengarkanAntrean(saatBerubah: (terkirim: number) => void): () => void {
  const kanal = new BroadcastChannel(NAMA_KANAL);
  kanal.onmessage = (e: MessageEvent<Kabar>) => {
    idDikirim = e.data.idDikirim;
    saatBerubah(e.data.terkirim);
  };
  return () => kanal.close();
}

/** Akun yang terakhir dipakai di HP ini; halaman offline tidak bisa menanyakannya ke server. */
export const akunTerakhir = () => localStorage.getItem(KUNCI_AKUN);

export function aturAkunTerakhir(id: string | null) {
  if (id === akunTerakhir()) return;
  if (id) localStorage.setItem(KUNCI_AKUN, id);
  else localStorage.removeItem(KUNCI_AKUN);
  kabari();
}

/** Catatan milik akun yang sedang dipakai, dari yang paling lama. */
export async function daftarCatatan(): Promise<Catatan[]> {
  const akun = akunTerakhir();
  if (!akun) return [];
  const semua = await jalankan<Catatan[]>("readonly", (s) => s.getAll());
  return semua.filter((c) => c.pemilik === akun).sort((a, b) => a.dibuat.localeCompare(b.dibuat));
}

export const fotoPenuh = (daftar: Pick<Catatan, "id" | "foto">[], id: string) => daftar.filter((c) => c.foto && c.id !== id).length >= MAKS_FOTO;

export async function simpanCatatan(c: CatatanBaru) {
  const pemilik = akunTerakhir();
  if (!pemilik) throw new Error("Akun belum dikenali di HP ini");
  if (c.foto && fotoPenuh(await daftarCatatan(), c.id)) throw new FotoPenuh();
  await jalankan("readwrite", (s) => s.put({ ...c, pemilik, gagal: false }));
  void navigator.storage?.persist?.().catch(() => false);
  kabari();
}

export async function hapusCatatan(id: string) {
  await jalankan("readwrite", (s) => s.delete(id));
  kabari();
}

/** Menyimpan di HP setelah kirimannya putus, atau karena memang sedang offline. */
export async function antrekan(c: CatatanBaru, sebab: unknown): Promise<{ ok: boolean; pesan: string; penuh?: boolean }> {
  // TypeError = jaringan putus; selain itu server terlalu lama atau jawabannya tidak utuh.
  const pesan =
    sebab instanceof TypeError
      ? "Internet terputus. Catatan disimpan di HP ini dan dikirim otomatis saat online."
      : "Server belum menjawab. Catatan disimpan di HP ini dan dikirim ulang otomatis.";
  try {
    await simpanCatatan(c);
    return { ok: true, pesan };
  } catch (e) {
    const penuh = e instanceof FotoPenuh;
    return { ok: false, pesan: penuh ? e.message : PESAN_GAGAL_SIMPAN, penuh };
  }
}

/** Mengembalikan data yang ditolak ke antrean. */
export async function kirimLagi({ id, ...sisa }: Catatan) {
  await jalankan("readwrite", (s) => s.put({ ...sisa, id, gagal: false, alasan: undefined }));
  kabari();
}

async function tandaiGagal(c: Catatan, alasan?: string) {
  await jalankan("readwrite", (s) => {
    const r = s.get(c.id);
    // Jangan memunculkan lagi catatan yang sudah dihapus pengguna.
    r.onsuccess = () => r.result && s.put({ ...c, gagal: true, alasan });
    return r;
  });
  kabari();
}

export type Antrean = {
  daftar(): Promise<Catatan[]>;
  kirim(c: Catatan): Promise<Response>;
  hapus(id: string): Promise<void>;
  tandaiGagal(c: Catatan, alasan?: string): Promise<void>;
};

const AI_TERTUNDA = ["AI_SIBUK", "AI_LAMBAT", "AI_BELUM_AKTIF"];

/** Mengirim satu per satu dari yang paling lama; mengembalikan jumlah yang terkirim (design keputusan 7 dan 8). */
export async function kirimSemua(a: Antrean): Promise<number> {
  let terkirim = 0;
  let aiTertunda = false;
  for (;;) {
    // Dibaca ulang setiap kali: data bisa dihapus pengguna selama pengiriman.
    const c = (await a.daftar()).find((x) => !x.gagal && !(aiTertunda && butuhAi(x)));
    if (!c) return terkirim;
    let status = 0;
    let isi: { ok?: boolean; kode?: string; pesan?: string } | null = null;
    try {
      const res = await a.kirim(c);
      status = res.status;
      isi = await res.json();
    } catch {
      // Status 0 atau jawaban bukan JSON (misalnya 504 dari platform): diputuskan di bawah.
      if (status < 500) status = 0;
    }
    if (status === 200 && isi?.ok) {
      await a.hapus(c.id);
      terkirim++;
    } else if (AI_TERTUNDA.includes(isi?.kode ?? "") || (butuhAi(c) && (status === 0 || status >= 500))) {
      // AI yang lambat bisa memutus permintaannya. Bila ternyata internetnya mati, data berikutnya yang menghentikan putaran.
      aiTertunda = true;
    } else if (status === 400 || status === 422) {
      await a.tandaiGagal(c, isi?.pesan);
    } else {
      return terkirim;
    }
  }
}

const batasWaktu = <T,>(janji: Promise<T>) =>
  Promise.race([janji, new Promise<never>((_, gagal) => setTimeout(() => gagal(new DOMException("Terlalu lama", "TimeoutError")), BATAS_KIRIM_MS))]);

/** Mengunggah ke path yang ditentukan ID; false bila berkasnya ditolak Storage. Selain itu dilempar agar dicoba lagi. */
async function unggah(path: string, foto: Blob): Promise<boolean> {
  // Dimuat saat dibutuhkan: berkas ini ikut di setiap halaman.
  const { supabaseBrowser } = await import("@/lib/supabase/browser");
  const unggahan: Promise<{ error: GalatStorage | null }> = supabaseBrowser().storage.from("struk").upload(path, foto, { contentType: "image/jpeg" });
  return unggahanDiterima((await batasWaktu(unggahan)).error);
}

type GalatStorage = { message: string; statusCode?: string };

/** Storage menjawab HTTP 400 untuk hampir semua galat; kode sebenarnya ada di `statusCode`. */
export function unggahanDiterima(error: GalatStorage | null): boolean {
  if (!error || error.statusCode === "409" || error.statusCode === "Duplicate") return true;
  if (!/jwt/i.test(error.message) && ["400", "413", "415", "422"].includes(error.statusCode ?? "")) return false;
  // Sesi habis (bisa berstatus 400 dengan pesan "jwt expired"), server gangguan, atau putus di tengah unggahan.
  throw /fetch|network|load failed/i.test(error.message) ? new TypeError(error.message) : new Error(error.message);
}

/** Satu-satunya jalur kirim, untuk yang langsung maupun dari antrean. */
export async function kirimCatatan(c: CatatanBaru & { pemilik: string | null }): Promise<Response> {
  if (!navigator.onLine) throw new TypeError("offline");
  const { id, dibuat, pemilik } = c;
  const pos = (alamat: string, isi: object) =>
    fetch(alamat, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ id, dibuat, pemilik, ...isi }),
      signal: AbortSignal.timeout(BATAS_KIRIM_MS),
    });
  if (adalahTeks(c)) return pos("/api/agen", { jenis: "chat", teks: c.teks, pemilik: pemilik ?? undefined });
  if (!pemilik) return Response.json({ ok: false, kode: "SESI", pesan: "Akun belum dikenali. Muat ulang halaman." }, { status: 401 });
  const path = `${pemilik}/${c.jenis === "struk" ? "" : "perangkat/"}${id}.jpg`;
  const diterima = c.foto ? await unggah(path, c.foto) : false;
  if (c.jenis === "struk") {
    if (!diterima) return Response.json({ ok: false, kode: "UNGGAH", pesan: "Foto ini tidak bisa diunggah. Coba foto ulang." }, { status: 422 });
    return pos("/api/agen", { jenis: "foto", path });
  }
  // Foto barang yang ditolak tidak menahan pekerjaannya.
  return pos("/api/tambah", { jenis: c.jenis, isi: diterima ? { ...c.isi, foto_perangkat: path } : c.isi });
}

async function kirimDanTandai(c: Catatan) {
  idDikirim = c.id;
  kabari();
  try {
    const res = await kirimCatatan(c);
    // Dibaca di sini supaya "sedang dikirim" berlaku sampai jawabannya utuh.
    return new Response(await res.text(), { status: res.status });
  } finally {
    idDikirim = null;
    kabari();
  }
}

/** Kirim antrean dari browser ini; null bila pengiriman lain sedang berjalan. */
export async function prosesAntrean(): Promise<number | null> {
  const kerja = async () => {
    const terkirim = await kirimSemua({ daftar: daftarCatatan, kirim: kirimDanTandai, hapus: hapusCatatan, tandaiGagal });
    if (terkirim) kabari(terkirim);
    return terkirim;
  };
  // navigator.locks tidak ada di HTTP biasa; di sana id transaksi tetap mencegah catatan ganda.
  if (!navigator.locks) return kerja();
  return navigator.locks.request(NAMA_KANAL, { ifAvailable: true }, (kunci) => (kunci ? kerja() : null));
}

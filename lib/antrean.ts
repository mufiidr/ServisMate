/** Antrean catatan yang ditulis tanpa internet, disimpan di HP (spec catat-offline). */
export type Catatan = {
  /** Menjadi id transaksi di server, supaya kiriman ulang tidak tercatat dua kali. */
  id: string;
  teks: string;
  dibuat: string;
  pemilik: string;
  /** Asisten tidak memahami isinya: tidak dikirim ulang otomatis. */
  gagal: boolean;
};

const DB = "servismate";
const TOKO = "catatan";
const KUNCI_AKUN = "servismate-akun";
const BATAS_KIRIM_MS = 70_000; // sedikit di atas maxDuration /api/agen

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
/** Id catatan yang sedang di tangan asisten; tidak bisa dibatalkan lagi. */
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

export async function simpanCatatan(c: Pick<Catatan, "id" | "teks" | "dibuat">) {
  const pemilik = akunTerakhir();
  if (!pemilik) throw new Error("Akun belum dikenali di HP ini");
  await jalankan("readwrite", (s) => s.put({ ...c, pemilik, gagal: false }));
  void navigator.storage?.persist?.().catch(() => false);
  kabari();
}

export async function hapusCatatan(id: string) {
  await jalankan("readwrite", (s) => s.delete(id));
  kabari();
}

async function tandaiGagal(c: Catatan) {
  await jalankan("readwrite", (s) => {
    const r = s.get(c.id);
    // Jangan memunculkan lagi catatan yang sudah dihapus pengguna.
    r.onsuccess = () => r.result && s.put({ ...c, gagal: true });
    return r;
  });
  kabari();
}

export type Antrean = {
  daftar(): Promise<Catatan[]>;
  kirim(c: Catatan): Promise<Response>;
  hapus(id: string): Promise<void>;
  tandaiGagal(c: Catatan): Promise<void>;
};

/** Mengirim satu per satu dari yang paling lama; mengembalikan jumlah yang terkirim (design keputusan 8). */
export async function kirimSemua(a: Antrean): Promise<number> {
  let terkirim = 0;
  for (;;) {
    // Dibaca ulang setiap kali: catatan bisa dihapus pengguna selama pengiriman.
    const c = (await a.daftar()).find((x) => !x.gagal);
    if (!c) return terkirim;
    let status: number;
    let isi: { ok?: boolean; kode?: string } | null;
    try {
      const res = await a.kirim(c);
      status = res.status;
      isi = await res.json();
    } catch {
      return terkirim;
    }
    if (status === 200 && isi?.ok) {
      await a.hapus(c.id);
      terkirim++;
    } else if (status === 400 || (status === 422 && isi?.kode !== "AI_LAMBAT")) {
      await a.tandaiGagal(c);
    } else {
      return terkirim;
    }
  }
}

export const kirimCatatan = ({ id, teks, dibuat, pemilik }: Pick<Catatan, "id" | "teks" | "dibuat"> & { pemilik?: string }) =>
  fetch("/api/agen", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ jenis: "chat", id, teks, dibuat, pemilik }),
    signal: AbortSignal.timeout(BATAS_KIRIM_MS),
  });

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

/** Batas baris bawaan Supabase per permintaan; kelebihannya dipotong tanpa error. */
export const BARIS_PER_HALAMAN = 1000;

/** Membaca semua halaman sebuah query. Urutan query harus diakhiri kolom unik (id) agar tidak ada baris terlewat. */
export async function semuaBaris<T>(
  halaman: (dari: number, sampai: number) => PromiseLike<{ data: unknown; error: { message: string; code?: string } | null }>,
): Promise<T[]> {
  const semua: T[] = [];
  for (;;) {
    const { data, error } = await halaman(semua.length, semua.length + BARIS_PER_HALAMAN - 1);
    if (error) throw Object.assign(new Error(error.message), { code: error.code });
    const baris = (data ?? []) as T[];
    for (const b of baris) semua.push(b);
    if (baris.length < BARIS_PER_HALAMAN) return semua;
  }
}

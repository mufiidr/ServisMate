import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { expect, it, vi } from "vitest";
import { HasilBacaStruk, toJson } from "@/lib/agent/skema";
import { bukaOnline } from "./online";
import { BATAS_CONFIDENCE, totalCocok } from "@/lib/domain/otonomi";

vi.mock("server-only", () => ({}));

type Kunci = { no: string; kelompok: string; kondisi: string; toko: string; tanggal: string; total: number; barang: { nama: string; qty: number; harga: number }[]; diskon: number; ongkir: number };
type Baris = { no: string; kelompok: string; kondisi: string; total: boolean; tanggal: boolean; toko: boolean; barang: boolean; rincian: boolean; ditandai: boolean; ditolak: boolean; status: string; ms: number; kunciTotal: number; bacaan: unknown };

const DIR = "docs/uji-struk";
const TIRUAN = process.env.UJI_TIRUAN === "1"; // memeriksa penilaian tanpa memanggil Gemini
const FILE = TIRUAN ? null : `${DIR}/${process.env.UJI_HASIL ?? "hasil-2.json"}`; // hasil.json = uji pertama, jangan ditimpa
const rapi = (s: string) => s.toLowerCase().replace(/[^a-z0-9]/g, "");

function nilai(k: Kunci, mentah: unknown): Omit<Baris, "ms" | "status"> {
  const p = HasilBacaStruk.safeParse(mentah);
  const d = p.success && p.data.terbaca && p.data.total_amount > 0 ? p.data : null;
  const urut = (x: { qty: number; harga: number }[]) => x.map((i) => `${i.qty}x${i.harga}`).sort().join();
  return {
    no: k.no, kelompok: k.kelompok, kondisi: k.kondisi, kunciTotal: k.total, bacaan: mentah,
    total: d?.total_amount === k.total,
    tanggal: d?.transaction_date === k.tanggal,
    toko: !!d && rapi(d.merchant_name) === rapi(k.toko),
    barang: !!d && urut(d.items.filter((i) => !/diskon|ongkir|ongkos/i.test(i.item_name)).map((i) => ({ qty: i.quantity, harga: i.unit_price }))) === urut(k.barang),
    rincian: !!d && d.diskon === k.diskon && d.biaya_lain === k.ongkir,
    ditolak: !d, // aplikasi meminta foto ulang
    ditandai: !!d && (d.confidence < BATAS_CONFIDENCE || d.items.some((i) => i.is_uncertain) || !totalCocok(d.items, d.total_amount, d.diskon, d.biaya_lain)),
  };
}

/** UJI_LOKAL=1: pembaca struk dari kode di komputer ini, dengan GEMINI_API_KEY di .env.local dan tanpa database. */
async function bukaLokal() {
  if (existsSync(".env.local")) process.loadEnvFile(".env.local");
  const llm = (await import("@/lib/agent/gemini")).buatGemini();
  return async (_no: string, foto: Buffer) => ({
    mentah: await llm.bacaStruk({ base64: foto.toString("base64"), mime: "image/jpeg" }, toJson(HasilBacaStruk)),
    status: "baca saja",
  });
}

it("akurasi baca struk", async () => {
  const kunci: Kunci[] = JSON.parse(readFileSync(`${DIR}/kunci.json`, "utf8"));
  const hasil: Baris[] = FILE && existsSync(FILE) ? JSON.parse(readFileSync(FILE, "utf8")) : [];
  const antre = kunci.filter((k) => !hasil.some((h) => h.no === k.no)); // lanjut dari yang belum; bacaan salah tidak diulang
  if (process.env.UJI_MAKS) antre.splice(Number(process.env.UJI_MAKS));
  const kirim = TIRUAN ? null : process.env.UJI_LOKAL === "1" ? await bukaLokal() : await bukaOnline();
  const gagal: string[] = [];

  const pekerja = async () => {
    for (let k = antre.shift(); k; k = antre.shift()) {
      const mulai = Date.now();
      try {
        const { mentah, status } = kirim
          ? await kirim(k.no, readFileSync(`${DIR}/gambar/${k.no}.jpg`))
          : { status: "tiruan", mentah: { terbaca: true, merchant_name: k.toko, transaction_date: k.tanggal, total_amount: k.no === "01" ? 1 : k.total, diskon: k.diskon, biaya_lain: k.ongkir, confidence: 1,
              items: k.barang.map((b) => ({ item_name: b.nama, quantity: b.qty, unit_price: b.harga, subtotal: b.qty * b.harga, category: "Sparepart", is_uncertain: false })) } };
        hasil.push({ ...nilai(k, mentah), status, ms: Date.now() - mulai });
        if (FILE) writeFileSync(FILE, JSON.stringify(hasil.sort((a, b) => a.no.localeCompare(b.no)), null, 1));
      } catch (e) {
        gagal.push(`${k.no}: ${e instanceof Error ? e.message : e}`); // gangguan layanan, bukan salah baca: jalankan lagi
        if (gagal.length >= 3) break;
      }
    }
  };
  await pekerja(); // satu per satu: kuota gratis Gemini dibatasi per menit

  const n = (f: (h: Baris) => boolean, x = hasil) => x.filter(f).length;
  for (const kel of [...new Set(kunci.map((k) => k.kelompok)), "semua"]) {
    const x = kel === "semua" ? hasil : hasil.filter((h) => h.kelompok === kel);
    console.log(`${kel}: ${x.length} struk | total ${n((h) => h.total, x)} | tanggal ${n((h) => h.tanggal, x)} | toko ${n((h) => h.toko, x)} | barang ${n((h) => h.barang, x)} | diskon & biaya ${n((h) => h.rincian, x)} | ditolak ${n((h) => h.ditolak, x)} | ditandai ${n((h) => h.ditandai, x)} | tersimpan otomatis ${n((h) => h.status === "tersimpan otomatis", x)}`);
  }
  console.log("total salah tanpa tanda ragu:", hasil.filter((h) => !h.total && !h.ditolak && !h.ditandai).map((h) => h.no).join() || "tidak ada");
  if (gagal.length) console.log("belum terjawab:", gagal.join(" | "));
  if (TIRUAN) expect(n((h) => h.total)).toBe(kunci.length - 1);
  if (TIRUAN) expect(n((h) => h.ditandai)).toBe(1); // hanya struk 01 yang totalnya sengaja disalahkan
  expect(gagal).toEqual([]);
});

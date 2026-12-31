import type { Content, FunctionDeclaration } from "@google/genai";
import { namaPekerjaan, type StatusPekerjaan } from "../domain/pekerjaan";
import { putuskan, totalCocok, type Keputusan } from "../domain/otonomi";
import { hariIni, KATEGORI_PRIBADI, labelKategori, rupiah } from "../domain/uang";
import { AgenError } from "./error";
import { ArgsCekAturan, ArgsCekDuplikat, ArgsSimpan, HasilBacaStruk, toJson } from "./skema";
import { INSTRUKSI_SISTEM } from "./instruksi";

export const MAKS_LANGKAH = 8;

export type JobAktif = { id: string; pelanggan: string; perangkat: string; kerusakan: string | null; status?: StatusPekerjaan };

export type Pilihan = { label: string; nilai: string };

export type TransaksiBaru = {
  /** Dibuat di HP, supaya kiriman ulang tidak menjadi transaksi kedua. */
  id?: string;
  tanggal: string;
  toko: string | null;
  total: number;
  kategori: string;
  job_id: string | null;
  receipt_id: string | null;
  tipe: "keluar"; // agen hanya mencatat pengeluaran
  input_method: "foto" | "chat";
  status: "ok" | "perlu_dicek";
  menunggu_konfirmasi: boolean;
  items: { nama_item: string; qty: number; harga: number; subtotal: number; is_uncertain: boolean }[];
  langkah: { aksi: string; selesai: boolean }[];
  pertanyaan: null | { jenis: "pekerjaan" | "duplikat" | "konfirmasi"; pertanyaan: string; alasan: string; pilihan: Pilihan[] };
};

/** Akses data yang dipakai tools. Implementasi Supabase ada di repo.ts; test memakai tiruan. */
export type Repo = {
  jobsAktif(): Promise<JobAktif[]>;
  aturan(toko: string): Promise<string | null>;
  cariDuplikat(toko: string, tanggal: string, total: number): Promise<{ id: string } | null>;
  unduhFoto(path: string): Promise<{ base64: string; mime: string }>;
  simpanReceipt(path: string, hasil: HasilBacaStruk): Promise<string>;
  simpanTransaksi(t: TransaksiBaru): Promise<{ transaksiId: string; pertanyaanId: string | null }>;
  stokTersisa?(kataKunci: string): Promise<{ nama_item: string; qty_sisa: number; harga_beli: number }[]>;
  riwayatHarga?(kataKunci: string): Promise<{ toko: string; nama_item: string; harga: number; tanggal: string }[]>;
};

export type PanggilanTool = { name: string; args: unknown };
export type Llm = {
  giliran(contents: Content[], tools: FunctionDeclaration[], system: string): Promise<{ content: Content; calls: PanggilanTool[] }>;
  bacaStruk(foto: { base64: string; mime: string }, jsonSchema: unknown): Promise<unknown>;
};

export type InputAgen = { jenis: "foto"; path: string; id?: string } | { jenis: "chat"; teks: string; id?: string };

export type HasilAgen = {
  transaksiId: string;
  pertanyaanId: string | null;
  keputusan: Keputusan;
  pesan: string;
};

const TOOLS: FunctionDeclaration[] = [
  { name: "baca_struk", description: "Membaca foto struk yang dikirim teknisi: toko, tanggal, item, total, keyakinan. Hanya untuk input foto." },
  { name: "cari_pekerjaan_aktif", description: "Daftar pekerjaan servis aktif: diterima, dikerjakan, menunggu sparepart, atau siap diambil (id, pelanggan, perangkat, kerusakan, status). Pekerjaan menunggu sparepart paling mungkin menerima struk sparepart." },
  { name: "cek_aturan", description: "Cek apakah toko ini pernah dikategorikan teknisi.", parametersJsonSchema: toJson(ArgsCekAturan) },
  { name: "cek_duplikat", description: "Cari transaksi dengan toko, tanggal, dan total yang sama.", parametersJsonSchema: toJson(ArgsCekDuplikat) },
  { name: "simpan_transaksi", description: "Simpan pengeluaran dan kaitkan ke pekerjaan. Server tetap menerapkan aturan otonomi dan bisa mengubahnya menjadi pertanyaan.", parametersJsonSchema: toJson(ArgsSimpan) },
  { name: "tanya_pengguna", description: "Simpan transaksi sebagai draf dan tanyakan ke teknisi pekerjaan mana yang benar.", parametersJsonSchema: toJson(ArgsSimpan) },
  { name: "cek_stok", description: "Cek apakah ada sisa sparepart di stok untuk kata kunci tertentu.", parametersJsonSchema: toJson(ArgsCekAturan) },
  { name: "cari_riwayat_harga", description: "Cari perbandingan harga barang yang sama di berbagai toko.", parametersJsonSchema: toJson(ArgsCekAturan) },
];

type Konteks = {
  input: InputAgen;
  struk?: HasilBacaStruk & { receiptId: string; cocok: boolean };
  jobs?: JobAktif[];
  langkah: { aksi: string; selesai: boolean }[];
  hasil?: HasilAgen;
};

export async function jalankanAgen(input: InputAgen, repo: Repo, llm: Llm, sekarang = new Date()): Promise<HasilAgen> {
  const ctx: Konteks = { input, langkah: [] };
  const hari = hariIni(sekarang);
  const pembuka =
    input.jenis === "foto"
      ? `Teknisi mengirim foto struk. Hari ini ${hari}.`
      : `Hari ini ${hari}. Teknisi menulis: """${input.teks}"""`;
  const tools = input.jenis === "foto" ? TOOLS : TOOLS.filter((t) => t.name !== "baca_struk");
  const contents: Content[] = [{ role: "user", parts: [{ text: pembuka }] }];

  for (let i = 0; i < MAKS_LANGKAH && !ctx.hasil; i++) {
    const { content, calls } = await llm.giliran(contents, tools, INSTRUKSI_SISTEM);
    contents.push(content);
    if (calls.length === 0) break;
    const parts = [];
    for (const call of calls) {
      const response = await jalankanTool(call, ctx, repo, llm, hari);
      parts.push({ functionResponse: { name: call.name, response } });
      if (ctx.hasil) break;
    }
    contents.push({ role: "user", parts });
  }

  if (ctx.hasil) return ctx.hasil;
  // Model berhenti tanpa menyimpan: struk yang sudah terbaca tidak boleh hilang, jadikan pertanyaan.
  if (ctx.struk) {
    await simpan({ toko: ctx.struk.merchant_name, total: ctx.struk.total_amount, kategori: "Sparepart", kandidat_job_ids: [], alasan: "agen belum yakin pekerjaannya" }, true, ctx, repo, hari);
    return ctx.hasil!;
  }
  throw new AgenError("AGEN_GAGAL");
}

async function jalankanTool(call: PanggilanTool, ctx: Konteks, repo: Repo, llm: Llm, hari: string): Promise<Record<string, unknown>> {
  try {
    switch (call.name) {
      case "baca_struk":
        return await bacaStruk(ctx, repo, llm);
      case "cari_pekerjaan_aktif": {
        ctx.jobs = await repo.jobsAktif();
        ctx.langkah.push({ aksi: `Mengecek ${ctx.jobs.length} pekerjaan aktif`, selesai: true });
        return { pekerjaan: ctx.jobs };
      }
      case "cek_aturan": {
        const { toko } = ArgsCekAturan.parse(call.args);
        const kategori = await repo.aturan(toko);
        ctx.langkah.push({ aksi: kategori ? `Toko dikenal: ${toko} → ${labelKategori(kategori)}` : `Toko baru: ${toko}, belum dikenali`, selesai: true });
        return { ada: Boolean(kategori), kategori };
      }
      case "cek_duplikat": {
        const a = ArgsCekDuplikat.parse(call.args);
        const dup = await repo.cariDuplikat(a.toko, a.tanggal, a.total);
        ctx.langkah.push({ aksi: dup ? "Menemukan struk yang mirip" : "Mengecek struk ganda: tidak ada", selesai: true });
        return { duplikat: Boolean(dup) };
      }
      case "simpan_transaksi":
      case "tanya_pengguna": {
        const args = ArgsSimpan.parse(call.args);
        await simpan(args, call.name === "tanya_pengguna", ctx, repo, hari);
        return { disimpan: true, keputusan: ctx.hasil!.keputusan };
      }
      case "cek_stok": {
        const { toko: kata } = ArgsCekAturan.parse(call.args);
        const stok = repo.stokTersisa ? await repo.stokTersisa(kata) : [];
        return { stok };
      }
      case "cari_riwayat_harga": {
        const { toko: kata } = ArgsCekAturan.parse(call.args);
        const harga = repo.riwayatHarga ? await repo.riwayatHarga(kata) : [];
        return { harga };
      }
      default:
        return { error: `Tool ${call.name} tidak dikenal` };
    }
  } catch (e) {
    if (e instanceof AgenError) throw e;
    // Argumen model tidak valid: kembalikan ke model agar diperbaiki, jangan crash.
    return { error: e instanceof Error ? e.message : String(e) };
  }
}

async function bacaStruk(ctx: Konteks, repo: Repo, llm: Llm) {
  if (ctx.input.jenis !== "foto") return { error: "Tidak ada foto" };
  if (ctx.struk) return ringkasStruk(ctx.struk);
  const foto = await repo.unduhFoto(ctx.input.path);
  const parsed = HasilBacaStruk.safeParse(await llm.bacaStruk(foto, toJson(HasilBacaStruk)));
  if (!parsed.success || !parsed.data.terbaca || parsed.data.total_amount <= 0) throw new AgenError("FOTO_TIDAK_TERBACA");
  const receiptId = await repo.simpanReceipt(ctx.input.path, parsed.data);
  const { items, total_amount, diskon, biaya_lain } = parsed.data;
  ctx.struk = { ...parsed.data, receiptId, cocok: totalCocok(items, total_amount, diskon, biaya_lain) };
  const rincian = [
    `${items.length} barang`,
    diskon > 0 && `potongan ${rupiah(diskon)}`,
    biaya_lain > 0 && `biaya tambahan ${rupiah(biaya_lain)}`,
    `total ${rupiah(total_amount)}`,
  ].filter(Boolean).join(", ");
  ctx.langkah.push({ aksi: `Membaca struk (${rincian})`, selesai: true });
  return ringkasStruk(ctx.struk);
}

function ringkasStruk(s: NonNullable<Konteks["struk"]>) {
  return { ...s, receiptId: undefined, cocok: undefined, total_cocok_dengan_item: s.cocok };
}

/** Handler bersama simpan_transaksi / tanya_pengguna. Fakta dihitung ulang di server (design keputusan 5). */
async function simpan(args: ArgsSimpan, mintaTanya: boolean, ctx: Konteks, repo: Repo, hari: string) {
  const foto = ctx.struk;
  // Untuk foto, angka berasal dari hasil baca_struk, bukan dari argumen model.
  const toko = (foto?.merchant_name ?? args.toko).trim() || null;
  const tanggal = foto?.transaction_date ?? args.tanggal ?? hari;
  const total = foto?.total_amount ?? args.total;

  const jobs = ctx.jobs ?? (await repo.jobsAktif());
  const kategoriAturan = toko ? await repo.aturan(toko) : null;
  const kategori = kategoriAturan ?? args.kategori;
  // Ambil Pribadi tidak pernah dikaitkan ke pekerjaan, apa pun tebakan model (spec agen-pencatat).
  const pribadi = kategori === KATEGORI_PRIBADI;
  const kandidat = pribadi
    ? []
    : args.kandidat_job_ids.map((id) => jobs.find((j) => j.id === id)).filter((j): j is JobAktif => Boolean(j));
  const duplikat = toko ? Boolean(await repo.cariDuplikat(toko, tanggal, total)) : false;
  const adaItemRagu = foto?.items.some((i) => i.is_uncertain) ?? false;
  const cocok = foto?.cocok ?? true;

  let keputusan = putuskan({
    sumber: ctx.input.jenis,
    aturanAda: Boolean(kategoriAturan),
    jumlahKandidat: kandidat.length,
    confidence: foto?.confidence ?? 1,
    adaItemRagu,
    totalCocok: cocok,
    duplikat,
    total,
    pribadi,
  });
  if (mintaTanya && keputusan === "yakin") keputusan = "ragu";

  const yakin = keputusan === "yakin";
  const tebakan = kandidat[0];
  const items = foto
    ? foto.items.map((i) => ({ nama_item: i.item_name, qty: i.quantity, harga: i.unit_price, subtotal: i.subtotal, is_uncertain: i.is_uncertain }))
    : args.nama_item
      ? [{ nama_item: args.nama_item, qty: 1, harga: total, subtotal: total, is_uncertain: false }]
      : [];

  const langkah = [...ctx.langkah];
  if (tebakan) langkah.push({ aksi: `Mencocokkan ke ${namaPekerjaan(tebakan)}`, selesai: true });
  if (pribadi) langkah.push({ aksi: "Dicatat sebagai uang pribadi, tidak dikaitkan ke pekerjaan", selesai: true });
  langkah.push(yakin ? { aksi: "Menyimpan otomatis", selesai: true } : { aksi: "Menunggu konfirmasi kamu", selesai: false });

  const ringkasItem = items[0]?.nama_item ? `${items[0].nama_item} ` : "";
  const dariToko = toko ? ` dari ${toko}` : "";
  const alasan = args.alasan ? ` (${args.alasan.replace(/^\(|\)$/g, "")})` : "";

  let pertanyaan: TransaksiBaru["pertanyaan"] = null;
  if (!yakin) {
    const opsiPekerjaan: Pilihan[] = [
      ...kandidat,
      ...jobs.filter((j) => !kandidat.includes(j)),
    ].slice(0, 3).map((j) => ({ label: namaPekerjaan(j), nilai: `job:${j.id}` }));
    if (duplikat) {
      pertanyaan = {
        jenis: "duplikat",
        pertanyaan: `Struk ini mirip dengan yang sudah dicatat (${rupiah(total)}, ${toko}). Tetap simpan?`,
        alasan: "Toko, tanggal, dan total sama dengan transaksi yang sudah ada.",
        pilihan: [{ label: "Tetap simpan", nilai: "simpan" }, { label: "Batalkan", nilai: "batal" }],
      };
    } else if (pribadi) {
      pertanyaan = {
        jenis: "konfirmasi",
        pertanyaan: `${ringkasItem}${rupiah(total)}${dariToko} dicatat sebagai uang pribadi. Benar?`,
        alasan: keputusan === "berisiko" ? "Asisten bertanya karena nominal di atas Rp1.000.000 wajib dikonfirmasi." : "Asisten bertanya karena uang pribadi dari struk perlu dipastikan.",
        pilihan: [{ label: "Ya, uang pribadi", nilai: "simpan" }, { label: "Batalkan", nilai: "batal" }],
      };
    } else {
      pertanyaan = {
        jenis: keputusan === "berisiko" ? "konfirmasi" : "pekerjaan",
        pertanyaan:
          keputusan === "berisiko"
            ? `Nominalnya besar: ${ringkasItem}${rupiah(total)}${dariToko}. Untuk pekerjaan mana?`
            : args.pertanyaan?.trim() ||
              (tebakan
                ? `${ringkasItem}${rupiah(total)}${dariToko} sepertinya untuk ${namaPekerjaan(tebakan)}${alasan}. Benar?`
                : `${ringkasItem}${rupiah(total)}${dariToko} ini untuk pekerjaan mana?`),
        alasan: alasanRagu({ kandidat: kandidat.length, aturanAda: Boolean(kategoriAturan), adaItemRagu, cocok, foto: Boolean(foto), berisiko: keputusan === "berisiko" }),
        pilihan: [
          ...opsiPekerjaan,
          { label: "Pekerjaan lain", nilai: "lain" },
          { label: "Stok spare part (tanpa pekerjaan)", nilai: "stok" },
          ...(keputusan === "berisiko" ? [{ label: "Batalkan", nilai: "batal" }] : []),
        ],
      };
    }
  }

  const { transaksiId, pertanyaanId } = await repo.simpanTransaksi({
    ...(ctx.input.id ? { id: ctx.input.id } : {}),
    tanggal,
    toko,
    total,
    kategori,
    job_id: yakin && !pribadi ? tebakan!.id : null,
    receipt_id: foto?.receiptId ?? null,
    tipe: "keluar",
    input_method: ctx.input.jenis,
    status: adaItemRagu || !cocok ? "perlu_dicek" : "ok",
    menunggu_konfirmasi: !yakin,
    items,
    langkah,
    pertanyaan,
  });

  ctx.hasil = {
    transaksiId,
    pertanyaanId,
    keputusan,
    pesan: yakin
      ? `Tercatat otomatis: ${ringkasItem}${rupiah(total)}${dariToko} ${pribadi ? "sebagai uang pribadi" : `untuk ${namaPekerjaan(tebakan!)}`}.`
      : pertanyaan!.pertanyaan,
  };
}

function alasanRagu(f: { kandidat: number; aturanAda: boolean; adaItemRagu: boolean; cocok: boolean; foto: boolean; berisiko: boolean }): string {
  const r: string[] = [];
  if (f.berisiko) r.push("nominal di atas Rp1.000.000 wajib dikonfirmasi");
  if (f.kandidat === 0) r.push("belum ada pekerjaan yang jelas cocok");
  if (f.kandidat > 1) r.push(`ada ${f.kandidat} pekerjaan yang mungkin cocok`);
  if (f.foto && !f.aturanAda) r.push("toko ini baru pertama kali dicatat");
  if (f.adaItemRagu) r.push("ada angka yang kurang terbaca");
  if (!f.cocok) r.push("jumlah item tidak sama dengan total");
  return r.length ? `Asisten bertanya karena ${r.join(", ")}.` : "Asisten ingin memastikan sebelum menyimpan.";
}

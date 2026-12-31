import { describe, expect, it } from "vitest";
import { putuskan, totalCocok, type FaktaOtonomi } from "./otonomi";
import { FormPekerjaan } from "./form-pekerjaan";
import {
  bisaBatal, bisaTungguSparepart, hitungPeringatan, hitungRingkasanKeuntungan, LABEL_STATUS, labelUntung, rencanaBatal, sisaTagihan, STATUS_AKTIF, STATUS_BERIKUTNYA,
  modalStokPekerjaan, sudahDibayar, tolakJanji, tolakPakaiStok, tolakPembayaran, tolakTagihanBaru, totalTagihan, untungPekerjaan, type Pekerjaan, type TransaksiRingkas,
} from "./pekerjaan";
import { diambilPribadi, labelKategori, pengeluaranUsaha, ringkasMetode, tolakKaitanPribadi, rupiah, tanggalId } from "./uang";
import { peringatanUtang, tempoDariForm, totalUtang } from "./utang";

const keluar = (total: number, job_id: string | null, tanggal = "2026-12-10", kategori = "Sparepart"): TransaksiRingkas => ({
  total, job_id, tanggal, kategori, tipe: "keluar", menunggu_konfirmasi: false,
});

const masuk = (total: number, job_id: string | null, p: Partial<TransaksiRingkas> = {}): TransaksiRingkas => ({
  total, job_id, tanggal: "2026-12-10", kategori: "Ongkos Servis", tipe: "masuk", menunggu_konfirmasi: false, ...p,
});

describe("pembayaran bertahap", () => {
  const job = { id: "k", tarif_jasa: 150000, harga_sparepart: 120000 };

  it("sisa setelah DP", () => {
    const t = [masuk(100000, "k"), keluar(85000, "k"), masuk(50000, "lain")];
    expect(sudahDibayar("k", t)).toBe(100000);
    expect(sisaTagihan(job, t)).toBe(170000);
  });

  it("pemasukan yang menunggu konfirmasi tidak dihitung", () => {
    expect(sudahDibayar("k", [masuk(100000, "k", { menunggu_konfirmasi: true })])).toBe(0);
  });

  it("pembayaran tidak memengaruhi untung", () => {
    expect(untungPekerjaan(job, [masuk(100000, "k"), keluar(85000, "k")])).toBe(185000);
  });

  it("validasi pembayaran", () => {
    expect(tolakPembayaran("dikerjakan", 270000, 170000, 170000)).toBeNull();
    expect(tolakPembayaran("dikerjakan", 270000, 170000, 200000)).toBe("Pembayaran melebihi sisa tagihan Rp170.000");
    expect(tolakPembayaran("diterima", 0, 0, 50000)).toBe("Isi tarif jasa atau harga spare part dulu sebelum mencatat pembayaran");
    expect(tolakPembayaran("dibayar", 270000, 0, 1000)).not.toBeNull();
    expect(tolakPembayaran("batal", 50000, 50000, 1000)).not.toBeNull();
  });

  it("batal setelah DP", () => {
    expect(rencanaBatal(50000, 100000)).toEqual({ masuk: 0, kembali: 50000 });
    expect(rencanaBatal(50000, 30000)).toEqual({ masuk: 20000, kembali: 0 });
    expect(rencanaBatal(50000, 0)).toEqual({ masuk: 50000, kembali: 0 });
    expect(rencanaBatal(0, 0)).toEqual({ masuk: 0, kembali: 0 });
  });

  it("tagihan tidak lebih kecil dari yang sudah dibayar", () => {
    expect(tolakTagihanBaru(80000, 100000)).toBe("Total tagihan tidak boleh lebih kecil dari yang sudah dibayar (Rp100.000)");
    expect(tolakTagihanBaru(100000, 100000)).toBeNull();
  });

  it("ringkasan per metode bulan ini", () => {
    const t = [
      masuk(300000, null, { metode: "tunai" }),
      keluar(85000, null),
      masuk(170000, null, { metode: "qris" }),
      masuk(999000, null, { metode: "transfer", tanggal: "2026-11-30" }),
      masuk(5000, null, { metode: "transfer", menunggu_konfirmasi: true }),
    ];
    expect(ringkasMetode(t, "2026-12")).toEqual({ tunai: 215000, nonTunai: 170000 });
  });
});

describe("uang", () => {
  it("format rupiah dan tanggal", () => {
    expect(rupiah(85000)).toBe("Rp85.000");
    expect(rupiah(-30000)).toBe("-Rp30.000");
    expect(tanggalId("2026-12-10")).toBe("10 Des 2026");
  });
});

describe("untung per pekerjaan", () => {
  it("untung dan rugi sesuai spec", () => {
    expect(labelUntung(untungPekerjaan({ id: "a", tarif_jasa: 150000, harga_sparepart: 0 }, [keluar(85000, "a")]))).toBe("Untung Rp65.000");
    expect(labelUntung(untungPekerjaan({ id: "a", tarif_jasa: 100000, harga_sparepart: 0 }, [keluar(130000, "a")]))).toBe("Rugi Rp30.000");
  });

  it("spare part yang ditagihkan ke pelanggan ikut dihitung", () => {
    const job = { id: "a", tarif_jasa: 150000, harga_sparepart: 120000 };
    expect(totalTagihan(job)).toBe(270000);
    expect(labelUntung(untungPekerjaan(job, [keluar(85000, "a")]))).toBe("Untung Rp185.000");
  });

  it("mengabaikan transaksi pekerjaan lain, pemasukan, dan yang menunggu konfirmasi", () => {
    const t = [keluar(10000, "b"), { ...keluar(50000, "a"), tipe: "masuk" as const }, { ...keluar(20000, "a"), menunggu_konfirmasi: true }];
    expect(untungPekerjaan({ id: "a", tarif_jasa: 100000, harga_sparepart: 0 }, t)).toBe(100000);
  });
});

describe("status pekerjaan", () => {
  it("transisi tombol utama sesuai tabel design", () => {
    expect(STATUS_BERIKUTNYA).toEqual({
      diterima: "dikerjakan", dikerjakan: "selesai", menunggu_sparepart: "dikerjakan", selesai: "dibayar", dibayar: null, batal: null,
    });
  });
  it("label baru", () => {
    expect(LABEL_STATUS.selesai).toBe("Siap Diambil");
    expect(LABEL_STATUS.dibayar).toBe("Lunas");
    expect(LABEL_STATUS.menunggu_sparepart).toBe("Menunggu Spare Part");
  });
  it("tunggu spare part hanya dari dikerjakan", () => {
    expect(bisaTungguSparepart("dikerjakan")).toBe(true);
    expect(bisaTungguSparepart("diterima")).toBe(false);
    expect(bisaTungguSparepart("selesai")).toBe(false);
  });
  it("batal untuk semua status kecuali lunas dan batal", () => {
    expect((["diterima", "dikerjakan", "menunggu_sparepart", "selesai"] as const).every(bisaBatal)).toBe(true);
    expect(bisaBatal("dibayar")).toBe(false);
    expect(bisaBatal("batal")).toBe(false);
  });
  it("pekerjaan aktif tidak mencakup lunas dan batal", () => {
    expect(STATUS_AKTIF).toEqual(["diterima", "dikerjakan", "menunggu_sparepart", "selesai"]);
  });
});

describe("validasi total", () => {
  it("total tidak cocok", () => {
    expect(totalCocok([{ subtotal: 65000 }, { subtotal: 20000 }], 90000)).toBe(false);
    expect(totalCocok([{ subtotal: 65000 }, { subtotal: 20000 }], 85000)).toBe(true);
  });
  it("potongan dan biaya tambahan ikut dihitung", () => {
    const item = [{ subtotal: 65000 }, { subtotal: 20000 }];
    expect(totalCocok(item, 80000, 5000)).toBe(true);
    expect(totalCocok(item, 100000, 0, 15000)).toBe(true);
    expect(totalCocok(item, 95000, 5000, 15000)).toBe(true);
    expect(totalCocok(item, 90000, 5000)).toBe(false); // potongan tidak menjelaskan selisih
    expect(totalCocok(item, 80001, 5000)).toBe(true);
    expect(totalCocok(item, 80002, 5000)).toBe(false);
  });
});

describe("aturan otonomi", () => {
  const dasar: FaktaOtonomi = {
    sumber: "foto", aturanAda: true, jumlahKandidat: 1, confidence: 0.9,
    adaItemRagu: false, totalCocok: true, duplikat: false, total: 45000, pribadi: false,
  };
  it("ambil pribadi: chat yakin tanpa pekerjaan, nominal besar berisiko, foto ragu", () => {
    const pribadi = { ...dasar, pribadi: true, jumlahKandidat: 0, aturanAda: false };
    expect(putuskan({ ...pribadi, sumber: "chat", total: 50000 })).toBe("yakin");
    expect(putuskan({ ...pribadi, sumber: "chat", total: 1_500_000 })).toBe("berisiko");
    expect(putuskan({ ...pribadi, sumber: "foto", aturanAda: true })).toBe("ragu");
  });
  it("yakin: aturan ada, satu kandidat, data jelas", () => expect(putuskan(dasar)).toBe("yakin"));
  it("ragu: toko baru", () => expect(putuskan({ ...dasar, aturanAda: false })).toBe("ragu"));
  it("ragu: dua kandidat walau model ingin simpan", () => expect(putuskan({ ...dasar, jumlahKandidat: 2 })).toBe("ragu"));
  it("ragu: angka buram atau total tidak cocok", () => {
    expect(putuskan({ ...dasar, adaItemRagu: true })).toBe("ragu");
    expect(putuskan({ ...dasar, totalCocok: false })).toBe("ragu");
    expect(putuskan({ ...dasar, confidence: 0.5 })).toBe("ragu");
  });
  it("berisiko: duplikat atau nominal ≥ Rp1.000.000", () => {
    expect(putuskan({ ...dasar, duplikat: true })).toBe("berisiko");
    expect(putuskan({ ...dasar, total: 1_250_000 })).toBe("berisiko");
  });
  it("chat yang menyebut pekerjaan tidak butuh aturan toko", () =>
    expect(putuskan({ ...dasar, sumber: "chat", aturanAda: false })).toBe("yakin"));
});

describe("peringatan beranda", () => {
  const job = (p: Partial<Pekerjaan>): Pekerjaan => ({
    id: "x", pelanggan: "X", perangkat: "Y", status: "dikerjakan", tarif_jasa: 0, harga_sparepart: 0, tanggal_selesai: null, ...p,
  });

  it("piutang 5 hari", () => {
    const p = hitungPeringatan(
      [job({ id: "k", pelanggan: "Pak Budi", perangkat: "Kulkas", status: "selesai", tarif_jasa: 300000, tanggal_selesai: "2026-12-07" })],
      [], "2026-12-12");
    expect(p.map((x) => x.pesan)).toContain("Servis Kulkas Pak Budi selesai 5 hari lalu, belum dibayar Rp300.000.");
  });

  it("piutang < 3 hari tidak diperingatkan", () => {
    const p = hitungPeringatan([job({ status: "selesai", tarif_jasa: 1, tanggal_selesai: "2026-12-11" })], [], "2026-12-12");
    expect(p).toHaveLength(0);
  });

  it("margin tipis", () => {
    const p = hitungPeringatan([job({ id: "h", pelanggan: "Andi", perangkat: "HP", tarif_jasa: 200000 })], [keluar(180000, "h")], "2026-12-12");
    expect(p.map((x) => x.pesan)).toContain("Servis HP Andi: spare part Rp180.000, tagihan Rp200.000, untung hanya Rp20.000.");
  });

  it("spare part ditagihkan tidak dianggap margin tipis", () => {
    const p = hitungPeringatan([job({ id: "h", tarif_jasa: 200000, harga_sparepart: 200000 })], [keluar(180000, "h")], "2026-12-12");
    expect(p).toHaveLength(0);
  });

  it("pekerjaan batal tidak diperingatkan margin", () => {
    const p = hitungPeringatan([job({ id: "h", status: "batal", tarif_jasa: 50000 })], [keluar(180000, "h")], "2026-12-12");
    expect(p).toHaveLength(0);
  });

  it("piutang memakai total tagihan", () => {
    const p = hitungPeringatan(
      [job({ status: "selesai", pelanggan: "Pak Budi", perangkat: "Kulkas", tarif_jasa: 180000, harga_sparepart: 120000, tanggal_selesai: "2026-12-07" })],
      [], "2026-12-12");
    expect(p[0].pesan).toBe("Servis Kulkas Pak Budi selesai 5 hari lalu, belum dibayar Rp300.000.");
  });

  it("piutang setelah DP memakai sisa", () => {
    const p = hitungPeringatan(
      [job({ id: "k", status: "selesai", pelanggan: "Pak Budi", perangkat: "Kulkas", tarif_jasa: 300000, tanggal_selesai: "2026-12-07" })],
      [masuk(100000, "k")], "2026-12-12");
    expect(p[0].pesan).toBe("Servis Kulkas Pak Budi selesai 5 hari lalu, belum dibayar Rp200.000.");
  });

  it("sudah dibayar penuh tanpa ditandai lunas tidak diperingatkan", () => {
    const p = hitungPeringatan(
      [job({ id: "k", status: "selesai", tarif_jasa: 300000, tanggal_selesai: "2026-12-07" })],
      [masuk(300000, "k")], "2026-12-12");
    expect(p.filter((x) => x.jenis === "piutang")).toHaveLength(0);
  });

  it("tren spare part naik 40%", () => {
    const t = [keluar(140000, null, "2026-12-10"), keluar(100000, null, "2026-12-01")];
    expect(hitungPeringatan([], t, "2026-12-12").map((x) => x.pesan)).toEqual(["Pengeluaran spare part minggu ini naik 40%."]);
  });

  it("tanpa data minggu lalu tidak ada tren", () => {
    expect(hitungPeringatan([], [keluar(140000, null, "2026-12-10")], "2026-12-12")).toHaveLength(0);
  });
});

describe("ringkasan keuntungan beranda", () => {
  it("menghitung pemasukan, pengeluaran, laba kas, dan estimasi untung pekerjaan", () => {
    const jobs = [
      { id: "a", tarif_jasa: 250000, harga_sparepart: 0 },
      { id: "b", tarif_jasa: 300000, harga_sparepart: 0 },
    ];
    const t: TransaksiRingkas[] = [
      { tanggal: "2026-12-10", total: 250000, tipe: "masuk", kategori: "Ongkos Servis", job_id: "a", menunggu_konfirmasi: false },
      keluar(150000, "a"),
      keluar(35000, "b"),
      keluar(20000, null),
      { ...keluar(99999, "b"), menunggu_konfirmasi: true },
      keluar(50000, null, "2026-12-10", "Ambil Pribadi"),
    ];
    // Ambil Pribadi bukan biaya usaha; modal stok mengurangi untung pekerjaan.
    expect(hitungRingkasanKeuntungan(jobs, t, [{ job_id: "b", qty: 1, harga_beli: 10000 }])).toEqual({
      pemasukan: 250000,
      pengeluaran: 205000,
      labaKas: 45000,
      untungPekerjaan: 355000,
    });
  });
});

describe("utang ke toko", () => {
  const tempo = (total: number, toko: string | null, tanggal: string, p: Partial<TransaksiRingkas> = {}): TransaksiRingkas => ({
    ...keluar(total, null, tanggal), toko, tempo: true, tempo_lunas: null, ...p,
  });

  it("checkbox tempo diabaikan untuk pemasukan", () => {
    expect(tempoDariForm("keluar", "on")).toBe(true);
    expect(tempoDariForm("keluar", null)).toBe(false);
    expect(tempoDariForm("masuk", "on")).toBe(false);
  });

  it("total utang aktif", () => {
    const t = [
      tempo(450000, "Toko Sinar", "2026-12-10"),
      tempo(100000, "Toko Jaya", "2026-12-11"),
      tempo(999000, "Toko Lama", "2026-11-01", { tempo_lunas: "2026-12-01" }),
      keluar(85000, null),
    ];
    expect(totalUtang(t)).toBe(550000);
  });

  it("peringatan utang 14 hari per toko", () => {
    const t = [tempo(300000, "Toko Sinar", "2026-12-01"), tempo(150000, "toko sinar ", "2026-12-12")];
    expect(peringatanUtang(t, "2026-12-15")).toEqual([
      { toko: "Toko Sinar", pesan: "Utang ke Toko Sinar Rp450.000, sudah 14 hari belum dibayar." },
    ]);
  });

  it("utang baru dan utang lunas tidak diperingatkan", () => {
    const t = [tempo(100000, "Toko Jaya", "2026-12-10"), tempo(500000, "Toko Lama", "2026-11-01", { tempo_lunas: "2026-12-01" })];
    expect(peringatanUtang(t, "2026-12-15")).toEqual([]);
  });

  it("utang belum lunas tidak mengurangi uang per metode", () => {
    const t = [tempo(450000, "Toko Sinar", "2026-12-10"), tempo(100000, "Toko Jaya", "2026-12-10", { tempo_lunas: "2026-12-12" })];
    expect(ringkasMetode(t, "2026-12")).toEqual({ tunai: -100000, nonTunai: 0 });
  });

  it("peringatan utang masuk ke hitungPeringatan", () => {
    expect(hitungPeringatan([], [tempo(300000, "Toko Sinar", "2026-12-01")], "2026-12-15").map((x) => x.jenis)).toEqual(["utang"]);
  });

  it("untung pekerjaan tetap memotong modal tempo", () => {
    const job = { id: "k", tarif_jasa: 300000, harga_sparepart: 0 };
    expect(labelUntung(untungPekerjaan(job, [{ ...tempo(120000, "Toko Sinar", "2026-12-10"), job_id: "k" }]))).toBe("Untung Rp180.000");
  });
});

describe("janji selesai", () => {
  const job = (p: Partial<Pekerjaan>): Pekerjaan => ({
    id: "x", pelanggan: "Bu Rina", perangkat: "TV LED", status: "dikerjakan", tarif_jasa: 0, harga_sparepart: 0, tanggal_selesai: null, ...p,
  });
  const jenis = (j: Pekerjaan) => hitungPeringatan([j], [], "2026-12-15").map((x) => x.jenis);

  it("lewat janji 2 hari", () => {
    const p = hitungPeringatan([job({ janji_selesai: "2026-12-13" })], [], "2026-12-15");
    expect(p).toEqual([{ jenis: "janji", jobId: "x", pesan: "Servis TV LED Bu Rina lewat jadwal pengambilan 2 hari (13 Des 2026)." }]);
  });

  it("janji hari ini dan pekerjaan siap diambil tidak diperingatkan", () => {
    expect(jenis(job({ janji_selesai: "2026-12-15" }))).toEqual([]);
    expect(jenis(job({ status: "selesai", tanggal_selesai: "2026-12-14", janji_selesai: "2026-12-14" }))).toEqual([]);
  });

  it("barang belum diambil 30 hari, setelah piutang pekerjaan yang sama", () => {
    const p = hitungPeringatan(
      [job({ pelanggan: "Pak Budi", perangkat: "Kulkas", status: "selesai", tarif_jasa: 300000, tanggal_selesai: "2026-11-15" })], [], "2026-12-15");
    expect(p.map((x) => x.jenis)).toEqual(["piutang", "belum_diambil"]);
    expect(p[1].pesan).toBe("Kulkas Pak Budi belum diambil 30 hari.");
  });

  it("10 hari belum diambil tidak diperingatkan", () => {
    expect(jenis(job({ status: "selesai", tanggal_selesai: "2026-12-05" }))).toEqual([]);
  });

  it("validasi janji", () => {
    expect(tolakJanji("2026-12-09", "2026-12-10")).toBe("Jadwal pengambilan tidak boleh sebelum tanggal masuk");
    expect(tolakJanji("2026-12-10", "2026-12-10")).toBeNull();
    expect(tolakJanji(null, "2026-12-10")).toBeNull();
    const dasar = { pelanggan: "A", perangkat: "B", tarif_jasa: "0" };
    expect(FormPekerjaan.parse({ ...dasar, janji_selesai: "" }).janji_selesai).toBeNull();
    expect(FormPekerjaan.parse({ ...dasar, janji_selesai: "2026-12-18" }).janji_selesai).toBe("2026-12-18");
    expect(FormPekerjaan.safeParse({ ...dasar, janji_selesai: "18/12/2026" }).success).toBe(false);
  });
});

describe("ambil pribadi", () => {
  const tx = (total: number, tipe: "masuk" | "keluar", kategori: string, menunggu_konfirmasi = false) => ({ total, tipe, kategori, menunggu_konfirmasi });
  it("laporan bulanan memisahkan pribadi dari biaya usaha", () => {
    const t = [
      tx(1000000, "masuk", "Ongkos Servis"), tx(400000, "keluar", "Sparepart"),
      tx(150000, "keluar", "Ambil Pribadi"), tx(999000, "keluar", "Ambil Pribadi", true),
    ];
    expect(pengeluaranUsaha(t)).toBe(400000);
    expect(1000000 - pengeluaranUsaha(t)).toBe(600000);
    expect(diambilPribadi(t)).toBe(150000);
  });
  it("ambil pribadi tidak bisa dikaitkan ke pekerjaan", () => {
    expect(tolakKaitanPribadi("Ambil Pribadi", "job-1")).toBe("Keperluan pribadi tidak bisa dikaitkan ke pekerjaan");
    expect(tolakKaitanPribadi("Ambil Pribadi", null)).toBeNull();
    expect(tolakKaitanPribadi("Sparepart", "job-1")).toBeNull();
  });
});

describe("pakai stok", () => {
  it("untung dipotong modal stok", () => {
    const job = { id: "k", tarif_jasa: 250000, harga_sparepart: 0 };
    const tx = [{ tanggal: "2026-12-10", total: 50000, tipe: "keluar" as const, kategori: "Sparepart", job_id: "k", menunggu_konfirmasi: false }];
    const pakai = [{ job_id: "k", qty: 2, harga_beli: 15000 }, { job_id: "lain", qty: 9, harga_beli: 1000 }];
    expect(modalStokPekerjaan("k", pakai)).toBe(30000);
    expect(labelUntung(untungPekerjaan(job, tx, pakai))).toBe("Untung Rp170.000");
    expect(untungPekerjaan(job, tx)).toBe(200000);
  });

  it("validasi pakai stok", () => {
    expect(tolakPakaiStok("dikerjakan", "Kapasitor 2uF", 1, 2)).toBe("Stok Kapasitor 2uF hanya tersisa 1");
    expect(tolakPakaiStok("dikerjakan", "Kapasitor 2uF", 3, 2)).toBeNull();
    expect(tolakPakaiStok("dibayar", "Kapasitor 2uF", 3, 1)).toBe("Pekerjaan ini sudah tidak bisa diubah.");
  });

  it("margin tipis karena stok", () => {
    const job: Pekerjaan = { id: "hp", pelanggan: "Andi", perangkat: "HP", status: "dikerjakan", tarif_jasa: 200000, harga_sparepart: 0, tanggal_selesai: null };
    const p = hitungPeringatan([job], [], "2026-12-15", [{ job_id: "hp", qty: 1, harga_beli: 180000 }]);
    expect(p.map((x) => x.pesan)).toEqual(["Servis HP Andi: spare part Rp180.000, tagihan Rp200.000, untung hanya Rp20.000."]);
  });
});

describe("label kategori", () => {
  it("Sparepart tampil Spare Part, lainnya apa adanya", () => {
    expect(labelKategori("Sparepart")).toBe("Spare Part");
    expect(labelKategori("Operasional")).toBe("Operasional");
    expect(labelKategori("Ambil Pribadi")).toBe("Keperluan Pribadi");
  });
});

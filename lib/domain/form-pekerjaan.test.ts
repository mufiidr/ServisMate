import { describe, expect, it } from "vitest";
import { FormPekerjaan, FormUbahPekerjaan, OngkosCek, pathFotoValid } from "./form-pekerjaan";

const pesan = (r: { success: boolean; error?: { issues: { message: string }[] } }) => r.error?.issues[0].message;

describe("form pekerjaan", () => {
  const dasar = { pelanggan: "Bu Rina", perangkat: "TV LED 32 inci", tarif_jasa: "150000" };

  it("harga spare part default Rp0 dan data penerimaan opsional", () => {
    const r = FormPekerjaan.parse(dasar);
    expect(r.harga_sparepart).toBe(0);
    expect(r.merek_tipe).toBeNull();
  });

  it("harga spare part negatif ditolak", () => {
    expect(pesan(FormPekerjaan.safeParse({ ...dasar, harga_sparepart: "-5000" }))).toBe("Harga spare part tidak boleh negatif");
  });

  it("nama pelanggan wajib", () => {
    expect(pesan(FormPekerjaan.safeParse({ ...dasar, pelanggan: " " }))).toBe("Nama pelanggan wajib diisi");
  });

  it("data penerimaan maksimal 200 karakter", () => {
    expect(FormPekerjaan.safeParse({ ...dasar, kondisi_awal: "x".repeat(201) }).success).toBe(false);
  });

  it("form ubah tidak menerima Lunas atau Batal", () => {
    const ubah = { ...dasar, id: "7f3a1f0e-1c2d-4e5f-8a9b-0c1d2e3f4a5b" };
    expect(FormUbahPekerjaan.safeParse({ ...ubah, status: "menunggu_sparepart" }).success).toBe(true);
    expect(FormUbahPekerjaan.safeParse({ ...ubah, status: "dibayar" }).success).toBe(false);
    expect(FormUbahPekerjaan.safeParse({ ...ubah, status: "batal" }).success).toBe(false);
  });
});

describe("ongkos cek", () => {
  it("negatif ditolak", () => {
    expect(pesan(OngkosCek.safeParse("-10000"))).toBe("Ongkos cek tidak boleh negatif");
    expect(OngkosCek.parse("50000")).toBe(50000);
  });
});

describe("path foto perangkat", () => {
  const uid = "1b2c3d4e-0000-4000-8000-000000000001";
  it("hanya folder perangkat milik sendiri", () => {
    expect(pathFotoValid(`${uid}/perangkat/abc-123.jpg`, uid)).toBe(true);
    expect(pathFotoValid(`orang-lain/perangkat/abc.jpg`, uid)).toBe(false);
    expect(pathFotoValid(`${uid}/abc.jpg`, uid)).toBe(false);
    expect(pathFotoValid(`${uid}/perangkat/../x.jpg`, uid)).toBe(false);
  });
});

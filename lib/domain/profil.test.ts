import { describe, expect, it } from "vitest";
import { emailInternal, SkemaBiodata, SkemaEmail, SkemaPasswordBaru } from "./profil";

const kosong = { nama_lengkap: "", nama_usaha: "", no_hp: "", alamat: "" };

describe("SkemaBiodata", () => {
  it("menormalkan no. HP dan mengubah isian kosong menjadi null", () => {
    const r = SkemaBiodata.parse({ ...kosong, nama_lengkap: "  Andi Saputra ", no_hp: "0812-3456-7890" });
    expect(r).toEqual({ nama_lengkap: "Andi Saputra", nama_usaha: null, no_hp: "081234567890", alamat: null });
  });

  it("menerima awalan + dan spasi", () => {
    expect(SkemaBiodata.parse({ ...kosong, no_hp: "+62 812 3456 789" }).no_hp).toBe("628123456789");
  });

  it("menolak no. HP tidak valid", () => {
    const r = SkemaBiodata.safeParse({ ...kosong, no_hp: "12ab" });
    expect(r.success).toBe(false);
    expect(r.error?.issues[0].message).toBe("No. HP harus 8–15 digit.");
  });

  it("menolak nama lebih dari 80 karakter", () => {
    const r = SkemaBiodata.safeParse({ ...kosong, nama_lengkap: "a".repeat(81) });
    expect(r.error?.issues[0].message).toBe("Nama lengkap maksimal 80 karakter.");
  });
});

describe("SkemaEmail", () => {
  it("mengecilkan huruf dan menerima email biasa", () => {
    expect(SkemaEmail.parse(" Andi@Gmail.com ")).toBe("andi@gmail.com");
  });

  it("menolak email internal dan format salah", () => {
    expect(SkemaEmail.safeParse("x@servismate.vercel.app").success).toBe(false);
    expect(SkemaEmail.safeParse("bukan-email").success).toBe(false);
  });
});

describe("lain-lain", () => {
  it("password baru minimal 8 karakter", () => {
    expect(SkemaPasswordBaru.safeParse("1234567").success).toBe(false);
    expect(SkemaPasswordBaru.safeParse("rahasia456").success).toBe(true);
  });

  it("mengenali email internal", () => {
    expect(emailInternal("andi@servismate.vercel.app")).toBe(true);
    expect(emailInternal("andi@gmail.com")).toBe(false);
  });
});

import { describe, expect, it } from "vitest";
import { emailDariUsername, SkemaAkun, usernameDariEmail } from "./akun";

const pesan = (input: unknown) => SkemaAkun.safeParse(input).error?.issues[0]?.message;

describe("SkemaAkun", () => {
  it("menolak username tidak valid", () => {
    const aturan = "Username 3–20 karakter: huruf kecil, angka, titik, atau garis bawah.";
    expect(pesan({ username: "an", password: "rahasia123" })).toBe(aturan);
    expect(pesan({ username: "andi servis", password: "rahasia123" })).toBe(aturan);
    expect(pesan({ username: "a".repeat(21), password: "rahasia123" })).toBe(aturan);
  });

  it("mengecilkan huruf dan memangkas spasi", () => {
    expect(SkemaAkun.parse({ username: " Andi_Servis ", password: "rahasia123" }).username).toBe("andi_servis");
  });

  it("menolak password di bawah 8 karakter", () => {
    expect(pesan({ username: "andi", password: "1234567" })).toBe("Password minimal 8 karakter.");
    expect(SkemaAkun.safeParse({ username: "andi", password: "12345678" }).success).toBe(true);
  });
});

describe("pemetaan username", () => {
  it("bolak-balik konsisten", () => {
    expect(emailDariUsername("andi_servis")).toBe("andi_servis@servismate.vercel.app");
    expect(usernameDariEmail(emailDariUsername("andi.servis"))).toBe("andi.servis");
  });

  it("email lain tidak diubah", () => {
    expect(usernameDariEmail("andi@gmail.com")).toBe("andi@gmail.com");
  });
});

import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";

vi.mock("@/app/atur/aksi-akun", () => ({ tautkanGoogle: vi.fn(), masukGoogle: vi.fn() }));
const { PanelAkun, PESAN_AKUN } = await import("./panel-akun");

const html = (props: Parameters<typeof PanelAkun>[0]) =>
  renderToStaticMarkup(<PanelAkun {...props} />).replaceAll("&quot;", '"');

describe("PanelAkun", () => {
  it("state anonim menampilkan ajakan tautkan dan masuk", () => {
    const h = html({ status: { anonim: true, email: null } });
    expect(h).toContain("Amankan data kamu");
    expect(h).toContain("Data kamu saat ini hanya tersimpan di HP ini.");
    expect(h).toContain("Tautkan akun Google");
    expect(h).toContain("Sudah punya akun? Masuk dengan Google");
    expect(h).not.toContain('role="alert"');
  });

  it("state tertaut menampilkan email", () => {
    const h = html({ status: { anonim: false, email: "andi@gmail.com" } });
    expect(h).toContain("Data kamu tersimpan di akun <strong");
    expect(h).toContain("andi@gmail.com");
    expect(h).not.toContain("Tautkan akun Google");
  });

  it("menampilkan pesan gagal dan sudah dipakai", () => {
    expect(html({ status: { anonim: true, email: null }, kode: "gagal" })).toContain("Gagal menautkan akun. Coba lagi.");
    expect(html({ status: { anonim: true, email: null }, kode: "sudah-dipakai" })).toContain(PESAN_AKUN["sudah-dipakai"]);
  });

  it("kode tak dikenal tidak menampilkan pesan", () => {
    expect(html({ status: { anonim: true, email: null }, kode: "aneh" })).not.toContain('role="alert"');
  });
});

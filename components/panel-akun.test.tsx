import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";

vi.mock("@/app/atur/aksi-akun", () => ({ daftarAkun: vi.fn(), masukAkun: vi.fn(), keluarAkun: vi.fn() }));
const { KonfirmasiKeluar, PanelAkun, TombolKeluar } = await import("./panel-akun");

const isian = (h: string, label: string) => h.match(new RegExp(`<label[^>]*>${label}(<input[^>]*>)`))?.[1] ?? "";

describe("PanelAkun", () => {
  it("menampilkan form buat akun tanpa email", () => {
    const h = renderToStaticMarkup(<PanelAkun />);
    expect(h).toContain("Amankan data kamu");
    expect(h).toContain("Data kamu saat ini hanya tersimpan di HP ini. Buat akun supaya tidak hilang dan bisa dibuka di HP lain.");
    expect(isian(h, "Username")).toContain('name="username"');
    expect(isian(h, "Password")).toContain('type="password"');
    expect(isian(h, "Password")).toContain('autoComplete="new-password"');
    expect(h).toContain('type="button" aria-label="Tampilkan password"');
    expect(h).not.toMatch(/type="email"|>Email</);
    expect(h).toContain("Buat akun");
    expect(h).toContain("Sudah punya akun? Masuk");
    expect(h).not.toContain('role="alert"');
  });

  it("form masuk menerima username atau email", () => {
    const h = renderToStaticMarkup(<PanelAkun awal="masuk" />);
    expect(isian(h, "Username atau email")).toContain('name="username"');
    expect(isian(h, "Username atau email")).toContain('maxLength="254"');
    expect(isian(h, "Password")).toContain('autoComplete="current-password"');
    expect(h).toContain("Catatan yang dibuat di HP ini sebelum masuk tidak akan ikut pindah.");
  });

  it("konfirmasi keluar memperingatkan catatan tertunda", () => {
    const peringatan = "2 catatan belum terkirim. Catatan itu baru terkirim setelah kamu masuk lagi di HP ini.";
    expect(renderToStaticMarkup(<KonfirmasiKeluar tertunda={2} onBatal={() => {}} />)).toContain(peringatan);
    const tanpa = renderToStaticMarkup(<KonfirmasiKeluar tertunda={0} onBatal={() => {}} />);
    expect(tanpa).not.toContain("belum terkirim");
    expect(tanpa).toContain("Setelah keluar, HP ini kembali kosong sampai kamu masuk lagi. Lanjutkan?");
  });

  it("tombol Keluar tampil sebelum konfirmasi", () => {
    expect(renderToStaticMarkup(<TombolKeluar />)).toContain(">Keluar</button>");
  });
});

import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";

vi.mock("@/app/atur/aksi-akun", () => ({ daftarAkun: vi.fn(), masukAkun: vi.fn(), keluarAkun: vi.fn() }));
const { PanelAkun } = await import("./panel-akun");

const html = (props: Parameters<typeof PanelAkun>[0]) => renderToStaticMarkup(<PanelAkun {...props} />);

describe("PanelAkun", () => {
  it("anonim menampilkan form buat akun", () => {
    const h = html({ status: { anonim: true, username: null } });
    expect(h).toContain("Amankan data kamu");
    expect(h).toContain("Data kamu saat ini hanya tersimpan di HP ini. Buat akun supaya tidak hilang dan bisa dibuka di HP lain.");
    const isian = (label: string) => h.match(new RegExp(`<label[^>]*>${label}(<input[^>]*>)`))?.[1] ?? "";
    expect(isian("Username")).toContain('name="username"');
    expect(isian("Password")).toContain('name="password"');
    expect(isian("Password")).toContain('type="password"');
    expect(isian("Password")).toContain('autoComplete="new-password"');
    expect(h).toContain("Buat akun");
    expect(h).toContain("Sudah punya akun? Masuk");
    expect(h).not.toContain('role="alert"');
  });

  it("sudah masuk menampilkan username dan tombol Keluar", () => {
    const h = html({ status: { anonim: false, username: "andi_servis" } });
    expect(h).toContain("Masuk sebagai <strong");
    expect(h).toContain("andi_servis");
    expect(h).toContain("Keluar");
    expect(h).not.toContain("Buat akun");
    expect(h).not.toContain('name="password"');
  });
});

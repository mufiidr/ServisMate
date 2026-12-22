import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { BannerAkun, PopupAkun } from "./ajakan-akun";

describe("ajakan akun", () => {
  it("banner menautkan ke /akun", () => {
    const h = renderToStaticMarkup(<BannerAkun />);
    expect(h).toContain('href="/akun"');
    expect(h).toContain("Data kamu belum aman");
    expect(h).toContain("Buat akun");
  });

  it("popup berisi judul, Buat akun sekarang ke /akun, dan Nanti saja", () => {
    const h = renderToStaticMarkup(<PopupAkun />);
    expect(h).toMatch(/^<dialog[^>]*aria-labelledby="judul-ajakan-akun"/);
    expect(h).not.toMatch(/^<dialog[^>]* open/); // dibuka di client, bukan saat render server
    expect(h).toContain("Amankan data kamu");
    expect(h).toMatch(/<a[^>]*href="\/akun"[^>]*>Buat akun sekarang<\/a>/);
    expect(h).toContain("Nanti saja");
  });
});

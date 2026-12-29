import { expect, test, vi } from "vitest";
import { teksGemini } from "@/lib/agent/gemini";
import { POST } from "./route";

vi.mock("@/lib/agent/gemini", () => ({ PESAN_KUNCI_SALAH: "", teksGemini: vi.fn() }));

test("ringkasan pinjaman dikirim tanpa tanda tebal Markdown", async () => {
  vi.mocked(teksGemini).mockResolvedValue("Pemasukan **Rp885.000** dan\n\n**Perkiraan Untung** Rp50.000.");
  const isi = { periode: "Desember 2026", pemasukan: 885000, pengeluaran: 835000, labaBersih: 50000, piutang: 0, pekerjaanSelesai: 4, jumlahTransaksi: 17 };
  const res = await POST(new Request("http://localhost/api/laporan", { method: "POST", body: JSON.stringify(isi) }));
  expect(await res.json()).toEqual({ narasi: "Pemasukan Rp885.000 dan\n\nPerkiraan Untung Rp50.000." });
});

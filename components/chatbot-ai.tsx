"use client";

import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { Ikon } from "@/components/ikon";

type Pesan = {
  id: string;
  peran: "pengguna" | "asisten";
  teks: string;
};

const PROMPT_CEPAT = [
  {
    label: "Analisis menyeluruh",
    teks: "Analisis seluruh kondisi usaha saya sekarang: pemasukan, pengeluaran, untung, yang belum dibayar pelanggan, servis yang untungnya tipis, stok spare part, dan saran praktis.",
  },
  {
    label: "Belum dibayar pelanggan",
    teks: "Pelanggan mana saja yang pekerjaannya sudah selesai tapi belum dibayar, dan berapa totalnya?",
  },
  {
    label: "Untung & rugi servis",
    teks: "Urutkan pekerjaan servis dari yang paling untung sampai yang paling tipis untungnya atau rugi.",
  },
  {
    label: "Cek stok & belanja",
    teks: "Cek sisa stok spare part saya dan beri saran penghematan belanja dari riwayat transaksi.",
  },
] as const;

function labelHalaman(path: string): string {
  if (path === "/") return "Beranda";
  if (path.startsWith("/catat")) return "Catat";
  if (path.startsWith("/pekerjaan")) return "Pekerjaan";
  if (path.startsWith("/riwayat")) return "Riwayat";
  if (path.startsWith("/atur")) return "Pengaturan";
  return "ServisMate";
}

function TeksTebal({ teks }: { teks: string }) {
  const bagian = teks.split(/(\*\*[^*]+\*\*)/g);
  return (
    <>
      {bagian.map((b, idx) =>
        b.startsWith("**") && b.endsWith("**") && b.length > 4 ? (
          <strong key={idx} className="font-semibold text-slate-900">
            {b.slice(2, -2)}
          </strong>
        ) : (
          <span key={idx}>{b}</span>
        ),
      )}
    </>
  );
}

function IsiBalasan({ teks }: { teks: string }) {
  const baris = teks.split(/\r?\n/).map((b) => b.trimEnd());
  return (
    <div className="space-y-1.5 text-sm leading-relaxed text-slate-800">
      {baris.map((b, i) => {
        const trimmed = b.trim();
        if (!trimmed) return <div key={i} className="h-1" />;

        const bullet = trimmed.match(/^([-*•]|\d+[.)])\s+(.*)$/);
        if (bullet) {
          const marker = /^\d/.test(bullet[1]) ? bullet[1] : "•";
          return (
            <div key={i} className="flex items-start gap-2">
              <span className="mt-0.5 shrink-0 font-bold text-brand">{marker}</span>
              <span className="min-w-0 flex-1">
                <TeksTebal teks={bullet[2]} />
              </span>
            </div>
          );
        }

        if (/^#{1,3}\s+/.test(trimmed)) {
          return (
            <p key={i} className="pt-1 font-display text-sm font-bold text-brand">
              <TeksTebal teks={trimmed.replace(/^#{1,3}\s+/, "")} />
            </p>
          );
        }

        return (
          <p key={i}>
            <TeksTebal teks={trimmed} />
          </p>
        );
      })}
    </div>
  );
}

export function ChatbotAi() {
  const pathname = usePathname() || "/";
  const [terbuka, setTerbuka] = useState(false);
  const [pesan, setPesan] = useState<Pesan[]>([]);
  const [input, setInput] = useState("");
  const [memuat, setMemuat] = useState(false);
  const [menunggu, setMenunggu] = useState(false); // belum ada potongan jawaban pertama
  const [galat, setGalat] = useState<string | null>(null);

  const daftarRef = useRef<HTMLDivElement | null>(null);
  const inputRef = useRef<HTMLTextAreaElement | null>(null);
  const idUrutanRef = useRef(0);
  const panjangTerakhir = pesan.at(-1)?.teks.length; // gulir ikut jawaban yang sedang mengalir

  useEffect(() => {
    if (!terbuka) return;
    daftarRef.current?.scrollTo({ top: daftarRef.current.scrollHeight, behavior: "smooth" });
  }, [terbuka, pesan.length, panjangTerakhir, memuat]);

  useEffect(() => {
    if (!terbuka) return;
    const t = setTimeout(() => inputRef.current?.focus(), 60);
    function onKey(e: KeyboardEvent) {
      if (e.key === "Escape") setTerbuka(false);
    }
    window.addEventListener("keydown", onKey);
    return () => {
      clearTimeout(t);
      window.removeEventListener("keydown", onKey);
    };
  }, [terbuka]);

  async function kirimPesan(teksKirim: string) {
    const bersih = teksKirim.trim();
    if (!bersih || memuat) return;

    idUrutanRef.current += 1;
    const pesanBaru: Pesan = {
      id: `u-${idUrutanRef.current}`,
      peran: "pengguna",
      teks: bersih,
    };

    const riwayatUntukApi = pesan.slice(-12).map((m) => ({
      peran: m.peran,
      teks: m.teks,
    }));

    setPesan((prev) => [...prev, pesanBaru]);
    setInput("");
    setGalat(null);
    setMemuat(true);
    setMenunggu(true);

    try {
      const res = await fetch("/api/chatbot", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          pesan: bersih,
          halaman: pathname,
          riwayat: riwayatUntukApi,
        }),
      });
      // Error sebelum jawaban dimulai datang sebagai JSON; jawaban datang sebagai teks yang mengalir.
      if (!res.ok || !res.body || !(res.headers.get("content-type") ?? "").startsWith("text/plain")) {
        const data = (await res.json().catch(() => null)) as { error?: string } | null;
        setGalat(data?.error || `Gagal mendapatkan jawaban dari Asisten AI (HTTP ${res.status}).`);
        return;
      }

      idUrutanRef.current += 1;
      const idBalasan = `a-${idUrutanRef.current}`;
      const reader = res.body.getReader();
      const dekoder = new TextDecoder();
      let adaTeks = false;
      try {
        for (;;) {
          const { done, value } = await reader.read();
          if (done) break;
          const potong = dekoder.decode(value, { stream: true });
          if (!potong) continue;
          if (!adaTeks) {
            adaTeks = true;
            setMenunggu(false);
            setPesan((prev) => [...prev, { id: idBalasan, peran: "asisten", teks: potong }]);
          } else {
            setPesan((prev) => prev.map((m) => (m.id === idBalasan ? { ...m, teks: m.teks + potong } : m)));
          }
        }
        if (!adaTeks) setGalat("AI tidak mengembalikan jawaban. Coba lagi.");
      } catch {
        setGalat("Jawaban terputus. Kirim ulang pertanyaanmu.");
      }
    } catch {
      setGalat("Tidak dapat terhubung ke server. Periksa koneksi internetmu.");
    } finally {
      setMemuat(false);
      setMenunggu(false);
    }
  }

  function resetChat() {
    if (memuat) return;
    setPesan([]);
    setGalat(null);
    setInput("");
    inputRef.current?.focus();
  }

  return (
    <>
      {!terbuka && (
        // HP: menempel di header, di kiri tombol akun, agar tidak menutupi isi halaman. Desktop: kanan bawah.
        <div data-kerangka className="pointer-events-none fixed inset-x-0 top-0 z-30 mx-auto flex max-w-md justify-end pt-3 pr-17 md:max-w-3xl lg:inset-x-auto lg:top-auto lg:right-6 lg:bottom-6 lg:p-0 print:hidden">
        <button
          type="button"
          onClick={() => setTerbuka(true)}
          aria-label="Buka Chatbot AI ServisMate"
          title="Tanya & Analisis AI ServisMate"
          className="pola-gelap pointer-events-auto relative flex h-11 w-11 cursor-pointer items-center justify-center rounded-full ring-2 ring-kuning transition hover:scale-105 active:scale-95 lg:h-14 lg:w-14 lg:rounded-2xl lg:shadow-[0_12px_28px_-6px_rgb(16_55_92/0.55)]"
        >
          <Ikon nama="chatbot" className="h-6 w-6 text-kuning" />
          <span className="absolute -top-1.5 -right-1.5 rounded-full bg-kuning px-1.5 py-0.5 font-display text-[10px] leading-none font-bold text-brand shadow-sm">
            AI
          </span>
        </button>
        </div>
      )}

      {terbuka && (
        <>
          <div
            aria-hidden
            onClick={() => setTerbuka(false)}
            className="fixed inset-0 z-40 bg-brand-dark/30 backdrop-blur-[1px] sm:hidden print:hidden"
          />

          <section
            role="dialog"
            aria-label="Chatbot Analisis AI ServisMate"
            className="fixed inset-x-3 bottom-20 z-50 flex h-[74dvh] max-h-[600px] flex-col overflow-hidden rounded-2xl bg-white shadow-[0_24px_48px_-12px_rgb(16_55_92/0.35)] ring-1 ring-brand/15 sm:inset-x-auto sm:right-6 sm:bottom-6 sm:h-[580px] sm:w-[410px] lg:w-[430px] print:hidden"
          >
            <header className="pola-gelap hiasan-sirkuit flex items-center justify-between gap-3 px-4 py-3.5">
              <div className="flex min-w-0 items-center gap-2.5">
                <span className="grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-kuning text-brand shadow-sm">
                  <Ikon nama="chatbot" className="h-5 w-5" />
                </span>
                <div className="min-w-0">
                  <h2 className="truncate font-display text-sm font-bold text-white">Asisten AI ServisMate</h2>
                  <p className="truncate text-[11px] text-white/75">
                    Analisis semua data · {labelHalaman(pathname)}
                  </p>
                </div>
              </div>

              <div className="flex shrink-0 items-center gap-1">
                {pesan.length > 0 && (
                  <button
                    type="button"
                    onClick={resetChat}
                    disabled={memuat}
                    title="Mulai obrolan baru"
                    aria-label="Mulai obrolan baru"
                    className="grid h-11 w-11 cursor-pointer place-items-center rounded-xl text-white/80 transition hover:bg-white/15 hover:text-white disabled:opacity-40"
                  >
                    <Ikon nama="ulang" className="h-4 w-4" />
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => setTerbuka(false)}
                  aria-label="Tutup chatbot"
                  className="grid h-11 w-11 cursor-pointer place-items-center rounded-xl text-white/80 transition hover:bg-white/15 hover:text-white"
                >
                  <Ikon nama="tutup" className="h-5 w-5" />
                </button>
              </div>
            </header>

            <div ref={daftarRef} className="flex-1 space-y-3 overflow-y-auto bg-latar/70 p-4">
              {pesan.length === 0 ? (
                <div className="space-y-3">
                  <div className="rounded-2xl rounded-bl-sm bg-white p-3.5 text-sm leading-relaxed text-slate-700 ring-1 ring-brand/10">
                    <p className="font-semibold text-brand">Halo! Saya Asisten AI ServisMate.</p>
                    <p className="mt-1">
                      Saya bisa mengecek data usaha kamu secara rinci: daftar pelanggan (aktif, selesai, lunas, batal), tagihan yang belum dibayar, utang per toko, riwayat transaksi, stok spare part, hingga klaim garansi. Tanya apa saja atau pilih analisis cepat di bawah:
                    </p>
                  </div>

                  <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                    {PROMPT_CEPAT.map((item) => (
                      <button
                        key={item.label}
                        type="button"
                        disabled={memuat}
                        onClick={() => void kirimPesan(item.teks)}
                        className="flex min-h-11 cursor-pointer items-center justify-between gap-2 rounded-xl bg-white px-3 py-2.5 text-left text-xs font-semibold text-brand ring-1 ring-brand/15 transition hover:bg-brand-50 disabled:opacity-50"
                      >
                        <span>{item.label}</span>
                        <Ikon nama="kanan" className="h-3.5 w-3.5 shrink-0 text-brand/60" />
                      </button>
                    ))}
                  </div>
                </div>
              ) : (
                <>
                  {pesan.map((m) =>
                    m.peran === "pengguna" ? (
                      <div
                        key={m.id}
                        className="ml-auto max-w-[85%] rounded-2xl rounded-br-sm bg-brand px-3.5 py-2.5 text-sm leading-relaxed text-white shadow-sm"
                      >
                        {m.teks}
                      </div>
                    ) : (
                      <div
                        key={m.id}
                        className="mr-auto max-w-[92%] rounded-2xl rounded-bl-sm bg-white px-3.5 py-2.5 ring-1 ring-brand/10"
                      >
                        <IsiBalasan teks={m.teks} />
                      </div>
                    ),
                  )}
                </>
              )}

              {menunggu && (
                <div className="mr-auto inline-flex items-center gap-2 rounded-2xl rounded-bl-sm bg-white px-3.5 py-2.5 text-xs font-medium text-slate-600 ring-1 ring-brand/10">
                  <span
                    aria-hidden
                    className="h-3.5 w-3.5 animate-spin rounded-full border-2 border-brand/25 border-t-brand"
                  />
                  Menganalisis seluruh data usaha…
                </div>
              )}

              {galat && (
                <p
                  role="alert"
                  className="flex items-start gap-2 rounded-xl bg-red-50 p-3 text-xs text-red-800 ring-1 ring-red-200"
                >
                  <Ikon nama="peringatan" className="mt-0.5 h-4 w-4 shrink-0 text-red-700" />
                  <span>{galat}</span>
                </p>
              )}
            </div>

            {pesan.length > 0 && (
              <div className="flex gap-1.5 overflow-x-auto border-t border-brand/10 bg-white px-3 pt-2 [scrollbar-width:none]">
                {PROMPT_CEPAT.slice(0, 3).map((item) => (
                  <button
                    key={item.label}
                    type="button"
                    disabled={memuat}
                    onClick={() => void kirimPesan(item.teks)}
                    className="min-h-11 shrink-0 cursor-pointer rounded-full bg-brand-50 px-3 text-[11px] font-semibold text-brand transition hover:bg-brand-100 disabled:opacity-50"
                  >
                    {item.label}
                  </button>
                ))}
              </div>
            )}

            <form
              onSubmit={(e) => {
                e.preventDefault();
                void kirimPesan(input);
              }}
              className="flex items-end gap-2 border-t border-brand/10 bg-white p-3"
            >
              <label htmlFor="input-chatbot-ai" className="sr-only">
                Tanya Asisten AI ServisMate
              </label>
              <textarea
                ref={inputRef}
                id="input-chatbot-ai"
                rows={1}
                value={input}
                onChange={(e) => setInput(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter" && !e.shiftKey) {
                    e.preventDefault();
                    void kirimPesan(input);
                  }
                }}
                placeholder="Tanya tentang untung, tagihan, stok…"
                className="min-h-11 max-h-24 flex-1 resize-none rounded-xl border border-slate-300 bg-latar/40 px-3 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-brand focus:bg-white focus:ring-4 focus:ring-brand/10 focus:outline-none"
              />
              <button
                type="submit"
                disabled={memuat || !input.trim()}
                aria-label="Kirim pertanyaan ke AI"
                className="tombol-aksen h-11 w-11 shrink-0 px-0"
              >
                <Ikon nama="kirim" className="h-4 w-4" />
              </button>
            </form>
          </section>
        </>
      )}
    </>
  );
}

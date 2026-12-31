import "server-only";
import { ApiError, GoogleGenAI, type Content, type FunctionCall, type FunctionDeclaration, type GenerateContentParameters, type Part } from "@google/genai";
import type { Llm } from "./agen";
import { AgenError } from "./error";

const PROMPT_STRUK = `Baca struk belanja ini (toko sparepart elektronik, marketplace, nota tulisan tangan, atau struk thermal).
Ambil nama toko, tanggal (YYYY-MM-DD), setiap item (nama, qty, harga satuan, subtotal, kategori), dan total.
total_amount = jumlah yang harus dibayar (TOTAL / GRAND TOTAL / JUMLAH). Jangan memakai SUBTOTAL, TUNAI, BAYAR, atau KEMBALI sebagai total.
diskon = jumlah semua potongan (diskon, voucher), ditulis positif. biaya_lain = jumlah ongkir, pajak, dan biaya layanan. Keduanya bukan item.
Isi diskon atau biaya_lain hanya jika tertulis di struk dan belum termasuk di subtotal item. Keterangan seperti "Anda hemat", harga normal, atau pajak "sudah termasuk" hanya informasi, jangan dihitung. Jangan mengarangnya atau mengubah angka agar hitungan cocok.
Angka dalam rupiah bulat tanpa titik. Tandai is_uncertain=true untuk item yang angka atau namanya buram/ditebak.
confidence = keyakinanmu terhadap total (0–1). Jika gambar bukan struk atau total tidak terbaca, isi terbaca=false.`;

const BATAS_MS = 30_000; // satu panggilan Gemini agen; lebih lama dianggap sibuk agar UI tidak menggantung
export const SISA_MINIMUM_MS = 3_000;
export const PESAN_KUNCI_SALAH = "GEMINI_API_KEY tidak valid. Periksa kunci di .env.local.";

export function sibuk(e: unknown): boolean {
  if (e instanceof ApiError) return [404, 429, 500, 502, 503, 504].includes(e.status); // 404 = model dipensiunkan Google
  const pesan = e instanceof Error ? e.message : String(e);
  return /RESOURCE_EXHAUSTED|UNAVAILABLE|fetch failed|ETIMEDOUT|ECONNRESET|abort|timed? ?out/i.test(pesan);
}

/** Tolak bila janji tidak selesai dalam `ms`; timer selalu dibersihkan. Dipakai agar query lambat tidak memakan jatah AI. */
export async function denganBatasWaktu<T>(janji: Promise<T>, ms: number, label: string): Promise<T> {
  let timer: ReturnType<typeof setTimeout> | undefined;
  try {
    return await Promise.race([
      janji,
      new Promise<never>((_, tolak) => {
        timer = setTimeout(() => tolak(new Error(`${label} melewati ${ms} ms`)), ms);
      }),
    ]);
  } finally {
    clearTimeout(timer);
  }
}

const kunciSalah =(e: unknown) => e instanceof ApiError && (e.status === 400 || e.status === 403) && /API.?key/i.test(e.message);

export const daftarModel = () => [process.env.GEMINI_MODEL || "gemini-3.5-flash-lite", process.env.GEMINI_FALLBACK_MODEL || "gemini-3.5-flash"];

function klien() {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) throw new AgenError("AI_BELUM_AKTIF");
  return new GoogleGenAI({ apiKey });
}

/**
 * Coba model berurutan dalam satu batas waktu: sibuk/kuota/timeout → model berikutnya.
 * Sisa waktu < 3 detik → AI_LAMBAT; semua model sibuk → AI_SIBUK; kunci salah → berhenti.
 */
export async function cobaBerurutan<T>(
  models: string[],
  batasAkhir: number,
  coba: (model: string, sisaMs: number) => Promise<T>,
  sekarang: () => number = Date.now,
): Promise<T> {
  for (const model of models) {
    const sisa = batasAkhir - sekarang();
    if (sisa < SISA_MINIMUM_MS) throw new AgenError("AI_LAMBAT");
    try {
      return await coba(model, sisa);
    } catch (e) {
      if (kunciSalah(e)) throw new AgenError("AI_BELUM_AKTIF", PESAN_KUNCI_SALAH);
      if (e instanceof AgenError || !sibuk(e)) throw e;
      console.warn(`Gemini ${model} sibuk/kuota habis/lambat, mencoba model berikutnya.`, e instanceof Error ? e.message : e);
    }
  }
  throw new AgenError(batasAkhir - sekarang() < SISA_MINIMUM_MS ? "AI_LAMBAT" : "AI_SIBUK");
}

/** Gemini dengan model cadangan untuk agen pencatat (tanpa batas waktu bersama). */
export function buatGemini(): Llm {
  const ai = klien();
  const panggil = (req: Omit<GenerateContentParameters, "model">) =>
    cobaBerurutan(daftarModel(), Number.POSITIVE_INFINITY, (model) => ai.models.generateContent({ ...req, model }));

  return {
    async giliran(contents, tools, system) {
      const res = await panggil({ contents, config: { systemInstruction: system, tools: [{ functionDeclarations: tools }], temperature: 0.2, httpOptions: { timeout: BATAS_MS } } });
      const content = res.candidates?.[0]?.content ?? { role: "model", parts: [] };
      const calls = (res.functionCalls ?? []).map((c) => ({ name: c.name ?? "", args: c.args ?? {} }));
      return { content, calls };
    },
    async bacaStruk(foto, jsonSchema) {
      const res = await panggil({
        contents: [{ role: "user", parts: [{ inlineData: { mimeType: foto.mime, data: foto.base64 } }, { text: PROMPT_STRUK }] }],
        config: { responseMimeType: "application/json", responseJsonSchema: jsonSchema, temperature: 0, httpOptions: { timeout: BATAS_MS } },
      });
      try {
        return JSON.parse(res.text ?? "null");
      } catch {
        return null;
      }
    },
  };
}

type PermintaanTeks = { system?: string; contents: Content[]; batasAkhir: number };

/** Satu jawaban teks utuh, dipakai laporan. */
export async function teksGemini({ system, contents, batasAkhir }: PermintaanTeks): Promise<string> {
  const ai = klien();
  return cobaBerurutan(daftarModel(), batasAkhir, async (model, sisa) => {
    const res = await ai.models.generateContent({ model, contents, config: { systemInstruction: system, httpOptions: { timeout: sisa } } });
    const teks = res.text?.trim();
    if (!teks) throw new Error("UNAVAILABLE: jawaban kosong");
    return teks;
  });
}

/**
 * Jawaban mengalir, dipakai chatbot. Fallback antar model hanya sebelum potongan pertama;
 * setelah itu timer dilepas agar jawaban panjang tidak terpotong, dan error diteruskan ke pemanggil.
 */
export async function aliranGemini({ system, contents, batasAkhir }: PermintaanTeks): Promise<AsyncIterable<string>> {
  const ai = klien();
  return cobaBerurutan(daftarModel(), batasAkhir, async (model, sisa) => {
    const batal = new AbortController();
    const timer = setTimeout(() => batal.abort(new Error("timed out menunggu potongan pertama")), sisa);
    try {
      const stream = await ai.models.generateContentStream({ model, contents, config: { systemInstruction: system, abortSignal: batal.signal } });
      const it = stream[Symbol.asyncIterator]();
      let pertama = await it.next();
      while (!pertama.done && !pertama.value.text) pertama = await it.next();
      if (pertama.done) throw new Error("UNAVAILABLE: jawaban kosong");
      clearTimeout(timer);
      const awal = pertama.value.text ?? "";
      return (async function* () {
        yield awal;
        for (let r = await it.next(); !r.done; r = await it.next()) if (r.value.text) yield r.value.text;
      })();
    } finally {
      clearTimeout(timer);
    }
  });
}

type PermintaanTeksDenganTools = PermintaanTeks & {
  tools: FunctionDeclaration[];
  jalankanTool: (name: string, args: unknown) => Promise<Record<string, unknown>> | Record<string, unknown>;
  maksPutaran?: number;
};

/**
 * Jawaban mengalir dengan loop function calling baca-saja (dipakai chatbot).
 * Fallback antar model terjadi bila error/timeout muncul sebelum potongan teks pertama dikirim ke pengguna.
 */
export async function aliranGeminiDenganTools({
  system,
  contents,
  tools,
  jalankanTool,
  batasAkhir,
  maksPutaran = 4,
}: PermintaanTeksDenganTools): Promise<AsyncIterable<string>> {
  const ai = klien();
  return cobaBerurutan(daftarModel(), batasAkhir, async (model) => {
    const riwayat: Content[] = [...contents];
    for (let putaran = 0; putaran <= maksPutaran; putaran++) {
      const sisa = batasAkhir - Date.now();
      if (sisa < SISA_MINIMUM_MS) throw new AgenError("AI_LAMBAT");
      const batal = new AbortController();
      const timer = setTimeout(() => batal.abort(new Error("timed out menunggu jawaban model")), sisa);
      const pakaiTools = putaran < maksPutaran && tools.length > 0;
      try {
        const stream = await ai.models.generateContentStream({
          model,
          contents: riwayat,
          config: {
            systemInstruction: system,
            ...(pakaiTools ? { tools: [{ functionDeclarations: tools }] } : {}),
            abortSignal: batal.signal,
          },
        });
        const it = stream[Symbol.asyncIterator]();
        const modelParts: Part[] = [];
        const calls: FunctionCall[] = [];

        for (let step = await it.next(); !step.done; step = await it.next()) {
          const chunk = step.value;
          const parts = chunk.candidates?.[0]?.content?.parts;
          if (parts?.length) modelParts.push(...parts);
          if (chunk.functionCalls?.length) calls.push(...chunk.functionCalls);

          const teks = chunk.text;
          if (teks && calls.length === 0) {
            clearTimeout(timer);
            return (async function* () {
              yield teks;
              for (let r = await it.next(); !r.done; r = await it.next()) {
                if (r.value.text) yield r.value.text;
              }
            })();
          }
        }
        clearTimeout(timer);

        if (calls.length > 0 && pakaiTools) {
          riwayat.push({ role: "model", parts: modelParts });
          const responses = await Promise.all(
            calls.map(async (c) => ({
              functionResponse: {
                name: c.name ?? "",
                response: await jalankanTool(c.name ?? "", c.args ?? {}),
              },
            })),
          );
          riwayat.push({ role: "user", parts: responses });
          continue;
        }
        throw new Error("UNAVAILABLE: jawaban kosong");
      } finally {
        clearTimeout(timer);
      }
    }
    throw new Error("UNAVAILABLE: jawaban kosong");
  });
}

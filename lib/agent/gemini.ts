import "server-only";
import { ApiError, GoogleGenAI, type GenerateContentParameters } from "@google/genai";
import type { Llm } from "./agen";
import { AgenError } from "./error";

const PROMPT_STRUK = `Baca struk belanja ini (toko sparepart elektronik, marketplace, nota tulisan tangan, atau struk thermal).
Ambil nama toko, tanggal (YYYY-MM-DD), setiap item (nama, qty, harga satuan, subtotal, kategori), dan total.
Angka dalam rupiah bulat tanpa titik. Tandai is_uncertain=true untuk item yang angka atau namanya buram/ditebak.
confidence = keyakinanmu terhadap total (0–1). Jika gambar bukan struk atau total tidak terbaca, isi terbaca=false.`;

const BATAS_MS = 30_000; // satu panggilan Gemini; lebih lama dianggap sibuk agar UI tidak menggantung

function sibuk(e: unknown): boolean {
  if (e instanceof ApiError) return [404, 429, 500, 502, 503, 504].includes(e.status); // 404 = model dipensiunkan Google
  const pesan = e instanceof Error ? e.message : String(e);
  return /RESOURCE_EXHAUSTED|UNAVAILABLE|fetch failed|ETIMEDOUT|ECONNRESET|abort|timed? ?out/i.test(pesan);
}

/** Gemini dengan model cadangan: gagal karena kuota/sibuk → model berikutnya → AI_SIBUK. */
export function buatGemini(): Llm {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) throw new AgenError("AI_BELUM_AKTIF");
  const ai = new GoogleGenAI({ apiKey });
  const models = [process.env.GEMINI_MODEL || "gemini-3.5-flash-lite", process.env.GEMINI_FALLBACK_MODEL || "gemini-3.5-flash"];

  async function panggil(req: Omit<GenerateContentParameters, "model">) {
    for (const model of models) {
      try {
        return await ai.models.generateContent({ ...req, model });
      } catch (e) {
        if (e instanceof ApiError && (e.status === 400 || e.status === 403) && /API.?key/i.test(e.message)) {
          throw new AgenError("AI_BELUM_AKTIF", "GEMINI_API_KEY tidak valid. Periksa kunci di .env.local.");
        }
        if (!sibuk(e)) throw e;
        console.warn(`Gemini ${model} sibuk/kuota habis, mencoba model berikutnya.`, e instanceof Error ? e.message : e);
      }
    }
    throw new AgenError("AI_SIBUK");
  }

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

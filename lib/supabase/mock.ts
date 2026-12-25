import { hariIni } from "../domain/uang";
import { BARIS_PER_HALAMAN } from "./semua-baris";

type Row = Record<string, unknown>;
type HasilQuery<T = unknown> = { data: T; error: { message: string; code?: string } | null; count?: number | null };

type TabelNama =
  | "jobs"
  | "receipts"
  | "transactions"
  | "transaction_items"
  | "category_rules"
  | "agent_questions"
  | "agent_steps"
  | "categories"
  | "stock_items"
  | "stock_usages"
  | "warranty_claims"
  | "weekly_summaries";

type StoreDb = Record<TabelNama, Row[]>;
type StoreStorage = Map<string, { bytes: Uint8Array; mime: string }>;

const g = globalThis as typeof globalThis & {
  __servismateMockDb?: StoreDb;
  __servismateMockStorage?: StoreStorage;
};

function ambilDb(): StoreDb {
  if (!g.__servismateMockDb) {
    g.__servismateMockDb = {
      jobs: [],
      receipts: [],
      transactions: [],
      transaction_items: [],
      category_rules: [],
      agent_questions: [],
      agent_steps: [],
      categories: [],
      stock_items: [],
      stock_usages: [],
      warranty_claims: [],
      weekly_summaries: [],
    };
  }
  return g.__servismateMockDb;
}

export function ambilStorageLokal(): StoreStorage {
  if (!g.__servismateMockStorage) {
    g.__servismateMockStorage = new Map();
  }
  return g.__servismateMockStorage;
}

function ilikeMatch(value: unknown, pattern: string): boolean {
  if (typeof value !== "string") return false;
  let regex = "^";
  for (let i = 0; i < pattern.length; i++) {
    const ch = pattern[i];
    if (ch === "\\" && i + 1 < pattern.length) {
      regex += escapeRegex(pattern[++i]);
    } else if (ch === "%") {
      regex += ".*";
    } else if (ch === "_") {
      regex += ".";
    } else {
      regex += escapeRegex(ch);
    }
  }
  regex += "$";
  return new RegExp(regex, "i").test(value);
}

function escapeRegex(s: string): string {
  return s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function denganDefault(tabel: TabelNama, baris: Row, userId: string): Row {
  const now = new Date().toISOString();
  const base: Row = {
    id: crypto.randomUUID(),
    user_id: userId,
    created_at: now,
    ...baris,
  };
  switch (tabel) {
    case "jobs":
      return {
        no_hp: null,
        kerusakan: null,
        status: "diterima",
        tarif_jasa: 0,
        harga_sparepart: 0,
        tanggal_masuk: hariIni(),
        tanggal_selesai: null,
        garansi_hingga: null,
        janji_selesai: null,
        merek_tipe: null,
        nomor_seri: null,
        kelengkapan: null,
        kondisi_awal: null,
        foto_perangkat: null,
        ...base,
      };
    case "receipts":
      return { hasil_ekstraksi: null, confidence: null, ...base };
    case "transactions":
      return {
        tanggal: hariIni(),
        toko: null,
        job_id: null,
        receipt_id: null,
        input_method: "manual",
        status: "ok",
        menunggu_konfirmasi: false,
        catatan: null,
        metode: "tunai",
        tempo: false,
        tempo_lunas: null,
        ...base,
      };
    case "transaction_items":
      return { qty: 1, harga: 0, subtotal: 0, is_uncertain: false, ...base };
    case "category_rules":
      return { sumber: "jawaban_pengguna", ...base };
    case "agent_questions":
      return { jenis: "pekerjaan", alasan: null, pilihan: [], jawaban: null, status: "menunggu", ...base };
    case "agent_steps":
      return { hasil: null, selesai: true, ...base };
    case "categories":
      return { tipe: "keluar", is_default: false, ...base };
    case "stock_items":
      return { qty_sisa: 1, harga_beli: 0, transaction_id: null, updated_at: now, ...base };
    case "stock_usages":
      return { stock_item_id: null, harga_beli: 0, ...base };
    case "warranty_claims":
      return { tanggal: hariIni(), biaya_tambahan: 0, transaction_id: null, ...base };
    case "weekly_summaries":
      return { pendapatan: 0, pengeluaran: 0, untung: 0, piutang: 0, isi: {}, ...base };
  }
}

function pecahKolom(selectStr: string): string[] {
  const hasil: string[] = [];
  let buf = "";
  let depth = 0;
  for (const ch of selectStr) {
    if (ch === "(") depth++;
    if (ch === ")") depth--;
    if (ch === "," && depth === 0) {
      if (buf.trim()) hasil.push(buf.trim());
      buf = "";
    } else {
      buf += ch;
    }
  }
  if (buf.trim()) hasil.push(buf.trim());
  return hasil;
}

function pilihKolom(
  tabel: TabelNama,
  baris: Row,
  selectStr: string,
  db: StoreDb,
  userId: string,
  urutanRelasi: Map<string, { col: string; asc: boolean }>,
): Row {
  const bagian = pecahKolom(selectStr);
  if (bagian.length === 1 && bagian[0] === "*") return { ...baris };

  const out: Row = {};
  for (const b of bagian) {
    if (b === "*") {
      Object.assign(out, baris);
      continue;
    }
    const m = /^([a-z_]+)\((.+)\)$/.exec(b);
    if (!m) {
      out[b] = baris[b] ?? null;
      continue;
    }
    const [, rel, subCols] = m;
    const relCols = pecahKolom(subCols);
    const pick = (r: Row) => {
      if (relCols.includes("*")) return { ...r };
      const obj: Row = {};
      for (const c of relCols) obj[c] = r[c] ?? null;
      return obj;
    };

    if (tabel === "transactions" && rel === "jobs") {
      const job = baris.job_id ? db.jobs.find((j) => j.id === baris.job_id && j.user_id === userId) : undefined;
      out.jobs = job ? pick(job) : null;
    } else if (tabel === "transactions" && rel === "transaction_items") {
      out.transaction_items = db.transaction_items
        .filter((it) => it.transaction_id === baris.id && it.user_id === userId)
        .map(pick);
    } else if (tabel === "transactions" && rel === "agent_steps") {
      const steps = db.agent_steps
        .filter((s) => s.transaction_id === baris.id && s.user_id === userId)
        .map((s) => ({ ...s }));
      const ord = urutanRelasi.get("agent_steps");
      if (ord) {
        steps.sort((a, b2) => compareVal(a[ord.col], b2[ord.col], ord.asc));
      }
      out.agent_steps = steps.map(pick);
    } else if (tabel === "agent_questions" && rel === "transactions") {
      const tx = baris.transaction_id
        ? db.transactions.find((t) => t.id === baris.transaction_id && t.user_id === userId)
        : undefined;
      out.transactions = tx ? pick(tx) : null;
    }
  }
  return out;
}

function compareVal(a: unknown, b: unknown, asc: boolean): number {
  const dir = asc ? 1 : -1;
  if (a === b) return 0;
  if (a == null) return 1;
  if (b == null) return -1;
  if (typeof a === "number" && typeof b === "number") return (a - b) * dir;
  return String(a).localeCompare(String(b)) * dir;
}

class MockQueryBuilder implements PromiseLike<HasilQuery> {
  private aksi: "select" | "insert" | "update" | "delete" | "upsert" = "select";
  private konflik: string[] = [];
  private selectCols = "*";
  private selectOpts?: { count?: string; head?: boolean };
  private payload: Row | Row[] | null = null;
  private mengembalikan = false;
  private filters: ((r: Row) => boolean)[] = [];
  private orders: { col: string; asc: boolean }[] = [];
  private urutanRelasi = new Map<string, { col: string; asc: boolean }>();
  private maxRows?: number;
  private mulai = 0;
  private mode: "many" | "single" | "maybeSingle" = "many";

  constructor(
    private readonly tabel: TabelNama,
    /** null = mode admin (service role): tanpa filter pemilik. */
    private readonly userId: string | null,
    private readonly hanyaBaca = false,
  ) {}

  private pemilik(r: Row): string {
    return this.userId ?? String(r.user_id);
  }

  select(columns = "*", options?: { count?: string; head?: boolean }) {
    if (this.aksi === "select") {
      this.selectCols = columns;
      this.selectOpts = options;
    } else {
      this.mengembalikan = true;
      this.selectCols = columns;
    }
    return this;
  }

  insert(values: Row | Row[]) {
    this.aksi = "insert";
    this.payload = values;
    return this;
  }

  upsert(values: Row | Row[], opts?: { onConflict?: string }) {
    this.aksi = "upsert";
    this.payload = values;
    this.konflik = (opts?.onConflict ?? "id").split(",").map((c) => c.trim());
    return this;
  }

  update(values: Row) {
    this.aksi = "update";
    this.payload = values;
    return this;
  }

  delete() {
    this.aksi = "delete";
    return this;
  }

  eq(col: string, val: unknown) {
    this.filters.push((r) => r[col] === val);
    return this;
  }

  neq(col: string, val: unknown) {
    this.filters.push((r) => r[col] !== val);
    return this;
  }

  is(col: string, val: null | boolean) {
    this.filters.push((r) => (r[col] ?? null) === val);
    return this;
  }

  gt(col: string, val: number) {
    this.filters.push((r) => Number(r[col] ?? 0) > val);
    return this;
  }

  in(col: string, vals: unknown[]) {
    this.filters.push((r) => vals.includes(r[col]));
    return this;
  }

  ilike(col: string, pattern: string) {
    this.filters.push((r) => ilikeMatch(r[col], pattern));
    return this;
  }

  order(col: string, opts?: { ascending?: boolean; referencedTable?: string }) {
    const asc = opts?.ascending ?? true;
    if (opts?.referencedTable) {
      this.urutanRelasi.set(opts.referencedTable, { col, asc });
    } else {
      this.orders.push({ col, asc });
    }
    return this;
  }

  limit(n: number) {
    this.maxRows = n;
    return this;
  }

  range(dari: number, sampai: number) {
    this.mulai = dari;
    this.maxRows = sampai - dari + 1;
    return this;
  }

  single() {
    this.mode = "single";
    return this;
  }

  maybeSingle() {
    this.mode = "maybeSingle";
    return this;
  }

  private jalankan(): HasilQuery {
    if (this.hanyaBaca && this.aksi !== "select") return { data: null, error: { message: "Layanan sedang gangguan" } };
    const db = ambilDb();
    const tabelData = db[this.tabel];
    const cocok = (r: Row) => (this.userId === null || r.user_id === this.userId) && this.filters.every((f) => f(r));

    if (this.aksi === "upsert") {
      const daftar = Array.isArray(this.payload) ? this.payload : [this.payload ?? {}];
      for (const d of daftar) {
        const baris = denganDefault(this.tabel, d, this.pemilik(d));
        const lama = tabelData.find((r) => this.konflik.every((c) => r[c] === baris[c]));
        if (lama) Object.assign(lama, d);
        else tabelData.push(baris);
      }
      return { data: null, error: null };
    }

    if (this.aksi === "insert") {
      const daftar = Array.isArray(this.payload) ? this.payload : [this.payload ?? {}];
      const baru = daftar.map((d) => denganDefault(this.tabel, d, this.pemilik(d)));
      if (baru.some((b) => tabelData.some((r) => r.id === b.id))) {
        return { data: null, error: { message: "duplicate key value violates unique constraint", code: "23505" } };
      }
      tabelData.push(...baru);
      if (!this.mengembalikan) return { data: null, error: null };
      const rows = baru.map((r) => pilihKolom(this.tabel, r, this.selectCols, db, this.pemilik(r), this.urutanRelasi));
      return this.formatHasil(rows);
    }

    if (this.aksi === "update") {
      const patch = (this.payload as Row) ?? {};
      const diubah: Row[] = [];
      for (const r of tabelData) {
        if (cocok(r)) {
          Object.assign(r, patch);
          diubah.push(r);
        }
      }
      if (!this.mengembalikan) return { data: null, error: null };
      const rows = diubah.map((r) => pilihKolom(this.tabel, r, this.selectCols, db, this.pemilik(r), this.urutanRelasi));
      return this.formatHasil(rows);
    }

    if (this.aksi === "delete") {
      const dihapusIds = new Set<unknown>();
      const dihapus: Row[] = [];
      db[this.tabel] = tabelData.filter((r) => {
        if (cocok(r)) {
          dihapusIds.add(r.id);
          dihapus.push(r);
          return false;
        }
        return true;
      });
      if (this.tabel === "transactions" && dihapusIds.size > 0) {
        db.transaction_items = db.transaction_items.filter((i) => !dihapusIds.has(i.transaction_id));
        db.agent_questions = db.agent_questions.filter((q) => !dihapusIds.has(q.transaction_id));
        db.agent_steps = db.agent_steps.filter((s) => !dihapusIds.has(s.transaction_id));
      }
      if (this.tabel === "jobs" && dihapusIds.size > 0) {
        db.warranty_claims = db.warranty_claims.filter((w) => !dihapusIds.has(w.job_id));
        for (const t of db.transactions) {
          if (dihapusIds.has(t.job_id)) t.job_id = null;
        }
        db.stock_usages = db.stock_usages.filter((u) => !dihapusIds.has(u.job_id));
      }
      // Meniru FK stock_usages.stock_item_id on delete set null.
      if (this.tabel === "stock_items" && dihapusIds.size > 0) {
        for (const u of db.stock_usages) {
          if (dihapusIds.has(u.stock_item_id)) u.stock_item_id = null;
        }
      }
      // PostgREST mengembalikan baris yang dihapus bila diminta lewat .select().
      return this.mengembalikan ? this.formatHasil(dihapus) : { data: null, error: null };
    }

    let rows = tabelData.filter(cocok);
    const totalCount = rows.length;
    if (this.orders.length > 0) {
      rows = [...rows].sort((a, b) => {
        for (const o of this.orders) {
          const cmp = compareVal(a[o.col], b[o.col], o.asc);
          if (cmp !== 0) return cmp;
        }
        return 0;
      });
    }
    // Meniru Supabase: paling banyak 1.000 baris per permintaan, tanpa error.
    rows = rows.slice(this.mulai, this.mulai + Math.min(this.maxRows ?? BARIS_PER_HALAMAN, BARIS_PER_HALAMAN));
    if (this.selectOpts?.head) {
      return { data: null, error: null, count: this.selectOpts.count ? totalCount : null };
    }
    const projected = rows.map((r) => pilihKolom(this.tabel, r, this.selectCols, db, this.pemilik(r), this.urutanRelasi));
    const res = this.formatHasil(projected);
    if (this.selectOpts?.count) res.count = totalCount;
    return res;
  }

  private formatHasil(rows: Row[]): HasilQuery {
    if (this.mode === "single") {
      if (rows.length !== 1) return { data: null, error: { message: "Data tidak ditemukan" } };
      return { data: rows[0], error: null };
    }
    if (this.mode === "maybeSingle") {
      return { data: rows[0] ?? null, error: null };
    }
    return { data: rows, error: null };
  }

  then<TResult1 = HasilQuery, TResult2 = never>(
    onfulfilled?: ((value: HasilQuery) => TResult1 | PromiseLike<TResult1>) | null,
    onrejected?: ((reason: unknown) => TResult2 | PromiseLike<TResult2>) | null,
  ): Promise<TResult1 | TResult2> {
    return Promise.resolve(this.jalankan()).then(onfulfilled, onrejected);
  }
}

/** Pengganti saat Supabase gangguan: kosong dan menolak semua penulisan, agar catatan tidak hilang diam-diam. */
export const klienGangguan = () => createMockSupabaseServer(crypto.randomUUID(), true);

export function createMockSupabaseServer(userId: string | null, hanyaBaca = false) {
  return {
    auth: {
      async getClaims() {
        return { data: { claims: { sub: userId } }, error: null };
      },
      async getUser() {
        return { data: { user: { id: userId } }, error: null };
      },
    },
    from(tabel: TabelNama) {
      return new MockQueryBuilder(tabel, userId, hanyaBaca);
    },
    storage: {
      from() {
        return {
          async download(path: string) {
            const entry = ambilStorageLokal().get(path);
            if (!entry) return { data: null, error: { message: "File tidak ditemukan" } };
            const buffer = entry.bytes.buffer.slice(
              entry.bytes.byteOffset,
              entry.bytes.byteOffset + entry.bytes.byteLength,
            ) as ArrayBuffer;
            return { data: new Blob([buffer], { type: entry.mime }), error: null };
          },
          async createSignedUrl(path: string) {
            if (!ambilStorageLokal().has(path)) return { data: null, error: { message: "File tidak ditemukan" } };
            return { data: { signedUrl: `/api/struk?path=${encodeURIComponent(path)}` }, error: null };
          },
        };
      },
    },
  };
}

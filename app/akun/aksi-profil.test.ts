import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));
vi.mock("next/cache", () => ({ revalidatePath: vi.fn() }));
vi.mock("next/headers", () => ({ headers: async () => new Headers({ origin: "https://servismate.vercel.app" }) }));
vi.mock("@/lib/supabase/konfig", () => ({ supabaseAktif: () => true }));

const ok = { data: {}, error: null };
const gagal = (code: string) => ({ data: {}, error: { code, message: code } });

const sesi = {
  getClaims: vi.fn(),
  updateUser: vi.fn(),
  signInWithPassword: vi.fn(),
  refreshSession: vi.fn(),
  ubahProfil: vi.fn(),
  unggah: vi.fn(),
  hapus: vi.fn(),
};
vi.mock("@/lib/supabase/server", () => ({
  supabaseServer: async () => ({
    auth: { getClaims: sesi.getClaims, updateUser: sesi.updateUser, signInWithPassword: sesi.signInWithPassword, refreshSession: sesi.refreshSession },
    from: () => ({ update: (isi: unknown) => ({ eq: (...a: unknown[]) => sesi.ubahProfil(isi, ...a) }) }),
    storage: { from: () => ({ upload: sesi.unggah, remove: sesi.hapus }) },
  }),
}));

const adm = { cari: vi.fn(), upsert: vi.fn(), ubah: vi.fn(), updateUserById: vi.fn() };
vi.mock("@/lib/supabase/admin", () => ({
  supabaseAdmin: () => ({
    from: () => ({
      select: () => ({ eq: () => ({ maybeSingle: adm.cari }) }),
      upsert: adm.upsert,
      update: (isi: unknown) => ({ eq: () => adm.ubah(isi) }),
    }),
    auth: { admin: { updateUserById: adm.updateUserById } },
  }),
}));

const { simpanProfil, ubahKeamanan } = await import("./aksi-profil");

const fd = (isi: Record<string, string | Blob>) => {
  const f = new FormData();
  for (const [k, v] of Object.entries(isi)) f.set(k, v);
  return f;
};
const kirim = (isi: Record<string, string | Blob> = {}) =>
  simpanProfil(null, fd({ nama_lengkap: "", nama_usaha: "", no_hp: "", alamat: "", email: "", ...isi }));
const aman = (isi: Record<string, string> = {}) =>
  ubahKeamanan(null, fd({ username: "andi_servis", password_baru: "", password_lama: "", password_konfirmasi: isi.password_baru ?? "", ...isi }));
const klaim = (email: string) => sesi.getClaims.mockResolvedValue({ data: { claims: { sub: "u1", email } } });
const TERSIMPAN = { pesan: "Profil tersimpan.", ok: true };
const AMAN = { pesan: "Username dan password tersimpan.", ok: true };

beforeEach(() => {
  for (const f of [...Object.values(sesi), ...Object.values(adm)]) f.mockReset().mockResolvedValue(ok);
  klaim("andi_servis@servismate.vercel.app");
  adm.cari.mockResolvedValue({ data: { username: "andi_servis" } });
});

describe("validasi sebelum menulis", () => {
  it("satu isian salah tidak menyimpan bagian mana pun", async () => {
    expect(await kirim({ nama_lengkap: "Andi", no_hp: "12ab" })).toEqual({ pesan: "No. HP harus 8–15 digit." });
    expect(await aman({ username: "a b" })).toMatchObject({ pesan: expect.stringContaining("Username 3–20") });
    expect(await kirim({ email: "bukan-email" })).toEqual({ pesan: "Email tidak valid." });
    expect(await aman({ password_baru: "pendek", password_lama: "x" })).toEqual({ pesan: "Password minimal 8 karakter." });
    expect(await aman({ password_baru: "rahasia456" })).toEqual({ pesan: "Password sekarang salah." });
    const TIDAK_SAMA = { pesan: "Konfirmasi password tidak sama dengan password baru." };
    expect(await aman({ password_baru: "rahasia456", password_lama: "x", password_konfirmasi: "rahasia457" })).toEqual(TIDAK_SAMA);
    expect(await aman({ password_konfirmasi: "rahasia456" })).toEqual(TIDAK_SAMA);
    expect(await kirim({ foto: new Blob(["x"], { type: "application/pdf" }) })).toEqual({ pesan: "Foto harus JPG, PNG, atau WebP dan maksimal 1 MB." });
    expect(sesi.ubahProfil).not.toHaveBeenCalled();
    expect(sesi.getClaims).not.toHaveBeenCalled();
  });

  it("password sekarang salah tidak mengubah username maupun password", async () => {
    sesi.signInWithPassword.mockResolvedValue(gagal("invalid_credentials"));
    expect(await aman({ username: "andi.servis", password_baru: "rahasia456", password_lama: "salah" })).toEqual({ pesan: "Password sekarang salah." });
    expect(adm.upsert).not.toHaveBeenCalled();
    expect(sesi.updateUser).not.toHaveBeenCalled();
  });
});

describe("simpan", () => {
  it("simpan profil tidak menyentuh username, password, email kosong, dan foto", async () => {
    expect(await kirim({ nama_lengkap: " Andi Saputra ", no_hp: "0812-3456-7890" })).toEqual(TERSIMPAN);
    expect(sesi.ubahProfil).toHaveBeenCalledWith(
      expect.objectContaining({ nama_lengkap: "Andi Saputra", nama_usaha: null, no_hp: "081234567890", alamat: null }),
      "user_id",
      "u1",
    );
    expect(adm.upsert).not.toHaveBeenCalled();
    expect(sesi.updateUser).not.toHaveBeenCalled();
    expect(sesi.unggah).not.toHaveBeenCalled();
    expect(sesi.hapus).not.toHaveBeenCalled();
  });

  it("profil sekaligus: biodata, foto, lalu email", async () => {
    sesi.updateUser.mockResolvedValue({ data: { user: { email: "andi_servis@servismate.vercel.app", new_email: "andi@gmail.com" } }, error: null });
    const hasil = await kirim({ nama_lengkap: "Andi", email: "Andi@Gmail.com", foto: new Blob(["x"], { type: "image/jpeg" }) });
    expect(hasil).toEqual({ pesan: "Profil tersimpan. Cek emailmu untuk konfirmasi.", ok: true });
    expect(sesi.unggah).toHaveBeenCalledWith("u1/avatar", expect.any(Blob), { upsert: true, contentType: "image/jpeg" });
    expect(sesi.ubahProfil).toHaveBeenCalledWith({ foto_path: "u1/avatar" }, "user_id", "u1");
    expect(sesi.updateUser).toHaveBeenCalledWith({ email: "andi@gmail.com" }, { emailRedirectTo: "https://servismate.vercel.app/auth/konfirmasi" });
    expect(adm.upsert).not.toHaveBeenCalled();
  });

  it("keamanan sekaligus: verifikasi, username, lalu password; biodata tidak disentuh", async () => {
    const hasil = await aman({ username: "Andi.Servis", password_baru: "rahasia456", password_lama: "rahasia123" });
    expect(hasil).toEqual(AMAN);
    expect(sesi.signInWithPassword).toHaveBeenCalledWith({ email: "andi_servis@servismate.vercel.app", password: "rahasia123" });
    expect(adm.upsert).toHaveBeenCalledWith({ user_id: "u1", username: "andi.servis" });
    expect(adm.updateUserById).toHaveBeenCalledWith("u1", { email: "andi.servis@servismate.vercel.app", email_confirm: true });
    expect(sesi.updateUser).toHaveBeenCalledWith({ password: "rahasia456" });
    expect(sesi.ubahProfil).not.toHaveBeenCalled();
    expect(JSON.stringify(hasil)).not.toContain("rahasia");
  });

  it("keamanan tanpa perubahan tidak menulis apa pun", async () => {
    expect(await aman()).toEqual(AMAN);
    expect(adm.upsert).not.toHaveBeenCalled();
    expect(sesi.updateUser).not.toHaveBeenCalled();
  });

  it("hapus foto mengosongkan path", async () => {
    expect(await kirim({ hapus_foto: "1" })).toEqual(TERSIMPAN);
    expect(sesi.hapus).toHaveBeenCalledWith(["u1/avatar"]);
    expect(sesi.ubahProfil).toHaveBeenCalledWith({ foto_path: null }, "user_id", "u1");
  });

  it("email asli: ganti username hanya mengubah profil, dan email yang sama tidak dikirim ulang", async () => {
    klaim("andi@gmail.com");
    expect(await aman({ username: "andi.servis" })).toEqual(AMAN);
    expect(await kirim({ email: "andi@gmail.com" })).toEqual(TERSIMPAN);
    expect(adm.updateUserById).not.toHaveBeenCalled();
    expect(sesi.updateUser).not.toHaveBeenCalled();
  });
});

describe("gagal di tengah", () => {
  it("username dipakai akun lain", async () => {
    adm.upsert.mockResolvedValue(gagal("23505"));
    expect(await aman({ username: "budi" })).toEqual({ pesan: "Username sudah dipakai." });
  });

  it("email login gagal diganti: username dikembalikan", async () => {
    adm.updateUserById.mockResolvedValue(gagal("unexpected_failure"));
    expect(await aman({ username: "andi.servis" })).toEqual({ pesan: "Gagal menyimpan. Coba lagi." });
    expect(adm.ubah).toHaveBeenCalledWith({ username: "andi_servis" });
  });

  it("email dipakai akun lain dan batas kirim email", async () => {
    sesi.updateUser.mockResolvedValue(gagal("email_exists"));
    expect(await kirim({ email: "andi@gmail.com" })).toEqual({ pesan: "Email sudah dipakai akun lain." });
    sesi.updateUser.mockResolvedValue(gagal("over_email_send_rate_limit"));
    expect(await kirim({ email: "andi@gmail.com" })).toEqual({ pesan: "Terlalu banyak permintaan email. Coba lagi nanti." });
  });

  it("email yang terpasang tanpa verifikasi dikembalikan", async () => {
    sesi.updateUser.mockResolvedValue({ data: { user: { email: "andi@gmail.com" } }, error: null });
    expect(await kirim({ email: "andi@gmail.com" })).toEqual({ pesan: "Verifikasi email belum aktif. Hubungi admin." });
    expect(adm.updateUserById).toHaveBeenCalledWith("u1", { email: "andi_servis@servismate.vercel.app", email_confirm: true });
  });

  it("pengguna anonim ditolak", async () => {
    sesi.getClaims.mockResolvedValue({ data: { claims: { sub: "u1" } } });
    expect(await kirim({ nama_lengkap: "Andi" })).toEqual({ pesan: "Gagal menyimpan. Coba lagi." });
  });
});

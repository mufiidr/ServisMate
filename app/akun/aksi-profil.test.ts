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

const { gantiPassword, gantiUsername, hapusFoto, kirimEmail, simpanBiodata, simpanFoto } = await import("./aksi-profil");

const fd = (isi: Record<string, string | Blob>) => {
  const f = new FormData();
  for (const [k, v] of Object.entries(isi)) f.set(k, v);
  return f;
};
const klaim = (email: string) => sesi.getClaims.mockResolvedValue({ data: { claims: { sub: "u1", email } } });

beforeEach(() => {
  for (const f of [...Object.values(sesi), ...Object.values(adm)]) f.mockReset().mockResolvedValue(ok);
  klaim("andi_servis@servismate.vercel.app");
  adm.cari.mockResolvedValue({ data: { username: "andi_servis" } });
});

describe("simpanBiodata", () => {
  const isi = { nama_lengkap: "Andi Saputra", nama_usaha: "", no_hp: "0812-3456-7890", alamat: "" };

  it("menyimpan biodata yang sudah dinormalkan", async () => {
    expect(await simpanBiodata(null, fd(isi))).toEqual({ pesan: "Biodata tersimpan.", ok: true });
    expect(sesi.ubahProfil).toHaveBeenCalledWith(
      expect.objectContaining({ nama_lengkap: "Andi Saputra", nama_usaha: null, no_hp: "081234567890", alamat: null }),
      "user_id",
      "u1",
    );
  });

  it("no. HP tidak valid tidak menyentuh database", async () => {
    expect(await simpanBiodata(null, fd({ ...isi, no_hp: "12ab" }))).toEqual({ pesan: "No. HP harus 8–15 digit." });
    expect(sesi.ubahProfil).not.toHaveBeenCalled();
  });

  it("pengguna anonim ditolak", async () => {
    sesi.getClaims.mockResolvedValue({ data: { claims: { sub: "u1" } } });
    expect(await simpanBiodata(null, fd(isi))).toEqual({ pesan: "Gagal menyimpan. Coba lagi." });
  });
});

describe("kirimEmail", () => {
  it("mengirim link konfirmasi ke /auth/konfirmasi", async () => {
    sesi.updateUser.mockResolvedValue({ data: { user: { email: "andi_servis@servismate.vercel.app", new_email: "andi@gmail.com" } }, error: null });
    expect(await kirimEmail(null, fd({ email: "Andi@Gmail.com" }))).toEqual({ pesan: "Cek email andi@gmail.com untuk konfirmasi.", ok: true });
    expect(sesi.updateUser).toHaveBeenCalledWith(
      { email: "andi@gmail.com" },
      { emailRedirectTo: "https://servismate.vercel.app/auth/konfirmasi" },
    );
  });

  it("email dipakai akun lain dan batas kirim email", async () => {
    sesi.updateUser.mockResolvedValue(gagal("email_exists"));
    expect(await kirimEmail(null, fd({ email: "andi@gmail.com" }))).toEqual({ pesan: "Email sudah dipakai akun lain." });
    sesi.updateUser.mockResolvedValue(gagal("over_email_send_rate_limit"));
    expect(await kirimEmail(null, fd({ email: "andi@gmail.com" }))).toEqual({ pesan: "Terlalu banyak permintaan email. Coba lagi nanti." });
  });

  it("email yang terpasang tanpa verifikasi dikembalikan", async () => {
    sesi.updateUser.mockResolvedValue({ data: { user: { email: "andi@gmail.com" } }, error: null });
    expect(await kirimEmail(null, fd({ email: "andi@gmail.com" }))).toEqual({ pesan: "Verifikasi email belum aktif. Hubungi admin." });
    expect(adm.updateUserById).toHaveBeenCalledWith("u1", { email: "andi_servis@servismate.vercel.app", email_confirm: true });
  });

  it("format salah dan domain internal ditolak tanpa memanggil Supabase", async () => {
    expect(await kirimEmail(null, fd({ email: "bukan-email" }))).toEqual({ pesan: "Email tidak valid." });
    expect(await kirimEmail(null, fd({ email: "x@servismate.vercel.app" }))).toEqual({ pesan: "Email tidak valid." });
    expect(sesi.updateUser).not.toHaveBeenCalled();
  });
});

describe("gantiUsername", () => {
  it("email internal: profil lalu email login ikut diganti", async () => {
    expect(await gantiUsername(null, fd({ username: "Andi.Servis" }))).toEqual({ pesan: "Username diganti.", ok: true });
    expect(adm.upsert).toHaveBeenCalledWith({ user_id: "u1", username: "andi.servis" });
    expect(adm.updateUserById).toHaveBeenCalledWith("u1", { email: "andi.servis@servismate.vercel.app", email_confirm: true });
    expect(sesi.refreshSession).toHaveBeenCalled();
  });

  it("email asli: hanya profil yang berubah", async () => {
    klaim("andi@gmail.com");
    expect(await gantiUsername(null, fd({ username: "andi.servis" }))).toMatchObject({ ok: true });
    expect(adm.updateUserById).not.toHaveBeenCalled();
  });

  it("username dipakai akun lain", async () => {
    adm.upsert.mockResolvedValue(gagal("23505"));
    expect(await gantiUsername(null, fd({ username: "budi" }))).toEqual({ pesan: "Username sudah dipakai." });
  });

  it("email login gagal diganti: username dikembalikan", async () => {
    adm.updateUserById.mockResolvedValue(gagal("unexpected_failure"));
    expect(await gantiUsername(null, fd({ username: "andi.servis" }))).toEqual({ pesan: "Gagal menyimpan. Coba lagi." });
    expect(adm.ubah).toHaveBeenCalledWith({ username: "andi_servis" });
  });
});

describe("gantiPassword", () => {
  it("password lama salah tidak mengubah apa pun", async () => {
    sesi.signInWithPassword.mockResolvedValue(gagal("invalid_credentials"));
    expect(await gantiPassword(null, fd({ password_lama: "salah", password_baru: "rahasia456" }))).toEqual({ pesan: "Password lama salah." });
    expect(sesi.updateUser).not.toHaveBeenCalled();
  });

  it("berhasil memakai email login dari sesi", async () => {
    const hasil = await gantiPassword(null, fd({ password_lama: "rahasia123", password_baru: "rahasia456" }));
    expect(hasil).toEqual({ pesan: "Password diganti.", ok: true });
    expect(sesi.signInWithPassword).toHaveBeenCalledWith({ email: "andi_servis@servismate.vercel.app", password: "rahasia123" });
    expect(sesi.updateUser).toHaveBeenCalledWith({ password: "rahasia456" });
    expect(JSON.stringify(hasil)).not.toContain("rahasia");
  });

  it("password baru terlalu pendek", async () => {
    expect(await gantiPassword(null, fd({ password_lama: "rahasia123", password_baru: "pendek" }))).toEqual({ pesan: "Password minimal 8 karakter." });
  });
});

describe("foto", () => {
  it("mengunggah ke folder milik pengguna lalu menyimpan path", async () => {
    const foto = new Blob(["x"], { type: "image/jpeg" });
    expect(await simpanFoto(fd({ foto }))).toEqual({ pesan: "Foto diganti.", ok: true });
    expect(sesi.unggah).toHaveBeenCalledWith("u1/avatar", expect.any(Blob), { upsert: true, contentType: "image/jpeg" });
    expect(sesi.ubahProfil).toHaveBeenCalledWith({ foto_path: "u1/avatar" }, "user_id", "u1");
  });

  it("menolak tipe selain gambar dan file di atas 1 MB", async () => {
    const pesan = { pesan: "Foto harus JPG, PNG, atau WebP dan maksimal 1 MB." };
    expect(await simpanFoto(fd({ foto: new Blob(["x"], { type: "application/pdf" }) }))).toEqual(pesan);
    expect(await simpanFoto(fd({ foto: new Blob([new Uint8Array(1024 * 1024 + 1)], { type: "image/jpeg" }) }))).toEqual(pesan);
    expect(sesi.unggah).not.toHaveBeenCalled();
  });

  it("hapus foto mengosongkan path", async () => {
    expect(await hapusFoto()).toEqual({ pesan: "Foto dihapus.", ok: true });
    expect(sesi.hapus).toHaveBeenCalledWith(["u1/avatar"]);
    expect(sesi.ubahProfil).toHaveBeenCalledWith({ foto_path: null }, "user_id", "u1");
  });
});

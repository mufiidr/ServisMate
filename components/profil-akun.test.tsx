import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import type { Profil } from "@/lib/data";

vi.mock("@/app/atur/aksi-akun", () => ({ daftarAkun: vi.fn(), masukAkun: vi.fn(), keluarAkun: vi.fn() }));
vi.mock("@/app/akun/aksi-profil", () => ({ simpanProfil: vi.fn(), ubahKeamanan: vi.fn() }));
const { ProfilAkun } = await import("./profil-akun");

const dasar: Profil = {
  username: "andi_servis", nama_lengkap: null, nama_usaha: null, no_hp: null, alamat: null,
  email: null, emailMenunggu: null, fotoUrl: null,
};
const html = (p: Partial<Profil>, pesan?: { pesan: string; ok?: boolean }) =>
  renderToStaticMarkup(<ProfilAkun profil={{ ...dasar, ...p }} pesan={pesan} />);

describe("ProfilAkun", () => {
  it("form profil (biodata + email) dengan satu tombol; Keamanan tertutup sampai dibuka; Keluar di luar form", () => {
    const h = html({});
    const forms = [...h.matchAll(/<form[^>]*>([\s\S]*?)<\/form>/g)].map((m) => m[1]);
    expect(forms).toHaveLength(1);
    expect(forms[0].match(/type="submit"/g)).toHaveLength(1);
    expect(forms[0]).toContain(">Simpan profil</button>");
    expect(forms[0]).toContain(`name="email"`);
    expect(h).toContain(">Ubah Username dan Password</button>");
    for (const n of ["username", "password_lama", "password_baru", "password_konfirmasi"]) expect(h).not.toContain(`name="${n}"`);
    expect(h.split("</form>").at(-1)).toContain(">Keluar</button>");
  });

  it("menampilkan @username, inisial, semua bagian dan isian", () => {
    const h = html({});
    expect(h).toContain("@andi_servis");
    expect(h).toContain(">AS</span>");
    for (const t of ["Biodata", "Email", "Keamanan", "Ganti foto"]) expect(h).toContain(t);
    for (const l of ["Nama lengkap", "Nama usaha/bengkel", "No. HP/WhatsApp", "Alamat usaha", "Email"]) {
      expect(h).toContain(`>${l}<input`);
    }
    expect(h).not.toContain("Hapus foto");
    expect(h).not.toContain("Buat akun");
  });

  it("status email: kosong, menunggu, dan terverifikasi", () => {
    expect(html({})).toContain("Belum ada email");
    const menunggu = html({ emailMenunggu: "andi@gmail.com" });
    expect(menunggu).toContain("Menunggu konfirmasi");
    expect(menunggu).not.toContain("andi@gmail.com");
    expect(menunggu).not.toContain("Belum ada email");
    const ganti = html({ email: "lama@gmail.com", emailMenunggu: "baru@gmail.com" });
    expect(ganti).toContain("lama@gmail.com");
    expect(ganti).toContain("Email baru menunggu konfirmasi");
    expect(ganti).not.toContain("baru@gmail.com");
    const terverifikasi = html({ email: "andi@gmail.com" });
    expect(terverifikasi).toContain("Terverifikasi");
    expect(terverifikasi).toContain(">Email baru<input");
    expect(terverifikasi).not.toContain("Belum ada email");
  });

  it("nama lengkap, biodata tersimpan, dan foto tampil", () => {
    const h = html({ nama_lengkap: "Andi Saputra", no_hp: "081234567890", fotoUrl: "https://x/foto" });
    expect(h).toContain("Andi Saputra");
    expect(h).toContain('value="081234567890"');
    expect(h).toContain('src="https://x/foto"');
    expect(h).toContain("Hapus foto");
  });

  it("pesan hasil konfirmasi email", () => {
    expect(html({}, { pesan: "Email terverifikasi.", ok: true })).toContain('role="status"');
    expect(html({}, { pesan: "Link konfirmasi tidak valid atau sudah kedaluwarsa." })).toContain('role="alert"');
  });
});

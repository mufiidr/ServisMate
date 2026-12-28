"use client";

import { useRouter } from "next/navigation";
import { useCallback, useRef, useState, type FormEvent } from "react";
import { adaHalamanOffline, catatAwal } from "@/components/halaman-offline";
import { akunTerakhir, antrekan, kirimCatatan, type CatatanBaru } from "@/lib/antrean";
import { periksaForm, type IsiForm, type JenisForm } from "@/lib/domain/form-tambah";
import { hariIni } from "@/lib/domain/uang";
import { kompresGambar } from "@/lib/foto";

/** `diHp`: belum sampai ke server, masih menunggu di HP. `berfoto`: pengguna memilih foto barang. */
export type HasilKirim = { ok: boolean; pesan: string; id: string; diHp?: boolean; berfoto?: boolean } | null;

/**
 * Mengirim form yang menambah data; bila internet putus, isiannya masuk antrean HP (spec catat-offline).
 * Pakai: `const [hasil, proses, form] = useTambah("stok")` lalu `<form {...form}>`. Isiannya dikosongkan setelah tersimpan.
 */
export function useTambah(jenis: JenisForm) {
  const router = useRouter();
  const [hasil, setHasil] = useState<HasilKirim>(null);
  const [proses, setProses] = useState(false);
  const sibuk = useRef(false);
  const elemen = useRef<HTMLFormElement>(null);
  // Isian sama yang dikirim ulang setelah gagal memakai ID yang sama, supaya tidak tercatat dua kali.
  const terakhir = useRef({ kunci: "", id: "" });

  const ref = useCallback((f: HTMLFormElement | null) => {
    elemen.current = f;
    catatAwal(f);
  }, []);

  async function simpan(fd: FormData): Promise<NonNullable<HasilKirim>> {
    const berkas = fd.getAll("foto_file").find((f): f is File => f instanceof File && f.size > 0);
    fd.delete("foto_file");
    const isi = Object.fromEntries(fd) as IsiForm;
    const kunci = JSON.stringify([isi, berkas?.name, berkas?.size]);
    if (terakhir.current.kunci !== kunci) terakhir.current = { kunci, id: crypto.randomUUID() };
    const { id } = terakhir.current;
    const periksa = periksaForm(jenis, isi, hariIni());
    if ("pesan" in periksa) return { ok: false, pesan: periksa.pesan, id };

    // Foto yang tidak bisa dibuka tidak menahan datanya.
    const foto = berkas && (await kompresGambar(berkas).catch(() => undefined));
    const c: CatatanBaru = { id, jenis, isi, foto, dibuat: new Date().toISOString() };
    try {
      // Halaman offline bisa dimuat ulang kapan saja, jadi datanya selalu lewat antrean.
      if (adaHalamanOffline()) throw new TypeError("offline");
      const res = await kirimCatatan({ ...c, pemilik: akunTerakhir() });
      const { ok, pesan } = (await res.json()) as { ok: boolean; pesan: string };
      return { ok, pesan, id, berfoto: Boolean(berkas) };
    } catch (sebab) {
      let diHp = await antrekan(c, sebab);
      if (diHp.penuh) {
        diHp = await antrekan({ ...c, foto: undefined }, sebab);
        if (diHp.ok) diHp.pesan = "Catatan disimpan di HP ini tanpa foto, karena foto yang menunggu sudah penuh.";
      }
      else if (diHp.ok && berkas && !foto) diHp.pesan += " Fotonya tidak bisa dibuka, jadi tidak ikut disimpan.";
      return { ok: diHp.ok, pesan: diHp.pesan, id, diHp: true };
    }
  }

  async function kirim(fd: FormData) {
    if (sibuk.current) return;
    sibuk.current = true;
    setProses(true);
    const h = await simpan(fd);
    if (h.ok) {
      terakhir.current = { kunci: "", id: "" };
      elemen.current?.reset();
      if (!h.diHp) router.refresh();
    }
    setHasil(h);
    setProses(false);
    sibuk.current = false;
  }

  const onSubmit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    void kirim(new FormData(e.currentTarget));
  };
  // `action` hanya penjaga: tanpa itu, form yang dikirim sebelum halaman siap menaruh isiannya di URL.
  return [hasil, proses, { ref, action: kirim, onSubmit }] as const;
}

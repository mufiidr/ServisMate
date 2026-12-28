// :not() karena Next menyimpan halaman yang sudah ditinggalkan di DOM dengan style display:none.
const HALAMAN = '[data-halaman-offline]:not([style*="none"])';
export const adaHalamanOffline = () => Boolean(document.querySelector(HALAMAN));

// Tanggal diabaikan: bawaannya berganti sendiri lewat tengah malam.
const isiForm = (f: HTMLFormElement) => JSON.stringify([...new FormData(f)].filter(([k]) => k !== "tanggal").map(([k, v]) => [k, typeof v === "string" ? v : v.name]));

/** Dipasang sebagai ref form: mencatat isian awal supaya ketahuan bila pengguna sudah mengisinya. */
export function catatAwal(f: HTMLFormElement | null) {
  if (f) f.dataset.awal = isiForm(f);
}

/** True bila memuat ulang akan menghilangkan isian atau foto yang sedang diproses. */
export function halamanOfflineTerisi(): boolean {
  const halaman = document.querySelector(HALAMAN);
  if (!halaman) return false;
  return Boolean(halaman.querySelector('[aria-busy="true"]')) || [...halaman.querySelectorAll("form")].some((f) => f.dataset.awal !== isiForm(f));
}

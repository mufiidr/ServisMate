import { startTransition, type FormEvent } from "react";

/** Kirim form lewat onSubmit (bukan hanya action) supaya React tidak mengosongkan isian saat ada error. */
export function kirimForm(e: FormEvent<HTMLFormElement>, kirim: (fd: FormData) => void, isi?: (fd: FormData) => void) {
  e.preventDefault();
  const fd = new FormData(e.currentTarget);
  isi?.(fd);
  startTransition(() => kirim(fd));
}

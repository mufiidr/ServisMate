/** Kompres gambar di browser: sisi terpanjang ≤ maks px, JPEG kualitas 0.8 (spec: Unggah foto struk). */
export async function kompresGambar(sumber: Blob, maks = 1600): Promise<Blob> {
  const url = URL.createObjectURL(sumber);
  try {
    const img = new Image();
    img.src = url;
    await img.decode();
    const skala = Math.min(1, maks / Math.max(img.naturalWidth, img.naturalHeight));
    const canvas = document.createElement("canvas");
    canvas.width = Math.round(img.naturalWidth * skala);
    canvas.height = Math.round(img.naturalHeight * skala);
    const ctx = canvas.getContext("2d")!;
    ctx.fillStyle = "#fff"; // latar putih untuk PNG/SVG transparan
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
    const blob = await new Promise<Blob | null>((ok) => canvas.toBlob(ok, "image/jpeg", 0.8));
    if (!blob) throw new Error("Gagal mengompres gambar");
    return blob;
  } finally {
    URL.revokeObjectURL(url);
  }
}

/** Potong area foto (piksel asli) menjadi JPEG persegi `ukuran` px untuk foto profil (spec: Atur potongan foto). */
export async function potongGambar(
  src: string,
  area: { x: number; y: number; width: number; height: number },
  ukuran = 512,
): Promise<Blob> {
  const img = new Image();
  img.src = src;
  await img.decode();
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = ukuran;
  const ctx = canvas.getContext("2d")!;
  ctx.fillStyle = "#fff";
  ctx.fillRect(0, 0, ukuran, ukuran);
  ctx.drawImage(img, area.x, area.y, area.width, area.height, 0, 0, ukuran, ukuran);
  const blob = await new Promise<Blob | null>((ok) => canvas.toBlob(ok, "image/jpeg", 0.85));
  if (!blob) throw new Error("Gagal memotong gambar");
  return blob;
}

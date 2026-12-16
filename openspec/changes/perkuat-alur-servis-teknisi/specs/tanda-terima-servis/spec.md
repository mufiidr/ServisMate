# Spec Delta

## Purpose

Mencatat kondisi dan kelengkapan perangkat saat diterima teknisi, lalu memberi pelanggan tanda terima lewat WhatsApp agar tidak terjadi sengketa saat barang diambil.

## ADDED Requirements

### Requirement: Data penerimaan perangkat
Sistem SHALL memungkinkan pengguna mengisi data penerimaan saat membuat atau mengubah pekerjaan: merek/tipe, nomor seri/IMEI, kelengkapan, dan kondisi awal. Semua kolom opsional, berupa teks maksimal 200 karakter, dan ditampilkan di detail pekerjaan.

#### Scenario: Simpan data penerimaan
- **WHEN** pengguna membuat pekerjaan dengan merek/tipe "LG 32LM550", kelengkapan "Remote, kabel power", dan kondisi awal "Lecet di pojok kiri bawah"
- **THEN** detail pekerjaan menampilkan ketiga data tersebut di bagian "Tanda Terima"

#### Scenario: Tanpa data penerimaan
- **WHEN** pengguna membuat pekerjaan tanpa mengisi data penerimaan
- **THEN** pekerjaan tetap tersimpan dan bagian "Tanda Terima" menampilkan "Belum ada data penerimaan."

### Requirement: Foto perangkat saat diterima
Sistem SHALL memungkinkan pengguna melampirkan satu foto perangkat ke pekerjaan. Foto dikompres di browser, disimpan privat sehingga hanya pemilik akun yang bisa melihatnya, dan ditampilkan di bagian "Tanda Terima".

#### Scenario: Lampirkan foto perangkat
- **WHEN** pengguna memilih foto perangkat lalu menyimpan pekerjaan
- **THEN** detail pekerjaan menampilkan foto tersebut di bagian "Tanda Terima"

#### Scenario: Unggah foto gagal
- **WHEN** unggahan foto perangkat gagal karena koneksi terputus
- **THEN** sistem menampilkan "Foto perangkat gagal diunggah. Data pekerjaan tetap tersimpan, coba lampirkan lagi." dan data pekerjaan lainnya tetap tersimpan

#### Scenario: Foto milik pengguna lain
- **WHEN** pengguna lain mencoba membuka alamat foto perangkat milik teknisi
- **THEN** akses ditolak

### Requirement: Kirim tanda terima lewat WhatsApp
Sistem SHALL menyusun teks tanda terima berisi nama pelanggan, perangkat, kerusakan, data penerimaan yang terisi, dan tanggal masuk, lalu membuka WhatsApp ke nomor pelanggan dengan teks tersebut setelah pengguna menekan "Kirim Tanda Terima". Sistem MUST NOT mengirim pesan tanpa tindakan pengguna.

#### Scenario: Buka WhatsApp dengan tanda terima
- **WHEN** pekerjaan Bu Rina dengan no. HP "0812-3456-7890" dibuka dan pengguna menekan "Kirim Tanda Terima"
- **THEN** WhatsApp terbuka ke nomor 6281234567890 dengan teks yang memuat "Tanda Terima Servis", "Bu Rina", dan "TV LED 32 inci"

#### Scenario: Tanpa nomor HP
- **WHEN** pekerjaan tidak memiliki no. HP
- **THEN** tombol "Kirim Tanda Terima" tidak aktif dan sistem menampilkan "Isi no. HP pelanggan untuk mengirim tanda terima."

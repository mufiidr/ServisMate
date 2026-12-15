# Spec Delta

## ADDED Requirements

### Requirement: Janji selesai
Sistem SHALL memungkinkan pengguna mengisi tanggal "Janji selesai" (opsional) saat membuat atau mengubah pekerjaan. Bila terisi, detail dan daftar pekerjaan MUST menampilkan "Janji <tanggal>" untuk pekerjaan yang belum Siap Diambil, Lunas, atau Batal.

#### Scenario: Simpan janji selesai
- **WHEN** pengguna membuat pekerjaan dengan janji selesai 18 Des 2026
- **THEN** detail dan daftar pekerjaan menampilkan "Janji 18 Des 2026"

#### Scenario: Janji kosong
- **WHEN** pengguna membuat pekerjaan tanpa janji selesai
- **THEN** pekerjaan tersimpan dan tidak ada teks "Janji" yang ditampilkan

#### Scenario: Janji sebelum tanggal masuk
- **WHEN** pengguna mengisi janji selesai lebih awal dari tanggal masuk pekerjaan
- **THEN** sistem menolak dan menampilkan "Janji selesai tidak boleh sebelum tanggal masuk"

#### Scenario: Janji tidak tampil setelah siap diambil
- **WHEN** pekerjaan berjanji selesai 18 Des 2026 ditandai "Siap Diambil"
- **THEN** daftar pekerjaan tidak lagi menampilkan "Janji 18 Des 2026"

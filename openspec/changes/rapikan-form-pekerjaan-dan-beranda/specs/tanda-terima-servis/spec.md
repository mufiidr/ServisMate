# Spec Delta

## ADDED Requirements

### Requirement: Tata letak bagian tanda terima
Bagian tanda terima di form pekerjaan SHALL berjudul "Tanda Terima" tanpa tulisan "(opsional)", dengan label "Merek & Tipe", "Nomor Seri/IMEI", "Kelengkapan Unit", "Kondisi Fisik Awal", dan "Foto Kondisi Unit". Isian foto MUST menyediakan tombol "Ambil Foto" (kamera) dan "Dari Galeri", serta menampilkan pratinjau setelah foto dipilih. Bila keduanya dipakai, hanya foto terakhir yang tersimpan. Semua isian di bagian ini tetap boleh dikosongkan.

#### Scenario: Label tanda terima
- **WHEN** pengguna membuka halaman Pekerjaan Baru
- **THEN** bagian "Tanda Terima" tampil tanpa "(opsional)" dengan label "Merek & Tipe", "Nomor Seri/IMEI", "Kelengkapan Unit", "Kondisi Fisik Awal", dan "Foto Kondisi Unit"

#### Scenario: Pratinjau foto
- **WHEN** pengguna memilih foto di "Foto Kondisi Unit"
- **THEN** pratinjau foto tampil sebelum form disimpan

#### Scenario: Tanda terima kosong
- **WHEN** pengguna menyimpan pekerjaan tanpa mengisi bagian Tanda Terima
- **THEN** pekerjaan tetap tersimpan

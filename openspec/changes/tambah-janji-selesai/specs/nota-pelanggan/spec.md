# Spec Delta

## ADDED Requirements

### Requirement: Pesan pengingat pengambilan
Sistem SHALL menyusun pesan pengingat pengambilan berisi sapaan dengan nama pelanggan, perangkat, tanggal siap diambil, dan tagihan yang belum dibayar bila ada, lalu membukanya di WhatsApp ke no. HP pelanggan. Pesan MUST hanya terkirim bila teknisi menekan kirim di WhatsApp.

#### Scenario: Pengingat dengan tagihan
- **WHEN** pengguna menekan "Ingatkan via WA" untuk Kulkas Pak Budi yang siap diambil 15 Nov 2026 dengan tagihan belum dibayar Rp300.000 dan no. HP "0812-3456-7890"
- **THEN** WhatsApp terbuka ke wa.me/6281234567890 dengan pesan yang memuat "Pak Budi", "Kulkas", "sudah selesai sejak 15 Nov 2026", dan "Rp300.000"

#### Scenario: Pengingat tanpa tagihan
- **WHEN** pekerjaan yang diingatkan sudah tidak punya tagihan belum dibayar
- **THEN** pesan tidak memuat nominal rupiah

# Spec Delta

## ADDED Requirements

### Requirement: Perkiraan selesai di tanda terima
Bila janji selesai terisi, teks tanda terima servis SHALL memuat baris "Perkiraan selesai: <tanggal>". Bila kosong, baris itu tidak ditampilkan.

#### Scenario: Tanda terima dengan janji
- **WHEN** pengguna mengirim tanda terima untuk pekerjaan berjanji selesai 18 Des 2026
- **THEN** teks tanda terima memuat "Perkiraan selesai: 18 Des 2026"

#### Scenario: Tanda terima tanpa janji
- **WHEN** pengguna mengirim tanda terima untuk pekerjaan tanpa janji selesai
- **THEN** teks tanda terima tidak memuat "Perkiraan selesai"

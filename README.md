# Duitku

Aplikasi catatan keuangan pribadi berbasis Expo / React Native dengan penyimpanan lokal SQLite.

[![Download APK](https://img.shields.io/badge/Download-APK%2020%20MB-1C1815?style=for-the-badge&logo=android&logoColor=EAE4D7)](https://github.com/Note315/duitku/raw/master/builds/duitku-1.0.0-preview-arm64.apk)

**Link langsung:** https://github.com/Note315/duitku/raw/master/builds/duitku-1.0.0-preview-arm64.apk

## Fitur

- Catat pemasukan & pengeluaran dengan kategori, catatan, dan tanggal
- Dashboard saldo, pemasukan, pengeluaran, dan net cash flow bulanan
- Riwayat transaksi dengan pencarian & filter tipe/kategori
- Laporan bulanan: breakdown pengeluaran, tren 6 bulan, ringkasan kategori
- Export CSV dan hapus semua data
- Data tersimpan lokal di perangkat (SQLite)

## Info APK

| Item | Nilai |
|------|-------|
| Versi | 1.0.0 (versionCode 1) |
| Package | `com.duitku.app` |
| Arsitektur | `arm64-v8a` (Android 64-bit) |
| Ukuran | ±20 MB |
| Build | https://expo.dev/accounts/note315/projects/duitku/builds/3d71ebf6-ab4c-4158-8efc-5bc4686f5781 |

> APK hanya untuk perangkat Android 64-bit (hampir semua HP modern). Tidak untuk emulator x86_64 atau HP 32-bit lama.

## Development

```bash
npm install
npx expo start        # Expo Go / Android / web
```

Lint & typecheck:

```bash
npx @expo/agent-cli typecheck
npx @expo/agent-cli lint
```

Struktur utama: route di `src/app/` (Expo Router), fitur di `src/features/`, database SQLite di `src/core/database/`.

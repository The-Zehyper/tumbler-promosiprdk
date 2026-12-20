# FORM / 01 — Tumbler 3D Landing Page

Website statis siap deploy ke Vercel. Tidak membutuhkan build step.

## Menjalankan lokal
Jalankan server statis dari folder proyek (jangan membuka `index.html` langsung karena browser memblokir module/GLB pada skema `file://`):

```bash
npx serve .
```

Lalu buka alamat lokal yang ditampilkan.

## Deploy ke Vercel
1. Upload folder proyek ini ke repository GitHub, atau import ZIP/folder melalui Vercel.
2. Framework Preset: **Other**.
3. Build Command: kosongkan.
4. Output Directory: `.` (root).
5. Deploy.

## Aset yang disertakan
- `public/assets/tumbler_orange.glb`, `tumbler_blue.glb`, `tumbler_white.glb`: model GLB dari ZIP `tumbler_3d_models.zip` yang diberikan pengguna.
- `public/assets/1010827513-1.png`, `images (15).png`, `images (16).png`: foto referensi dari ZIP `BotolMinum.zip` yang diberikan pengguna. Foto dipertahankan di bundle sebagai aset referensi; tampilan produk utama memakai GLB.

Model GLB dimuat dengan Three.js GLTFLoader, dinormalisasi ukurannya dan diberi material roughness minimum untuk tampilan studio. Tidak ada model eksternal pihak ketiga yang digunakan.

## Interaksi
- Drag pada botol: OrbitControls dengan damping.
- Scroll: botol 3D bergerak mengitari area halaman dengan parallax dan perubahan orientasi.
- Tap/klik canvas atau pilih swatch: suara pop yang disintesis via Web Audio API.
- Drag: lapisan suara whoosh menyesuaikan kecepatan gesture.
- Tombol SOUND: mengaktifkan/nonaktifkan audio. Audio default OFF sampai interaksi user.
- Ambient: ring dan bead 3D bergerak pelan di belakang konten.

## Catatan
Three.js dan Google Fonts diambil dari CDN, sehingga koneksi internet diperlukan saat runtime. Browser modern dengan WebGL2 disarankan. Gerakan mengikuti `prefers-reduced-motion` untuk aksesibilitas animasi DOM.

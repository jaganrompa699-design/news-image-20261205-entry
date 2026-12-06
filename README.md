[![make.fun · news-image-20261205](https://make.fun/badge/news-image-20261205.svg)](https://make.fun/bounty/news-image-20261205?utm_source=github&utm_medium=readme&utm_campaign=news-image-20261205)
[![rank](https://make.fun/badge/news-image-20261205/jaganrompa699-design/news-image-20261205-entry/rank.svg)](https://make.fun/bounty/news-image-20261205/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=news-image-20261205)
[![reward](https://make.fun/badge/news-image-20261205/jaganrompa699-design/news-image-20261205-entry/reward.svg)](https://make.fun/bounty/news-image-20261205?utm_source=github&utm_medium=readme&utm_campaign=news-image-20261205)

# 5 Desember 2026 — Satu Gambar untuk Berita Dunia

Entry make.fun **news-image-20261205**: merangkum berita dunia hari Sabtu,
5 Desember 2026, dalam satu gambar 1024×1024.

Hero: eksekusi penembak Fort Hood, Nidal Hasan, oleh regu tembak — eksekusi
militer AS pertama dalam 65 tahun. Delapan kartu berita + ticker: kebakaran
terowongan Fujian (26 tewas), 30 sandera di tambang Reko Diq, F-16 jatuh di
Selat Hormuz, eskalasi Saudi vs Houthi, pemilu Gambia, Tianwen-2 mengambil
sampel asteroid Kamo'oalewa, Nvidia menunda 10-Q, dan rudal Rusia mengenai
mal di Kyiv. Daftar lengkap + sumber ada di `NEWS.md`.

## Menjalankan

```sh
node main.ts   # menulis /output/entry.png (atau $MAKEFUN_OUTPUT_DIR/entry.png)
```

`main.ts` (Node 22, stdlib saja, deterministik) me-render gambarnya sendiri:
canvas raster + encoder PNG + font bitmap 5×7 tulisan tangan, tanpa clock,
random, atau network. `poster.html` adalah versi HTML dari layout yang sama.

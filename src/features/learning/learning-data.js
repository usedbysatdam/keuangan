export const LEARNING_STORAGE_KEY = "educrazy.learning.v1";

export const WEEKLY_TARGET_OPTIONS = [3, 4, 5];

export const REVIEW_INTERVALS = [1, 3, 7, 14, 30];

export const LEARNING_XP = {
  session: 20,
  quizCorrect: 5,
  reviewCorrect: 5,
  weeklyBonus: 30,
};

export const CURRICULUM = [
  {
    id: "fondasi",
    label: "Fondasi",
    description: "Kenali arus uang pribadi dan susun anggaran yang masuk akal.",
    sessions: [
      {
        id: "arus-uang",
        title: "Memahami arus uang pribadi",
        summary:
          "Lihat ke mana uangmu pergi sebelum memutuskan harus menghemat berapa.",
        level: "Dasar",
        duration: "10 menit",
        material: [
          "Literasi keuangan dimulai dari catatan, bukan dari rasa bersalah. Selama sebulan, catat semua uang masuk dan keluar—sekecil apa pun. Tujuannya bukan menghakimi pengeluaran, melainkan melihat pola nyata.",
          "Pisahkan pengeluaran menjadi tiga kelompok: kebutuhan pokok, gaya hidup, dan kewajiban. Kebutuhan pokok mencakup kos, makan, transportasi, dan pulsa. Gaya hidup mencakup hiburan, jajan, dan langganan. Kewajiban mencakup cicilan serta tagihan rutin.",
          "Setelah polanya terlihat, cari satu kebocoran terbesar yang paling mudah dikurangi. Perubahan kecil yang konsisten lebih tahan lama daripada penghematan ekstrem yang membuatmu kelelahan.",
        ],
        takeaways: [
          "Catat arus uang minimal satu bulan penuh.",
          "Kelompokkan pengeluaran: pokok, gaya hidup, kewajiban.",
          "Mulai dari satu kebocoran yang paling mudah diperbaiki.",
        ],
        quiz: [
          {
            question: "Apa tujuan utama mencatat arus uang pribadi?",
            options: [
              "Menghukum diri karena boros",
              "Melihat pola nyata sebelum mengambil keputusan",
              "Menambah jumlah langganan",
              "Membandingkan pengeluaran dengan teman",
            ],
            answer: 1,
            explanation:
              "Catatan memberi data nyata. Keputusan anggaran jadi lebih masuk akal.",
          },
          {
            question: "Kelompok mana yang paling tepat untuk cicilan dan tagihan rutin?",
            options: ["Gaya hidup", "Kebutuhan pokok", "Kewajiban", "Tabungan darurat"],
            answer: 2,
            explanation:
              "Cicilan dan tagihan rutin adalah kewajiban yang harus dipenuhi lebih dulu.",
          },
          {
            question: "Strategi perbaikan keuangan yang paling tahan lama adalah...",
            options: [
              "Berhenti melakukan semua hal menyenangkan sekaligus",
              "Mengurangi satu kebocoran kecil secara konsisten",
              "Meminjam uang untuk menutup pengeluaran",
              "Menunda pencatatan sampai akhir semester",
            ],
            answer: 1,
            explanation:
              "Perubahan kecil yang konsisten lebih mudah dijalani dan tidak cepat putus.",
          },
        ],
      },
      {
        id: "anggaran-rasional",
        title: "Anggaran yang bisa dijalani",
        summary:
          "Gunakan kerangka 50/30/20 sebagai titik awal, lalu sesuaikan dengan kondisi nyata.",
        level: "Dasar",
        duration: "12 menit",
        material: [
          "Kerangka 50/30/20 membagi pemasukan menjadi 50% kebutuhan, 30% keinginan, dan 20% tabungan atau pelunasan utang. Angka ini panduan awal, bukan aturan kaku.",
          "Untuk mahasiswa tanpa pemasukan tetap, tentukan dulu berapa uang yang benar-benar tersedia per bulan—dari kiriman orang tua, beasiswa, atau kerja sampingan. Bagi ke dalam amplop bulanan atau sub-rekening agar batasnya jelas.",
          "Beri ruang untuk pengeluaran fleksibel. Anggaran yang terlalu ketat sering gagal di minggu kedua. Lebih baik sisakan dana hiburan kecil yang direncanakan daripada mengambil uang kebutuhan pokok.",
        ],
        takeaways: [
          "50/30/20 adalah titik awal, bukan aturan mutlak.",
          "Tentukan batas bulanan dari uang yang benar-benar tersedia.",
          "Sisakan ruang fleksibel agar anggaran tidak mudah jebol.",
        ],
        quiz: [
          {
            question:
              "Pemasukan bulanan Rp2.000.000. Menurut kerangka 50/30/20, berapa alokasi awal untuk kebutuhan?",
            options: ["Rp400.000", "Rp600.000", "Rp1.000.000", "Rp1.600.000"],
            answer: 2,
            explanation: "50% dari Rp2.000.000 adalah Rp1.000.000.",
          },
          {
            question: "Mengapa anggaran yang terlalu ketat sering gagal?",
            options: [
              "Karena tidak punya ruang fleksibel untuk kebutuhan wajar",
              "Karena tabungan selalu merugikan",
              "Karena semua tagihan harus dihapus",
              "Karena pengeluaran tidak perlu dicatat",
            ],
            answer: 0,
            explanation:
              "Tanpa ruang fleksibel, anggaran mudah jebol dan memicu rasa gagal.",
          },
          {
            question: "Langkah pertama menyusun anggaran mahasiswa adalah...",
            options: [
              "Memilih investasi berisiko tinggi",
              "Menentukan uang yang benar-benar tersedia bulan ini",
              "Membeli barang yang sedang diskon",
              "Menghapus semua dana hiburan",
            ],
            answer: 1,
            explanation:
              "Anggaran harus dimulai dari angka pemasukan nyata, bukan perkiraan kosong.",
          },
        ],
      },
    ],
  },
  {
    id: "kebiasaan",
    label: "Kebiasaan",
    description: "Bangun bantalan darurat dan kelola tagihan tanpa panik.",
    sessions: [
      {
        id: "dana-darurat",
        title: "Dana darurat & urutan prioritas",
        summary:
          "Tentukan tujuan tabungan mana yang didahulukan saat uang masih terbatas.",
        level: "Menengah",
        duration: "12 menit",
        material: [
          "Dana darurat melindungi rencanamu dari kejadian tak terduga: sakit, laptop rusak, atau kiriman terlambat. Untuk mahasiswa, target awal bisa setara satu bulan pengeluaran pokok, lalu ditingkatkan bertahap.",
          "Letakkan dana darurat di tempat yang mudah dicairkan dan terpisah dari rekening harian. Tujuannya agar uang itu tidak ikut terpakai untuk jajan atau diskon mendadak.",
          "Urutan prioritas umum: penuhi kebutuhan pokok, bayar kewajiban jatuh tempo, bangun dana darurat kecil, baru tambah investasi atau tujuan lain. Utang berbunga tinggi seperti kartu kredit atau pinjaman online perlu ditangani lebih dulu.",
        ],
        takeaways: [
          "Target awal dana darurat: satu bulan pengeluaran pokok.",
          "Simpan di tempat terpisah dan mudah dicairkan.",
          "Utang berbunga tinggi diprioritaskan sebelum investasi.",
        ],
        quiz: [
          {
            question: "Fungsi utama dana darurat adalah...",
            options: [
              "Membeli barang diskon saat promo",
              "Melindungi keuangan dari kejadian tak terduga",
              "Menggantikan semua investasi jangka panjang",
              "Membayar gaya hidup di akhir pekan",
            ],
            answer: 1,
            explanation:
              "Dana darurat menjadi bantalan ketika pengeluaran mendadak datang.",
          },
          {
            question: "Di mana sebaiknya dana darurat disimpan?",
            options: [
              "Rekening harian yang sering dipakai jajan",
              "Tempat mudah dicairkan dan terpisah dari rekening harian",
              "Aset yang baru bisa dijual dalam lima tahun",
              "Dompet tunai tanpa catatan",
            ],
            answer: 1,
            explanation:
              "Terpisah agar tidak terpakai, tetap mudah dicairkan saat darurat.",
          },
          {
            question: "Jika punya utang kartu kredit berbunga tinggi dan ingin investasi, prioritasnya...",
            options: [
              "Investasi dulu, utang nanti",
              "Lunasi utang berbunga tinggi lebih dulu",
              "Abaikan keduanya",
              "Tambah utang untuk investasi",
            ],
            answer: 1,
            explanation:
              "Bunga utang tinggi biasanya mengalahkan imbal hasil investasi aman.",
          },
        ],
      },
      {
        id: "tagihan-utang",
        title: "Mengelola tagihan & utang",
        summary:
          "Buat jadwal jatuh tempo yang terlihat dan hindari jebakan utang konsumtif.",
        level: "Menengah",
        duration: "11 menit",
        material: [
          "Catat semua tagihan dengan tanggal jatuh tempo dan jumlahnya di satu tempat. Kelompokkan berdasarkan tanggal agar kamu tahu kapan uang harus sudah tersedia.",
          "Bedakan utang produktif dan konsumtif. Utang produktif membantu menghasilkan nilai, misalnya modal usaha kecil. Utang konsumtif membiayai gaya hidup, seperti cicilan ponsel terbaru atau liburan tanpa rencana.",
          "Jika beberapa tagihan jatuh tempo bersamaan, atur ulang jadwal atau negosiasi lebih awal. Menghubungi penyedia layanan sebelum terlambat biasanya lebih murah daripada membiarkan denda menumpuk.",
        ],
        takeaways: [
          "Satukan daftar tagihan dan tanggal jatuh temponya.",
          "Bedakan utang produktif dan konsumtif.",
          "Hubungi kreditur lebih awal jika jadwal bentrok.",
        ],
        quiz: [
          {
            question: "Tujuan mencatat tanggal jatuh tempo tagihan adalah...",
            options: [
              "Agar denda bertambah",
              "Tahu kapan uang harus sudah tersedia",
              "Menghindari membayar tagihan",
              "Membuat cicilan baru",
            ],
            answer: 1,
            explanation:
              "Daftar jatuh tempo membantumu menyiapkan uang sebelum batas waktu.",
          },
          {
            question: "Contoh utang konsumtif adalah...",
            options: [
              "Modal membeli alat usaha kecil",
              "Cicilan ponsel baru untuk gaya hidup",
              "Pinjaman untuk perbaikan atap bocor",
              "Biaya kursus yang menambah keterampilan",
            ],
            answer: 1,
            explanation:
              "Utang konsumtif dipakai untuk gaya hidup dan tidak menghasilkan nilai.",
          },
          {
            question: "Jika tagihan berpotensi terlambat, langkah terbaik adalah...",
            options: [
              "Diam sampai ditagih",
              "Menghubungi penyedia layanan lebih awal",
              "Meminjam lagi tanpa rencana",
              "Menghapus catatan tagihan",
            ],
            answer: 1,
            explanation:
              "Komunikasi lebih awal membuka opsi penjadwalan dan menghindari denda.",
          },
        ],
      },
    ],
  },
  {
    id: "praktik",
    label: "Praktik & studi kasus",
    description: "Uji konsep pada situasi nyata dan mulai membangun kebiasaan menabung.",
    sessions: [
      {
        id: "bunga-majemuk",
        title: "Bunga majemuk & menabung",
        summary:
          "Pahami mengapa waktu dan konsistensi lebih penting daripada jumlah besar sekali.",
        level: "Praktik",
        duration: "12 menit",
        material: [
          "Bunga majemuk berarti imbal hasil ikut menghasilkan imbal hasil. Waktu menjadi faktor terbesar: menabung Rp100.000 setiap bulan selama bertahun-tahun bisa tumbuh jauh lebih besar daripada menabung sekali dalam jumlah besar di akhir.",
          "Sebelum memilih instrumen, pahami risiko dan likuiditasnya. Tabungan bank atau reksa dana pasar uang cocok untuk tujuan jangka pendek. Saham atau reksa dana saham untuk tujuan jangka panjang, dengan fluktuasi yang wajar.",
          "Hindari utang untuk berinvestasi. Gunakan uang dingin, yaitu dana yang tidak kamu butuhkan dalam waktu dekat, dan mulai dengan porsi kecil agar bisa bertahan saat pasar turun.",
        ],
        takeaways: [
          "Waktu dan konsistensi adalah inti bunga majemuk.",
          "Cocokkan instrumen dengan horizon dan toleransi risiko.",
          "Jangan memakai utang atau dana darurat untuk investasi.",
        ],
        quiz: [
          {
            question: "Kunci utama bunga majemuk adalah...",
            options: ["Waktu dan konsistensi", "Membeli saat ramai", "Meminjam untuk investasi", "Menyimpan uang di dompet"],
            answer: 0,
            explanation:
              "Semakin lama dana dibiarkan berkembang, semakin besar efek majemuknya.",
          },
          {
            question: "Instrumen yang lebih cocok untuk tujuan jangka pendek adalah...",
            options: [
              "Saham tunggal berisiko tinggi",
              "Reksa dana pasar uang",
              "Aset yang sulit dijual",
              "Utang konsumtif",
            ],
            answer: 1,
            explanation:
              "Pasar uang lebih stabil untuk kebutuhan yang dekat waktunya.",
          },
          {
            question: "Uang dingin untuk investasi berarti...",
            options: [
              "Uang yang dipakai untuk kebutuhan bulan ini",
              "Uang yang tidak dibutuhkan dalam waktu dekat",
              "Uang pinjaman berbunga rendah",
              "Uang dana darurat",
            ],
            answer: 1,
            explanation:
              "Investasi memakai dana yang tidak mengganggu kebutuhan dan dana darurat.",
          },
        ],
      },
      {
        id: "studi-kasus",
        title: "Studi kasus: merapikan uang Rp1,5 juta",
        summary:
          "Terapkan konsep pada kasus mahasiswa dengan pemasukan terbatas.",
        level: "Studi kasus",
        duration: "15 menit",
        material: [
          "Rani mahasiswa semester empat menerima Rp1,5 juta per bulan. Pengeluarannya: kos Rp600.000, makan Rp450.000, transportasi Rp150.000, langganan hiburan Rp120.000, dan jajan Rp180.000. Setiap bulan ia selalu habis dan kadang meminjam.",
          "Langkah pertama: catat semua pengeluaran. Totalnya Rp1.500.000. Kebutuhan pokoknya Rp1.200.000. Ia memangkas satu langganan yang jarang dipakai (Rp60.000) dan jajan menjadi Rp100.000. Sisa Rp140.000 langsung dipindahkan ke dana darurat di awal bulan.",
          "Setelah dana darurat terkumpul, Rani bisa menambah alokasi tabungan tujuan. Kuncinya adalah memindahkan uang di awal, bukan menunggu sisa. Target mingguan yang realistis—misalnya tiga sesi belajar—juga membantunya menjaga ritme tanpa mengorbankan hari istirahat.",
        ],
        takeaways: [
          "Catat dulu, baru potong pengeluaran yang paling mudah.",
          "Pindahkan tabungan di awal bulan, bukan dari sisa.",
          "Target mingguan realistis menjaga ritme dan tetap beri ruang istirahat.",
        ],
        quiz: [
          {
            question: "Dalam kasus Rani, berapa total pengeluaran bulanannya?",
            options: ["Rp1.200.000", "Rp1.350.000", "Rp1.500.000", "Rp1.620.000"],
            answer: 2,
            explanation:
              "600.000 + 450.000 + 150.000 + 120.000 + 180.000 = Rp1.500.000.",
          },
          {
            question: "Langkah pemangkasan pertama yang paling masuk akal untuk Rani adalah...",
            options: [
              "Berhenti makan sama sekali",
              "Memangkas langganan yang jarang dipakai",
              "Mengambil pinjaman baru",
              "Menghapus kos",
            ],
            answer: 1,
            explanation:
              "Memangkas langganan jarang pakai tidak mengganggu kebutuhan pokok.",
          },
          {
            question: "Agar tabungan tidak habis untuk jajan, Rani sebaiknya...",
            options: [
              "Menabung dari sisa akhir bulan",
              "Memindahkan tabungan di awal bulan",
              "Menyimpan uang di dompet",
              "Menunda dana darurat",
            ],
            answer: 1,
            explanation:
              "Memindahkan uang di awal mencegahnya terpakai untuk pengeluaran konsumtif.",
          },
        ],
      },
    ],
  },
];

export const ALL_SESSIONS = CURRICULUM.flatMap((stage) =>
  stage.sessions.map((session) => ({
    ...session,
    stageId: stage.id,
    stageLabel: stage.label,
  }))
);

export const SESSION_MAP = Object.fromEntries(
  ALL_SESSIONS.map((session) => [session.id, session])
);

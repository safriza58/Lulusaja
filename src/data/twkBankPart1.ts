import type { Question } from '../types.ts';
import { buildMcqQuestion, type McqSeed } from './bankBuilderHelper.ts';

const SEEDS: McqSeed[] = [
  // ================= NASIONALISME (28 Soal: twk5-001 .. twk5-028) =================
  {
    id: 'twk5-001',
    category: 'TWK',
    subcategory: 'Nasionalisme',
    difficulty: 'Lanjutan',
    prompt:
      'Dalam pengadaan barang melalui e-Katalog instansi daerah tahun anggaran 2026, tersedia produk impor yang sedikit lebih murah namun memiliki komponen serupa dengan hasil karya UMKM lokal bersertifikat TKDN tinggi. Sikap yang paling mencerminkan nasionalisme ekonomi ASN adalah...',
    correct: {
      text: 'Memprioritaskan produk UMKM dalam negeri ber-TKDN sesuai regulasi demi menggerakkan ekonomi nasional.',
      explanation: 'Tepat. Mendukung produk lokal bersertifikat Tingkat Komponen Dalam Negeri (TKDN) memperkuat kemandirian industri dan tenaga kerja bangsa.',
    },
    distractors: [
      { text: 'Selalu memilih harga termurah tanpa memperhatikan asal produksi barang.', explanation: 'Mengabaikan kebijakan afirmasi produksi dalam negeri serta keberlanjutan pelaku usaha nasional.' },
      { text: 'Membagi pengadaan separuh untuk produk luar negeri demi menjaga hubungan dagang.', explanation: 'Kebijakan PBJ pemerintah menegaskan preferensi produk lokal ketika spesifikasi memenuhi.' },
      { text: 'Menunda proses pengadaan hingga vendor luar negeri menurunkan harga lebih jauh.', explanation: 'Menghambat penyerapan anggaran dan tidak berpihak pada penguatan ekonomi nasional.' },
      { text: 'Membeli produk bermerek asing agar citra kantor tampak lebih modern.', explanation: 'Mentalitas mengagungkan merek luar melemahkan kebanggaan atas karya anak bangsa.' },
    ],
    detailedExplanation:
      'Nasionalisme kontemporer di lingkungan birokrasi diwujudkan melalui keberpihakan nyata pada produk dalam negeri (P3DN) dan pemberdayaan UMKM sepanjang memenuhi standar mutu dan aturan pengadaan.',
    underlyingConcept: 'Nasionalisme ekonomi dan Program Peningkatan Penggunaan Produk Dalam Negeri (P3DN).',
    quickTip: 'Pilih tindakan nyata ASN yang memperkuat kemandirian bangsa tanpa melanggar aturan.',
  },
  {
    id: 'twk5-002',
    category: 'TWK',
    subcategory: 'Nasionalisme',
    difficulty: 'Menengah',
    prompt:
      'Seorang analis muda di instansi pusat menyusun draf naskah dinas dengan mencampuradukkan istilah asing secara berlebihan padahal padanan kata bahasa Indonesia sudah dibakukan KBBI. Pembenahan yang paling mencerminkan semangat Sumpah Pemuda adalah...',
    correct: {
      text: 'Mengutamakan kosakata bahasa Indonesia baku agar dokumen resmi mudah dipahami seluruh warga negara.',
      explanation: 'Tepat. Bahasa Indonesia merupakan bahasa persatuan dan bahasa negara yang wajib dijunjung tinggi dalam naskah kedinasan.',
    },
    distractors: [
      { text: 'Mempertahankan istilah asing agar naskah terlihat berstandar internasional.', explanation: 'Dokumen kenegaraan untuk publik Indonesia wajib mengutamakan bahasa negara terlebih dahulu.' },
      { text: 'Mengganti seluruh istilah teknis menjadi bahasa daerah masing-masing unit kerja.', explanation: 'Bahasa daerah dilestarikan pada ranah budaya, bukan menggantikan bahasa resmi administrasi nasional.' },
      { text: 'Membubuhkan tanda kutip pada semua kata asing tanpa mencari padanan resminya.', explanation: 'Langkah ini kurang serius menumbuhkan kebanggaan berbahasa Indonesia yang baik dan benar.' },
      { text: 'Menyerahkan perbaikan bahasa sepenuhnya kepada staf administrasi karena fokus analis hanya substansi.', explanation: 'Setiap ASN bertanggung jawab menjaga martabat bahasa Indonesia dalam produk kerjanya.' },
    ],
    detailedExplanation:
      'Butir ketiga Sumpah Pemuda dan UU No. 24 Tahun 2009 menegaskan penggunaan bahasa Indonesia pada dokumen resmi negara sebagai wujud nyata nasionalisme sipil.',
    underlyingConcept: 'Fungsi bahasa Indonesia sebagai pemersatu bangsa dalam administrasi pemerintahan.',
    quickTip: 'Utamakan bahasa Indonesia baku pada ranah resmi, pelihara bahasa daerah, kuasai bahasa asing secara proporsional.',
  },
  {
    id: 'twk5-003',
    category: 'TWK',
    subcategory: 'Nasionalisme',
    difficulty: 'Lanjutan',
    prompt:
      'Menjelang peringatan Hari Kemerdekaan di lingkungan kantor yang pegawainya berasal dari beragam daerah, sebagian karyawan ingin menyelenggarakan acara hanya menonjolkan tradisi mayoritas setempat. Agar nasionalisme tetap inklusif, langkah Anda sebagai panitia adalah...',
    correct: {
      text: 'Merancang panggung budaya nusantara yang memberi ruang setara bagi tradisi seluruh daerah.',
      explanation: 'Tepat. Nasionalisme Indonesia tumbuh di atas penghormatan keberagaman suku dan budaya dalam bingkai persatuan.',
    },
    distractors: [
      { text: 'Mengikuti keinginan mayoritas demi efisiensi persiapan dan keseragaman acara.', explanation: 'Efisiensi yang menyingkirkan kelompok minoritas berpotensi melemahkan rasa memiliki bersama.' },
      { text: 'Menghapus seluruh unsur kesenian tradisional dan menggantinya dengan lomba daring saja.', explanation: 'Menghindari ekspresi budaya justru menghilangkan kekayaan identitas bangsa.' },
      { text: 'Memisahkan acara perayaan berdasarkan ikatan paguyuban daerah asal pegawai.', explanation: 'Pemisahan kelompok berisiko mempertebal sekat primordial di lingkungan kerja.' },
      { text: 'Menetapkan budaya tertentu secara bergilir setiap lima tahun tanpa melibatkan pegawai baru.', explanation: 'Kolaborasi inklusif lebih cepat menumbuhkan kebersamaan di hari kemerdekaan.' },
    ],
    detailedExplanation:
      'Nasionalisme yang sehat bersifat sipil dan inklusif (civic nationalism), yakni merangkul keragaman kultural sebagai kekuatan persatuan nasional, bukan eksklusivitas kelompok mayoritas.',
    underlyingConcept: 'Nasionalisme inklusif dalam masyarakat majemuk.',
    quickTip: 'Bedakan patriotisme sehat dengan etnosentrisme/chauvinisme yang merasa kelompok sendiri paling unggul.',
  },
  {
    id: 'twk5-004',
    category: 'TWK',
    subcategory: 'Nasionalisme',
    difficulty: 'Mahir',
    prompt:
      'Fenomena disinformasi di media sosial sering mempertentangkan masyarakat wilayah timur dan barat terkait alokasi infrastruktur pembangunan. Peran strategis ASN dalam menjaga semangat nasionalisme di tengah isu tersebut adalah...',
    correct: {
      text: 'Menyajikan data capaian pembangunan lintas wilayah secara objektif dan mengajak dialog berbasis fakta.',
      explanation: 'Tepat. Transparansi berbasis data resmi meredam kecurigaan antardaerah dan memperkuat kepercayaan terhadap keutuhan NKRI.',
    },
    distractors: [
      { text: 'Menutup kolom komentar publik pada semua kanal resmi agar isu tidak meluas.', explanation: 'Menutup ruang klarifikasi justru memicu spekulasi liar di tengah masyarakat.' },
      { text: 'Membalas unggahan warga dengan nada membela wilayah asal pribadi.', explanation: 'Sikap defensif kedaerahan memperkeruh sentimen primordialisme.' },
      { text: 'Mengabaikan hoaks tersebut karena dianggap urusan kementerian komunikasi semata.', explanation: 'Menjaga persatuan bangsa adalah tanggung jawab moral setiap aparatur negara.' },
      { text: 'Membagikan ulang opini pengamat politik tanpa memverifikasi sumber datanya.', explanation: 'ASN wajib berpegang pada data valid dan menjaga netralitas informasi.' },
    ],
    detailedExplanation:
      'Di era digital, ancaman terhadap nasionalisme kerap berbentuk polarisasi regional. Komunikasi publik berbasis data objektif dan transparansi membantu menjaga solidaritas antarwilayah.',
    underlyingConcept: 'Ketahanan nasional informasi dan penguatan persatuan lintas wilayah.',
    quickTip: 'Jika kasus berlatar hoaks pemecah belah, solusi terbaik adalah klarifikasi objektif + edukasi faktual.',
  },
  {
    id: 'twk5-005',
    category: 'TWK',
    subcategory: 'Nasionalisme',
    difficulty: 'Pemula',
    prompt:
      'Pak Ranto adalah penyuluh pertanian yang rela menempuh jalur sungai berjam-jam demi membimbing petani di pulau terluar meningkatkan produksi pangan lokal tanpa pamrih jabatan. Sikap Pak Ranto paling tepat mencerminkan...',
    correct: {
      text: 'Rela berkorban dan pengabdian tulus bagi kemandirian pangan serta kesejahteraan bangsa.',
      explanation: 'Tepat. Pengabdian nyata di wilayah terpencil menunjukkan kesediaan mendahulukan kepentingan rakyat dan bangsa di atas kenyamanan pribadi.',
    },
    distractors: [
      { text: 'Keinginan menonjolkan diri agar segera dipromosikan ke jabatan struktural pusat.', explanation: 'Tidak ada indikasi motif ambisi pribadi dalam narasi soal.' },
      { text: 'Sikap pasrah terhadap keterbatasan infrastruktur desa tanpa inovasi kerja.', explanation: 'Ia tetap aktif membimbing petani meskipun medan sulit, bukan sekadar pasrah.' },
      { text: 'Kebanggaan berlebihan terhadap profesi sendiri dibandingkan profesi teknis lainnya.', explanation: 'Dedikasi tulus bukan merupakan kesombongan profesi.' },
      { text: 'Kepatuhan administratif semata karena takut sanksi pemotongan tunjangan kinerja.', explanation: 'Narasi menegaskan keikhlasan melampaui sekadar kewajiban formal.' },
    ],
    detailedExplanation:
      'Salah satu ciri utama nasionalisme dan patriotisme dalam pengabdian sipil adalah semangat rela berkorban tenaga, waktu, dan kenyamanan demi memajukan masyarakat di seluruh penjuru Tanah Air.',
    underlyingConcept: 'Karakter rela berkorban sebagai wujud nasionalisme ASN.',
    quickTip: 'Identifikasi kata kunci "tanpa pamrih / medan sulit / mengabdi di pelosok" sebagai indikator nilai pengorbanan.',
  },
  {
    id: 'twk5-006',
    category: 'TWK',
    subcategory: 'Nasionalisme',
    difficulty: 'Menengah',
    prompt:
      'Mengapa pergerakan nasional Indonesia sejak berdirinya Budi Utomo (1908) hingga Sumpah Pemuda (1928) dinilai menjadi titik balik lahirnya nasionalisme modern Indonesia?',
    correct: {
      text: 'Perjuangan beralih dari sifat kedaerahan dan fisik lokal menjadi terorganisasi lintas suku dengan cita-cita satu bangsa.',
      explanation: 'Tepat. Kesadaran kebangsaan modern menembus batas daerah menuju organisasi modern, pendidikan, dan identitas Indonesia bersama.',
    },
    distractors: [
      { text: 'Seluruh partai politik masa kolonial langsung bersatu membubarkan parlemen Belanda.', explanation: 'Organisasi pergerakan awal bergerak bertahap lewat pendidikan, pers, dan kesadaran politik.' },
      { text: 'Perjuangan bersenjata di seluruh kerajaan dihentikan total dan diganti diplomasi luar negeri.', explanation: 'Perubahan utama terletak pada organisasi modern dan persatuan lintas daerah.' },
      { text: 'Pemerintah kolonial memberikan otonomi penuh kepada kaum terpelajar bumiputera.', explanation: 'Kemerdekaan tetap diperjuangkan hingga Proklamasi 1945, bukan pemberian kolonial.' },
      { text: 'Seluruh organisasi pemuda melebur menjadi satu badan militer bersenjata pada 1908.', explanation: 'Budi Utomo berfokus pada pendidikan dan kebudayaan, bukan militer.' },
    ],
    detailedExplanation:
      'Sebelum 1908, perlawanan bersifat lokal dan bergantung pada tokoh kharismatik daerah. Pasca-1908 dan puncak Sumpah Pemuda 1928, muncul kesadaran kolektif satu tanah air, satu bangsa, dan satu bahasa.',
    underlyingConcept: 'Transformasi perlawanan kedaerahan menuju kesadaran nasionalisme modern.',
    quickTip: 'Kunci era kebangkitan nasional: terorganisasi modern + lintas daerah + dipelopori kaum terpelajar.',
  },
  {
    id: 'twk5-007',
    category: 'TWK',
    subcategory: 'Nasionalisme',
    difficulty: 'Lanjutan',
    prompt:
      'Dalam forum kolaborasi peneliti muda lintas kementerian, Dika enggan berbagi temuan metodologi riset daerah karena khawatir unit daerah asalnya tidak menjadi yang paling menonjol. Sikap Dika perlu diluruskan karena bertentangan dengan...',
    correct: {
      text: 'Prinsip persatuan dan kepentingan nasional yang melampaui ego sektoral maupun kedaerahan.',
      explanation: 'Tepat. Keberhasilan riset kebijakan publik bersifat kolektif demi kemajuan pelayanan seluruh rakyat Indonesia.',
    },
    distractors: [
      { text: 'Kebebasan individu untuk menahan hak cipta di dalam jam kerja dinas negara.', explanation: 'Hasil riset kedinasan diperuntukkan bagi kepentingan publik dan organisasi negara.' },
      { text: 'Kewajiban mempertahankan rahasia wilayah agar tidak ditiru provinsi lain.', explanation: 'Praktik baik pelayanan publik justru perlu direplikasi secara nasional.' },
      { text: 'Semangat persaingan bebas antardaerah tanpa perlu koordinasi pemerintah pusat.', explanation: 'Pemerintahan Indonesia berjalan dalam satu kesatuan NKRI, bukan kompetisi terpisah.' },
      { text: 'Aturan otonomi khusus yang melarang pertukaran data antarpemerintah daerah.', explanation: 'Otonomi daerah tetap mendorong sinergi dan pertukaran inovasi antarwilayah.' },
    ],
    detailedExplanation:
      'Ego sektoral dan kedaerahan menghambat diseminasi inovasi pemerintahan. Nasionalisme ASN menuntut kesediaan berbagi pengetahuan demi peningkatan mutu layanan publik secara merata.',
    underlyingConcept: 'Mengatasi ego sektoral demi persatuan dan kemajuan nasional.',
    quickTip: 'Tindakan menahan inovasi dinas karena gengsi daerah/unit bertentangan dengan nilai persatuan.',
  },
  {
    id: 'twk5-008',
    category: 'TWK',
    subcategory: 'Nasionalisme',
    difficulty: 'Menengah',
    prompt:
      'Di sebuah sekolah negeri perbatasan, siswa dari berbagai latar belakang etnis diajak membuat proyek sejarah bersama mengenai pahlawan daerah masing-masing yang berjuang melawan penjajahan. Tujuan penanaman nilai nasionalisme dari proyek ini adalah...',
    correct: {
      text: 'Menumbuhkan kesadaran bahwa kemerdekaan diraih lewat kontribusi kolektif seluruh wilayah Nusantara.',
      explanation: 'Tepat. Memahami peran berbagai daerah meniadakan klaim tunggal satu kelompok atas kemerdekaan Indonesia.',
    },
    distractors: [
      { text: 'Menentukan daerah mana yang paling besar jasanya dalam mempertahankan kemerdekaan.', explanation: 'Perjuangan kemerdekaan bukan untuk membandingkan siapa yang lebih berjasa.' },
      { text: 'Memisahkan kurikulum sejarah berdasarkan mayoritas penduduk setiap kabupaten.', explanation: 'Kurikulum nasional tetap menjaga keterpaduan sejarah bangsa Indonesia.' },
      { text: 'Mengganti buku sejarah nasional dengan cerita rakyat masing-masing desa.', explanation: 'Proyek ini melengkapi pemahaman sejarah nasional, bukan menggantikannya.' },
      { text: 'Mewajibkan siswa menghafal seluruh tanggal lahir tokoh dunia secara berurutan.', explanation: 'Fokus kegiatan ini adalah penghayatan kontribusi kolektif pahlawan bangsa.' },
    ],
    detailedExplanation:
      'Memahami perjuangan tokoh dari Aceh, Papua, Maluku, Jawa, Sulawesi, Kalimantan, hingga Nusa Tenggara menumbuhkan empati sejarah bahwa Indonesia dibangun oleh pengorbanan seluruh daerah.',
    underlyingConcept: 'Kesadaran sejarah kolektif sebagai fondasi nasionalisme.',
    quickTip: 'Hindari jawaban yang mengadu jasa antardaerah atau memisahkan sejarah nasional.',
  },
  {
    id: 'twk5-009',
    category: 'TWK',
    subcategory: 'Nasionalisme',
    difficulty: 'Lanjutan',
    prompt:
      'Sarekat Dagang Islam pada awalnya berdiri tahun 1911 dengan salah satu misi utama memperkuat solidaritas pedagang pribumi dalam menghadapi monopoli ekonomi masa kolonial. Pelajaran relevan nilai tersebut bagi pembangunan ekonomi nasional saat ini adalah...',
    correct: {
      text: 'Penguatan ekosistem kolaborasi pelaku usaha rakyat agar berdaya saing di pasar modern.',
      explanation: 'Tepat. Semangat kemandirian ekonomi rakyat relevan diteruskan lewat koperasi, kemitraan UMKM, dan ekosistem digital inklusif.',
    },
    distractors: [
      { text: 'Menutup seluruh akses investasi maupun perdagangan internasional ke Indonesia.', explanation: 'Kemandirian ekonomi bukan berarti mengisolasi diri dari kerja sama global yang adil.' },
      { text: 'Membatasi kegiatan niaga hanya untuk pedagang yang berdomisili di ibu kota negara.', explanation: 'Pembangunan ekonomi nasional justru menuntut pemerataan di seluruh daerah.' },
      { text: 'Mengganti seluruh instrumen perbankan modern dengan sistem barter tradisional.', explanation: 'Sistem keuangan modern diperlukan untuk mempercepat transaksi dan akses modal.' },
      { text: 'Memberikan izin usaha hanya bagi organisasi keagamaan tertentu saja.', explanation: 'Ekonomi Pancasila menjunjung persamaan peluang bagi seluruh warga negara.' },
    ],
    detailedExplanation:
      'Belajar dari sejarah SDI pimpinan H. Samanhudi (persis pola sejarah FR 2024), solidaritas pelaku usaha lokal melawan dominasi monopoli relevan diaktualisasikan melalui penguatan UMKM berdaya saing.',
    underlyingConcept: 'Kontekstualisasi sejarah pergerakan ekonomi nasional dalam pembangunan modern.',
    quickTip: 'Hubungkan peristiwa sejarah pergerakan dengan relevansi kemandirian dan solidaritas bangsa masa kini.',
  },
  {
    id: 'twk5-010',
    category: 'TWK',
    subcategory: 'Nasionalisme',
    difficulty: 'Menengah',
    prompt:
      'Saat bertugas di luar negeri sebagai perwakilan diplomatik, seorang pegawai negeri menemukan komunitas warga Indonesia berselisih pendapat akibat isu politik domestik hingga nyaris batal bekerja sama dalam promosi budaya. Tindakan yang tepat mencerminkan nasionalisme adalah...',
    correct: {
      text: 'Memfasilitasi rekonsiliasi dengan menekankan identitas bersama sebagai duta bangsa Indonesia.',
      explanation: 'Tepat. Perbedaan pilihan politik tidak boleh meruntuhkan kehormatan dan solidaritas kebangsaan di forum internasional.',
    },
    distractors: [
      { text: 'Mendukung kelompok yang memiliki kesamaan afiliasi politik dengan dirinya.', explanation: 'ASN dan perwakilan negara wajib netral dan merangkul seluruh warga negara.' },
      { text: 'Membatalkan acara promosi budaya secara sepihak agar tidak terjadi kericuhan.', explanation: 'Menyerah sebelum memfasilitasi dialog merugikan citra Indonesia di luar negeri.' },
      { text: 'Melarang seluruh WNI menghadiri kegiatan kecuali menandatangani surat kesepakatan politik.', explanation: 'Pembatasan bermotif politik bertentangan dengan hak warga negara.' },
      { text: 'Membiarkan konflik diselesaikan melalui media sosial warga setempat.', explanation: 'Konflik internal bangsa semestinya dimediasi secara bijak dan bermartabat.' },
    ],
    detailedExplanation:
      'Persatuan di atas perbedaan politik praktis merupakan inti nasionalisme Indonesia, terlebih ketika membawa nama baik negara di kancah internasional.',
    underlyingConcept: 'Persatuan bangsa melampaui perbedaan pilihan politik praktis.',
    quickTip: 'Kepentingan kolektif bangsa selalu berada di atas perbedaan faksi politik.',
  },
  {
    id: 'twk5-011',
    category: 'TWK',
    subcategory: 'Nasionalisme',
    difficulty: 'Lanjutan',
    prompt:
      'Pernyataan berikut yang menggambarkan bentuk nasionalisme sempit (chauvinisme) yang justru membahayakan harmoni kehidupan berbangsa adalah...',
    correct: {
      text: 'Menganggap budaya bangsa sendiri mutlak paling unggul sambil merendahkan martabat bangsa lain.',
      explanation: 'Tepat. Chauvinisme memicu sikap arogan, menutup diri dari kerja sama setara, dan bertentangan dengan nilai kemanusiaan Pancasila.',
    },
    distractors: [
      { text: 'Mempelajari inovasi teknologi negara maju untuk diterapkan bagi kemajuan industri dalam negeri.', explanation: 'Belajar secara terbuka untuk membangun bangsa adalah nasionalisme konstruktif.' },
      { text: 'Membeli hasil karya pengrajin daerah agar usaha kecil tetap bertahan.', explanation: 'Dukungan ekonomi lokal merupakan bentuk cinta tanah air yang sehat.' },
      { text: 'Menjaga kelestarian batik sebagai warisan budaya sekaligus menghormati seni negara sahabat.', explanation: 'Membanggakan warisan sendiri tanpa merendahkan pihak lain adalah sikap dewasa.' },
      { text: 'Mengikuti upacara kenegaraan dengan khidmat dan berkontribusi di lingkungan kerja.', explanation: 'Penghormatan simbol negara dan kinerja nyata adalah wujud patriotisme.' },
    ],
    detailedExplanation:
      'Bung Karno menegaskan "nasionalisme kita bukanlah chauvinisme". Nasionalisme Indonesia berakar pada kemanusiaan (internasionalisme) yang menghargai kesetaraan antarbangsa.',
    underlyingConcept: 'Perbedaan nasionalisme konstruktif dan chauvinisme.',
    quickTip: 'Cari kalimat yang mengandung sikap merendahkan pihak/bangsa lain atau merasa unggul secara buta.',
  },
  {
    id: 'twk5-012',
    category: 'TWK',
    subcategory: 'Nasionalisme',
    difficulty: 'Menengah',
    prompt:
      'Kepatuhan warga negara dan aparatur dalam membayar pajak penghasilan tepat waktu merupakan instrumen penting nasionalisme di era modern sebab...',
    correct: {
      text: 'Pajak menjadi tulang punggung pembiayaan layanan pendidikan, kesehatan, dan kemandirian pembangunan NKRI.',
      explanation: 'Tepat. Tanpa kontribusi pajak masyarakat, negara bergantung pada utang sehingga kemandirian fiskal melemah.',
    },
    distractors: [
      { text: 'Pajak hanya digunakan untuk membiayai gaji pegawai di ibu kota negara.', explanation: 'Dana APBN disalurkan ke seluruh daerah melalui Transfer ke Daerah dan belanja layanan publik.' },
      { text: 'Pembayaran pajak membebaskan warga dari seluruh kewajiban hukum lainnya.', explanation: 'Setiap warga tetap tunduk pada seluruh peraturan perundang-undangan.' },
      { text: 'Pajak dikumpulkan semata-mata agar mendapat penghargaan dari lembaga pemeringkat asing.', explanation: 'Tujuan utama perpajakan adalah membiayai penyelenggaraan negara dan kesejahteraan rakyat.' },
      { text: 'Kewajiban pajak bersifat sukarela bagi masyarakat berpenghasilan menengah.', explanation: 'Pajak merupakan kewajiban kenegaraan berdasarkan undang-undang (Pasal 23A UUD 1945).' },
    ],
    detailedExplanation:
      'Bentuk pengorbanan warga negara modern bagi kemandirian bangsa mencakup ketaatan membayar pajak secara jujur sesuai Pasal 23A UUD 1945 untuk membiayai pembangunan berkeadilan.',
    underlyingConcept: 'Kesadaran pajak sebagai wujud nasionalisme dan bela negara fiskal.',
    quickTip: 'Kaitkan pajak dengan kemandirian pembangunan dan pembiayaan layanan publik merata.',
  },
  {
    id: 'twk5-013',
    category: 'TWK',
    subcategory: 'Nasionalisme',
    difficulty: 'Lanjutan',
    prompt:
      'Pemerintah mendorong digitalisasi arsip sejarah perjuangan daerah ke portal nasional agar mudah diakses pelajar masa kini. Nilai kebangsaan yang paling kuat diperkuat melalui kebijakan ini adalah...',
    correct: {
      text: 'Pelestarian memori kolektif bangsa lintas generasi memanfaatkan kemajuan teknologi.',
      explanation: 'Tepat. Digitalisasi memperluas jangkauan edukasi sejarah agar generasi muda tidak tercerabut dari akar perjuangan bangsanya.',
    },
    distractors: [
      { text: 'Penghapusan fungsi museum fisik daerah karena dianggap tidak efisien lagi.', explanation: 'Arsip digital melengkapi, bukan menggantikan keberadaan situs sejarah fisik.' },
      { text: 'Komersialisasi dokumen rahasia negara untuk dijual kepada peneliti luar negeri.', explanation: 'Digitalisasi bertujuan bagi keterbukaan edukasi publik, bukan jual beli dokumen negara.' },
      { text: 'Pembatasan akses baca sejarah khusus mahasiswa jurusan ilmu politik saja.', explanation: 'Portal publik ditujukan bagi seluruh masyarakat tanpa pembatasan jurusan.' },
      { text: 'Penggantian seluruh buku cetak nasional dengan konten hiburan media sosial.', explanation: 'Literasi arsip tetap mengedepankan akurasi sumber historis.' },
    ],
    detailedExplanation:
      'Menghidupkan "Jas Merah" (jangan sekali-kali meninggalkan sejarah) pada era 2026–2027 membutuhkan adaptasi media digital agar generasi muda tetap memiliki rasa memiliki atas jati diri bangsa.',
    underlyingConcept: 'Transformasi digital untuk pelestarian identitas nasional.',
    quickTip: 'Cari manfaat edukatif dan pemerataan akses bagi generasi muda.',
  },
  {
    id: 'twk5-014',
    category: 'TWK',
    subcategory: 'Nasionalisme',
    difficulty: 'Pemula',
    prompt:
      'Makna filosofis pengibaran Bendera Merah Putih dan menyanyikan lagu Indonesia Raya pada apel pagi instansi pemerintahan setiap pekan adalah...',
    correct: {
      text: 'Meneguhkan kembali kesetiaan pada simbol pemersatu bangsa serta tanggung jawab melayani rakyat.',
      explanation: 'Tepat. Simbol negara mengingatkan seluruh aparatur bahwa mereka bekerja atas mandat rakyat dan negara kesatuan.',
    },
    distractors: [
      { text: 'Sekadar formalitas administratif untuk memeriksa kelengkapan seragam pegawai.', explanation: 'Upacara bukan sekadar pengecekan atribut fisik tanpa pemaknaan batin.' },
      { text: 'Mengisi waktu luang di awal minggu sebelum sistem komputer kantor dinyalakan.', explanation: 'Penghormatan simbol negara memiliki nilai ideologis dan etos pengabdian.' },
      { text: 'Menunjukkan kehebatan instansi tertentu di hadapan kantor tetangga.', explanation: 'Tujuannya membangun soliditas nasional, bukan pamer kelembagaan.' },
      { text: 'Menggantikan evaluasi kinerja bulanan setiap unit pelayanan publik.', explanation: 'Evaluasi kinerja tetap diukur lewat indikator objektif masing-masing unit.' },
    ],
    detailedExplanation:
      'Menurut UU No. 24 Tahun 2009, Bendera, Bahasa, Lambang Negara, dan Lagu Kebangsaan merupakan sarana pemersatu, identitas, dan wujud eksistensi bangsa.',
    underlyingConcept: 'Pemaknaan jati diri dan simbol negara RI.',
    quickTip: 'Simbol negara bukan seremoni kosong, melainkan pengingat mandat pengabdian kebangsaan.',
  },
  {
    id: 'twk5-015',
    category: 'TWK',
    subcategory: 'Nasionalisme',
    difficulty: 'Mahir',
    prompt:
      'Sebuah kabupaten menghadapi ketimpangan akses pendidikan antara kecamatan pesisir terpencil dan pusat kota. Pemda mengalokasikan beasiswa ikatan dinas khusus bagi putra-putri pesisir agar kelak kembali mengajar di desanya. Kebijakan tersebut selaras dengan nasionalisme karena...',
    correct: {
      text: 'Memperkuat keadilan pembangunan manusia di seluruh wilayah sehingga rasa kebangsaan tumbuh merata.',
      explanation: 'Tepat. Ketika negara hadir hingga pelosok lewat SDM lokal berkualitas, rasa persatuan dan keterikatan terhadap NKRI menguat.',
    },
    distractors: [
      { text: 'Membentuk kelompok eksklusif daerah agar tidak perlu menerima guru dari luar wilayah.', explanation: 'Afirmasi SDM lokal melengkapi distribusi pengajar, bukan menutup mobilitas nasional.' },
      { text: 'Mengurangi anggaran sekolah pusat kota demi menutup seluruh lembaga kursus swasta.', explanation: 'Pemerataan dilakukan dengan afirmasi wilayah tertinggal, bukan mematikan sektor lain.' },
      { text: 'Menyeragamkan minat jurusan seluruh siswa pesisir menjadi satu bidang yang sama.', explanation: 'Program beasiswa fokus memenuhi kebutuhan layanan dasar desa tanpa memaksa keseragaman minat.' },
      { text: 'Memindahkan seluruh keluarga pesisir ke pusat kota untuk menghemat anggaran sekolah.', explanation: 'Membangun sumber daya langsung di daerah jauh lebih berkelanjutan.' },
    ],
    detailedExplanation:
      'Pemerataan akses pendidikan hingga wilayah 3T membangun keadilan sosial sekaligus mencegah keterasingan warga perbatasan dari negara.',
    underlyingConcept: 'Nasionalisme yang ditopang pemerataan keadilan sosial dan SDM daerah.',
    quickTip: 'Afirmasi wilayah terpencil mencegah disintegrasi karena menghadirkan keadilan nyata negara.',
  },
  {
    id: 'twk5-016',
    category: 'TWK',
    subcategory: 'Nasionalisme',
    difficulty: 'Menengah',
    prompt:
      'Saat terjadi bencana banjir bandang di provinsi tetangga, komunitas ASN lintas unit langsung menggalang bantuan logistik darurat serta mengirimkan relawan tenaga kesehatan tanpa menunggu instruksi wajib. Perilaku tersebut mencerminkan...',
    correct: {
      text: 'Solidaritas kemanusiaan dan semangat persaudaraan sebangsa setanah air.',
      explanation: 'Tepat. Penderitaan warga di satu wilayah dirasakan sebagai panggilan solidaritas bersama seluruh elemen bangsa.',
    },
    distractors: [
      { text: 'Upaya mencari simpati publik menjelang mutasi jabatan pimpinan wilayah.', explanation: 'Bantuan tulus tanpa paksaan didorong oleh empati kebangsaan, bukan motif politis.' },
      { text: 'Intervensi kewenangan yang seharusnya ditangani pemerintah provinsi terdampak saja.', explanation: 'Gotong royong kemanusiaan lintas wilayah memperkuat penanganan darurat.' },
      { text: 'Pelanggaran prosedur anggaran karena bantuan tidak tercantum dalam DIPA kantor.', explanation: 'Penggalangan sukarela pribadi pegawai berbeda dari penyalahgunaan anggaran dinas.' },
      { text: 'Kewajiban hukum internasional yang hanya berlaku bagi organisasi non-pemerintah.', explanation: 'Gotong royong merupakan jati diri kepribadian bangsa Indonesia.' },
    ],
    detailedExplanation:
      'Semangat gotong royong lintas batas daerah menjadi perekat nyata nasionalisme Indonesia setiap kali bangsa menghadapi ujian bencana.',
    underlyingConcept: 'Gotong royong dan solidaritas kebangsaan.',
    quickTip: 'Solidaritas spontan lintas daerah mencerminkan persaudaraan sebangsa.',
  },
  {
    id: 'twk5-017',
    category: 'TWK',
    subcategory: 'Nasionalisme',
    difficulty: 'Lanjutan',
    prompt:
      'Mengapa pemakaian produk budaya lokal seperti tenun dan batik dalam kegiatan resmi nasional serta internasional berdampak positif terhadap ketahanan nasional?',
    correct: {
      text: 'Memperkuat identitas kultural bangsa sekaligus memberdayakan perajin lokal secara ekonomi.',
      explanation: 'Tepat. Budaya nasional memberi karakter khas Indonesia di panggung global sekaligus menghidupi ekonomi masyarakat.',
    },
    distractors: [
      { text: 'Mengharuskan semua negara mitra diplomatik mengenakan pakaian adat yang sama.', explanation: 'Promosi budaya bersifat memperkenalkan keunikan, bukan memaksakan ke negara lain.' },
      { text: 'Menghilangkan kebutuhan menguasai keahlian teknologi industri tekstil modern.', explanation: 'Pelestarian wastra justru dapat dipadukan dengan teknologi desain dan pemasaran modern.' },
      { text: 'Membatasi kebebasan desainer muda menciptakan karya busana kontemporer.', explanation: 'Desainer muda dapat berinovasi dengan memadukan motif tradisi dan gaya modern.' },
      { text: 'Menghentikan impor seluruh jenis bahan pakaian kerja kantor pemerintahan.', explanation: 'Tujuan utama adalah apresiasi karya budaya sendiri, bukan larangan mutlak tanpa kajian.' },
    ],
    detailedExplanation:
      'Kebudayaan nasional yang hidup dan dibanggakan merupakan modal sosial (soft power) sekaligus sumber kesejahteraan perajin di berbagai daerah.',
    underlyingConcept: 'Kebanggaan identitas budaya nasional dan kemandirian ekonomi kreatif.',
    quickTip: 'Pilih jawaban yang memadukan penguatan jati diri budaya dan manfaat kesejahteraan.',
  },
  {
    id: 'twk5-018',
    category: 'TWK',
    subcategory: 'Nasionalisme',
    difficulty: 'Menengah',
    prompt:
      'Dalam tim seleksi inovasi pelayanan publik nasional, seorang juri mendapati dua proposal terbaik: satu dari kota metropolitan dengan kemasan presentasi sangat canggih, dan satu lagi dari kabupaten terpencil yang solusinya amat berdampak namun tampil sederhana. Sikap nasionalisme juri adalah...',
    correct: {
      text: 'Menilai secara objektif berbasis substansi dampak dan kesesuaian masalah agar inovasi daerah tidak terpinggirkan.',
      explanation: 'Tepat. Keadilan penilaian membuka kesempatan setara bagi daerah terpencil untuk berkontribusi di tingkat nasional.',
    },
    distractors: [
      { text: 'Memenangkan proposal kota besar demi menjaga citra modernitas ajang nasional.', explanation: 'Bias terhadap tampilan luar mengabaikan substansi inovasi yang memecahkan masalah warga.' },
      { text: 'Langsung meloloskan kabupaten terpencil meski metode kerjanya tidak terukur.', explanation: 'Afirmasi kesempatan harus tetap menjaga objektivitas dan validitas dampak.' },
      { text: 'Menggugurkan kedua proposal untuk menghindari kritik ketimpangan daerah.', explanation: 'Menghindari keputusan justru menghilangkan peluang inovasi pelayanan terbaik.' },
      { text: 'Meminta daerah terpencil menyerahkan idenya kepada kementerian pusat saja.', explanation: 'Apresiasi wajib diberikan langsung kepada daerah penggagas inovasi.' },
    ],
    detailedExplanation:
      'Semangat persatuan dalam pelayanan publik menuntut penilaian yang adil tanpa bias pusat-daerah sehingga potensi inovasi dari seluruh Indonesia mendapat pengakuan setara.',
    underlyingConcept: 'Keadilan apresiasi dan inklusivitas antarwilayah.',
    quickTip: 'Objektif pada substansi dampak adalah kunci sikap adil tanpa bias asal daerah.',
  },
  {
    id: 'twk5-019',
    category: 'TWK',
    subcategory: 'Nasionalisme',
    difficulty: 'Lanjutan',
    prompt:
      'Peristiwa Rengasdengklok pada 16 Agustus 1945 memberikan keteladanan berharga bagi generasi muda ASN saat ini mengenai cara menyikapi perbedaan pendapat antara golongan muda dan tua, yakni...',
    correct: {
      text: 'Menyalurkan semangat perubahan secara konstruktif demi kesepakatan bersama untuk kemerdekaan bangsa.',
      explanation: 'Tepat. Meski sempat terjadi perbedaan strategi waktu proklamasi, kedua generasi bersatu demi satu tujuan: kemerdekaan Indonesia.',
    },
    distractors: [
      { text: 'Mengabaikan pengalaman generasi senior karena dianggap selalu menghambat inovasi.', explanation: 'Sinergi antargenerasi diperlukan agar energi pembaruan tetap terarah matang.' },
      { text: 'Menunda keputusan krusial hingga kondisi eksternal benar-benar aman tanpa risiko.', explanation: 'Proklamasi justru membuktikan keberanian mengambil momentum sejarah bersama.' },
      { text: 'Memecah organisasi menjadi dua faksi terpisah agar masing-masing berjalan sendiri.', explanation: 'Sukarno, Hatta, dan golongan muda tetap menempuh proklamasi dalam satu kesatuan.' },
      { text: 'Menunggu persetujuan penguasa asing sebelum menyusun tata kelola pemerintahan.', explanation: 'Kemerdekaan Indonesia ditegakkan di atas kedaulatan bangsa sendiri.' },
    ],
    detailedExplanation:
      'Keteladanan Rengasdengklok menunjukkan bahwa perbedaan pandangan taktis antargenerasi dapat diselesaikan lewat dialog tegas yang berujung pada persatuan langkah nasional.',
    underlyingConcept: 'Sinergi antargenerasi dan prioritas persatuan pada momen krusial bangsa.',
    quickTip: 'Ambil nilai penyatuan tekad meski berbeda generasi dalam peristiwa sejarah.',
  },
  {
    id: 'twk5-020',
    category: 'TWK',
    subcategory: 'Nasionalisme',
    difficulty: 'Pemula',
    prompt:
      'Ketika menghadiri konferensi teknologi pemerintahan di luar negeri, sikap paling tepat yang menunjukkan kebanggaan berbangsa Indonesia adalah...',
    correct: {
      text: 'Memaparkan praktik baik inovasi daerah Indonesia secara jujur sekaligus belajar terbuka dari pengalaman negara lain.',
      explanation: 'Tepat. Percaya diri mengangkat prestasi bangsa tanpa menutup diri untuk belajar adalah sikap negarawan modern.',
    },
    distractors: [
      { text: 'Menyembunyikan tantangan daerah agar Indonesia tampak sempurna di mata peserta lain.', explanation: 'Diskusi ilmiah justru memerlukan kejujuran konteks agar solusi kolaboratif ditemukan.' },
      { text: 'Meremehkan kemampuan birokrasi dalam negeri sepanjang sesi diskusi internasional.', explanation: 'Menjatuhkan martabat bangsa di forum luar negeri tidak mencerminkan rasa memiliki.' },
      { text: 'Menolak bertanya kepada pembicara negara lain demi menjaga gengsi delegasi.', explanation: 'Belajar dari pengalaman luar memperkaya perbaikan pelayanan publik nasional.' },
      { text: 'Hanya berinteraksi dengan delegasi Indonesia dan menghindari peserta internasional.', explanation: 'Forum internasional bertujuan membangun jejaring dan diplomasi pengetahuan.' },
    ],
    detailedExplanation:
      'Duta bangsa yang berjiwa nasionalis bersikap percaya diri sekaligus rendah hati untuk menyerap ilmu terbaik bagi kemajuan negeri.',
    underlyingConcept: 'Sikap percaya diri bermartabat sebagai warga negara di pergaulan dunia.',
    quickTip: 'Kombinasi terbaik: bangga berkarya + jujur + terbuka menyerap ilmu baru.',
  },
  {
    id: 'twk5-021',
    category: 'TWK',
    subcategory: 'Nasionalisme',
    difficulty: 'Lanjutan',
    prompt:
      'Salah satu pesan utama Ki Hajar Dewantara tentang pendidikan kebangsaan ("Ing Ngarsa Sung Tulada, Ing Madya Mangun Karsa, Tut Wuri Handayani") jika diterapkan dalam kepemimpinan unit kerja ASN bermakna...',
    correct: {
      text: 'Pimpinan wajib memberi teladan integritas di depan, membangun semangat di tengah tim, dan mendorong kemandirian staf.',
      explanation: 'Tepat. Trilogi kepemimpinan pendidikan menjadi prinsip pembinaan karakter kolaboratif di birokrasi Indonesia.',
    },
    distractors: [
      { text: 'Pimpinan menyerahkan seluruh keputusan strategis kepada pegawai termuda sejak hari pertama.', explanation: 'Tut wuri handayani berarti membimbing dan menguatkan dari belakang, bukan lepas tanggung jawab.' },
      { text: 'Staf dilarang mengusulkan gagasan karena teladan pimpinan dianggap sudah mutlak benar.', explanation: 'Ing madya mangun karsa justru menumbuhkan prakarsa dan kreativitas bersama.' },
      { text: 'Pengawasan hanya dilakukan secara administratif lewat absensi kehadiran harian.', explanation: 'Keteladanan dan pembinaan moral jauh lebih luas dari sekadar absensi fisik.' },
      { text: 'Aturan kerja ditetapkan secara kaku tanpa ruang diskusi antarunit pelaksana.', explanation: 'Filosofi Taman Siswa menekankan keseimbangan tuntunan, teladan, dan kemandirian.' },
    ],
    detailedExplanation:
      'Trilogi Ki Hajar Dewantara adalah warisan filosofis pendidikan nasional yang menekankan kepemimpinan melayani, memotivasi, dan memberdayakan bawahan.',
    underlyingConcept: 'Keteladanan kepemimpinan berakar kearifan pemikiran tokoh nasional.',
    quickTip: 'Ing Ngarsa = teladan; Ing Madya = bangun semangat/karsa; Tut Wuri = dorongan dari belakang.',
  },
  {
    id: 'twk5-022',
    category: 'TWK',
    subcategory: 'Nasionalisme',
    difficulty: 'Menengah',
    prompt:
      'Sebuah kampung wisata mengalami lonjakan turis mancanegara sehingga beberapa pemandu lokal mulai mengganti penamaan situs cagar budaya leluhur dengan istilah asing agar terdengar tren. Saran bijak sesuai semangat nasionalisme adalah...',
    correct: {
      text: 'Mempertahankan nama asli cagar budaya lokal disertai penjelasan singkat multibahasa bagi wisatawan.',
      explanation: 'Tepat. Menjaga nama asli melestarikan sejarah lokal sekaligus memperkenalkan keunikan Indonesia kepada tamu asing.',
    },
    distractors: [
      { text: 'Melarang wisatawan mancanegara berkunjung ke cagar budaya demi menjaga kesucian nama.', explanation: 'Pariwisata bertanggung jawab justru memperluas apresiasi budaya secara ekonomi.' },
      { text: 'Mengubah seluruh nama situs menjadi bahasa Inggris agar cepat viral di media sosial.', explanation: 'Penghilangan identitas nama asli mengikis memori sejarah masyarakat setempat.' },
      { text: 'Menghapus papan informasi sejarah sehingga turis cukup menikmati pemandangan saja.', explanation: 'Edukasi nilai sejarah merupakan daya tarik utama wisata budaya.' },
      { text: 'Menyerahkan pengelolaan seluruh situs cagar budaya kepada operator wisata luar negeri.', explanation: 'Pengelolaan oleh komunitas lokal menjamin pelestarian dan kemandirian ekonomi warga.' },
    ],
    detailedExplanation:
      'Pelestarian toponimi dan sejarah lokal adalah bagian dari menjaga jati diri bangsa di tengah globalisasi pariwisata.',
    underlyingConcept: 'Merawat identitas dan sejarah lokal dalam arus globalisasi.',
    quickTip: 'Pertahankan identitas lokal sambil tetap ramah melayani informasi lintas bahasa.',
  },
  {
    id: 'twk5-023',
    category: 'TWK',
    subcategory: 'Nasionalisme',
    difficulty: 'Lanjutan',
    prompt:
      'Dalam rangka memupuk kesadaran nasionalisme generasi Z dan Alfa di lingkungan pelayanan publik 2026–2027, pendekatan edukasi kebangsaan yang paling efektif adalah...',
    correct: {
      text: 'Menghadirkan program keterlibatan sosial nyata seperti relawan literasi digital dan aksi lingkungan berbasis komunitas.',
      explanation: 'Tepat. Generasi muda lebih terhubung melalui aksi konkret yang berdampak langsung bagi sesama warga bangsa.',
    },
    distractors: [
      { text: 'Mewajibkan hafalan teks pidato panjang tanpa mengaitkannya dengan masalah sosial terkini.', explanation: 'Metode satu arah tanpa konteks kurang membangun penghayatan bermakna.' },
      { text: 'Melarang generasi muda menggunakan platform digital dalam diskusi kebangsaan.', explanation: 'Ruang digital justru perlu diisi dengan konten positif dan literasi kebangsaan.' },
      { text: 'Memisahkan forum diskusi berdasarkan tahun kelahiran agar tidak terjadi perbedaan opini.', explanation: 'Dialog lintas generasi memperkaya sudut pandang kebangsaan.' },
      { text: 'Menjadikan nilai ujian tertulis hafalan sebagai satu-satunya syarat penghargaan warga teladan.', explanation: 'Kontribusi sosial nyata jauh lebih mencerminkan pengamalan nilai kebangsaan.' },
    ],
    detailedExplanation:
      'Penanaman nasionalisme mutakhir menuntut metode partisipatif yang menggabungkan kreativitas digital dengan aksi kemasyarakatan nyata.',
    underlyingConcept: 'Aktualisasi nilai kebangsaan yang relevan bagi generasi muda.',
    quickTip: 'Pilih metode partisipatif-aplikatif alih-alih indoktrinasi kaku atau hafalan semata.',
  },
  {
    id: 'twk5-024',
    category: 'TWK',
    subcategory: 'Nasionalisme',
    difficulty: 'Menengah',
    prompt:
      'Apa alasan mendasar sehingga Deklarasi Djuanda tanggal 13 Desember 1957 dipandang sebagai tonggak penting nasionalisme kewilayahan Negara Kesatuan Republik Indonesia?',
    correct: {
      text: 'Menegaskan laut di antara pulau-pulau Indonesia sebagai penghubung satu kesatuan wilayah darat dan laut (negara kepulauan).',
      explanation: 'Tepat. Sebelumnya laut bebas memisahkan pulau-pulau RI; Deklarasi Djuanda menyatukan Indonesia sebagai satu kesatuan utuh Nusantara.',
    },
    distractors: [
      { text: 'Menutup seluruh selat strategis nasional bagi pelayaran kapal niaga internasional selamanya.', explanation: 'Indonesia tetap mengakui hak lintas damai internasional di bawah UNCLOS 1982.' },
      { text: 'Membagi wilayah perairan Indonesia menjadi daerah otonom terpisah tanpa kewenangan pusat.', explanation: 'Deklarasi Djuanda justru memperkokoh kedaulatan laut terpadu NKRI.' },
      { text: 'Menetapkan batas daratan dengan negara tetangga di Pulau Jawa dan Sumatra saja.', explanation: 'Cakupannya menyangkut konsep negara kepulauan seluruh Nusantara.' },
      { text: 'Menghapus peran angkatan laut dalam pengamanan wilayah ekonomi eksklusif.', explanation: 'Kedaulatan maritim justru membutuhkan penjagaan pertahanan laut yang kuat.' },
    ],
    detailedExplanation:
      'Deklarasi Djuanda menggantikan aturan kolonial Territoriale Zee en Maritieme Kringen Ordonantie 1939 yang hanya memberi batas laut 3 mil per pulau, menyatukan lautan Nusantara sebagai pemersatu bangsa.',
    underlyingConcept: 'Wawasan Nusantara dan Deklarasi Djuanda 1957.',
    quickTip: 'Ingat kata kunci Deklarasi Djuanda: laut sebagai pemersatu (bukan pemisah) pulau-pulau Indonesia.',
  },
  {
    id: 'twk5-025',
    category: 'TWK',
    subcategory: 'Nasionalisme',
    difficulty: 'Lanjutan',
    prompt:
      'Ketika terjadi perdebatan publik mengenai rencana pembangunan pusat layanan publik baru yang menyentuh kawasan adat setempat, sikap aparat pemerintah yang mencerminkan persatuan bangsa adalah...',
    correct: {
      text: 'Mengadakan musyawarah terbuka bersama tokoh adat agar pembangunan sejalan dengan hak serta budaya warga.',
      explanation: 'Tepat. Keterlibatan partisipatif menghormati masyarakat adat sekaligus menyukseskan pemerataan fasilitas publik.',
    },
    distractors: [
      { text: 'Memulai konstruksi secara diam-diam pada malam hari sebelum surat izin terbit.', explanation: 'Tindakan sepihak melanggar hukum dan memicu konflik sosial.' },
      { text: 'Membatalkan semua fasilitas kesehatan dan sekolah di daerah tersebut tanpa alternatif.', explanation: 'Mengorbankan pelayanan publik mengurangi kesejahteraan warga lokal.' },
      { text: 'Memaksakan desain bangunan seragam ibu kota dengan menyingkirkan musyawarah warga.', explanation: 'Pembangunan berkelanjutan perlu menghargai konteks sosiokultural setempat.' },
      { text: 'Menyerahkan konflik lahan kepada pihak swasta agar pemerintah tidak terlibat.', explanation: 'Negara bertanggung jawab melindungi hak warga serta memfasilitasi dialog adil.' },
    ],
    detailedExplanation:
      'Harmoni nasional dibangun melalui pembangunan yang memanusiakan warga dan menghargai hak-hak tradisional masyarakat hukum adat (Pasal 18B Ayat 2 UUD 1945).',
    underlyingConcept: 'Penghormatan hak masyarakat adat dalam pembangunan nasional.',
    quickTip: 'Musyawarah partisipatif memadukan kebutuhan pembangunan nasional dan penghormatan kearifan lokal.',
  },
  {
    id: 'twk5-026',
    category: 'TWK',
    subcategory: 'Nasionalisme',
    difficulty: 'Pemula',
    prompt:
      'Mengapa peran pers perjuangan pada masa awal kebangkitan nasional (seperti Medan Prijaji pimpinan Tirto Adhi Soerjo) sangat penting bagi tumbuhnya nasionalisme Indonesia?',
    correct: {
      text: 'Pers menjadi media penyebar gagasan kemerdekaan, penggerak opini publik, dan penghubung kesadaran lintas daerah.',
      explanation: 'Tepat. Melalui tulisan berbahasa Melayu/Indonesia, ide kesetaraan dan anti-kolonialisme menjangkau berbagai lapisan masyarakat.',
    },
    distractors: [
      { text: 'Pers digunakan untuk mencetak mata uang tandingan bagi para pedagang daerah.', explanation: 'Fungsi utama surat kabar perjuangan adalah edukasi, informasi, dan advokasi hak rakyat.' },
      { text: 'Surat kabar melarang pembaca mengirim opini kritik terhadap kebijakan gubernur jenderal.', explanation: 'Pers perjuangan justru kritis membela rakyat dari kesewenang-wenangan kolonial.' },
      { text: 'Penerbitan koran hanya ditujukan bagi pejabat tinggi Eropa di Batavia.', explanation: 'Medan Prijaji diterbitkan oleh dan untuk kaum pribumi sebagai suara rakyat.' },
      { text: 'Pers menggantikan seluruh peran organisasi kepemudaan dan sekolah rakyat.', explanation: 'Pers bersinergi bersama organisasi pergerakan dan lembaga pendidikan.' },
    ],
    detailedExplanation:
      'Jurnalisme kebangsaan membuka mata rakyat terjajah mengenai hak asasi dan persatuan nasional jauh sebelum radio dan media modern hadir.',
    underlyingConcept: 'Peran historis pers kebangsaan dalam menyatukan kesadaran rakyat.',
    quickTip: 'Pers perjuangan = penyebar kesadaran publik lintas daerah dalam bahasa persatuan.',
  },
  {
    id: 'twk5-027',
    category: 'TWK',
    subcategory: 'Nasionalisme',
    difficulty: 'Lanjutan',
    prompt:
      'Dalam menghadapi tren globalisasi produk hiburan dan gaya hidup, cara paling bijak menjaga eksistensi budaya nasional bagi generasi muda ASN adalah...',
    correct: {
      text: 'Mengemas nilai budaya Nusantara secara kreatif tanpa menutup diri terhadap perkembangan zaman.',
      explanation: 'Tepat. Kreativitas adaptif membuat budaya Indonesia tetap diminati dan hidup di era modern.',
    },
    distractors: [
      { text: 'Memblokir seluruh karya seni dan literatur dari luar negeri.', explanation: 'Sensor total menghambat pertukaran pengetahuan global.' },
      { text: 'Mengganti seluruh tradisi lokal agar sepenuhnya mengikuti gaya hidup populer asing.', explanation: 'Menanggalkan akar budaya menyebabkan hilangnya jati diri bangsa.' },
      { text: 'Melarang acara seni kontemporer tampil dalam festival kebudayaan daerah.', explanation: 'Kolaborasi seni tradisional dan kontemporer memperluas daya tarik budaya.' },
      { text: 'Membatasi pelestarian budaya hanya untuk masyarakat lanjut usia di pedesaan.', explanation: 'Budaya nasional harus diwariskan dan dikembangkan oleh seluruh generasi.' },
    ],
    detailedExplanation:
      'Filter terbaik terhadap pengaruh global adalah ketahanan budaya yang dinamis: menyerap hal positif dari luar sambil berakar kuat pada nilai budaya bangsa.',
    underlyingConcept: 'Ketahanan budaya nasional di era keterbukaan global.',
    quickTip: 'Kreatif berakar tradisi + selektif terhadap budaya asing = sikap paling tepat.',
  },
  {
    id: 'twk5-028',
    category: 'TWK',
    subcategory: 'Nasionalisme',
    difficulty: 'Mahir',
    prompt:
      'Seorang pejabat pelayanan publik menghadapi tekanan dari kelompok berkepentingan agar mempercepat izin bagi investor besar dengan mengorbankan perlindungan lahan pertanian warga setempat. Sikap nasionalisme sejati menuntut pejabat tersebut...',
    correct: {
      text: 'Menegakkan aturan tata ruang dan melindungi hak hidup masyarakat sebagai wujud kedaulatan rakyat.',
      explanation: 'Tepat. Nasionalisme sejati berpihak pada keadilan hukum serta perlindungan rakyat dan lingkungan tanah air.',
    },
    distractors: [
      { text: 'Menyetujui izin seketika karena nilai investasi finansialnya terlihat besar.', explanation: 'Pertumbuhan investasi yang merusak keadilan agraria memicu konflik sosial dan kemiskinan.' },
      { text: 'Menyerahkan proses persetujuan kepada staf bawahan agar namanya tidak tercatat.', explanation: 'Melempar tanggung jawab saat menghadapi tekanan melanggar integritas kepemimpinan.' },
      { text: 'Menghindari pertemuan warga sekaligus mengulur waktu tanpa kepastian hukum.', explanation: 'Ketidakpastian pelayanan merugikan kepastian usaha dan ketenangan masyarakat.' },
      { text: 'Meminta imbalan kompensasi pribadi guna dibagi kepada aparat kelurahan.', explanation: 'Tindakan tersebut merupakan suap dan gratifikasi yang melanggar hukum pidana.' },
    ],
    detailedExplanation:
      'Nasionalisme bukan sekadar slogan, melainkan keberanian mempertahankan kepentingan rakyat banyak serta hukum negara dari intervensi kepentingan sempit.',
    underlyingConcept: 'Keberpihakan pada keadilan rakyat dan kedaulatan hukum nasional.',
    quickTip: 'Pilih jawaban yang menegakkan regulasi dan melindungi kepentingan warga luas.',
  },

  // ================= INTEGRITAS (28 Soal: twk5-029 .. twk5-056) =================
  {
    id: 'twk5-029',
    category: 'TWK',
    subcategory: 'Integritas',
    difficulty: 'Lanjutan',
    prompt:
      'Setelah proses lelang proyek digitalisasi instansi selesai dan kontrak ditandatangani, rekanan pemenang mengirimkan bingkisan gadget mahal ke rumah pribadi ketua panitia sebagai "ucapan terima kasih". Tindakan berintegritas paling tepat adalah...',
    correct: {
      text: 'Menolak pemberian tersebut secara tegas atau melaporkannya ke Unit Pengendalian Gratifikasi/KPK dalam batas waktu ketentuan.',
      explanation: 'Tepat. Pemberian dari pihak yang terkait langsung dengan jabatan atau proses pengadaan merupakan gratifikasi terlarang.',
    },
    distractors: [
      { text: 'Menerimanya karena proses lelang sudah selesai sehingga tidak memengaruhi keputusan.', explanation: 'Gratifikasi tetap dilarang baik sebelum maupun sesudah keputusan jabatan karena merusak objektivitas ke depan.' },
      { text: 'Menggunakan gadget tersebut sebagai inventaris pribadi sambil berjanji tetap profesional.', explanation: 'Barang pribadi dari rekanan menimbulkan konflik kepentingan tersembunyi.' },
      { text: 'Membagikannya kepada staf honorer kantor agar dianggap tidak menikmati sendiri.', explanation: 'Menyalurkan gratifikasi secara informal tidak menghapus pelanggaran etika jabatan.' },
      { text: 'Menyimpannya di gudang kantor tanpa membuat laporan apa pun agar tidak menyinggung vendor.', explanation: 'Penyimpanan tanpa pelaporan resmi tidak sesuai mekanisme hukum pengendalian gratifikasi.' },
    ],
    detailedExplanation:
      'Sesuai UU Pemberantasan Tindak Pidana Korupsi, setiap gratifikasi yang berhubungan dengan jabatan dan berlawanan dengan kewajiban wajib ditolak atau dilaporkan ke KPK paling lambat 30 hari kerja.',
    underlyingConcept: 'Pengendalian gratifikasi dan pencegahan benturan kepentingan.',
    quickTip: 'Prinsip aman gratifikasi: tolak sopan sejak awal, atau lapor ke UPG/KPK maksimal 30 hari kerja.',
  },
  {
    id: 'twk5-030',
    category: 'TWK',
    subcategory: 'Integritas',
    difficulty: 'Menengah',
    prompt:
      'Menjelang Pilkada serentak di daerah, seorang sahabat lama mencalonkan diri menjadi kepala daerah dan mengunggah visi misi di media sosial. Tindakan yang paling sesuai dengan prinsip netralitas dan integritas ASN adalah...',
    correct: {
      text: 'Tidak memberikan tanda suka, komentar dukungan, maupun membagikan ulang konten kampanye tersebut.',
      explanation: 'Tepat. Menurut regulasi netralitas ASN, interaksi digital seperti like, komentar dukungan, atau repost kampanye tergolong bentuk keberpihakan.',
    },
    distractors: [
      { text: 'Memberikan tanda suka saja karena dianggap sekadar bentuk pertemanan pribadi di luar jam kantor.', explanation: 'Status ASN tetap melekat 24 jam termasuk di ruang media sosial publik.' },
      { text: 'Berfoto bersama di posko pemenangan sambil membuat gestur dukungan simbolik.', explanation: 'Gestur simbolik kampanye secara langsung melanggar asas netralitas birokrasi.' },
      { text: 'Menghapus seluruh foto kerja di kantor lalu berkampanye menggunakan akun anonim.', explanation: 'Penggunaan akun anonim untuk kampanye tetap melanggar etika integritas ASN.' },
      { text: 'Mengimbau rekan sekantor memilih calon tersebut secara tertutup lewat pesan pribadi.', explanation: 'Mobilisasi dukungan politik internal termasuk pelanggaran disiplin berat ASN.' },
    ],
    detailedExplanation:
      'SKB Netralitas ASN dan UU No. 20 Tahun 2023 menegaskan ASN dilarang menunjukkan keberpihakan politik praktis dalam bentuk apa pun, termasuk jejak digital berupa like, share, atau komentar dukungan.',
    underlyingConcept: 'Netralitas ASN di ruang publik dan media sosial.',
    quickTip: 'Di media sosial, ASN wajib netral total: no like, no comment dukungan, no repost kampanye.',
  },
  {
    id: 'twk5-031',
    category: 'TWK',
    subcategory: 'Integritas',
    difficulty: 'Lanjutan',
    prompt:
      'Dalam tim verifikasi berkas bantuan sosial, Anda mengetahui keponakan Anda mendaftar sebagai penerima meski kondisi ekonominya tergolong mampu. Langkah berintegritas yang harus ditempuh adalah...',
    correct: {
      text: 'Menyatakan adanya hubungan keluarga kepada atasan/tim dan menarik diri dari proses verifikasi berkas tersebut.',
      explanation: 'Tepat. Deklarasi benturan kepentingan menjaga keadilan publik dan integritas proses verifikasi.',
    },
    distractors: [
      { text: 'Meloloskan berkasnya kali ini saja dengan syarat tidak mendaftar pada periode berikutnya.', explanation: 'Penyalahgunaan wewenang merampas hak warga rentan yang benar-benar membutuhkan.' },
      { text: 'Memverifikasi sendiri berkas keponakan tersebut agar terlihat profesional menolak.', explanation: 'Meski berniat menolak, keterlibatan langsung berpotensi memicu kecurigaan dan konflik pribadi.' },
      { text: 'Meminta rekan tim lain meloloskan berkas itu sebagai balas budi kerja.', explanation: 'Kolusi antarpetugas menghancurkan integritas program bantuan sosial.' },
      { text: 'Mengubah data penghasilan keponakan di sistem agar sesuai batas syarat.', explanation: 'Pemalsuan data merupakan pelanggaran hukum pidana dan disiplin berat.' },
    ],
    detailedExplanation:
      'Ketika menghadapi konflik kepentingan (conflict of interest) berupa hubungan keluarga, standar integritas menuntut transparansi pernyataan (disclosure) serta pengunduran diri (recusal) dari pengambilan keputusan terkait.',
    underlyingConcept: 'Penanganan benturan kepentingan (conflict of interest) dalam layanan publik.',
    quickTip: 'Saat ada keluarga/kerabat terlibat dalam proses wewenangmu: lapor & tarik diri dari penilaiannya.',
  },
  {
    id: 'twk5-032',
    category: 'TWK',
    subcategory: 'Integritas',
    difficulty: 'Menengah',
    prompt:
      'Atasan langsung meminta Anda memasukkan nota konsumsi rapat fiktif guna menutupi selisih biaya operasional yang kurang bukti sah. Sikap paling tepat berlandaskan integritas adalah...',
    correct: {
      text: 'Menolak dengan sopan sambil menjelaskan risiko hukum serta membantu menyusun pertanggungjawaban sesuai bukti riil.',
      explanation: 'Tepat. Kepatuhan terhadap atasan tidak berlaku pada perintah yang melanggar hukum keuangan negara.',
    },
    distractors: [
      { text: 'Menuruti perintah karena loyalitas kepada atasan adalah nilai utama pegawai.', explanation: 'Loyalitas ASN tertuju pada hukum, Pancasila, dan kepentingan publik, bukan pelanggaran aturan.' },
      { text: 'Membuatkan kuitansi fiktif tersebut asalkan atasannya menandatangani di halaman depan.', explanation: 'Pembuat dokumen fiktif tetap turut bertanggung jawab secara hukum dan audit BPK.' },
      { text: 'Mengundurkan diri dari pekerjaan keesokan hari tanpa memberi tahu alasan penolakan.', explanation: 'Langkah ini menghindari penyelesaian masalah akuntabilitas anggaran kantor.' },
      { text: 'Menolak perintah sambil menyebarkan rekaman rapat internal ke publik luar kantor.', explanation: 'Komunikasi perbaikan internal dan jalur inspektorat jauh lebih terukur sebelum eskalasi.' },
    ],
    detailedExplanation:
      'Laporan keuangan negara (APBN/APBD) wajib didukung bukti pengeluaran nyata (at cost / akuntabel). Menolak pemalsuan bukti merupakan pilar inti integritas antikorupsi.',
    underlyingConcept: 'Akuntabilitas keuangan negara dan keberanian menolak perintah melanggar hukum.',
    quickTip: 'Loyalitas berhenti saat perintah melanggar aturan hukum dan kejujuran anggaran.',
  },
  {
    id: 'twk5-033',
    category: 'TWK',
    subcategory: 'Integritas',
    difficulty: 'Pemula',
    prompt:
      'Salah satu komponen sistem integritas nasional yang menekankan transparansi dalam pengelolaan anggaran dan perizinan berbasis sistem elektronik disebut...',
    correct: {
      text: 'Upaya pencegahan korupsi sistemik melalui keterbukaan dan akuntabilitas tata kelola.',
      explanation: 'Tepat. Digitalisasi perizinan serta keterbukaan anggaran menutup celah suap tatap muka dan mempermudah pengawasan.',
    },
    distractors: [
      { text: 'Kebijakan penghapusan audit eksternal agar proses administrasi lebih ringkas.', explanation: 'Audit independen oleh BPK dan APIP tetap vital dalam pengawasan.' },
      { text: 'Pengalihan seluruh anggaran daerah ke rekening pribadi bendahara unit.', explanation: 'Kas daerah dan negara harus dikelola pada rekening resmi pemerintah secara transparan.' },
      { text: 'Penambahan biaya administrasi tidak resmi bagi pemohon yang ingin cepat.', explanation: 'Pungutan liar memperparah korupsi layanan publik.' },
      { text: 'Pembatasan akses informasi publik tentang pagu belanja program pelayanan.', explanation: 'Keterbukaan anggaran justru memperkuat partisipasi kontrol masyarakat.' },
    ],
    detailedExplanation:
      'Pemberantasan korupsi ideal menggabungkan penindakan tegas dan pencegahan sistemik lewat transparansi e-budgeting, e-procurement, serta pelayanan digital tanpa perantara gelap.',
    underlyingConcept: 'Strategi pencegahan korupsi dan transparansi pemerintahan (SPBE).',
    quickTip: 'Pencegahan korupsi modern bertumpu pada sistem digital transparan + akuntabilitas terbuka.',
  },
  {
    id: 'twk5-034',
    category: 'TWK',
    subcategory: 'Integritas',
    difficulty: 'Lanjutan',
    prompt:
      'Rekan kerja satu tim kedapatan menitipkan kartu akses absensi kepada Anda agar tidak tercatat terlambat saat ia ada urusan keluarga mendadak. Sikap Anda yang mencerminkan integritas adalah...',
    correct: {
      text: 'Menolak permintaan tersebut dan menyarankan rekan segera mengajukan izin resmi melalui mekanisme kepegawaian.',
      explanation: 'Tepat. Titip absen adalah bentuk ketidakjujuran disiplin kerja; rekan tetap bisa mengurus izin sah secara jujur.',
    },
    distractors: [
      { text: 'Membantu melakukan absensi sekali saja mengingat hubungan pertemanan dekat.', explanation: 'Toleransi kecil atas kecurangan disiplin membiasakan perilaku tidak jujur.' },
      { text: 'Melakukan absensi untuknya lalu meminta traktiran makan siang sebagai ganti.', explanation: 'Menambah transaksi tidak etis di atas pelanggaran disiplin pegawai.' },
      { text: 'Menerima kartu tersebut namun sengaja tidak menempelkannya ke mesin absensi.', explanation: 'Sikap tidak jujur dalam komunikasi berisiko memperburuk hubungan dan kepercayaan.' },
      { text: 'Menyuruh staf keamanan memalsukan buku tamu kedatangan kantor.', explanation: 'Melibatkan pihak lain memalsukan catatan kantor memperluas pelanggaran.' },
    ],
    detailedExplanation:
      'Integritas teruji pada konsistensi hal-hal kecil sehari-hari, termasuk ketepatan waktu dan kejujuran catatan kehadiran kerja.',
    underlyingConcept: 'Konsistensi kejujuran dan disiplin ASN dalam keseharian.',
    quickTip: 'Tolak manipulasi sekecil apa pun sambil mengarahkan ke prosedur izin yang sah.',
  },
  {
    id: 'twk5-035',
    category: 'TWK',
    subcategory: 'Integritas',
    difficulty: 'Mahir',
    prompt:
      'Sebagai auditor internal, Anda menemukan indikasi mark-up harga barang pada pengadaan unit yang dipimpin oleh senior yang dulu sangat berjasa membimbing karier Anda. Keputusan berintegritas Anda adalah...',
    correct: {
      text: 'Tetap mencatat temuan tersebut sesuai bukti audit objektif dan melaporkannya sesuai prosedur pengawasan.',
      explanation: 'Tepat. Hubungan balas budi pribadi tidak boleh memengaruhi objektivitas fungsi pengawasan uang rakyat.',
    },
    distractors: [
      { text: 'Menghapus temuan dari laporan audit dan meminta senior mengembalikan uang secara diam-diam.', explanation: 'Menutupi pelanggaran menghilangkan akuntabilitas sistemik pengawasan internal.' },
      { text: 'Mengundurkan diri dari tim audit tanpa menyerahkan catatan temuan yang telah ditemukan.', explanation: 'Menghindar dari temuan nyata sama dengan membiarkan potensi kerugian negara berlanjut.' },
      { text: 'Memberikan nilai audit wajar dengan catatan kecil di luar berkas resmi.', explanation: 'Laporan audit wajib memuat fakta temuan secara utuh dan dapat dipertanggungjawabkan.' },
      { text: 'Menunda penerbitan laporan audit hingga senior tersebut pensiun tahun depan.', explanation: 'Penundaan sengaja berisiko memperbesar kerugian negara dan mengaburkan bukti.' },
    ],
    detailedExplanation:
      'Integritas auditor atau aparatur pengawas diukur saat menghadapi dilema emosional terhadap orang terdekat atau atasan; objektivitas fakta harus berdiri di atas kepentingan pribadi.',
    underlyingConcept: 'Independensi dan keberanian moral di atas ikatan personal.',
    quickTip: 'Objektivitas bukti hukum dan uang rakyat mengalahkan perasaan sungkan kepada senior/teman.',
  },
  {
    id: 'twk5-036',
    category: 'TWK',
    subcategory: 'Integritas',
    difficulty: 'Menengah',
    prompt:
      'Penggunaan mobil dinas operasional instansi oleh pegawai untuk berlibur bersama keluarga pada akhir pekan merupakan pelanggaran nilai integritas karena...',
    correct: {
      text: 'Menggunakan aset negara untuk kepentingan pribadi di luar tugas kedinasan.',
      explanation: 'Tepat. Aset milik negara dibiayai uang rakyat khusus untuk menunjang kelancaran pelayanan dan tugas pemerintahan.',
    },
    distractors: [
      { text: 'Menambah jarak tempuh kendaraan sehingga cepat masuk jadwal servis berkala.', explanation: 'Persoalan intinya adalah penyalahgunaan aset negara, bukan sekadar jadwal servis.' },
      { text: 'Menyebabkan tempat parkir rumah pegawai menjadi sempit di hari libur.', explanation: 'Alasan sepele ini tidak menyentuh substansi etika pengelolaan barang milik negara.' },
      { text: 'Mengurangi penjualan bahan bakar bersubsidi di daerah wisata.', explanation: 'Bukan dampak ekonomi umum yang menjadi isu pelanggaran etika ASN.' },
      { text: 'Membuat pegawai lain iri karena tidak mendapat jatah kendaraan serupa.', explanation: 'Larangan berlaku demi tata kelola aset negara yang bersih, bukan rasa iri.' },
    ],
    detailedExplanation:
      'Salah satu prinsip dasar antikorupsi dan integritas ASN adalah pemisahan tegas antara aset/fasilitas negara dengan keperluan privat atau keluarga.',
    underlyingConcept: 'Pemisahan aset dinas dan kepentingan pribadi.',
    quickTip: 'Fasilitas dinas hanya untuk dinas; memakainya untuk liburan pribadi melanggar disiplin dan integritas.',
  },
  {
    id: 'twk5-037',
    category: 'TWK',
    subcategory: 'Integritas',
    difficulty: 'Lanjutan',
    prompt:
      'Saat menyusun kajian kebijakan strategis, Anda tergoda menyalin analisis konsultan swasta tanpa mencantumkan sumber karena mengejar batas waktu pengumpulan dari pimpinan. Mengapa tindakan menyalin tanpa sitasi tersebut harus dihindari?',
    correct: {
      text: 'Plagiarisme merusak kejujuran akademik, akuntabilitas kebijakan, dan kredibilitas lembaga publik.',
      explanation: 'Tepat. Karya kebijakan berkualitas lahir dari riset jujur serta pengakuan sumber yang sah dan terverifikasi.',
    },
    distractors: [
      { text: 'Konsultan swasta mungkin menuntut royalti miliaran rupiah langsung kepada staf analis.', explanation: 'Motif integritas lahir dari kejujuran intelektual, bukan sekadar takut tuntutan.' },
      { text: 'Atasan jarang membaca halaman daftar pustaka pada dokumen kajian resmi.', explanation: 'Integritas berlaku konsisten meskipun tidak ada orang yang mengawasi langsung.' },
      { text: 'Dokumen kebijakan tidak memerlukan data empiris asalkan bahasanya persuasif.', explanation: 'Kebijakan publik justru menuntut data dan metodologi yang dapat diuji ulang.' },
      { text: 'Penyebutan sumber referensi mengurangi wibawa instansi di hadapan masyarakat.', explanation: 'Pengutipan sumber sah justru membuktikan kesahihan ilmiah suatu naskah kebijakan.' },
    ],
    detailedExplanation:
      'Kejujuran intelektual dan antiplagiarisme adalah bagian penting integritas aparatur sipil ketika menyusun naskah kebijakan, regulasi, maupun penelitian.',
    underlyingConcept: 'Kejujuran intelektual dan integritas penyusunan kebijakan.',
    quickTip: 'Integritas berarti jujur bahkan pada hal yang mungkin tidak diperiksa orang lain.',
  },
  {
    id: 'twk5-038',
    category: 'TWK',
    subcategory: 'Integritas',
    difficulty: 'Menengah',
    prompt:
      'Pelaporan Laporan Harta Kekayaan Penyelenggara Negara (LHKPN) secara jujur dan berkala berfungsi penting dalam sistem tata kelola pemerintahan bersih untuk...',
    correct: {
      text: 'Mewujudkan transparansi aset pejabat publik dan mendeteksi kewajaran peningkatan harta dari penghasilan sah.',
      explanation: 'Tepat. LHKPN menjadi instrumen pencegahan pengayaan diri tidak sah sekaligus memperkuat kepercayaan publik.',
    },
    distractors: [
      { text: 'Menghitung besaran pajak penghasilan tambahan yang harus dipotong dari gaji pokok.', explanation: 'Pelaporan pajak dilakukan lewat SPT tahunan, bukan tujuan utama LHKPN.' },
      { text: 'Menilai siapa pejabat terkaya yang layak memimpin proyek pembangunan besar.', explanation: 'Kompetensi dan rekam integritas, bukan jumlah kekayaan, yang menentukan kelayakan jabatan.' },
      { text: 'Menggantikan proses pemeriksaan rekening jika terjadi dugaan tindak pidana pencucian uang.', explanation: 'LHKPN merupakan langkah pencegahan, tidak menghapus proses penyidikan hukum.' },
      { text: 'Menentukan besaran tunjangan kinerja pegawai baru di awal masa percobaan.', explanation: 'Tunjangan kinerja diukur dari kelas jabatan dan capaian kerja.' },
    ],
    detailedExplanation:
      'LHKPN merupakan mekanisme akuntabilitas preventif bagi pejabat dan penyelenggara negara guna mencegah penyalahgunaan kekuasaan untuk memperkaya diri secara tidak wajar.',
    underlyingConcept: 'Transparansi harta kekayaan penyelenggara negara (LHKPN).',
    quickTip: 'Kunci LHKPN: instrumen transparansi dan kontrol kewajaran aset pejabat negara.',
  },
  {
    id: 'twk5-039',
    category: 'TWK',
    subcategory: 'Integritas',
    difficulty: 'Lanjutan',
    prompt:
      'Seorang petugas loket pelayanan menemukan uang tunai terselip di dalam map berkas pemohon yang sudah telanjur keluar gedung. Sikap berintegritas tertinggi dalam kondisi tersebut adalah...',
    correct: {
      text: 'Segera menghubungi pemohon atau melaporkan temuan ke penyelia untuk mengembalikan uang dengan berita acara resmi.',
      explanation: 'Tepat. Mengembalikan segera dan mendokumentasikan lewat penyelia melindungi integritas petugas serta memberi kepastian kepada warga.',
    },
    distractors: [
      { text: 'Menggunakan uang tersebut untuk membeli alat tulis kantor karena dianggap rezeki tak terduga.', explanation: 'Memanfaatkan uang masyarakat di luar prosedur sah tergolong pungutan atau penggelapan.' },
      { text: 'Menyimpannya di laci meja selama beberapa bulan sampai pemohon datang bertanya sendiri.', explanation: 'Bersikap pasif menyulitkan pemilik yang mungkin tidak sadar uangnya tertinggal.' },
      { text: 'Membagikannya kepada petugas keamanan gerbang agar tidak menimbulkan kecurigaan.', explanation: 'Membagikan harta milik pemohon tidak menyelesaikan hak pemilik asli.' },
      { text: 'Memasukkan uang itu langsung ke kotak amal masjid kantor tanpa mengonfirmasi pemiliknya.', explanation: 'Hak pemilik asli harus diupayakan kembali terlebih dahulu sebelum tindakan apa pun.' },
    ],
    detailedExplanation:
      'Kejujuran dan akuntabilitas dalam pelayanan publik menuntut gerak cepat menelusuri pemilik hak sekaligus mencatat penyerahan secara transparan agar terhindar dari fitnah pungli.',
    underlyingConcept: 'Kejujuran dalam layanan publik dan perlindungan dari dugaan pungli.',
    quickTip: 'Temuan uang/barang warga -> proaktif hubungi pemilik + catat bersama atasan/saksi.',
  },
  {
    id: 'twk5-040',
    category: 'TWK',
    subcategory: 'Integritas',
    difficulty: 'Pemula',
    prompt:
      'Nilai dasar integritas yang berarti kesesuaian antara ucapan, janji kerja, dan perbuatan nyata di hadapan masyarakat serta pimpinan disebut...',
    correct: {
      text: 'Konsistensi antara komitmen nilai moral dengan tindakan sehari-hari.',
      explanation: 'Tepat. Kata "integritas" berasal dari keutuhan sikap—satunya pikiran, perkataan, dan perilaku nyata.',
    },
    distractors: [
      { text: 'Kemampuan menyusun pidato menarik agar mendapat pujian pada rapat evaluasi.', explanation: 'Perkataan tanpa realisasi justru melemahkan kepercayaan publik.' },
      { text: 'Kesediaan mengubah pendirian setiap kali pimpinan unit kerja berganti.', explanation: 'Prinsip integritas berdiri teguh pada kebenaran aturan, bukan sekadar menyesuaikan selera pimpinan.' },
      { text: 'Keterampilan menghindari kritik masyarakat lewat pernyataan normatif.', explanation: 'Integritas terbuka terhadap masukan dan perbaikan nyata.' },
      { text: 'Keberanian menunda tugas berat demi menjaga suasana kantor selalu santai.', explanation: 'Integritas menuntut tanggung jawab tuntas, bukan menghindar dari beban kerja.' },
    ],
    detailedExplanation:
      'Inti integritas adalah keselarasan batin, lisan, dan tindakan nyata, sehingga masyarakat dapat menaruh kepercayaan penuh pada layanan negara.',
    underlyingConcept: 'Definisi inti integritas sebagai kesatuan kata dan perbuatan.',
    quickTip: 'Ingat rumus integritas: satunya kata, komitmen aturan, dan perbuatan nyata.',
  },
  {
    id: 'twk5-041',
    category: 'TWK',
    subcategory: 'Integritas',
    difficulty: 'Mahir',
    prompt:
      'Dalam pengelolaan sistem informasi kepegawaian, seorang operator mendapat permintaan informal dari pihak luar untuk mengekspor daftar nomor telepon serta alamat rumah seluruh pegawai guna promosi produk kredit. Tindakan berintegritas yang wajib dilakukan operator adalah...',
    correct: {
      text: 'Menolak permintaan tersebut tegas karena melanggar pelindungan data pribadi dan keamanan informasi instansi.',
      explanation: 'Tepat. Data kepegawaian bukan untuk diperjualbelikan atau dibagikan ke pihak ketiga tanpa dasar hukum UU PDP.',
    },
    distractors: [
      { text: 'Membagikan daftar nomor telepon saja tanpa menyertakan alamat rumah.', explanation: 'Nomor telepon juga termasuk data pribadi yang dilindungi undang-undang.' },
      { text: 'Meminta izin lisan kepada rekan dekat lalu mengirimkan berkas terenkripsi.', explanation: 'Izin satu dua rekan tidak sah mewakili persetujuan seluruh pegawai dan aturan lembaga.' },
      { text: 'Memberikan data asalkan pihak luar menandatangani surat tidak akan menyebarkannya.', explanation: 'Tanpa kewenangan hukum dan persetujuan subjek data, penyerahan awal tetap pelanggaran.' },
      { text: 'Menjual daftar data tersebut guna menambah dana kas sosial pegawai kantor.', explanation: 'Komersialisasi data pribadi pegawai adalah pelanggaran pidana dan etik berat.' },
    ],
    detailedExplanation:
      'Sesuai UU No. 27 Tahun 2022 tentang Pelindungan Data Pribadi (UU PDP) dan etika ASN modern 2026–2027, menjaga kerahasiaan data warga maupun pegawai adalah ujian penting integritas digital.',
    underlyingConcept: 'Integritas penjagaan data pribadi dan keamanan informasi (UU PDP).',
    quickTip: 'Tolak tegas penyebaran maupun penjualan data pribadi meski ada dalih kompensasi atau kas sosial.',
  },
  {
    id: 'twk5-042',
    category: 'TWK',
    subcategory: 'Integritas',
    difficulty: 'Lanjutan',
    prompt:
      'Ketika mengetahui salah satu anggota tim sengaja memperlambat verifikasi berkas pemohon agar pemohon menawarkan uang pelicin, tindakan yang paling tepat dan berintegritas adalah...',
    correct: {
      text: 'Mengingatkan tegas untuk mematuhi tenggat SOP dan melaporkannya melalui kanal pengawasan internal resmi bila tetap berlanjut.',
      explanation: 'Tepat. Pembiaran praktik pungli merusak reputasi layanan publik; mekanisme whistleblowing melindungi sistem kerja bersih.',
    },
    distractors: [
      { text: 'Membiarkannya karena khawatir dianggap mencampuri urusan meja kerja rekan.', explanation: 'Sikap permisif membuat praktik pungutan liar tumbuh subur di unit layanan.' },
      { text: 'Mengambil alih seluruh berkas kantor tanpa pernah mengonfirmasi pelanggaran SOP tersebut.', explanation: 'Mengambil alih diam-diam tidak menghentikan perilaku pelaku di masa depan.' },
      { text: 'Mengunggah identitas petugas tersebut di akun media sosial pribadi agar viral.', explanation: 'Penegakan etik harus lewat jalur resmi/pengawasan internal, bukan peradilan media sosial.' },
      { text: 'Menasihati pemohon untuk menyiapkan amplop kecil agar prosesnya cepat selesai.', explanation: 'Menganjurkan suap menjadikan Anda turut serta dalam tindak korupsi.' },
    ],
    detailedExplanation:
      'ASN berintegritas menjaga kebersihan ekosistem kerjanya melalui teguran langsung yang proporsional serta penggunaan sistem pelaporan pelanggaran (WBS) jika perilaku berulang.',
    underlyingConcept: 'Peran aktif mencegah pungli dan penggunaan Whistleblowing System (WBS).',
    quickTip: 'Tegur tegas sesuai SOP -> eskalasi lewat jalur pengawasan resmi/WBS jika berlanjut.',
  },
  {
    id: 'twk5-043',
    category: 'TWK',
    subcategory: 'Integritas',
    difficulty: 'Menengah',
    prompt:
      'Mengapa kesederhanaan (hidup bersahaja) dimasukkan sebagai salah satu dari sembilan nilai antikorupsi yang ditanamkan KPK bagi aparatur negara?',
    correct: {
      text: 'Gaya hidup sederhana membentengi aparatur dari dorongan mencari pendapatan tidak sah demi gaya hidup mewah.',
      explanation: 'Tepat. Hidup sesuai kemampuan sah (bukan pamer/hedonisme) menekan motivasi melakukan suap maupun penyalahgunaan anggaran.',
    },
    distractors: [
      { text: 'Aparatur dilarang memiliki tabungan atau merencanakan investasi pendidikan keluarga.', explanation: 'Sederhana berarti proporsional dan tidak bermewah-mewah, bukan melarang pengelolaan keuangan sehat.' },
      { text: 'Gaya hidup mewah diperbolehkan asalkan tidak diunggah ke akun media sosial publik.', explanation: 'Masalahnya terletak pada dorongan konsumtif melampaui pendapatan halal, bukan sekadar foto.' },
      { text: 'Pegawai negeri wajib menolak seluruh penghasilan tambahan legal dari karya tulis ilmiah.', explanation: 'Penghasilan sah sesuai ketentuan perundang-undangan tidak bertentangan dengan kesederhanaan.' },
      { text: 'Kesederhanaan bertujuan menurunkan standar kualitas fasilitas pelayanan publik kantor.', explanation: 'Kesederhanaan pribadi berbeda dari standar kualitas sarana pelayanan masyarakat.' },
    ],
    detailedExplanation:
      'Sembilan nilai antikorupsi (Jujur, Peduli, Mandiri, Disiplin, Tanggung Jawab, Kerja Keras, Sederhana, Berani, Adil) menempatkan kesederhanaan sebagai pengendali hawa nafsu materi aparatur.',
    underlyingConcept: 'Sembilan nilai dasar antikorupsi: nilai kesederhanaan.',
    quickTip: 'Ingat "Jumat Bersepeda KK" (Jujur, Mandiri, Tanggung Jawab, Berani, Sederhana, Peduli, Disiplin, Kerja Keras, Adil).',
  },
  {
    id: 'twk5-044',
    category: 'TWK',
    subcategory: 'Integritas',
    difficulty: 'Lanjutan',
    prompt:
      'Dalam penilaian kinerja tahunan, seorang pegawai sadar dirinya melakukan kesalahan input angka yang berdampak pada keterlambatan pencairan hak tunjangan pegawai lain. Sikap berintegritasnya adalah...',
    correct: {
      text: 'Mengakui kesalahan secara terbuka, segera mengoreksi data, dan meminta maaf kepada pihak terdampak.',
      explanation: 'Tepat. Tanggung jawab dan keberanian mengakui kekeliruan mempercepat perbaikan tanpa mencari kambing hitam.',
    },
    distractors: [
      { text: 'Menyalahkan pembaruan aplikasi kepegawaian agar penilaian kinerjanya tidak turun.', explanation: 'Mengalihkan kesalahan pribadi ke sistem teknis mencerminkan kurangnya tanggung jawab.' },
      { text: 'Mengedit log catatan sistem diam-diam agar kesalahan terlihat berasal dari unit lain.', explanation: 'Manipulasi rekam jejak digital merupakan pelanggaran integritas serius.' },
      { text: 'Menunggu hingga bulan berikutnya baru memperbaiki input agar tidak memicu pertanyaan atasan.', explanation: 'Menunda perbaikan merugikan hak pegawai lain lebih lama.' },
      { text: 'Meminta petugas baru menandatangani berita acara kesalahan sebagai penanggung jawab.', explanation: 'Membebankan kekeliruan diri pada bawahan/rekan baru melanggar kode etik ASN.' },
    ],
    detailedExplanation:
      'Karakter tanggung jawab dalam integritas menuntut keberanian menanggung konsekuensi kesalahan sendiri dan fokus langsung pada pemulihan hak pihak yang terdampak.',
    underlyingConcept: 'Tanggung jawab moral dan kejujuran saat terjadi kesalahan kerja.',
    quickTip: 'Saat berbuat keliru: akui jujur + segera perbaiki + tidak melempar kesalahan.',
  },
  {
    id: 'twk5-045',
    category: 'TWK',
    subcategory: 'Integritas',
    difficulty: 'Menengah',
    prompt:
      'Penerapan Zona Integritas menuju Wilayah Bebas dari Korupsi (WBK) dan Wilayah Birokrasi Bersih dan Melayani (WBBM) pada unit layanan publik bertujuan utama untuk...',
    correct: {
      text: 'Mewujudkan unit kerja percontohan yang bersih dari suap, pungli, serta memberikan pelayanan cepat dan akuntabel.',
      explanation: 'Tepat. WBK/WBBM menggabungkan pencegahan korupsi dengan peningkatan kualitas pelayanan publik secara nyata.',
    },
    distractors: [
      { text: 'Mengumpulkan piagam penghargaan sebagai syarat kenaikan tunjangan tanpa perlu reformasi layanan.', explanation: 'Predikat WBK/WBBM dievaluasi ketat lewat survei kepuasan publik dan audit lapangan.' },
      { text: 'Menutup pengaduan warga di portal LAPOR! agar tingkat keluhan tampak nol.', explanation: 'Keberhasilan WBK justru dinilai dari responsivitas menindaklanjuti keluhan warga.' },
      { text: 'Membatasi jam operasional loket pelayanan menjadi dua jam per hari demi efisiensi.', explanation: 'WBBM menuntut peningkatan jangkauan dan mutu layanan, bukan pemangkasan akses.' },
      { text: 'Menghapus kewajiban pelaporan kinerja tahunan agar pegawai fokus pada acara seremonial.', explanation: 'Akuntabilitas kinerja merupakan pilar utama penilaian Zona Integritas.' },
    ],
    detailedExplanation:
      'Zona Integritas KemenPAN-RB mengintegrasikan enam area perubahan reformasi birokrasi demi menciptakan birokrasi bebas korupsi sekaligus berkinerja melayani.',
    underlyingConcept: 'Reformasi Birokrasi dan Zona Integritas (WBK/WBBM).',
    quickTip: 'WBK = Bebas Korupsi; WBBM = Bersih + Melayani Prima.',
  },
  {
    id: 'twk5-046',
    category: 'TWK',
    subcategory: 'Integritas',
    difficulty: 'Lanjutan',
    prompt:
      'Seorang pejabat dinas mendapat undangan menjadi narasumber seminar berbayar dari perusahaan swasta yang sedang mengajukan izin usaha di dinasnya. Agar tidak melanggar kode etik integritas, langkahnya adalah...',
    correct: {
      text: 'Menolak undangan atau hadir hanya atas penugasan resmi dinas tanpa menerima honorarium maupun fasilitas pribadi.',
      explanation: 'Tepat. Menerima honor dari pemohon izin menciptakan kerawanan konflik kepentingan dalam keputusan perizinan.',
    },
    distractors: [
      { text: 'Hadir dan menerima honorarium asalkan jumlahnya tidak melebihi standar biaya masukan.', explanation: 'Masalah utama terletak pada hubungan perizinan dengan pihak pengundang.' },
      { text: 'Mewakilkan penandatanganan kuitansi honor kepada anggota keluarga yang ikut hadir.', explanation: 'Penerimaan melalui keluarga tetap dihitung sebagai benturan kepentingan pejabat.' },
      { text: 'Meminta perusahaan tersebut menyamarkan honorarium sebagai pembelian cenderamata budaya.', explanation: 'Penyamaran transaksi memperburuk pelanggaran integritas dan berunsur penyuapan.' },
      { text: 'Hadir dengan mengenakan pakaian sipil sehingga tidak dianggap mewakili instansi.', explanation: 'Kewenangan jabatan tetap melekat pada diri pejabat yang memeriksa izin.' },
    ],
    detailedExplanation:
      'Pejabat publik harus menghindari relasi transaksional dengan subjek izin/pengawasan agar keputusan administrasi negara murni didasarkan atas syarat hukum.',
    underlyingConcept: 'Menjaga jarak profesional dari pihak pemohon izin atau objek pengawasan.',
    quickTip: 'Jika pengundang punya kepentingan perizinan/pengawasan di unitmu -> hindari honor & fasilitas pribadi.',
  },
  {
    id: 'twk5-047',
    category: 'TWK',
    subcategory: 'Integritas',
    difficulty: 'Pemula',
    prompt:
      'Manakah sikap di bawah ini yang paling tepat menggambarkan makna nilai "adil" dalam kepemimpinan ASN berintegritas?',
    correct: {
      text: 'Memberikan penugasan, penilaian kinerja, dan kesempatan pengembangan secara objektif tanpa pilih kasih.',
      explanation: 'Tepat. Keadilan pemimpin berarti berpijak pada ukuran kompetensi dan hasil kerja, bukan kedekatan pribadi.',
    },
    distractors: [
      { text: 'Memberikan nilai kinerja tertinggi sama rata kepada semua pegawai termasuk yang sering mangkir.', explanation: 'Menyamakan orang rajin dengan yang lalai justru tidak adil dan menurunkan motivasi.' },
      { text: 'Memprioritaskan promosi pegawai yang berasal dari alumni universitas yang sama.', explanation: 'Favoritisme almamater merusak sistem merit ASN.' },
      { text: 'Memberikan tugas tersulit hanya kepada pegawai baru sambil membebaskan pegawai senior.', explanation: 'Pembagian beban harus proporsional dengan kompetensi dan jenjang jabatan.' },
      { text: 'Menghukum staf berdasarkan laporan sepihak tanpa memberikan ruang klarifikasi.', explanation: 'Proses berkeadilan selalu menguji fakta kedua belah pihak secara objektif.' },
    ],
    detailedExplanation:
      'Sistem merit dalam UU ASN menekankan keadilan berbasis kualifikasi, kompetensi, dan kinerja secara adil dan wajar tanpa diskriminasi.',
    underlyingConcept: 'Keadilan objektif dan sistem merit dalam kepemimpinan birokrasi.',
    quickTip: 'Adil = proporsional + objektif sesuai kinerja/aturan, bukan sama rata tanpa ukuran.',
  },
  {
    id: 'twk5-048',
    category: 'TWK',
    subcategory: 'Integritas',
    difficulty: 'Lanjutan',
    prompt:
      'Seorang bendahara menemukan sisa dana perjalanan dinas (SPPD) karena harga penginapan aktual ternyata lebih murah dibanding pagu maksimal yang sudah dicairkan di awal. Sikap berintegritas bendahara dan pelaksana adalah...',
    correct: {
      text: 'Mengembalikan seluruh selisih dana sisa tersebut ke kas negara sesuai bukti tagihan riil.',
      explanation: 'Tepat. Pengeluaran negara berbasis prinsip at cost (riil), sehingga dana sisa tetap milik negara.',
    },
    distractors: [
      { text: 'Membagi rata selisihnya kepada tim perjalanan karena pagu anggaran telah disetujui.', explanation: 'Pagu maksimal bukan hak pribadi yang bebas dibagi apabila realisasi riilnya lebih rendah.' },
      { text: 'Meminta pihak hotel menerbitkan kuitansi sebesar pagu maksimal agar pas.', explanation: 'Tindakan mark-up kuitansi termasuk tindak pidana korupsi dan pemalsuan bukti.' },
      { text: 'Memperpanjang masa tinggal pribadi satu malam lagi supaya anggaran terserap penuh.', explanation: 'Penggunaan hari dinas untuk rekreasi pribadi menyalahgunakan uang negara.' },
      { text: 'Menyimpan selisih dana tersebut di dompet bendahara untuk kas rapat tak terduga.', explanation: 'Dana sisa wajib disetor ke rekening kas negara/daerah secara resmi.' },
    ],
    detailedExplanation:
      'Pengelolaan biaya perjalanan dinas pemerintah menggunakan bukti pengeluaran sah (at cost). Kelebihan pencairan uang muka wajib disetor kembali ke kas negara.',
    underlyingConcept: 'Akuntabilitas perjalanan dinas dan pengembalian sisa uang negara.',
    quickTip: 'Uang sisa perjalanan dinas berdasarkan kuitansi riil WAJIB dikembalikan ke kas negara.',
  },
  {
    id: 'twk5-049',
    category: 'TWK',
    subcategory: 'Integritas',
    difficulty: 'Mahir',
    prompt:
      'Dalam proses rekrutmen calon pegawai kontrak di unit Anda, salah satu anggota panitia mengungkap secara rahasia kisi-kisi wawancara internal kepada calon pelamar tertentu. Jika Anda mengetahui hal ini, tindakan yang paling berintegritas adalah...',
    correct: {
      text: 'Segera melaporkan dugaan pelanggaran kepada ketua panitia/pejabat berwenang agar soal diganti dan seleksi tetap adil.',
      explanation: 'Tepat. Tindakan cepat menyelamatkan kesetaraan peluang seluruh pelamar serta integritas lembaga.',
    },
    distractors: [
      { text: 'Diam saja karena merasa pelamar itu memang memiliki latar belakang pendidikan baik.', explanation: 'Kecurangan seleksi merampas hak pelamar lain yang berkompetisi secara jujur.' },
      { text: 'Membagikan juga pertanyaan wawancara ke pelamar pilihan Anda supaya dianggap impas.', explanation: 'Membalas kecurangan dengan kecurangan menghancurkan keseluruhan sistem seleksi.' },
      { text: 'Menunggu hingga pelamar tersebut dinyatakan lolos baru memberi tahu atasan.', explanation: 'Menunggu setelah pengumuman menimbulkan kerugian administratif dan sengketa hukum.' },
      { text: 'Meminta pelamar itu tidak masuk kerja di hari pertama sebagai hukuman pribadi.', explanation: 'Pelanggaran integritas harus ditangani secara prosedural sebelum kelulusan ditetapkan.' },
    ],
    detailedExplanation:
      'Integritas seleksi aparatur menentukan mutu birokrasi jangka panjang. Intervensi cepat saat penyingkapan rahasia terdeteksi mencegah kecacatan hasil seleksi.',
    underlyingConcept: 'Menjaga fairness dan kerahasiaan proses seleksi SDM publik.',
    quickTip: 'Jika ada penyalahgunaan kerahasiaan tes/seleksi: lapor cepat ke penanggung jawab agar materi diganti sebelum ujian.',
  },
  {
    id: 'twk5-050',
    category: 'TWK',
    subcategory: 'Integritas',
    difficulty: 'Menengah',
    prompt:
      'Makna semboyan antikorupsi "Berani" dalam praktik kerja ASN sehari-hari paling tepat diwujudkan melalui tindakan...',
    correct: {
      text: 'Menolak segala bentuk suap dan menyampaikan fakta ketidaksesuaian prosedur meski menghadapi tekanan pihak berpengaruh.',
      explanation: 'Tepat. Keberanian moral menegakkan aturan di bawah tekanan adalah perwujudan integritas sejati.',
    },
    distractors: [
      { text: 'Mengambil keputusan proyek strategis tanpa membaca peraturan terkait demi kecepatan.', explanation: 'Tindakan gegabah melanggar aturan bukan keberanian terpuji, melainkan kecerobohan.' },
      { text: 'Menegur masyarakat pengguna layanan dengan suara keras bila lupa membawa fotokopi KTP.', explanation: 'Bersikap kasar kepada warga bertentangan dengan keramahan pelayanan publik.' },
      { text: 'Menolak bekerja sama dengan unit lain yang memiliki gaya kerja berbeda.', explanation: 'Eksklusivitas menghambat kinerja organisasi dan jejaring kerja.' },
      { text: 'Mengubah ketentuan SOP secara sepihak tanpa persetujuan pimpinan unit.', explanation: 'Pembaruan SOP tetap harus melalui pembahasan dan pengesahan resmi.' },
    ],
    detailedExplanation:
      'Nilai keberanian dalam integritas bukan bermakna arogan atau gegabah, melainkan keteguhan moral melawan penyimpangan dan berani mempertanggungjawabkan kebenaran.',
    underlyingConcept: 'Keberanian moral dalam penegakan prinsip antikorupsi.',
    quickTip: 'Berani = teguh menjaga aturan dan menolak penyimpangan meski berisiko tidak populer.',
  },
  {
    id: 'twk5-051',
    category: 'TWK',
    subcategory: 'Integritas',
    difficulty: 'Lanjutan',
    prompt:
      'Anda melihat kepala unit kerja sering menggunakan fasilitas cetak, kertas, dan mesin fotokopi kantor dalam jumlah besar untuk mencetak brosur usaha pribadi keluarganya. Sikap Anda yang paling bijak dan berintegritas adalah...',
    correct: {
      text: 'Mengingatkan secara santun dan tertutup bahwa barang habis pakai kantor khusus tugas dinas, atau menyampaikannya ke pengawas internal bila berlanjut.',
      explanation: 'Tepat. Pendekatan persuasif menjaga marwah komunikasi kerja sambil tetap menjaga akuntabilitas aset negara.',
    },
    distractors: [
      { text: 'Ikut mencetak tugas kuliah adik Anda di kantor mumpung atasan juga melakukannya.', explanation: 'Pelanggaran atasan tidak pernah membenarkan penyimpangan serupa oleh staf.' },
      { text: 'Mengunci ruang arsip agar atasan tidak dapat memakai mesin cetak tanpa alasan jelas.', explanation: 'Penghalangan sepihak memicu konflik tanpa edukasi etika yang konstruktif.' },
      { text: 'Membiarkannya karena nilai kertas dianggap jauh lebih kecil daripada anggaran proyek besar.', explanation: 'Korupsi kecil yang dibiarkan menormalisasi pengabaian aturan aset publik.' },
      { text: 'Memotret meja kerja atasan dan menyebarkannya ke forum alumni perguruan tinggi.', explanation: 'Publikasi internal secara sembarangan melanggar etika penyelesaian jalur pengawasan.' },
    ],
    detailedExplanation:
      'Penyalahgunaan barang persediaan kantor untuk bisnis pribadi tetap melanggar aturan barang milik negara. Penyelesaian berjenjang (ingatkan santun -> pengawasan internal) paling tepat secara etik.',
    underlyingConcept: 'Menjaga integritas pengelolaan barang habis pakai dan etika pelaporan berjenjang.',
    quickTip: 'Ingatkan santun secara pribadi dulu; eskalasi ke pengawas internal jika tetap diabaikan.',
  },
  {
    id: 'twk5-052',
    category: 'TWK',
    subcategory: 'Integritas',
    difficulty: 'Pemula',
    prompt:
      'Dalam perspektif etika publik, alasan utama mengapa seorang pegawai dilarang menerima uang ucapan terima kasih meskipun masyarakat memberikannya dengan ikhlas adalah...',
    correct: {
      text: 'Pelayanan publik sudah dibiayai gaji dari negara sehingga penerimaan tambahan menciptakan ketimpangan layanan.',
      explanation: 'Tepat. Jika tip menjadi kebiasaan, masyarakat yang mampu memberi uang akan diistimewakan dibanding warga kecil.',
    },
    distractors: [
      { text: 'Uang tunai berbentuk kertas rawan rusak terkena air saat disimpan di saku seragam.', explanation: 'Alasan teknis tidak menyentuh prinsip keadilan dan integritas aparatur.' },
      { text: 'Penerimaan uang tip mengurangi jumlah pengunjung di loket antrean pagi hari.', explanation: 'Pelayanan gratis tanpa imbalan bertujuan menjamin kesetaraan hak warga.' },
      { text: 'Negara belum memiliki aturan yang mengatur format kuitansi tanda terima ucapan.', explanation: 'Larangan gratifikasi/pungutan jelas termuat dalam kode etik dan UU Tipikor.' },
      { text: 'Petugas sudah memiliki tabungan pribadi yang melimpah sebelum diangkat menjadi ASN.', explanation: 'Standar integritas berlaku bagi semua aparatur tanpa memandang kekayaan pribadi.' },
    ],
    detailedExplanation:
      'Pelayanan negara adalah hak warga yang sudah dibayar melalui pajak. Mengizinkan "uang terima kasih" membuka pintu diskriminasi layanan antara pemohon kaya dan kurang mampu.',
    underlyingConcept: 'Prinsip layanan tanpa imbalan (zero tipping / zero gratification).',
    quickTip: 'Tolak "uang terima kasih" dengan senyum dan tegaskan layanan ini gratis bagi seluruh warga.',
  },
  {
    id: 'twk5-053',
    category: 'TWK',
    subcategory: 'Integritas',
    difficulty: 'Lanjutan',
    prompt:
      'Perilaku seorang aparatur yang bekerja keras hanya ketika berada di bawah pantauan CCTV atau saat atasan hadir di ruangan menunjukkan lemahnya nilai...',
    correct: {
      text: 'Kejujuran batin dan integritas diri yang mandiri tanpa bergantung pengawasan luar.',
      explanation: 'Tepat. Integritas sejati diuji oleh bagaimana seseorang bertindak saat tidak ada satu pun pengawas yang melihat.',
    },
    distractors: [
      { text: 'Kemampuan mengoperasikan sistem kamera pengawas digital di lingkungan kantor.', explanation: 'Persoalannya adalah etos kerja batin, bukan keterampilan teknis perangkat.' },
      { text: 'Keterampilan membangun komunikasi santai dengan pimpinan saat makan siang.', explanation: 'Kepercayaan dibangun dari kinerja konsisten, bukan basa-basi saat pimpinan hadir.' },
      { text: 'Kesiapan mengikuti kompetisi inovasi pegawai teladan di akhir tahun anggaran.', explanation: 'Konsistensi kerja adalah kewajiban harian, bukan sekadar kejar penghargaan.' },
      { text: 'Ketaatan terhadap aturan pemakaian seragam dinas harian setiap hari kerja.', explanation: 'Seragam fisik tidak menjamin kesungguhan produktivitas kerja.' },
    ],
    detailedExplanation:
      'Kualitas karakter ASN teruji ketika bekerja sepenuh hati baik saat diawasi maupun ketika bekerja mandiri tanpa pengawasan langsung pimpinan.',
    underlyingConcept: 'Konsistensi etos kerja dan pengawasan diri (self-integrity).',
    quickTip: 'Integritas = tetap jujur dan produktif meski tidak diawasi atasan atau CCTV.',
  },
  {
    id: 'twk5-054',
    category: 'TWK',
    subcategory: 'Integritas',
    difficulty: 'Mahir',
    prompt:
      'Sebuah peraturan baru di tahun 2026 menghapus izin cetak sertifikat luring dan menggantinya lewat verifikasi kode QR digital resmi untuk menghindari pemalsuan. Namun masih ada calo yang menawarkan cetak cepat berbayar di luar gedung. Respons tepat unit berintegritas adalah...',
    correct: {
      text: 'Mengedukasi masyarakat secara terbuka bahwa layanan sertifikat 100% digital, gratis, dan dapat diverifikasi mandiri via QR.',
      explanation: 'Tepat. Literasi publik yang transparan memutus mata rantai percaloan secara efektif.',
    },
    distractors: [
      { text: 'Membiarkan calo beroperasi di luar pagar kantor karena bukan berada di wilayah wewenang loket.', explanation: 'Keberadaan calo di sekitar gerbang mencoreng citra pelayanan dan merugikan masyarakat.' },
      { text: 'Membuka layanan cetak cepat berbayar internal untuk menyaingi tarif calo luar.', explanation: 'Pungutan di luar tarif resmi negara (PNBP) melanggar hukum.' },
      { text: 'Mengembalikan sistem sertifikat menjadi kertas biasa agar warga tidak bingung memindai QR.', explanation: 'Kemunduran ke sistem rentan palsu melemahkan reformasi integritas digital.' },
      { text: 'Membatasi jam unduh sertifikat hanya untuk pemohon yang memakai jasa pendamping.', explanation: 'Sistem digital wajib terbuka mudah diakses secara mandiri oleh pemohon.' },
    ],
    detailedExplanation:
      'Pemberantasan calo membutuhkan kombinasi sistem digital transparan, informasi biaya resmi (nol rupiah / PNBP jelas), serta edukasi proaktif di titik kedatangan warga.',
    underlyingConcept: 'Pencegahan percaloan melalui keterbukaan sistem digital.',
    quickTip: 'Putus praktik calo dengan transparansi jalur resmi, kemudahan mandiri, dan sosialisasi jelas.',
  },
  {
    id: 'twk5-055',
    category: 'TWK',
    subcategory: 'Integritas',
    difficulty: 'Menengah',
    prompt:
      'Apa dampak jangka panjang paling merusak apabila tindakan korupsi ringan—seperti mempercepat berkas karena kerabat atau memanipulasi jam lembur—dibiarkan terjadi terus-menerus dalam organisasi?',
    correct: {
      text: 'Terciptanya budaya permisif terhadap kecurangan yang mengikis kepercayaan publik dan merusak sistem merit.',
      explanation: 'Tepat. Toleransi terhadap pelanggaran kecil menurunkan standar etik seluruh organisasi dan melegitimasi korupsi lebih besar.',
    },
    distractors: [
      { text: 'Anggaran tunjangan daerah langsung meningkat dua kali lipat secara otomatis.', explanation: 'Kecurangan justru memboroskan keuangan negara dan merugikan efisiensi layanan.' },
      { text: 'Masyarakat menjadi lebih jarang datang ke gedung pelayanan pemerintahan.', explanation: 'Warga tetap membutuhkan layanan dasar, namun mengalami ketidakadilan.' },
      { text: 'Kualitas perangkat keras komputer di ruangan kerja menjadi lebih cepat rusak.', explanation: 'Kerusakan utama menimpa budaya moral dan kepercayaan masyarakat.' },
      { text: 'Jumlah pelamar seleksi CPNS di instansi tersebut berkurang karena gaji dianggap kecil.', explanation: 'Penurunan reputasi disebabkan krisis kepercayaan integritas, bukan sekadar gaji.' },
    ],
    detailedExplanation:
      'Seperti teori jendela pecah (broken windows), penyimpangan kecil yang dianggap lumrah akan menormalisasi pelanggaran berat serta menghancurkan kepercayaan publik.',
    underlyingConcept: 'Dampak normalisasi kecurangan kecil terhadap budaya integritas organisasi.',
    quickTip: 'Pelanggaran kecil yang dibiarkan menjadi pintu masuk kerusakan budaya kerja bersih.',
  },
  {
    id: 'twk5-056',
    category: 'TWK',
    subcategory: 'Integritas',
    difficulty: 'Lanjutan',
    prompt:
      'Sebelum menandatangani berita acara serah terima pekerjaan renovasi puskesmas, pejabat pembuat komitmen menemukan spesifikasi ketebalan keramik belum sesuai kontrak meskipun tampilannya tampak rapi. Tindakan berintegritasnya adalah...',
    correct: {
      text: 'Menahan penandatanganan berita acara sampai rekanan memperbaiki kekurangan sesuai spesifikasi kontrak.',
      explanation: 'Tepat. Ketegasan memverifikasi mutu fisik menjamin uang rakyat menghasilkan fasilitas publik yang aman dan tahan lama.',
    },
    distractors: [
      { text: 'Tetap menandatangani berita acara agar realisasi serapan anggaran triwulan mencapai target 100%.', explanation: 'Mengejar target serapan seremonial dengan mengorbankan mutu konstruksi membahayakan publik.' },
      { text: 'Memotong pembayaran sedikit lalu membagikan selisih potongan untuk kas internal unit.', explanation: 'Pemotongan informal di luar mekanisme denda resmi tidak sah secara hukum.' },
      { text: 'Meminta staf administrasi saja yang menandatangani berita acara atas namanya.', explanation: 'Pengalihan tanda tangan tanggung jawab kontrak melanggar prosedur pengadaan.' },
      { text: 'Menerima pekerjaan saat ini dengan syarat vendor menjanjikan bonus pengecatan ruang rapat.', explanation: 'Tukar tambah di luar kontrak mengaburkan pelanggaran spesifikasi utama.' },
    ],
    detailedExplanation:
      'Pengawasan mutu barang dan jasa pemerintah menuntut kejujuran verifikasi fisik sebelum pencairan anggaran. Kompromi spesifikasi berpotensi menjadi temuan kerugian negara.',
    underlyingConcept: 'Integritas pemeriksaan mutu barang/jasa sebelum serah terima resmi.',
    quickTip: 'Tolak menandatangani BAST jika spesifikasi riil di lapangan belum sesuai kontrak.',
  },

  // ================= BELA NEGARA (Bagian 1 — 14 Soal: twk5-057 .. twk5-070) =================
  {
    id: 'twk5-057',
    category: 'TWK',
    subcategory: 'Bela Negara',
    difficulty: 'Lanjutan',
    prompt:
      'Serangan peretasan dan pencurian data kependudukan digital pada portal layanan pemerintahan (SPBE) termasuk kategori ancaman terhadap negara yang bersifat...',
    correct: {
      text: 'Ancaman non-militer di ranah siber yang memerlukan kesiapsiagaan literasi keamanan digital aparatur.',
      explanation: 'Tepat. Keamanan data nasional adalah kedaulatan negara di ruang siber yang menuntut disiplin prosedur teknologi oleh seluruh ASN.',
    },
    distractors: [
      { text: 'Ancaman militer konvensional yang hanya ditangani melalui pengerahan pasukan tempur.', explanation: 'Pertahanan siber bersifat non-militer dan membutuhkan keterlibatan lintas lembaga sipil.' },
      { text: 'Gangguan teknis biasa yang tidak berkaitan dengan kepentingan kedaulatan negara.', explanation: 'Peretasan atau paparan tidak sah data publik strategis dapat mengganggu stabilitas ekonomi, layanan, dan kepercayaan warga.' },
      { text: 'Konflik perbatasan darat yang diselesaikan melalui penutupan jalur perdagangan laut.', explanation: 'Ranah siber menembus batas geografis fisik sehingga butuh sistem pengamanan siber.' },
      { text: 'Masalah pribadi pengguna aplikasi tanpa keterlibatan pengamanan infrastruktur publik.', explanation: 'Instansi penyelenggara wajib mengamankan infrastruktur data sesuai standar BSSN.' },
    ],
    detailedExplanation:
      'Sistem Pertahanan dan Keamanan Rakyat Semesta (Sishankamrata) menghadapi ancaman hibrida dan siber. Bagi ASN 2026–2027, menjaga kata sandi, memakai autentikasi ganda, dan mewaspadai phishing adalah bela negara nyata.',
    underlyingConcept: 'Ancaman non-militer dan ketahanan siber dalam konsep Bela Negara modern.',
    quickTip: 'Serangan siber/disinformasi/pinjol/narkoba = ancaman non-militer yang wajib dilawan ASN sesuai profesinya.',
  },
  {
    id: 'twk5-058',
    category: 'TWK',
    subcategory: 'Bela Negara',
    difficulty: 'Pemula',
    prompt:
      'Dasar konstitusional UUD NRI Tahun 1945 Pasal 27 Ayat (3) menegaskan bahwa setiap warga negara Indonesia memiliki kedudukan...',
    correct: {
      text: 'Berhak dan wajib ikut serta dalam upaya pembelaan negara sesuai kemampuan dan profesinya.',
      explanation: 'Tepat. Pasal 27 Ayat (3) memosisikan bela negara sebagai hak sekaligus kewajiban seluruh warga negara, bukan hanya militer.',
    },
    distractors: [
      { text: 'Diwajibkan menempuh pendidikan kemiliteran bersenjata selama lima tahun penuh.', explanation: 'UU Pengelolaan Sumber Daya Nasional (PSDN) menegaskan komponen cadangan bersifat sukarela serta bela negara meliputi pengabdian profesi.' },
      { text: 'Diberikan kebebasan memilih ikut membela negara atau membantu pihak asing.', explanation: 'Kesetiaan warga negara tetap tertuju kepada kedaulatan NKRI.' },
      { text: 'Pembelaan negara sepenuhnya diserahkan kepada prajurit TNI tanpa peran warga sipil.', explanation: 'Pasal 27 Ayat (3) dan Pasal 30 menegaskan keterlibatan seluruh warga negara.' },
      { text: 'Hanya berlaku bagi warga negara laki-laki yang berusia di atas dua puluh lima tahun.', explanation: 'Hak dan kewajiban bela negara berlaku setara bagi setiap warga negara.' },
    ],
    detailedExplanation:
      'Pasal 27 Ayat (3) UUD 1945 menyatakan "Setiap warga negara berhak dan wajib ikut serta dalam upaya pembelaan negara." Implementasinya bagi ASN terwujud lewat pengabdian sesuai keahlian profesi.',
    underlyingConcept: 'Landasan konstitusional Bela Negara Pasal 27 Ayat (3) UUD 1945.',
    quickTip: 'Pasal 27(3) = Pembelaan negara (luas/sipil & profesi); Pasal 30(1) = Pertahanan & keamanan negara.',
  },
  {
    id: 'twk5-059',
    category: 'TWK',
    subcategory: 'Bela Negara',
    difficulty: 'Menengah',
    prompt:
      'Di tengah maraknya penipuan daring, pinjaman ilegal, dan judi online yang melemahkan ketahanan ekonomi keluarga, bentuk bela negara yang paling relevan dilakukan oleh seorang ASN penyuluh masyarakat adalah...',
    correct: {
      text: 'Aktif memberikan edukasi literasi keuangan serta keamanan digital agar warga tidak terjerat kejahatan siber.',
      explanation: 'Tepat. Melindungi ketahanan sosial-ekonomi keluarga masyarakat melalui keahlian profesi adalah bela negara sipil paling nyata.',
    },
    distractors: [
      { text: 'Membentuk tim razia pribadi untuk menyita ponsel warga desa tanpa surat resmi.', explanation: 'Penindakan hukum adalah wewenang aparat penegak hukum, bukan tindakan main hakim sendiri.' },
      { text: 'Membiarkan kasus tersebut karena dianggap pilihan pribadi masing-masing warga.', explanation: 'Dampak kemiskinan dan kriminalitas akibat judi online mengancam ketahanan sosial bersama.' },
      { text: 'Menghapus seluruh akses internet di balai desa agar warga tidak memakai ponsel.', explanation: 'Menghapus internet menghambat akses pendidikan serta ekonomi produktif warga.' },
      { text: 'Hanya menasihati anggota keluarga inti sendiri dan mengabaikan warga binaan.', explanation: 'ASN memiliki tanggung jawab pengabdian langsung bagi masyarakat luas.' },
    ],
    detailedExplanation:
      'Lima nilai dasar Bela Negara meliputi cinta tanah air, sadar berbangsa dan bernegara, setia pada Pancasila, rela berkorban, serta memiliki kemampuan awal bela negara sesuai peran profesinya.',
    underlyingConcept: 'Pengabdian sesuai profesi ASN menghadapi ancaman ekonomi-sosial digital.',
    quickTip: 'Bela negara ASN = menjaga ketahanan masyarakat sesuai bidang keahlian masing-masing.',
  },
  {
    id: 'twk5-060',
    category: 'TWK',
    subcategory: 'Bela Negara',
    difficulty: 'Lanjutan',
    prompt:
      'Sebuah pesan berantai di grup warga mengklaim pemerintah pusat akan menghapus seluruh subsidi pupuk bulan depan tanpa menyertakan tautan resmi `.go.id`, sehingga memicu kepanikan petani. Tindakan bela negara berbasis nilai kesadaran berbangsa yang tepat adalah...',
    correct: {
      text: 'Memverifikasi informasi ke portal resmi kementerian terkait lalu membantu meluruskan fakta secara tenang.',
      explanation: 'Tepat. Menghentikan rantai disinformasi menjaga stabilitas sosial dan kepercayaan warga terhadap negara.',
    },
    distractors: [
      { text: 'Meneruskan pesan tersebut dengan tambahan catatan "sekadar untuk jaga-jaga".', explanation: 'Menyebarkan berita belum terverifikasi mempercepat kepanikan publik.' },
      { text: 'Menuduh seluruh anggota grup sebagai penyebar berita bohong di hadapan warga.', explanation: 'Pendekatan edukatif faktual lebih efektif meredam kepanikan dibanding menuduh.' },
      { text: 'Keluar dari semua grup warga agar tidak lagi membaca kabar apa pun.', explanation: 'Sikap pasif membiarkan masyarakat terpapar disinformasi tanpa pencerahan.' },
      { text: 'Membeli stok pupuk dalam jumlah berlebih untuk dijual kembali saat harga naik.', explanation: 'Spekulasi penimbunan merugikan petani kecil dan melanggar hukum distribusi.' },
    ],
    detailedExplanation:
      'Perang informasi dan disinformasi merupakan tantangan nyata ketahanan nasional. Kemampuan saring sebelum sharing serta rujukan ke sumber resmi (.go.id) memperkuat pertahanan non-militer.',
    underlyingConcept: 'Kesiapsiagaan melawan hoaks demi stabilitas sosial dan ketahanan nasional.',
    quickTip: 'Cek fakta ke portal .go.id -> hentikan rantai hoaks -> edukasi secara sejuk.',
  },
  {
    id: 'twk5-061',
    category: 'TWK',
    subcategory: 'Bela Negara',
    difficulty: 'Menengah',
    prompt:
      'Dalam sistem pertahanan dan keamanan rakyat semesta (Sishankamrata) menurut Pasal 30 Ayat (2) UUD NRI Tahun 1945, kedudukan Tentara Nasional Indonesia dan Kepolisian Negara Republik Indonesia adalah sebagai...',
    correct: {
      text: 'Kekuatan utama, sedangkan rakyat berperan sebagai kekuatan pendukung.',
      explanation: 'Tepat. Pasal 30 Ayat (2) menegaskan TNI dan Polri sebagai kekuatan utama pertahanan/keamanan, sementara rakyat sebagai kekuatan pendukung.',
    },
    distractors: [
      { text: 'Kekuatan pendukung, sedangkan seluruh organisasi kemasyarakatan sebagai kekuatan utama.', explanation: 'Posisi tersebut terbalik dengan bunyi eksplisit Pasal 30 Ayat (2) UUD 1945.' },
      { text: 'Satu-satunya unsur pertahanan sehingga masyarakat tidak diperkenankan berpartisipasi.', explanation: 'Konsep semesta melibatkan seluruh rakyat sebagai kekuatan pendukung.' },
      { text: 'Lembaga penentu kebijakan ekonomi moneter dan perbankan di tingkat daerah.', explanation: 'Tugas TNI adalah pertahanan negara dan Polri menjaga keamanan serta ketertiban masyarakat.' },
      { text: 'Kekuatan cadangan yang hanya bertugas di luar wilayah kedaulatan negara.', explanation: 'Tugas utama TNI menjaga kedaulatan dan keutuhan wilayah NKRI.' },
    ],
    detailedExplanation:
      'Pasal 30 Ayat (2) UUD 1945 menyatakan usaha pertahanan dan keamanan negara dilaksanakan melalui sistem pertahanan dan keamanan rakyat semesta oleh TNI dan Polri sebagai kekuatan utama, dan rakyat sebagai kekuatan pendukung.',
    underlyingConcept: 'Struktur Sishankamrata dalam Pasal 30 UUD 1945.',
    quickTip: 'TNI & Polri = Kekuatan Utama; Rakyat = Kekuatan Pendukung.',
  },
  {
    id: 'twk5-062',
    category: 'TWK',
    subcategory: 'Bela Negara',
    difficulty: 'Lanjutan',
    prompt:
      'Dokter muda penugasan khusus tetap siaga menjaga layanan kesehatan ibu dan anak di puskesmas daerah terdampak erupsi gunung berapi dengan menerapkan prosedur evakuasi medis tepat waktu. Tindakan ini mencerminkan nilai bela negara yaitu...',
    correct: {
      text: 'Memiliki kemampuan awal bela negara serta kerelaan berkorban melindungi keselamatan jiwa warga bangsa.',
      explanation: 'Tepat. Kesiapsiagaan fisik, mental, dan keahlian medis saat bencana merupakan bela negara kemanusiaan yang vital.',
    },
    distractors: [
      { text: 'Mencari dokumentasi dramatis untuk meningkatkan jumlah pengikut pribadi di media sosial.', explanation: 'Tindakan profesional dokter berfokus menyelamatkan nyawa pasien dengan terukur.' },
      { text: 'Mengabaikan keselamatan diri sendiri tanpa mematuhi arahan zona bahaya resmi.', explanation: 'Penyelamatan warga harus tetap memperhitungkan protokol zona aman BNPB/PVMBG.' },
      { text: 'Menuntut kenaikan insentif mendadak sebelum bersedia melakukan pertolongan darurat.', explanation: 'Pelayanan kemanusiaan darurat mengutamakan penyelamatan nyawa terlebih dahulu.' },
      { text: 'Menutup puskesmas sejak status waspada awal meski pasien kritis membutuhkan pertolongan.', explanation: 'Pengosongan tanpa mekanisme rujukan mengancam keselamatan pasien darurat.' },
    ],
    detailedExplanation:
      'Kesiapsiagaan penanggulangan bencana oleh tenaga medis, guru, dan relawan sipil merupakan pilar kemampuan awal bela negara baik secara psikis maupun fisik.',
    underlyingConcept: 'Kemampuan awal bela negara dan pengabdian kemanusiaan dalam bencana.',
    quickTip: 'Siaga profesi melindungi warga saat krisis/bencana = kemampuan awal bela negara + rela berkorban.',
  },
  {
    id: 'twk5-063',
    category: 'TWK',
    subcategory: 'Bela Negara',
    difficulty: 'Menengah',
    prompt:
      'Salah satu alasan strategis pemerintah memperkuat ketahanan pangan lokal (seperti sagu, singkong, jagung, serta padi berbasis wilayah) sebagai agenda bela negara non-militer adalah...',
    correct: {
      text: 'Mengurangi kerentanan ketergantungan impor pangan ketika terjadi krisis pasokan maupun geopolitik global.',
      explanation: 'Tepat. Kedaulatan pangan menjamin kelangsungan hidup rakyat tanpa mudah ditekan oleh guncangan pasar dunia.',
    },
    distractors: [
      { text: 'Mewajibkan seluruh masyarakat meninggalkan konsumsi beras dalam satu malam.', explanation: 'Diversifikasi pangan dilakukan bertahap sesuai potensi sumber daya daerah.' },
      { text: 'Menutup seluruh sektor perikanan laut dan peternakan domestik.', explanation: 'Ketahanan pangan mengintegrasikan hasil tani, laut, dan ternak nasional.' },
      { text: 'Menghapus peran petani kecil dan mengalihkan seluruh lahan kepada perusahaan asing.', explanation: 'Kedaulatan pangan justru mengutamakan penguatan petani dalam negeri.' },
      { text: 'Meningkatkan harga pangan lokal agar setara dengan barang mewah impor.', explanation: 'Ketahanan pangan menuntut ketersediaan pangan bergizi yang terjangkau bagi rakyat.' },
    ],
    detailedExplanation:
      'Di tengah ketidakpastian rantai pasok global 2026–2027, diversifikasi dan kemandirian pangan berbasis sumber daya lokal menjadi perisai penting stabilitas nasional.',
    underlyingConcept: 'Ketahanan pangan dan kedaulatan ekonomi sebagai pertahanan non-militer.',
    quickTip: 'Kemandirian pangan = ketahanan hidup bangsa dari ketergantungan krisis luar.',
  },
  {
    id: 'twk5-064',
    category: 'TWK',
    subcategory: 'Bela Negara',
    difficulty: 'Lanjutan',
    prompt:
      'Manakah tindakan sehari-hari berikut yang paling mencerminkan nilai "Setia pada Pancasila sebagai Ideologi Negara" dalam konteks bela negara?',
    correct: {
      text: 'Menolak segala upaya mengganti dasar negara serta aktif menjaga toleransi dan keadilan di lingkungan kerja.',
      explanation: 'Tepat. Kesetiaan ideologis tidak cukup diucapkan, melainkan diamalkan lewat penolakan paham pemecah belah dan praktik adil.',
    },
    distractors: [
      { text: 'Mengoleksi lambang garuda berukuran besar tanpa mau bekerja sama dengan rekan berbeda agama.', explanation: 'Kesetiaan simbolik tanpa pengamalan sikap toleran tidak mencerminkan nilai Pancasila.' },
      { text: 'Menerima segala ideologi asing yang menawarkan keuntungan materi cepat bagi kelompok tertentu.', explanation: 'Pancasila adalah dasar negara final yang wajib dijaga keluhurannya.' },
      { text: 'Mengucilkan rekan yang pernah menyampaikan pertanyaan kritis mengenai kebijakan daerah.', explanation: 'Dialog kritis demokratis yang santun tetap merupakan bagian sila ke-4.' },
      { text: 'Menghafal pembukaan UUD 1945 tetapi tetap mempraktikkan diskriminasi di loket pelayanan.', explanation: 'Diskriminasi layanan bertentangan langsung dengan Sila ke-2 dan ke-5 Pancasila.' },
    ],
    detailedExplanation:
      'Kesetiaan pada Pancasila sebagai nilai ke-3 Bela Negara melindungi bangsa dari infiltrasi ideologi intoleran, ekstremisme, dan praktik ketidakadilan.',
    underlyingConcept: 'Nilai Bela Negara: Setia pada Pancasila sebagai ideologi bangsa.',
    quickTip: 'Kesetiaan ideologi terlihat pada konsistensi sikap toleran, adil, dan menjaga konsensus bangsa.',
  },
  {
    id: 'twk5-065',
    category: 'TWK',
    subcategory: 'Bela Negara',
    difficulty: 'Pemula',
    prompt:
      'Menjaga kelestarian hutan bakau di kawasan pesisir bersama masyarakat nelayan merupakan perwujudan nilai cinta tanah air dalam bela negara karena...',
    correct: {
      text: 'Melindungi wilayah daratan dari abrasi sekaligus menjaga ruang hidup dan mata pencaharian warga.',
      explanation: 'Tepat. Ekosistem pesisir yang lestari mencegah hilangnya daratan pulau terluar dan menopang ekonomi rakyat.',
    },
    distractors: [
      { text: 'Menutup akses melaut bagi seluruh perahu nelayan tradisional sepanjang tahun.', explanation: 'Konservasi mangrove justru mendukung pemijahan ikan bagi kesejahteraan nelayan.' },
      { text: 'Membuat wisatawan mancanegara takut mendekati kawasan pantai Indonesia.', explanation: 'Ekowisata mangrove yang terjaga justru menarik minat wisata berkelanjutan.' },
      { text: 'Mengganti fungsi seluruh tambak rakyat menjadi kawasan industri berat.', explanation: 'Konservasi berfokus pada keseimbangan ekologi dan ekonomi warga lokal.' },
      { text: 'Menghilangkan tanggung jawab pemerintah daerah terhadap pengelolaan lingkungan hidup.', explanation: 'Keterlibatan warga memperkuat program pelestarian lingkungan bersama pemerintah.' },
    ],
    detailedExplanation:
      'Cinta tanah air mencakup merawat ruang hidup, lingkungan, dan keutuhan wilayah ekologis Indonesia demi generasi mendatang.',
    underlyingConcept: 'Cinta tanah air dan ketahanan ekologi wilayah NKRI.',
    quickTip: 'Merawat lingkungan dan wilayah pesisir = menjaga ruang hidup bangsa Indonesia.',
  },
  {
    id: 'twk5-066',
    category: 'TWK',
    subcategory: 'Bela Negara',
    difficulty: 'Mahir',
    prompt:
      'Ketika seorang pegawai menerima surel mencurigakan mengatasnamakan admin sistem kepegawaian yang meminta OTP login portal layanan data warga, langkah bela negara di bidang keamanan informasi yang paling tepat adalah...',
    correct: {
      text: 'Tidak memberikan OTP, memverifikasi ke tim CSIRT/TI resmi, dan melaporkannya agar rekan lain terlindungi dari serangan phishing.',
      explanation: 'Tepat. Waspada rekayasa sosial dan pelaporan cepat insiden siber mencegah peretasan jaringan pemerintahan.',
    },
    distractors: [
      { text: 'Mengirimkan kode OTP terlebih dahulu asalkan pengirim mengaku dari kantor pusat.', explanation: 'Kode OTP bersifat rahasia mutlak dan tidak pernah diminta admin TI resmi.' },
      { text: 'Membuka tautan di ponsel pribadi untuk mengecek tampilan formulir tersebut.', explanation: 'Mengklik tautan phishing berisiko mengunduh perangkat lunak perusak.' },
      { text: 'Langsung menghapus surel diam-diam tanpa melapor ke tim keamanan sistem kantor.', explanation: 'Melapor ke tim TI memungkinkan pemblokiran domain berbahaya bagi seluruh pegawai.' },
      { text: 'Membagikan tangkapan layar berikut tautannya di status media sosial publik.', explanation: 'Membagikan tautan berbahaya ke publik justru memperluas risiko klik oleh orang lain.' },
    ],
    detailedExplanation:
      'Kesadaran keamanan siber (cyber hygiene) bagi setiap aparatur negara merupakan garis pertahanan terdepan mencegah penyalahgunaan data strategis pemerintahan.',
    underlyingConcept: 'Keamanan informasi SPBE dan respons insiden phishing.',
    quickTip: 'Tolak bagi OTP/password -> jangan klik tautan -> lapor CSIRT/TI resmi.',
  },
  {
    id: 'twk5-067',
    category: 'TWK',
    subcategory: 'Bela Negara',
    difficulty: 'Lanjutan',
    prompt:
      'Mengapa kesadaran berbangsa dan bernegara menuntut kita mengutamakan kepentingan keselamatan serta ketertiban umum di atas kepentingan pribadi atau kelompok?',
    correct: {
      text: 'Karena kelangsungan negara yang aman dan tertib menjadi prasyarat terjaminnya hak seluruh warga termasuk diri sendiri.',
      explanation: 'Tepat. Ketika kepentingan bersama dijaga, setiap individu ikut menikmati stabilitas hukum dan kesejahteraan.',
    },
    distractors: [
      { text: 'Agar hak pribadi seluruh warga sepenuhnya dihapus dan diambil alih pemerintah.', explanation: 'Negara hukum Indonesia tetap melindungi hak asasi pribadi warga negara secara seimbang.' },
      { text: 'Supaya seluruh perbedaan pendapat antarwarga dilarang secara mutlak di ruang publik.', explanation: 'Perbedaan pendapat tetap dihormati sepanjang disampaikan secara tertib dan damai.' },
      { text: 'Untuk memastikan kelompok berkuasa mendapat keistimewaan hukum tanpa pengawasan.', explanation: 'Hukum berlaku sama bagi seluruh warga tanpa terkecuali.' },
      { text: 'Karena negara tidak mengakui hak milik pribadi warga dalam sektor ekonomi.', explanation: 'UUD 1945 mengakui hak milik pribadi yang memiliki fungsi sosial.' },
    ],
    detailedExplanation:
      'Kesadaran berbangsa menyadari adanya ikatan kolektif: kebebasan pribadi dibatasi oleh penghormatan terhadap hak orang lain dan stabilitas negara hukum.',
    underlyingConcept: 'Keseimbangan hak warga dengan kepentingan umum dalam bernegara.',
    quickTip: 'Kepentingan nasional/umum yang aman menjaga keberlangsungan hak setiap warga negara.',
  },
  {
    id: 'twk5-068',
    category: 'TWK',
    subcategory: 'Bela Negara',
    difficulty: 'Menengah',
    prompt:
      'Menurut UU No. 23 Tahun 2019 tentang Pengelolaan Sumber Daya Nasional untuk Pertahanan Negara, bagaimana kedudukan Komponen Cadangan (Komcad)?',
    correct: {
      text: 'Sumber daya nasional yang telah disiapkan untuk dikerahkan melalui mobilisasi guna memperbesar dan memperkuat komponen utama (TNI).',
      explanation: 'Tepat. Komcad berasal dari warga negara sukarela yang dilatih militer dasar dan hanya dimobilisasi dalam keadaan darurat/perang.',
    },
    distractors: [
      { text: 'Wajib diikuti seluruh penduduk berusia kerja sebagai pengganti permanen prajurit TNI.', explanation: 'Komcad bersifat sukarela dan berfungsi memperkuat, bukan menggantikan TNI.' },
      { text: 'Lembaga pengawas anggaran pertahanan yang berada di bawah kementerian keuangan.', explanation: 'Pengawasan anggaran negara dilaksanakan oleh DPR dan BPK.' },
      { text: 'Pasukan sipil bersenjata bebas yang beroperasi di daerah tanpa komando presiden.', explanation: 'Mobilisasi Komcad hanya dilakukan atas penetapan Presiden dengan persetujuan DPR.' },
      { text: 'Program latihan kebugaran rutin tanpa kurikulum pertahanan dasar negara.', explanation: 'Komcad menerima pelatihan dasar kemiliteran terstruktur oleh TNI.' },
    ],
    detailedExplanation:
      'Sistem PSDN membagi pertahanan menjadi Komponen Utama (TNI), Komponen Cadangan (warga sukarela terlatih), dan Komponen Pendukung (sumber daya alam, buatan, serta sarana prasarana).',
    underlyingConcept: 'Komponen Utama, Cadangan, dan Pendukung dalam UU PSDN (UU 23/2019).',
    quickTip: 'Komcad = sukarela, disiapkan memperkuat TNI, dimobilisasi Presiden atas persetujuan DPR.',
  },
  {
    id: 'twk5-069',
    category: 'TWK',
    subcategory: 'Bela Negara',
    difficulty: 'Lanjutan',
    prompt:
      'Dalam menghadapi propaganda radikalisme yang menyasar pelajar dan mahasiswa melalui gim serta forum obrolan daring, langkah preventif paling tepat dari unit pendidikan daerah adalah...',
    correct: {
      text: 'Memperkuat literasi digital kritis, pendampingan konseling sebaya, serta menanamkan empati kebangsaan.',
      explanation: 'Tepat. Berpikir kritis terhadap narasi manipulatif ditambah ruang ekspresi positif membentengi kaum muda sejak dini.',
    },
    distractors: [
      { text: 'Menyita seluruh perangkat telepon genggam milik peserta didik selama bersekolah.', explanation: 'Larangan total tanpa edukasi tidak membekali kemampuan menyaring informasi di rumah.' },
      { text: 'Memberhentikan otomatis siswa yang pernah mengakses konten tersebut tanpa pembinaan.', explanation: 'Pelajar korban propaganda membutuhkan pendampingan dan pemulihan cara berpikir.' },
      { text: 'Melarang seluruh ekstrakurikuler sekolah yang membahas isu sosial kemasyarakatan.', explanation: 'Diskusi sosial terbimbing justru penting melatih kepekaan toleransi.' },
      { text: 'Menyembunyikan fakta kasus paparan paham ekstrem agar citra sekolah tidak turun.', explanation: 'Penanganan terbuka bersama orang tua dan guru mencegah penyebaran lebih luas.' },
    ],
    detailedExplanation:
      'Pencegahan ekstremisme pada generasi muda efektif dilakukan lewat pendekatan lunak: berpikir kritis, dialog inklusif, dukungan keluarga, serta aktivitas positif.',
    underlyingConcept: 'Kontra-narasi radikalisme digital melalui literasi kritis dan pembinaan inklusif.',
    quickTip: 'Lawan radikalisme di kalangan pelajar dengan literasi kritis + dialog inklusif + pembinaan.',
  },
  {
    id: 'twk5-070',
    category: 'TWK',
    subcategory: 'Bela Negara',
    difficulty: 'Pemula',
    prompt:
      'Bentuk nyata penerapan nilai bela negara "Memiliki Kemampuan Awal Bela Negara" bagi calon aparatur sipil negara yang sehat secara psikis dan jasmani adalah...',
    correct: {
      text: 'Menjaga kebugaran fisik, kestabilan emosi menghadapi tekanan kerja, dan kecakapan profesional melayani warga.',
      explanation: 'Tepat. Kemampuan awal mencakup kesiapan fisik yang sehat, mental tangguh, serta penguasaan keterampilan sesuai tugas.',
    },
    distractors: [
      { text: 'Menghabiskan seluruh waktu kerja untuk olahraga tanpa menyelesaikan tugas pelayanan.', explanation: 'Kebugaran ditujukan mendukung produktivitas tugas utama, bukan menggantikannya.' },
      { text: 'Menolak bekerja di lingkungan luar ruangan demi menjaga kondisi fisik tetap nyaman.', explanation: 'Kesiapan kerja mencakup kesediaan turun ke lapangan membantu masyarakat.' },
      { text: 'Membalas komplain warga secara emosional agar tampak tegas di hadapan orang banyak.', explanation: 'Kestabilan psikis terlihat dari kemampuan mengelola emosi secara santun.' },
      { text: 'Mengandalkan bantuan rekan lain untuk seluruh tugas berbasis komputer.', explanation: 'Kemandirian keterampilan kerja diperlukan untuk kelancaran pengabdian.' },
    ],
    detailedExplanation:
      'Kemampuan awal bela negara terbagi atas dimensi psikis (kecerdasan emosional, spiritual, dan integritas) serta dimensi fisik (kesehatan, kebugaran, dan ketangkasan kerja).',
    underlyingConcept: 'Dimensi psikis dan fisik Kemampuan Awal Bela Negara.',
    quickTip: 'Kemampuan awal = sehat jasmani + tangguh mental/emosi + terampil dalam profesi.',
  },
];

export const TWK_BANK_PART_1: Question[] = SEEDS.map(buildMcqQuestion);

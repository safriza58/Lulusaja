import type { Question } from '../types.ts';
import { buildMcqQuestion, REF_EYD_V, type McqSeed } from './bankBuilderHelper.ts';

const SEEDS: McqSeed[] = [
  // ================= BELA NEGARA (Bagian 2 — 12 Soal: twk5-071 .. twk5-082) =================
  {
    id: 'twk5-071',
    category: 'TWK',
    subcategory: 'Bela Negara',
    difficulty: 'Lanjutan',
    prompt:
      'Dalam konteks wawasan geostrategis Indonesia, ancaman terhadap kedaulatan negara di sektor maritim yang sering dihadapi di zona ekonomi eksklusif antara lain adalah pencurian ikan ilegal (IUU Fishing). Dukungan nyata warga sipil dan aparatur non-militer terhadap hal ini adalah...',
    correct: {
      text: 'Melaporkan kapal asing mencurigakan kepada otoritas laut dan mendorong penguatan armada serta ekspor perikanan nelayan lokal.',
      explanation: 'Tepat. Sinergi pengawasan masyarakat pesisir dan pemberdayaan ekonomi nelayan memperkuat ketahanan maritim NKRI.',
    },
    distractors: [
      { text: 'Menghancurkan sendiri perahu asing menggunakan alat peledak rakitan tanpa koordinasi aparat.', explanation: 'Penegakan hukum di laut merupakan wewenang Bakamla, TNI AL, dan KKP.' },
      { text: 'Membeli hasil tangkapan kapal ilegal karena harganya lebih murah di pelelangan gelap.', explanation: 'Membeli ikan ilegal merugikan negara dan mendorong keberlanjutan pelanggaran wilayah.' },
      { text: 'Membiarkan perairan terluar kosong tanpa aktivitas melaut nelayan nasional.', explanation: 'Kehadiran nelayan Nusantara justru menjadi penanda kedaulatan aktif wilayah laut.' },
      { text: 'Mengabaikan pelaporan karena jarak pulau terluar terlalu jauh dari ibu kota provinsi.', explanation: 'Pelaporan dapat disampaikan segera melalui pos maritim atau kanal pengaduan resmi.' },
    ],
    detailedExplanation:
      'Ketahanan maritim membutuhkan pengawasan terpadu aparat keamanan laut serta dukungan aktif masyarakat pesisir dan ekonomi perikanan nasional.',
    underlyingConcept: 'Ketahanan maritim dan kedaulatan wilayah NKRI.',
    quickTip: 'Lapor otoritas resmi + berdayakan ekonomi nelayan dalam negeri.',
  },
  {
    id: 'twk5-072',
    category: 'TWK',
    subcategory: 'Bela Negara',
    difficulty: 'Menengah',
    prompt:
      'Ketika terjadi krisis energi global akibat konflik antarnegara, kebijakan penggunaan energi baru terbarukan lokal (seperti panas bumi, mikrohidro desa, dan surya) selaras dengan nilai bela negara karena...',
    correct: {
      text: 'Meningkatkan kemandirian energi nasional dan mengurangi kerentanan pasokan bahan bakar impor.',
      explanation: 'Tepat. Ketahanan energi domestik memperkuat kedaulatan ekonomi dan kelancaran pelayanan publik nasional.',
    },
    distractors: [
      { text: 'Membebaskan pemerintah daerah dari tanggung jawab pengawasan lingkungan proyek.', explanation: 'Proyek energi terbarukan tetap wajib menjaga kelestarian ekologi lokal.' },
      { text: 'Menghapus seluruh kebutuhan listrik jaringan nasional dalam satu tahun anggaran.', explanation: 'Transisi energi dilakukan terencana melengkapi keandalan sistem kelistrikan nasional.' },
      { text: 'Memaksa masyarakat pedesaan membayar tarif listrik jauh di atas kemampuan ekonomi.', explanation: 'Mikrohidro dan energi surya daerah justru bertujuan memperluas akses listrik terjangkau.' },
      { text: 'Melarang perusahaan teknologi nasional meneliti baterai penyimpanan energi.', explanation: 'Riset dan inovasi teknologi lokal menjadi pilar penting transisi energi mandiri.' },
    ],
    detailedExplanation:
      'Kemandirian energi menjadi bagian vital ketahanan ekonomi-strategis Indonesia 2026–2027 dalam menghadapi dinamika geopolitik dunia.',
    underlyingConcept: 'Ketahanan energi sebagai bagian strategis Bela Negara non-militer.',
    quickTip: 'Energi terbarukan lokal = kurangi ketergantungan impor + jaga kedaulatan pasokan.',
  },
  {
    id: 'twk5-073',
    category: 'TWK',
    subcategory: 'Bela Negara',
    difficulty: 'Lanjutan',
    prompt:
      'Diaspora pelajar Indonesia di luar negeri turut berkontribusi melalui riset vaksin tropis serta membawa pulang alih teknologi bagi industri kesehatan tanah air. Pengabdian mereka termasuk wujud bela negara karena...',
    correct: {
      text: 'Menggunakan ilmu pengetahuan untuk memperkuat kemandirian serta kesejahteraan bangsa Indonesia.',
      explanation: 'Tepat. Bela negara melampaui batas geografis fisik sepanjang karya dan pengabdiannya ditujukan demi kemajuan bangsa.',
    },
    distractors: [
      { text: 'Memutuskan pindah kewarganegaraan permanen sambil mengkritik fasilitas riset lokal.', explanation: 'Kontribusi ilmiah bermakna tetap menjaga keterikatan dan kebermanfaatan bagi tanah air.' },
      { text: 'Menjual paten penemuan strategis semata-mata ke perusahaan asing demi keuntungan pribadi.', explanation: 'Kepemilikan nasional atau kerja sama alih teknologi adil lebih memperkuat bangsa.' },
      { text: 'Menolak bekerja sama dengan universitas dalam negeri karena standar laboratorium dianggap tertinggal.', explanation: 'Kolaborasi riset diaspora dan kampus domestik mempercepat transfer teknologi.' },
      { text: 'Hanya meneliti topik yang tidak relevan dengan kebutuhan masyarakat Indonesia.', explanation: 'Riset berdampak pada masalah kesehatan bangsa adalah wujud nyata cinta tanah air.' },
    ],
    detailedExplanation:
      'Pengabdian sesuai profesi juga dijalankan diaspora ilmuwan dan pekerja Indonesia di luar negeri melalui diplomasi budaya, remitansi, dan transfer teknologi strategis.',
    underlyingConcept: 'Bela negara melalui pengabdian keilmuan dan alih teknologi diaspora.',
    quickTip: 'Bela negara bisa dilakukan dari mana saja lewat karya keahlian untuk Indonesia.',
  },
  {
    id: 'twk5-074',
    category: 'TWK',
    subcategory: 'Bela Negara',
    difficulty: 'Menengah',
    prompt:
      'Upaya menyelamatkan aset arsip pertanahan bersejarah kantor daerah ketika terjadi ancaman banjir dengan mengutamakan evakuasi dokumen vital publik sebelum barang pribadi menunjukkan sikap...',
    correct: {
      text: 'Kesadaran tanggung jawab menjaga kepentingan negara dan kepastian hak warga di atas kepentingan diri.',
      explanation: 'Tepat. Hilangnya warkah pertanahan akan menimbulkan sengketa luas bagi ratusan keluarga.',
    },
    distractors: [
      { text: 'Kelalaian menjaga keselamatan barang elektronik pribadi yang bernilai jual tinggi.', explanation: 'Pengutamaan dokumen publik dilakukan saat situasi aman terkendali sebelum memikirkan harta benda pribadi.' },
      { text: 'Kepatuhan buta tanpa memedulikan keselamatan nyawa pegawai di lokasi bencana.', explanation: 'Keselamatan jiwa selalu menjadi prioritas utama, baru penyelamatan arsip vital sesuai prosedur tanggap darurat.' },
      { text: 'Keinginan menunda proses pemulihan layanan masyarakat pascabencana.', explanation: 'Menyelamatkan arsip justru mempercepat pemulihan layanan masyarakat seusai banjir.' },
      { text: 'Sikap berlebihan karena arsip fisik tidak lagi diperlukan di era digital.', explanation: 'Dokumen otentik pertanahan masih memiliki kekuatan hukum penting selain cadangan digital.' },
    ],
    detailedExplanation:
      'Kesiapsiagaan menjaga arsip vital dan sarana pelayanan publik saat darurat merupakan contoh sikap rela berkorban dan tanggung jawab bela negara pegawai sipil.',
    underlyingConcept: 'Perlindungan dokumen vital negara dan kepastian hak publik saat krisis.',
    quickTip: 'Utamakan keselamatan jiwa -> selamatkan aset/arsip vital publik -> hindari ego pribadi.',
  },
  {
    id: 'twk5-075',
    category: 'TWK',
    subcategory: 'Bela Negara',
    difficulty: 'Lanjutan',
    prompt:
      'Peredaran narkotika jaringan lintas negara yang menyasar usia produktif digolongkan sebagai ancaman non-militer serius bagi ketahanan nasional sebab...',
    correct: {
      text: 'Merusak kualitas kesehatan fisik, daya nalar moral, dan masa depan generasi penerus bangsa.',
      explanation: 'Tepat. Kehancuran sumber daya manusia produktif melumpuhkan daya saing dan ketahanan bangsa dari dalam.',
    },
    distractors: [
      { text: 'Mengakibatkan kenaikan jumlah pendaftar seleksi sekolah kedinasan setiap tahun.', explanation: 'Narkotika merusak kesehatan dan produktivitas pemuda secara luas.' },
      { text: 'Menurunkan minat warga terhadap kegiatan olahraga tradisional daerah semata.', explanation: 'Dampak utamanya jauh lebih luas terhadap kesehatan saraf, kriminalitas, dan masa depan SDM.' },
      { text: 'Membuat anggaran pengadaan seragam aparatur menjadi lebih besar.', explanation: 'Beban negara meningkat pada biaya rehabilitasi kesehatan dan penegakan hukum.' },
      { text: 'Menggantikan fungsi seluruh badan pengawas obat dan makanan resmi.', explanation: 'BPOM dan BNN justru terus bersinergi menanggulangi penyalahgunaan zat berbahaya.' },
    ],
    detailedExplanation:
      'Ketahanan nasional bertumpu pada kualitas SDM. Perang melawan narkotika membutuhkan keterlibatan keluarga, sekolah, dan ASN untuk edukasi pencegahan serta deteksi dini.',
    underlyingConcept: 'Bahaya narkotika sebagai ancaman non-militer terhadap SDM bangsa.',
    quickTip: 'Narkoba melemahkan daya saing SDM dan stabilitas keamanan sosial bangsa.',
  },
  {
    id: 'twk5-076',
    category: 'TWK',
    subcategory: 'Bela Negara',
    difficulty: 'Menengah',
    prompt:
      'Seorang pranata komputer daerah secara rutin melakukan pencadangan data terenkripsi (off-site backup) serta uji pemulihan sistem layanan rumah sakit umum daerah agar layanan medis tetap berjalan bila terjadi serangan ransomware. Kebijakan ini mencerminkan...',
    correct: {
      text: 'Pencegahan proaktif dalam menjaga keberlangsungan objek vital pelayanan masyarakat.',
      explanation: 'Tepat. Menjaga ketahanan operasional layanan kesehatan adalah bentuk nyata bela negara teknis.',
    },
    distractors: [
      { text: 'Pemborosan biaya penyimpanan data karena serangan siber hanya terjadi di pusat.', explanation: 'Layanan kesehatan daerah justru sering menjadi sasaran serangan pemerasan digital.' },
      { text: 'Upaya mempersulit dokter mengakses riwayat medis pasien secara cepat.', explanation: 'Pencadangan berkala menjamin ketersediaan data medis saat sistem utama terganggu.' },
      { text: 'Penghapusan seluruh rekam medis pasien setiap akhir bulan untuk menghemat ruang server.', explanation: 'Rekam medis wajib dijaga kelengkapannya sesuai peraturan kesehatan.' },
      { text: 'Pelimpahan tanggung jawab pemeliharaan sistem rumah sakit kepada vendor luar negeri.', explanation: 'Kendali pencadangan internal menjaga kemandirian dan keamanan data warga.' },
    ],
    detailedExplanation:
      'Ketahanan sistem elektronik vital (kesehatan, kependudukan, keuangan daerah) membutuhkan kesiapsiagaan cadangan data dan pemulihan bencana digital.',
    underlyingConcept: 'Ketahanan infrastruktur informasi vital dalam layanan publik.',
    quickTip: 'Backup + disaster recovery layanan publik vital = kesiapsiagaan siber negara.',
  },
  {
    id: 'twk5-077',
    category: 'TWK',
    subcategory: 'Bela Negara',
    difficulty: 'Lanjutan',
    prompt:
      'Mengapa menumbuhkan iklim diskusi publik yang santun dan berbasis bukti (tidak mudah terprovokasi ujaran kebencian) menjadi benteng penting bela negara di ruang digital?',
    correct: {
      text: 'Mencegah pecahnya persatuan sosial akibat rekayasa polarisasi yang melemahkan daya tahan bangsa.',
      explanation: 'Tepat. Polarisasi tajam memecah solidaritas nasional sehingga negara rapuh menghadapi tantangan eksternal maupun internal.',
    },
    distractors: [
      { text: 'Memastikan seluruh masyarakat memiliki satu pendapat seragam tanpa kritik pembangunan.', explanation: 'Demokrasi yang sehat menghargai kritik konstruktif berbasis fakta.' },
      { text: 'Menghilangkan kebutuhan pers profesional dalam menyajikan berita terverifikasi.', explanation: 'Jurnalisme berkualitas justru memperkuat ekosistem informasi yang sehat.' },
      { text: 'Mengurangi jumlah pengguna internet di wilayah perdesaan secara permanen.', explanation: 'Solusi yang diharapkan adalah literasi digital positif, bukan pembatasan akses internet.' },
      { text: 'Mempercepat penghapusan seluruh akun organisasi sosial di media massa.', explanation: 'Organisasi masyarakat tetap bebas berekspresi dalam koridor hukum dan kesantunan.' },
    ],
    detailedExplanation:
      'Bangsa yang terpolarisasi oleh kebencian mudah dipecah belah (divide et impera digital). Kematangan warga berdialog berbasis fakta menjaga keutuhan nasional.',
    underlyingConcept: 'Ketahanan sosial melawan polarisasi ujaran kebencian digital.',
    quickTip: 'Dialog santun + berbasis fakta = perisai terhadap adu domba digital.',
  },
  {
    id: 'twk5-078',
    category: 'TWK',
    subcategory: 'Bela Negara',
    difficulty: 'Pemula',
    prompt:
      'Manakah contoh konkret pelaksanaan bela negara di lingkungan tempat tinggal oleh warga masyarakat?',
    correct: {
      text: 'Aktif berpartisipasi dalam sistem keamanan lingkungan, menjaga kerukunan antarwarga, dan tanggap mitigasi banjir RT.',
      explanation: 'Tepat. Keamanan lingkungan dan kesiapsiagaan bencana berbasis komunitas memperkuat ketahanan dasar wilayah.',
    },
    distractors: [
      { text: 'Membatasi tamu luar kota berkunjung ke rumah kerabat walaupun sudah melapor resmi.', explanation: 'Kebebasan berkunjung warga sah tidak boleh dibatasi secara sewenang-wenang.' },
      { text: 'Membunyikan sirene kendaraan pribadi untuk menerobos kemacetan di jalan umum.', explanation: 'Tindakan melanggar ketertiban lalu lintas justru merusak budaya taat hukum.' },
      { text: 'Membuang sampah rumah tangga ke saluran irigasi karena merasa sudah membayar iuran kebersihan.', explanation: 'Merusak saluran air berisiko menyebabkan banjir bagi warga sekitar.' },
      { text: 'Menghindari pertemuan warga karena menganggap urusan lingkungan tanggung jawab ketua RT sendiri.', explanation: 'Kesadaran berbangsa dimulai dari keterlibatan aktif menjaga lingkungan terdekat.' },
    ],
    detailedExplanation:
      'Ketahanan nasional dimulai dari ketahanan individu, keluarga, dan lingkungan masyarakat terkecil melalui siskamling, kerukunan, serta kepedulian lingkungan.',
    underlyingConcept: 'Implementasi Bela Negara di tingkat komunitas/masyarakat.',
    quickTip: 'Pilih perilaku warga yang menjaga keamanan, kerukunan, dan kelestarian lingkungan sekitar.',
  },
  {
    id: 'twk5-079',
    category: 'TWK',
    subcategory: 'Bela Negara',
    difficulty: 'Mahir',
    prompt:
      'Dalam perspektif ketahanan ekonomi nasional, mengapa praktik jual beli rekening bank pribadi kepada sindikat penipuan daring maupun perjudian lintas batas wajib diberantas secara kolaboratif?',
    correct: {
      text: 'Aliran dana ilegal tersebut menggerus ekonomi warga, memicu kejahatan transnasional, dan melemahkan integritas sistem keuangan negara.',
      explanation: 'Tepat. Praktik pinjam/jual rekening memfasilitasi pencucian uang dan penipuan yang merugikan keamanan finansial masyarakat.',
    },
    distractors: [
      { text: 'Transaksi rekening pribadi membuat antrean di kantor cabang bank menjadi lebih singkat.', explanation: 'Persoalan intinya adalah kejahatan finansial dan pencucian uang lintas batas.' },
      { text: 'Pemilik rekening penjual berhak mendapatkan bonus insentif fiskal dari pemerintah daerah.', explanation: 'Menjual rekening untuk kejahatan dapat dikenai sanksi pidana turut serta pencucian uang.' },
      { text: 'Kegiatan tersebut membantu meningkatkan ekspor komoditas pertanian daerah terpencil.', explanation: 'Judi daring dan penipuan tidak menciptakan produktivitas ekonomi riil, justru menghisap daya beli warga.' },
      { text: 'Pelarangan jual beli rekening bertujuan melarang masyarakat menabung di perbankan syariah.', explanation: 'Pengawasan transaksi justru melindungi nasabah perbankan yang sah.' },
    ],
    detailedExplanation:
      'Keamanan sistem pembayaran dan literasi antipencucian uang (APU-PPT) melindungi kedaulatan ekonomi masyarakat dari kejahatan keuangan digital.',
    underlyingConcept: 'Ketahanan sistem keuangan nasional melawan kejahatan siber finansial.',
    quickTip: 'Jaga identitas dan rekening pribadi demi melindungi sistem keuangan nasional.',
  },
  {
    id: 'twk5-080',
    category: 'TWK',
    subcategory: 'Bela Negara',
    difficulty: 'Menengah',
    prompt:
      'Sikap disiplin mematuhi peraturan lalu lintas serta mengutamakan keselamatan pejalan kaki merupakan cerminan kesadaran berbangsa dan bernegara karena...',
    correct: {
      text: 'Menghormati hak keselamatan sesama warga negara dan menjaga ketertiban hukum di ruang publik.',
      explanation: 'Tepat. Budaya tertib hukum di jalan raya menunjukkan penghormatan terhadap nyawa dan aturan bersama negara hukum.',
    },
    distractors: [
      { text: 'Menghindari teguran polisi lalu lintas hanya saat melihat pos penjagaan di persimpangan.', explanation: 'Kepatuhan sejati lahir dari kesadaran moral hukum, bukan sekadar takut tilang.' },
      { text: 'Mempercepat laju kendaraan tanpa menghiraukan batas kecepatan agar cepat tiba di kantor.', explanation: 'Kecepatan berlebih membahayakan keselamatan diri dan pengguna jalan lain.' },
      { text: 'Mengutamakan pengendara mobil mewah agar tidak terjadi perdebatan di persimpangan jalan.', explanation: 'Ruang jalan publik tunduk pada hak setara semua pengguna sesuai rambu lalu lintas.' },
      { text: 'Membebaskan pegawai berseragam dari kewajiban menggunakan helm dan sabuk pengaman.', explanation: 'Aparatur justru wajib memberi keteladanan kepatuhan hukum berlalu lintas.' },
    ],
    detailedExplanation:
      'Kesadaran hukum (Pasal 27 Ayat 1 UUD 1945) dimulai dari keteladanan warga dan aparatur menjaga ketertiban ruang publik sehari-hari.',
    underlyingConcept: 'Budaya tertib hukum sebagai fondasi kesadaran bernegara.',
    quickTip: 'Tertib hukum di ruang publik = menghargai nyawa sesama + patuh konsisten walau tanpa petugas.',
  },
  {
    id: 'twk5-081',
    category: 'TWK',
    subcategory: 'Bela Negara',
    difficulty: 'Lanjutan',
    prompt:
      'Saat terjadi konflik batas wilayah antar-desa tetangga akibat kesalahan interpretasi peta lama, aparatur kecamatan yang memegang semangat bela negara seyogianya...',
    correct: {
      text: 'Memfasilitasi pengukuran ulang berdasarkan peta resmi badan geospasial dan mediasi damai tokoh kedua desa.',
      explanation: 'Tepat. Penyelesaian berbasis data geospasial resmi dan musyawarah mencegah bentrokan sosial antarwarga.',
    },
    distractors: [
      { text: 'Membiarkan kedua desa menyelesaikan masalah lewat benturan massa di lapangan terbuka.', explanation: 'Pembiaran konflik melanggar kewajiban negara menjaga ketertiban dan keselamatan warga.' },
      { text: 'Mengesahkan batas wilayah sesuai keinginan desa yang memiliki jumlah penduduk lebih banyak.', explanation: 'Penetapan batas administratif harus berdasar dokumen hukum dan survei geospasial resmi.' },
      { text: 'Menghapus anggaran pembangunan jalan untuk kedua desa selama lima tahun berturut-turut.', explanation: 'Pelayanan kebutuhan dasar masyarakat tetap berjalan sembari penyelesaian batas dituntaskan.' },
      { text: 'Membagikan peta versi tidak resmi di media sosial agar warganet memilih pihak mana yang benar.', explanation: 'Sengketa batas diselesaikan berdasarkan hukum administrasi dan data BIG/Kemendagri.' },
    ],
    detailedExplanation:
      'Penyelesaian sengketa sosial secara damai, objektif berbasis data otoritatif negara (BIG/Kemendagri), menjaga stabilitas keamanan lokal NKRI.',
    underlyingConcept: 'Resolusi konflik wilayah secara damai dan berbasis data resmi negara.',
    quickTip: 'Data resmi otoritas + mediasi musyawarah damai = penyelesaian konflik terarah.',
  },
  {
    id: 'twk5-082',
    category: 'TWK',
    subcategory: 'Bela Negara',
    difficulty: 'Menengah',
    prompt:
      'Peran strategis kaum muda terdidik dalam menjaga keutuhan bangsa dari ancaman disintegrasi sosial di era kecerdasan buatan (2026–2027) adalah...',
    correct: {
      text: 'Menggunakan kecakapan teknologi untuk memverifikasi keaslian informasi (deepfake/hoaks) serta menghasilkan karya pemersatu.',
      explanation: 'Tepat. Kemampuan mendeteksi manipulasi media digital mencegah fitnah dan adu domba berbasis kecerdasan buatan.',
    },
    distractors: [
      { text: 'Membuat konten manipulasi wajah tokoh masyarakat guna menarik jumlah penonton iklan.', explanation: 'Pembuatan deepfake menyesatkan merusak kepercayaan publik dan melanggar hukum ITE.' },
      { text: 'Menolak seluruh perkembangan perangkat lunak kecerdasan buatan di lingkungan pendidikan.', explanation: 'Teknologi AI dimanfaatkan secara etis untuk produktivitas, riset, dan deteksi hoaks.' },
      { text: 'Menyerahkan urusan literasi media masyarakat sepenuhnya kepada perusahaan teknologi luar negeri.', explanation: 'Kemandirian literasi digital warga bangsa menjadi kekuatan ketahanan informasi nasional.' },
      { text: 'Mengabaikan pesan berantai manipulatif yang merusak nama baik kelompok minoritas.', explanation: 'Klarifikasi objektif dan edukasi media diperlukan agar disinformasi tidak meluas.' },
    ],
    detailedExplanation:
      'Menghadapi era konten sintetis (deepfake dan disinformasi otomatis), bela negara kaum muda diwujudkan lewat etika digital, cek fakta kritis, dan produksi konten konstruktif.',
    underlyingConcept: 'Kesiapsiagaan menghadapi tantangan disinformasi era AI secara etis.',
    quickTip: 'Gunakan teknologi secara etis untuk verifikasi fakta dan karya pemersatu.',
  },

  // ================= EMPAT KONSENSUS KEBANGSAAN (32 Soal: twk5-083 .. twk5-114) =================
  {
    id: 'twk5-083',
    category: 'TWK',
    subcategory: 'Empat Konsensus Kebangsaan (Pancasila)',
    difficulty: 'Lanjutan',
    prompt:
      'Dalam sebuah tim penyusun standar layanan rumah sakit daerah, muncul dua usulan: memprioritaskan ruang tunggu khusus bagi pasien VIP berbayar tinggi atau menyediakan jalur cepat dan ruang ramah akses bagi ibu hamil, lansia, serta penyandang disabilitas. Pengamalan sila ke-2 Pancasila menuntut pilihan kedua karena...',
    correct: {
      text: 'Mengakui kesetaraan derajat manusia dan memberikan perlindungan bermartabat bagi kelompok rentan tanpa diskriminasi status.',
      explanation: 'Tepat. Sila ke-2 menekankan nilai kemanusiaan yang adil dan beradab serta penghargaan terhadap martabat setiap individu.',
    },
    distractors: [
      { text: 'Pasal 29 UUD 1945 mengharuskan seluruh rumah sakit menghapus layanan rawat jalan.', explanation: 'Pasal 29 mengatur jaminan kebebasan beragama, sedangkan layanan akses kemanusiaan berakar pada Sila ke-2.' },
      { text: 'Pasien VIP tidak memerlukan pemeriksaan medis lanjutan dari dokter spesialis.', explanation: 'Seluruh pasien tetap memperoleh hak layanan medis profesional secara adil.' },
      { text: 'Sila ke-1 melarang rumah sakit membangun fasilitas ruang perawatan bersih dan nyaman.', explanation: 'Fasilitas layak diperbolehkan sepanjang akses kemanusiaan dasar kelompok rentan diprioritaskan.' },
      { text: 'Sila ke-4 mengharuskan setiap pasien mengikuti musyawarah sebelum masuk instalasi gawat darurat.', explanation: 'Tindakan medis darurat mengutamakan penyelamatan nyawa secara cepat.' },
    ],
    detailedExplanation:
      'Sila Kemanusiaan yang Adil dan Beradab menempatkan nilai martabat manusia (human dignity) dan empati kepada mereka yang lemah/rentan di atas perlakuan diskriminatif kelas sosial.',
    underlyingConcept: 'Implementasi Sila ke-2 Pancasila pada layanan kemanusiaan dan kesetaraan akses.',
    quickTip: 'Fokus martabat manusia, empati, dan antidiskriminasi -> Sila ke-2.',
  },
  {
    id: 'twk5-084',
    category: 'TWK',
    subcategory: 'Empat Konsensus Kebangsaan (Pancasila)',
    difficulty: 'Menengah',
    prompt:
      'Seorang ketua panitia kegiatan perayaan kantor menunda jadwal rapat tim selama dua puluh menit agar seluruh anggota yang beragama Islam, Kristen, maupun Hindu dapat menunaikan ibadah sesuai waktunya masing-masing. Sikap pimpinan tim ini secara langsung mengamalkan nilai...',
    correct: {
      text: 'Sila Pertama Pancasila dan jaminan kebebasan beribadah dalam Pasal 29 Ayat (2) UUD 1945.',
      explanation: 'Tepat. Saling menghormati kebebasan menjalankan ibadah menurut agama dan kepercayaannya mewujudkan Ketuhanan Yang Maha Esa secara harmonis.',
    },
    distractors: [
      { text: 'Sila Ketiga karena rapat kantor bertujuan menaikkan pendapatan perusahaan daerah.', explanation: 'Penghormatan waktu ibadah menyentuh langsung nilai ketuhanan dan toleransi beragama (Sila ke-1).' },
      { text: 'Sila Keempat karena keputusan penundaan rapat diambil melalui pemungutan suara.', explanation: 'Inti kasus adalah fasilitasi kebebasan menjalankan ibadah secara damai.' },
      { text: 'Sila Kelima karena pembagian jam makan siang pegawai berlangsung merata.', explanation: 'Kasus berfokus pada kebebasan beribadah, bukan distribusi ekonomi.' },
      { text: 'Asas sentralisasi pemerintahan yang mewajibkan satu jadwal seragam seluruh instansi.', explanation: 'Fasilitasi ibadah bersifat toleran dan mengakomodasi kebutuhan keagamaan pegawai.' },
    ],
    detailedExplanation:
      'Pasal 29 Ayat (2) UUD NRI 1945 menjamin kemerdekaan tiap-tiap penduduk untuk memeluk agamanya masing-masing dan untuk beribadat menurut agamanya dan kepercayaannya itu—selaras dengan butir Sila ke-1 Pancasila.',
    underlyingConcept: 'Sila ke-1 Pancasila & Pasal 29 Ayat (2) UUD 1945.',
    quickTip: 'Toleransi ibadah & kebebasan memeluk agama/kepercayaan = Sila 1 & Pasal 29(2).',
  },
  {
    id: 'twk5-085',
    category: 'TWK',
    subcategory: 'Empat Konsensus Kebangsaan (Pancasila)',
    difficulty: 'Lanjutan',
    prompt:
      'Dalam musyawarah perencanaan pembangunan desa (Musrenbangdes), kepala desa tidak memaksakan proyek pilihan pribadinya meskipun ia memiliki wewenang jabatan, melainkan mendengarkan argumen warga dan mencari titik temu kebutuhan bersama. Perilaku tersebut selaras dengan butir Sila ke-...',
    correct: {
      text: 'Keempat, karena mengutamakan musyawarah mufakat dan tidak memaksakan kehendak kepada pihak lain.',
      explanation: 'Tepat. Kerakyatan yang dipimpin oleh hikmat kebijaksanaan menekankan penghargaan terhadap pendapat rakyat dan penolakan pemaksaan kehendak.',
    },
    distractors: [
      { text: 'Pertama, karena seluruh rapat desa dibuka dengan doa bersama warga.', explanation: 'Substansi kasus adalah mekanisme pengambilan keputusan demokratis tanpa pemaksaan kehendak (Sila ke-4).' },
      { text: 'Kedua, karena warga memperoleh bantuan tunai langsung setiap awal bulan.', explanation: 'Fokus narasi bukan bantuan kemanusiaan, melainkan tata cara bermusyawarah.' },
      { text: 'Ketiga, karena seluruh jalan desa diperbaiki menggunakan dana swadaya.', explanation: 'Penolakan pemaksaan kehendak oleh pemimpin desa adalah inti butir Sila ke-4.' },
      { text: 'Kelima, karena proyek yang dipilih hanya menguntungkan kelompok pengrajin kayu.', explanation: 'Proses mendengarkan suara warga untuk mufakat merupakan pengamalan Sila ke-4.' },
    ],
    detailedExplanation:
      'Butir pengamalan Sila ke-4 antara lain tidak memaksakan kehendak kepada orang lain, mengutamakan musyawarah dalam mengambil keputusan bersama, serta menghormati dan menjunjung tinggi hasil musyawarah dengan iktikad baik.',
    underlyingConcept: 'Butir pengamalan Sila ke-4 Pancasila tentang musyawarah tanpa pemaksaan.',
    quickTip: 'Anti-pemaksaan kehendak + musyawarah mufakat + hormati keputusan bersama = Sila ke-4.',
  },
  {
    id: 'twk5-086',
    category: 'TWK',
    subcategory: 'Empat Konsensus Kebangsaan (Pancasila)',
    difficulty: 'Mahir',
    prompt:
      'Membedakan pelanggaran Sila ke-2 dan Sila ke-5 dalam soal kasus sering menjebak peserta. Manakah kasus berikut yang paling tepat dikategorikan sebagai pelanggaran Sila ke-5 (Keadilan Sosial) alih-alih semata Sila ke-2?',
    correct: {
      text: 'Pemusatan anggaran fasilitas irigasi dan modal usaha hanya pada kecamatan elite sambil menelantarkan wilayah petani kecil.',
      explanation: 'Tepat. Sila ke-5 fokus pada keadilan distribusi ekonomi, sumber daya, anggaran, serta keseimbangan hak dan kewajiban sosial.',
    },
    distractors: [
      { text: 'Menghina rekan kerja di ruang rapat karena perbedaan warna kulit dan aksen bicara.', explanation: 'Penghinaan martabat individu atas dasar ras/fisik merupakan pelanggaran Sila ke-2.' },
      { text: 'Melarang karyawan beribadah sesuai keyakinannya saat jam istirahat kantor.', explanation: 'Halangan menjalankan ibadah melanggar Sila ke-1 dan Pasal 29 Ayat (2).' },
      { text: 'Menolak hasil voting sah dan memaksakan kehendak pribadi dalam rapat organisasi.', explanation: 'Pemaksaan kehendak dalam musyawarah merupakan pelanggaran Sila ke-4.' },
      { text: 'Menyebarkan berita bohong untuk memecah belah kerukunan antarsuku di media sosial.', explanation: 'Upaya adu domba antarsuku mencederai persatuan Sila ke-3.' },
    ],
    detailedExplanation:
      'Rumus cepat TWK FR 2024: Sila 2 = kemanusiaan/martabat/HAM individu tanpa diskriminasi; Sila 5 = pemerataan distribusi kekayaan, anggaran, fasilitas umum, keadilan ekonomi, dan kesejahteraan sosial kolektif.',
    underlyingConcept: 'Pembedaan tajam implementasi Sila ke-2 vs Sila ke-5 Pancasila.',
    quickTip: 'Martabat manusia/anti-bully/empati individu = Sila 2; Pemerataan ekonomi/anggaran/hak sosial = Sila 5.',
  },
  {
    id: 'twk5-087',
    category: 'TWK',
    subcategory: 'Empat Konsensus Kebangsaan (Pancasila)',
    difficulty: 'Menengah',
    prompt:
      'Kedudukan Pancasila sebagai "sumber dari segala sumber hukum negara" sesuai Pasal 2 UU No. 12 Tahun 2011 bermakna bahwa setiap peraturan perundang-undangan di Indonesia...',
    correct: {
      text: 'Tidak boleh bertentangan dengan nilai-nilai ketuhanan, kemanusiaan, persatuan, kerakyatan, dan keadilan sosial Pancasila.',
      explanation: 'Tepat. Pancasila menjadi batu uji filosofis-normatif bagi seluruh undang-undang, peraturan pemerintah, hingga perda.',
    },
    distractors: [
      { text: 'Wajib disahkan langsung oleh Presiden tanpa melalui persetujuan DPR.', explanation: 'Pembentukan undang-undang tetap dilaksanakan bersama oleh DPR dan Presiden.' },
      { text: 'Hanya berlaku di wilayah ibu kota negara dan tidak mengikat peraturan daerah.', explanation: 'Hierarki hukum nasional mengikat seluruh pemerintah pusat hingga pemerintah daerah.' },
      { text: 'Boleh mengesampingkan UUD 1945 sepanjang mencantumkan kata Pancasila di judulnya.', explanation: 'UUD NRI 1945 merupakan hukum dasar tertulis yang mengekspresikan nilai Pancasila.' },
      { text: 'Tidak dapat diuji materi oleh lembaga peradilan konstitusi maupun mahkamah agung.', explanation: 'MK berwenang menguji UU terhadap UUD 1945 dan MA berwenang menguji aturan di bawah UU.' },
    ],
    detailedExplanation:
      'Pancasila menempati posisi tertinggi sebagai cita hukum (rechtsidee) dan sumber dari segala sumber hukum negara sebelum dituangkan secara yuridis ke dalam UUD 1945 dan peraturan turunannya.',
    underlyingConcept: 'Pancasila sebagai sumber dari segala sumber hukum (UU 12/2011).',
    quickTip: 'Pancasila = sumber segala sumber hukum; UUD 1945 = hukum dasar tertulis tertinggi.',
  },
  {
    id: 'twk5-088',
    category: 'TWK',
    subcategory: 'Empat Konsensus Kebangsaan (UUD 1945)',
    difficulty: 'Lanjutan',
    prompt:
      'Setelah Perubahan (Amandemen) UUD NRI Tahun 1945, hubungan antara Dewan Perwakilan Rakyat (DPR) dan Presiden dalam pembentukan undang-undang menurut Pasal 20 Ayat (2) menegaskan bahwa...',
    correct: {
      text: 'Setiap rancangan undang-undang dibahas bersama oleh DPR dan Presiden untuk mendapat persetujuan bersama.',
      explanation: 'Tepat. Kekuasaan membentuk UU tidak lagi sepihak di eksekutif seperti sebelum amandemen, melainkan melalui persetujuan bersama DPR dan Presiden.',
    },
    distractors: [
      { text: 'Presiden dapat menetapkan undang-undang permanen tanpa perlu persetujuan atau pembahasan DPR.', explanation: 'Persetujuan bersama antara DPR dan Presiden merupakan syarat konstitusional Pasal 20 Ayat (2).' },
      { text: 'DPR memiliki wewenang mutlak memberhentikan Presiden sewaktu-waktu tanpa putusan MK.', explanation: 'Pemberhentian Presiden harus melalui usul DPR, pemeriksaan hukum MK, dan putusan sidang MPR.' },
      { text: 'Dewan Perwakilan Daerah (DPD) memegang hak veto mutlak membatalkan seluruh RUU APBN.', explanation: 'DPD memberikan pertimbangan atas RUU APBN dan ikut membahas RUU terkait otonomi daerah.' },
      { text: 'Mahkamah Konstitusi bertugas menyusun draf awal seluruh rancangan undang-undang nasional.', explanation: 'MK menguji undang-undang terhadap UUD 1945, bukan lembaga legislatif perancang RUU.' },
    ],
    detailedExplanation:
      'Pasal 20 Ayat (1)–(4) UUD 1945 pasca-amandemen menegaskan DPR memegang kekuasaan membentuk UU bersama Presiden dengan mekanisme checks and balances yang jelas.',
    underlyingConcept: 'Mekanisme legislasi bersama DPR dan Presiden dalam Pasal 20 UUD 1945.',
    quickTip: 'UU disahkan setelah mendapat PERSETUJUAN BERSAMA DPR dan Presiden.',
  },
  {
    id: 'twk5-089',
    category: 'TWK',
    subcategory: 'Empat Konsensus Kebangsaan (UUD 1945)',
    difficulty: 'Mahir',
    prompt:
      'Perbedaan mendasar kewenangan Mahkamah Konstitusi (MK) dan Mahkamah Agung (MA) dalam pengujian peraturan perundang-undangan menurut Pasal 24A dan 24C UUD NRI Tahun 1945 adalah...',
    correct: {
      text: 'MK menguji undang-undang terhadap UUD 1945, sedangkan MA menguji peraturan perundang-undangan di bawah undang-undang terhadap undang-undang.',
      explanation: 'Tepat. Pembagian yurisdiksi uji materi antara MK (UU vs UUD) dan MA (PP/Perpres/Perda vs UU) merupakan prinsip penting pasca-amandemen.',
    },
    distractors: [
      { text: 'MA memutus sengketa hasil pemilihan umum presiden, sedangkan MK mengadili perkara kasasi pidana umum.', explanation: 'Peran tersebut terbalik: MK memutus sengketa hasil pemilu, sedangkan MA menangani kasasi pidana/perdata.' },
      { text: 'Kedua lembaga berwenang bersama-sama membatalkan peraturan daerah tingkat kabupaten.', explanation: 'Pengujian Perda terhadap undang-undang merupakan kewenangan Mahkamah Agung.' },
      { text: 'MK hanya memberi saran tidak mengikat kepada DPR atas uji materi undang-undang.', explanation: 'Putusan MK bersifat final dan mengikat (final and binding) pada tingkat pertama dan terakhir.' },
      { text: 'MA memiliki wewenang membubarkan partai politik apabila dinilai melanggar konstitusi.', explanation: 'Kewenangan memutus pembubaran partai politik berada pada Mahkamah Konstitusi.' },
    ],
    detailedExplanation:
      'Ingat pembagian Pasal 24A & 24C: MA = kasasi & uji aturan di bawah UU (PP, Perpres, Perda) terhadap UU; MK = uji UU terhadap UUD 1945, sengketa kewenangan lembaga negara, pembubaran parpol, sengketa hasil pemilu, dan pendapat DPR atas dugaan pelanggaran Presiden/Wapres.',
    underlyingConcept: 'Kewenangan Yudikatif: Mahkamah Konstitusi vs Mahkamah Agung.',
    quickTip: 'MK = UU vs UUD + Pemilu + Parpol + Impeachment; MA = Kasasi + di bawah UU vs UU.',
  },
  {
    id: 'twk5-090',
    category: 'TWK',
    subcategory: 'Empat Konsensus Kebangsaan (UUD 1945)',
    difficulty: 'Menengah',
    prompt:
      'Apabila hasil pemeriksaan Badan Pemeriksa Keuangan (BPK) atas pengelolaan keuangan negara menemukan adanya indikasi penyimpangan atau kerugian negara, maka menurut Pasal 23E Ayat (2) UUD NRI Tahun 1945 hasil pemeriksaan BPK tersebut diserahkan kepada...',
    correct: {
      text: 'DPR, DPD, dan DPRD sesuai dengan kewenangannya untuk ditindaklanjuti.',
      explanation: 'Tepat. Pasal 23E Ayat (2) mengatur hasil audit BPK diserahkan kepada lembaga perwakilan (DPR, DPD, DPRD), dan temuan unsur pidana diteruskan ke penegak hukum.',
    },
    distractors: [
      { text: 'Menteri Keuangan saja untuk disimpan sebagai catatan internal pemerintah pusat.', explanation: 'Audit eksternal BPK wajib dilaporkan ke lembaga perwakilan rakyat demi transparansi publik.' },
      { text: 'Komisi Yudisial guna menjatuhkan sanksi etik kepada hakim pengadilan negeri.', explanation: 'KY berwenang mengusulkan hakim agung serta menjaga kehormatan perilaku hakim.' },
      { text: 'Mahkamah Konstitusi agar segera dilakukan pembubaran kementerian bersangkutan.', explanation: 'MK tidak memiliki kewenangan membubarkan kementerian atas dasar audit keuangan.' },
      { text: 'Presiden secara tertutup tanpa perlu diketahui parlemen daerah maupun pusat.', explanation: 'Akuntabilitas anggaran rakyat menuntut penyampaian kepada DPR, DPD, dan DPRD.' },
    ],
    detailedExplanation:
      'BPK adalah lembaga tinggi negara yang bebas dan mandiri memeriksa pengelolaan dan tanggung jawab keuangan negara (Pasal 23E–23G), lalu menyerahkan hasilnya kepada DPR, DPD, dan DPRD.',
    underlyingConcept: 'Fungsi dan pelaporan hasil pemeriksaan BPK (Pasal 23E UUD 1945).',
    quickTip: 'BPK serahkan hasil audit ke DPR, DPD, dan DPRD sesuai kewenangan masing-masing.',
  },
  {
    id: 'twk5-091',
    category: 'TWK',
    subcategory: 'Empat Konsensus Kebangsaan (UUD 1945)',
    difficulty: 'Lanjutan',
    prompt:
      'Pasal 18A Ayat (2) UUD NRI Tahun 1945 mengatur bahwa hubungan keuangan, pelayanan umum, pemanfaatan sumber daya alam dan sumber daya lainnya antara pemerintah pusat dan pemerintahan daerah harus dilaksanakan secara...',
    correct: {
      text: 'Adil dan selaras berdasarkan undang-undang demi pemerataan pembangunan antarwilayah.',
      explanation: 'Tepat. Desentralisasi dan otonomi daerah tetap menjaga prinsip keadilan fiskal dan keselarasan dalam bingkai NKRI.',
    },
    distractors: [
      { text: 'Terpisah mutlak sehingga daerah kaya dilarang berbagi kontribusi dana nasional.', explanation: 'Dana perimbangan dan bagi hasil diatur secara adil dan selaras demi kesejahteraan seluruh daerah.' },
      { text: 'Tersentralisasi penuh di kementerian sehingga gubernur tidak punya kewenangan anggaran.', explanation: 'Pasal 18 menegaskan asas otonomi dan tugas pembantuan pemerintahan daerah.' },
      { text: 'Diserahkan kepada kesepakatan lisan kepala daerah tanpa payung undang-undang.', explanation: 'Hubungan pusat-daerah diatur jelas melalui undang-undang (HKPD & Pemda).' },
      { text: 'Mendahulukan wilayah penyumbang pajak terbesar dengan menutup subsidi daerah tertinggal.', explanation: 'Transfer ke daerah justru memperkuat pemerataan pelayanan publik di wilayah tertinggal.' },
    ],
    detailedExplanation:
      'Bab VI UUD 1945 tentang Pemerintahan Daerah (Pasal 18, 18A, 18B) menjadi pilar pengikat NKRI agar otonomi berjalan luas, nyata, bertanggung jawab, adil, dan selaras.',
    underlyingConcept: 'Prinsip hubungan keuangan dan pelayanan pusat-daerah Pasal 18A UUD 1945.',
    quickTip: 'Kata kunci Pasal 18A(2): Adil dan selaras berdasarkan undang-undang.',
  },
  {
    id: 'twk5-092',
    category: 'TWK',
    subcategory: 'Empat Konsensus Kebangsaan (UUD 1945)',
    difficulty: 'Pemula',
    prompt:
      'Makna kalimat dalam Alinea ke-4 Pembukaan UUD NRI Tahun 1945 mengenai tujuan negara "mencerdaskan kehidupan bangsa" menuntut pemerintah dan masyarakat untuk...',
    correct: {
      text: 'Menjamin akses pendidikan bermutu, literasi merata, dan pengembangan nalar kritis seluruh warga negara.',
      explanation: 'Tepat. Pendidikan berkeadilan termasuk mandat konstitusi Pasal 31 dengan alokasi minimal 20% anggaran belanja negara/daerah.',
    },
    distractors: [
      { text: 'Membatasi beasiswa pendidikan tinggi hanya untuk penduduk di kawasan pusat industri.', explanation: 'Mandat konstitusi berlaku menyeluruh bagi tiap-tiap warga negara tanpa sekat geografis.' },
      { text: 'Menghapus mata pelajaran seni dan karakter guna menyingkat masa belajar wajib.', explanation: 'Tujuan pendidikan nasional membangun kecerdasan intelektual sekaligus akhlak dan budaya.' },
      { text: 'Menyerahkan penyelenggaraan seluruh sekolah dasar negeri kepada sektor swasta mahal.', explanation: 'Pemerintah wajib membiayai pendidikan dasar sebagai tanggung jawab negara (Pasal 31 Ayat 2).' },
      { text: 'Melarang warga menempuh pembelajaran daring untuk daerah terpencil.', explanation: 'Teknologi pembelajaran membantu menjembatani akses daerah terpencil.' },
    ],
    detailedExplanation:
      'Alinea ke-4 Pembukaan UUD 1945 memuat empat tujuan negara: melindungi segenap bangsa, memajukan kesejahteraan umum, mencerdaskan kehidupan bangsa, dan ikut melaksanakan ketertiban dunia.',
    underlyingConcept: 'Empat tujuan nasional dalam Pembukaan UUD 1945 Alinea ke-4.',
    quickTip: 'Alinea 4 Pembukaan UUD 1945 memuat tujuan negara, ketentuan UUD, bentuk republik, dan rumusan Pancasila.',
  },
  {
    id: 'twk5-093',
    category: 'TWK',
    subcategory: 'Empat Konsensus Kebangsaan (Bhinneka Tunggal Ika)',
    difficulty: 'Menengah',
    prompt:
      'Asal-usul ungkapan "Bhinneka Tunggal Ika" yang dikutip dari Kitab Sutasoma karya Mpu Tantular pada masa Kerajaan Majapahit mengajarkan prinsip kehidupan sosial berupa...',
    correct: {
      text: 'Meskipun berbeda-beda agama, suku, dan budaya, pada hakikatnya tetap satu kesatuan tujuan kemanusiaan dan persatuan bangsa.',
      explanation: 'Tepat. Semboyan Bhinneka Tunggal Ika Tan Hana Dharma Mangrwa menolak perpecahan atas nama perbedaan.',
    },
    distractors: [
      { text: 'Mengharuskan seluruh warga melepaskan identitas suku dan bahasa ibu agar menjadi seragam.', explanation: 'Bhinneka justru mengakui keberagaman (pluralitas), bukan asimilasi paksa yang menghapus budaya daerah.' },
      { text: 'Memberikan hak istimewa pemerintahan hanya kepada wilayah bekas pusat kerajaan kuno.', explanation: 'NKRI modern memperlakukan seluruh daerah secara setara dalam konstitusi.' },
      { text: 'Membenarkan pemisahan permukiman warga menurut kelompok etnis demi ketertiban.', explanation: 'Segregasi sosial justru bertentangan dengan semangat pembauran persatuan.' },
      { text: 'Menetapkan satu budaya daerah sebagai budaya tunggal yang wajib dipraktikkan di seluruh acara.', explanation: 'Kebudayaan nasional merupakan puncak-puncak serta keragaman budaya seluruh daerah.' },
    ],
    detailedExplanation:
      'Bhinneka Tunggal Ika mengakui perbedaan (kebhinekaan) secara jujur sekaligus memadukannya dalam komitmen ke-Indonesia-an yang satu (ketunggalan).',
    underlyingConcept: 'Filosofi Bhinneka Tunggal Ika: bersatu dalam keragaman tanpa penyeragaman paksa.',
    quickTip: 'Bhinneka Tunggal Ika menghargai keunikan identitas daerah dalam satu ikatan NKRI.',
  },
  {
    id: 'twk5-094',
    category: 'TWK',
    subcategory: 'Empat Konsensus Kebangsaan (Bhinneka Tunggal Ika)',
    difficulty: 'Lanjutan',
    prompt:
      'Pada saat merancang jadwal kegiatan pelatihan nasional ASN di pusat pelatihan, panitia menyesuaikan menu konsumsi halal, vegetaris, serta menyediakan akses kursi roda dan juru bahasa isyarat. Kebijakan ini paling mencerminkan...',
    correct: {
      text: 'Inklusivitas nyata dalam implementasi Bhinneka Tunggal Ika dan hak kesetaraan peserta.',
      explanation: 'Tepat. Memfasilitasi kebutuhan beragam agama, kondisi fisik, dan latar belakang peserta mencerminkan penghormatan keberagaman.',
    },
    distractors: [
      { text: 'Pemborosan anggaran pelatihan demi memenuhi keinginan khusus sebagian peserta.', explanation: 'Akomodasi layak bagi kebutuhan agama dan disabilitas merupakan standar pelayanan publik inklusif.' },
      { text: 'Upaya memisahkan peserta penyandang disabilitas dari kelas utama pelatihan.', explanation: 'Justru penyediaan juru bahasa isyarat dan ramp memungkinkan peserta belajar bersama di kelas utama.' },
      { text: 'Pengabaian budaya lokal ibu kota demi meniru protokol organisasi luar negeri.', explanation: 'Pelayanan inklusif adalah wujud langsung pengamalan nilai luhur Pancasila.' },
      { text: 'Penghapusan kriteria kelulusan kompetensi dasar pelatihan bagi peserta berkebutuhan khusus.', explanation: 'Aksesibilitas memfasilitasi sarana belajar yang setara agar setiap orang mampu berkompetisi adil.' },
    ],
    detailedExplanation:
      'Makna Bhinneka Tunggal Ika di era modern tidak hanya mencakup suku dan agama, melainkan juga inklusivitas terhadap penyandang disabilitas dan keragaman kebutuhan warga.',
    underlyingConcept: 'Inklusivitas keragaman dan aksesibilitas dalam Bhinneka Tunggal Ika.',
    quickTip: 'Akomodasi kebutuhan beragam peserta (agama, budaya, disabilitas) = inklusivitas nyata.',
  },
  {
    id: 'twk5-095',
    category: 'TWK',
    subcategory: 'Empat Konsensus Kebangsaan (NKRI)',
    difficulty: 'Menengah',
    prompt:
      'Pasal 1 Ayat (1) bersama Pasal 37 Ayat (5) UUD NRI Tahun 1945 memberikan perlindungan konstitusional istimewa terhadap Negara Kesatuan Republik Indonesia, yakni...',
    correct: {
      text: 'Khusus mengenai bentuk Negara Kesatuan Republik Indonesia tidak dapat dilakukan perubahan melalui amandemen UUD sekalipun.',
      explanation: 'Tepat. Pasal 37 Ayat (5) secara eksplisit mengunci bentuk NKRI sebagai kesepakatan final yang tidak boleh diubah.',
    },
    distractors: [
      { text: 'Indonesia dapat sewaktu-waktu berubah menjadi negara serikat apabila diusulkan oleh sepuluh provinsi.', explanation: 'Pasal 37 Ayat (5) menutup ruang perubahan bentuk negara kesatuan menjadi federasi/serikat.' },
      { text: 'Pembukaan UUD 1945 bagian alinea ke-4 boleh dihapus untuk menyesuaikan tren hukum internasional.', explanation: 'Pembukaan UUD 1945 memuat dasar negara Pancasila dan proklamasi sehingga menjadi kaidah fundamental tetap.' },
      { text: 'MPR berwenang membubarkan pemerintahan daerah otonom tanpa dasar undang-undang.', explanation: 'Pembagian wilayah daerah otonom dilindungi dan diatur lewat undang-undang.' },
      { text: 'Masa jabatan presiden diperpanjang otomatis apabila negara memasuki tahap pemulihan ekonomi.', explanation: 'Pasal 7 UUD 1945 membatasi masa jabatan presiden 5 tahun dan dapat dipilih kembali maksimal 1 kali.' },
    ],
    detailedExplanation:
      'Kesepakatan dasar MPR saat melakukan amandemen UUD 1945 mencakup: tidak mengubah Pembukaan UUD 1945, tetap mempertahankan NKRI, mempertegas sistem presidensial, memasukkan penjelasan normatif ke pasal, dan perubahan secara adendum.',
    underlyingConcept: 'Ketentuan Pasal 37 Ayat (5) tentang ketetapan final bentuk NKRI.',
    quickTip: 'Pasal 37 Ayat (5): Bentuk NKRI TIDAK DAPAT diubah.',
  },
  {
    id: 'twk5-096',
    category: 'TWK',
    subcategory: 'Empat Konsensus Kebangsaan (UUD 1945)',
    difficulty: 'Lanjutan',
    prompt:
      'Mengapa kedudukan Pembukaan UUD NRI Tahun 1945 tidak dapat diubah oleh MPR meskipun MPR memiliki kewenangan mengubah pasal-pasal batang tubuh UUD 1945?',
    correct: {
      text: 'Mengubah Pembukaan berarti membubarkan eksistensi proklamasi, cita hukum, serta dasar negara Pancasila yang melahirkan NKRI.',
      explanation: 'Tepat. Pembukaan UUD 1945 merupakan pokok kaidah negara yang fundamental (Staatsfundamentalnorm) dan terkait langsung dengan Proklamasi 17 Agustus 1945.',
    },
    distractors: [
      { text: 'Karena teks Pembukaan UUD 1945 ditulis terlalu panjang sehingga sulit disunting ulang.', explanation: 'Alasannya bersifat yuridis-filosofis konstitusional, bukan teknis panjang naskah.' },
      { text: 'Sebab Pembukaan UUD 1945 hanya memuat daftar nama pahlawan kemerdekaan nasional.', explanation: 'Pembukaan memuat prinsip kedaulatan rakyat, tujuan negara, dan lima sila Pancasila.' },
      { text: 'Karena pasal-pasal batang tubuh tidak memiliki keterkaitan makna dengan Pembukaan.', explanation: 'Seluruh pasal batang tubuh justru merupakan penjabaran normatif dari pokok pikiran Pembukaan.' },
      { text: 'Sebab Mahkamah Internasional melarang negara anggota mengubah teks mukadimah konstitusinya.', explanation: 'Larangan ini merupakan kesepakatan kedaulatan konstitusional bangsa Indonesia sendiri.' },
    ],
    detailedExplanation:
      'Pembukaan UUD 1945 mengandung empat pokok pikiran yang menjelma dalam pasal-pasal UUD 1945. Mengubahnya secara hukum dipandang sebagai pembubaran negara proklamasi 1945.',
    underlyingConcept: 'Kedudukan Pembukaan UUD 1945 sebagai Staatsfundamentalnorm.',
    quickTip: 'Mengubah Pembukaan UUD 1945 = secara hukum berarti membubarkan negara Proklamasi 1945.',
  },
  {
    id: 'twk5-097',
    category: 'TWK',
    subcategory: 'Empat Konsensus Kebangsaan (Pancasila)',
    difficulty: 'Menengah',
    prompt:
      'Dalam sidang perumusan dasar negara BPUPKI tahun 1945, pengubahan tujuh kata pada Piagam Jakarta dalam Sidang PPKI 18 Agustus 1945 menunjukkan sikap kenegarawanan para pendiri bangsa, yaitu...',
    correct: {
      text: 'Mengutamakan persatuan dan keutuhan seluruh wilayah Nusantara di atas ego kelompok tertentu.',
      explanation: 'Tepat. Moh. Hatta bersama tokoh Islam seperti Ki Bagus Hadikusumo dan Teuku Hasan bersepakat demi menjaga kesatuan Indonesia dari wilayah timur.',
    },
    distractors: [
      { text: 'Menyerah kepada tekanan pemerintah kolonial asing yang ingin menghapus nilai ketuhanan.', explanation: 'Perubahan berbunyi "Ketuhanan Yang Maha Esa" justru tetap meneguhkan sila ketuhanan secara inklusif.' },
      { text: 'Menghilangkan seluruh ajaran moral dan agama dari kehidupan bernegara Indonesia.', explanation: 'Sila Pertama "Ketuhanan Yang Maha Esa" ditempatkan sebagai sila teratas yang menjiwai sila lainnya.' },
      { text: 'Membubarkan keanggotaan wakil daerah luar Jawa dari keanggotaan PPKI.', explanation: 'Justru aspirasi warga Indonesia bagian timur didengar dengan hormat demi persatuan.' },
      { text: 'Mengganti sistem pemerintahan presidensial menjadi kerajaan konstitusional.', explanation: 'PPKI tanggal 18 Agustus 1945 menetapkan bentuk negara kesatuan republik dengan presiden terpilih.' },
    ],
    detailedExplanation:
      'Keputusan mulia para tokoh PPKI pada pagi hari 18 Agustus 1945 membuktikan kesadaran tinggi untuk menjaga Indonesia tetap utuh bagi seluruh pemeluk agama dari Sabang hingga Merauke.',
    underlyingConcept: 'Jiwa kenegarawanan dan kompromi persatuan 18 Agustus 1945.',
    quickTip: '18 Agustus 1945 = keteladanan mengalah demi persatuan utuh seluruh bangsa.',
  },
  {
    id: 'twk5-098',
    category: 'TWK',
    subcategory: 'Empat Konsensus Kebangsaan (NKRI)',
    difficulty: 'Lanjutan',
    prompt:
      'Dalam tata kelola negara kesatuan bersistem desentralisasi (otonomi daerah), urusan pemerintahan absolut yang tetap menjadi kewenangan mutlak pemerintah pusat sesuai UU No. 23 Tahun 2014 meliputi...',
    correct: {
      text: 'Politik luar negeri, pertahanan, keamanan, yustisi, moneter dan fiskal nasional, serta agama.',
      explanation: 'Tepat. Keenam bidang absolut tersebut dikelola langsung oleh pemerintah pusat agar kedaulatan dan kesatuan nasional terjaga.',
    },
    distractors: [
      { text: 'Pengelolaan pasar tradisional, dinas pemadam kebakaran, dan kebersihan kota.', explanation: 'Urusan pelayanan lokal tersebut diserahkan kepada pemerintah daerah (urusan konkuren).' },
      { text: 'Penerbitan izin mendirikan bangunan perumahan serta pajak reklame kabupaten.', explanation: 'Perizinan dan retribusi daerah merupakan kewenangan pemerintahan daerah.' },
      { text: 'Pertahanan militer, pengadilan agama, serta pengelolaan seluruh sekolah taman kanak-kanak.', explanation: 'Pendidikan dasar dan PAUD merupakan urusan wajib pemerintahan daerah.' },
      { text: 'Pengaturan lalu lintas pasar desa, kebijakan moneter bank sentral, dan wisata pantai.', explanation: 'Hanya moneter yang absolut pusat; wisata lokal dan pasar desa menjadi wewenang daerah.' },
    ],
    detailedExplanation:
      'Enam urusan absolut pemerintah pusat ("Pol-Han-Kam-Yus-Mon-Ag"): Politik luar negeri, Pertahanan, Keamanan, Yustisi (peradilan/hukum), Moneter & Fiskal nasional, dan Agama.',
    underlyingConcept: 'Pembagian urusan pemerintahan absolut pusat vs otonomi daerah.',
    quickTip: 'Hafalan cepat 6 Urusan Pusat: Pol-Han-Kam-Yus-Mon-Ag.',
  },
  {
    id: 'twk5-099',
    category: 'TWK',
    subcategory: 'Empat Konsensus Kebangsaan (UUD 1945)',
    difficulty: 'Menengah',
    prompt:
      'Hak Dewan Perwakilan Rakyat untuk melakukan penyelidikan terhadap pelaksanaan suatu undang-undang dan/atau kebijakan pemerintah yang berkaitan dengan hal penting, strategis, serta berdampak luas pada kehidupan bermasyarakat disebut...',
    correct: {
      text: 'Hak Angket.',
      explanation: 'Tepat. Hak Angket adalah hak penyelidikan strategis; Hak Interpelasi adalah hak meminta keterangan; Hak Menyatakan Pendapat adalah sikap politik DPR.',
    },
    distractors: [
      { text: 'Hak Interpelasi.', explanation: 'Hak Interpelasi sebatas meminta keterangan kepada pemerintah mengenai kebijakan penting dan strategis.' },
      { text: 'Hak Imunitas.', explanation: 'Hak Imunitas melindungi anggota DPR dari penuntutan hukum atas pernyataan dalam sidang tugasnya.' },
      { text: 'Hak Budget.', explanation: 'Hak Budget berkaitan dengan pembahasan dan persetujuan APBN.' },
      { text: 'Hak Inisiatif.', explanation: 'Hak Inisiatif adalah hak anggota DPR mengajukan usul rancangan undang-undang.' },
    ],
    detailedExplanation:
      'Berdasarkan Pasal 20A Ayat (2) UUD 1945, DPR mempunyai tiga hak pengawasan utama: Hak Interpelasi (meminta keterangan), Hak Angket (melakukan penyelidikan), dan Hak Menyatakan Pendapat.',
    underlyingConcept: 'Fungsi dan hak pengawasan DPR menurut Pasal 20A UUD 1945.',
    quickTip: 'Interpelasi = tanya/keterangan; Angket = selidik (investigasi); Menyatakan Pendapat = sikap resmi.',
  },
  {
    id: 'twk5-100',
    category: 'TWK',
    subcategory: 'Empat Konsensus Kebangsaan (UUD 1945)',
    difficulty: 'Lanjutan',
    prompt:
      'Sesuai Pasal 22 Ayat (1) dan (2) UUD NRI Tahun 1945, apabila dalam hal ihwal kegentingan yang memaksa Presiden menetapkan Peraturan Pemerintah Pengganti Undang-Undang (Perppu), maka status Perppu tersebut pada masa sidang DPR berikutnya adalah...',
    correct: {
      text: 'Harus mendapat persetujuan DPR dalam persidangan yang berikut; jika tidak mendapat persetujuan, Perppu wajib dicabut.',
      explanation: 'Tepat. Mekanisme ini memastikan kewenangan darurat Presiden tetap dikontrol parlemen agar tidak menyimpang dari demokrasi konstitusional.',
    },
    distractors: [
      { text: 'Langsung berlaku permanen sebagai undang-undang tanpa perlu dibahas oleh DPR.', explanation: 'Perppu bukan UU permanen otomatis; ia memerlukan persetujuan DPR pada sidang berikutnya.' },
      { text: 'Otomatis gugur dalam tujuh hari kerja apabila Mahkamah Agung tidak menandatanganinya.', explanation: 'Pengujian dan persetujuan politik Perppu berada pada DPR, bukan tanda tangan MA.' },
      { text: 'Menjadi kewenangan gubernur setiap provinsi untuk menerima atau menolaknya.', explanation: 'Perppu adalah regulasi tingkat nasional yang dibahas antara Presiden dan DPR.' },
      { text: 'Ditetapkan melalui referendum warga sebelum dibawa ke rapat paripurna DPR.', explanation: 'UUD 1945 Pasal 22 tidak mensyaratkan referendum untuk pengesahan Perppu.' },
    ],
    detailedExplanation:
      'Pasal 22 UUD 1945 menjaga keseimbangan kekuasaan: Presiden dapat bertindak cepat lewat Perppu saat kegentingan memaksa, namun DPR berhak menyetujui (menjadi UU) atau menolak (harus dicabut).',
    underlyingConcept: 'Kontrol konstitusional DPR terhadap penetapan Perppu (Pasal 22 UUD 1945).',
    quickTip: 'Perppu setara UU sementara -> Wajib dibawa ke DPR di sidang berikut; ditolak = harus dicabut.',
  },
  {
    id: 'twk5-101',
    category: 'TWK',
    subcategory: 'Empat Konsensus Kebangsaan (Pancasila)',
    difficulty: 'Pemula',
    prompt:
      'Sila Pancasila yang menjadi dasar moral bagi penyelenggaraan demokrasi Indonesia agar terhindar dari "tirani mayoritas" maupun "anarki minoritas" adalah...',
    correct: {
      text: 'Sila Keempat, karena demokrasi Pancasila dipimpin oleh hikmat kebijaksanaan dalam permusyawaratan/perwakilan.',
      explanation: 'Tepat. Hikmat kebijaksanaan menempatkan akal sehat, etika, dan musyawarah adil di atas dominasi jumlah suara semata.',
    },
    distractors: [
      { text: 'Sila Pertama, karena mewajibkan satu keyakinan resmi dalam pemilihan umum.', explanation: 'Indonesia menjamin kebebasan beragama setara dalam demokrasi.' },
      { text: 'Sila Kedua, karena menetapkan sistem suara tunggal tanpa lembaga perwakilan.', explanation: 'Indonesia menganut demokrasi perwakilan dan permusyawaratan sebagaimana Sila ke-4.' },
      { text: 'Sila Ketiga, karena melarang berdirinya lebih dari satu partai politik peserta pemilu.', explanation: 'Sistem multipartai yang demokratis dijamin dalam koridor Pancasila dan UUD 1945.' },
      { text: 'Sila Kelima, karena menentukan hasil suara pemilihan dengan pembagian anggaran daerah.', explanation: 'Prinsip hikmat kebijaksanaan bermusyawarah dirumuskan langsung dalam Sila ke-4.' },
    ],
    detailedExplanation:
      'Demokrasi Pancasila tidak sekadar "50%+1 menang mutlak" tanpa memperhatikan keadilan minoritas, melainkan dipimpin oleh "hikmat kebijaksanaan" yang mengutamakan mufakat serta kemaslahatan umum.',
    underlyingConcept: 'Hakikat Demokrasi Pancasila dalam Sila ke-4.',
    quickTip: 'Hikmat kebijaksanaan = akal sehat + etika moral menghindari tirani mayoritas.',
  },
  {
    id: 'twk5-102',
    category: 'TWK',
    subcategory: 'Empat Konsensus Kebangsaan (Bhinneka Tunggal Ika)',
    difficulty: 'Lanjutan',
    prompt:
      'Dalam menjaga harmoni sosial di lingkungan perumahan baru yang warganya berasal dari latar belakang suku, agama, serta status ekonomi beragam, sikap warga yang paling tepat mencerminkan Bhinneka Tunggal Ika adalah...',
    correct: {
      text: 'Mengadakan kerja bakti bersama tanpa membeda-bedakan latar belakang serta saling menjaga ketenangan saat hari besar keagamaan.',
      explanation: 'Tepat. Interaksi lintas latar belakang dalam kegiatan sosial membangun kepercayaan dan kerukunan nyata.',
    },
    distractors: [
      { text: 'Membentuk kelompok ronda khusus hanya bagi warga yang memiliki suku asal yang sama.', explanation: 'Pengelompokan eksklusif suku memperkuat sekat dan kecurigaan sosial.' },
      { text: 'Menghindari pertemuan RT agar tidak pernah terlibat perbedaan kebiasaan budaya.', explanation: 'Menutup interaksi justru menjauhkan warga dari semangat kebersamaan.' },
      { text: 'Mewajibkan seluruh pendatang baru mengganti logat bicaranya agar terdengar sama.', explanation: 'Keanekaragaman bahasa dan logat daerah merupakan kekayaan budaya yang dihormati.' },
      { text: 'Mengizinkan pengeras suara acara pribadi hingga tengah malam tanpa memberi tahu tetangga.', explanation: 'Toleransi bermasyarakat menuntut tenggang rasa menjaga kenyamanan bersama.' },
    ],
    detailedExplanation:
      'Bhinneka Tunggal Ika di tingkat akar rumput hidup melalui empati sosial, tenggang rasa beragama, dan gotong royong antarwarga majemuk.',
    underlyingConcept: 'Kerukunan lintas identitas di masyarakat majemuk.',
    quickTip: 'Gotong royong terbuka + tenggang rasa antarumat = pengamalan Bhinneka sehari-hari.',
  },
  {
    id: 'twk5-103',
    category: 'TWK',
    subcategory: 'Empat Konsensus Kebangsaan (UUD 1945)',
    difficulty: 'Menengah',
    prompt:
      'Menurut Pasal 24B UUD NRI Tahun 1945, fungsi lembaga negara independen Komisi Yudisial (KY) dalam sistem kekuasaan kehakiman Indonesia adalah...',
    correct: {
      text: 'Mengusulkan pengangkatan hakim agung serta menjaga dan menegakkan kehormatan, keluhuran martabat, serta perilaku hakim.',
      explanation: 'Tepat. KY berperan sebagai pengawas eksternal etik perilaku hakim dan penyeleksi calon hakim agung.',
    },
    distractors: [
      { text: 'Memutus langsung perkara banding pidana korupsi di tingkat provinsi.', explanation: 'Kewenangan mengadili berada pada pengadilan negeri, pengadilan tinggi, dan MA.' },
      { text: 'Membatalkan putusan Mahkamah Konstitusi apabila dinilai tidak populer di media.', explanation: 'Putusan MK bersifat final dan mengikat, tidak dapat dibatalkan oleh KY.' },
      { text: 'Mengangkat serta memberhentikan jaksa agung dan kepala kepolisian daerah.', explanation: 'Pengangkatan Jaksa Agung dan Kapolri merupakan hak prerogatif Presiden.' },
      { text: 'Menyusun anggaran operasional seluruh pengadilan tanpa persetujuan DPR.', explanation: 'Anggaran lembaga negara ditetapkan melalui UU APBN bersama DPR dan Pemerintah.' },
    ],
    detailedExplanation:
      'Pasal 24B UUD 1945 memberikan KY kewenangan menjaga keluhuran martabat hakim (fungsi etik dan seleksi calon hakim agung), bukan memutus perkara pengadilan.',
    underlyingConcept: 'Kedudukan dan wewenang Komisi Yudisial (Pasal 24B UUD 1945).',
    quickTip: 'KY = usul calon Hakim Agung + jaga kehormatan & perilaku etik hakim.',
  },
  {
    id: 'twk5-104',
    category: 'TWK',
    subcategory: 'Empat Konsensus Kebangsaan (Pancasila)',
    difficulty: 'Lanjutan',
    prompt:
      'Pada kasus sengketa lahan antara petani kecil dan korporasi besar, pemerintah desa berupaya memastikan warga miskin tetap memperoleh akses pendampingan bantuan hukum gratis yang setara di pengadilan. Langkah ini selaras dengan dimensi...',
    correct: {
      text: 'Keadilan sosial (Sila ke-5) dan persamaan kedudukan di hadapan hukum (Pasal 27 Ayat 1 UUD 1945).',
      explanation: 'Tepat. Bantuan hukum gratis bagi masyarakat tidak mampu menjamin keadilan hukum tidak hanya dimiliki pihak berduit.',
    },
    distractors: [
      { text: 'Kebebasan berusaha tanpa batas bagi pemilik modal terbesar.', explanation: 'Negara hukum melindungi warga rentan dari ketimpangan akses keadilan.' },
      { text: 'Asas sentralisasi hukum adat tanpa memperhatikan peraturan pertanahan nasional.', explanation: 'Pendampingan dilakukan lewat jalur pengadilan sesuai hukum yang berlaku.' },
      { text: 'Prinsip intervensi eksekutif untuk memaksa hakim memenangkan gugatan warga.', explanation: 'Pendampingan hukum memberi pembelaan adil, bukan menekan independensi hakim.' },
      { text: 'Kebijakan penghapusan hak guna usaha di seluruh wilayah Indonesia.', explanation: 'Kasus ini menyoroti akses bantuan hukum yang adil (access to justice).' },
    ],
    detailedExplanation:
      'Sila ke-5 menjamin keadilan sosial termasuk di bidang hukum (Pasal 27 Ayat 1 & Pasal 28D Ayat 1 UUD 1945), diwujudkan negara lewat program bantuan hukum bagi masyarakat miskin.',
    underlyingConcept: 'Keadilan akses hukum bagi warga kurang mampu (Sila ke-5 & Pasal 27 Ayat 1).',
    quickTip: 'Bantuan hukum gratis untuk warga miskin = kesamaan di muka hukum & keadilan sosial.',
  },
  {
    id: 'twk5-105',
    category: 'TWK',
    subcategory: 'Empat Konsensus Kebangsaan (UUD 1945)',
    difficulty: 'Menengah',
    prompt:
      'Pasal 33 Ayat (3) UUD NRI Tahun 1945 menegaskan bahwa bumi dan air dan kekayaan alam yang terkandung di dalamnya dikuasai oleh negara dan dipergunakan untuk...',
    correct: {
      text: 'Sebesar-besar kemakmuran rakyat.',
      explanation: 'Tepat. Penguasaan sumber daya alam oleh negara bukanlah untuk kepentingan monopoli elite, melainkan kesejahteraan seluruh rakyat Indonesia.',
    },
    distractors: [
      { text: 'Meningkatkan cadangan devisa pribadi perusahaan pengelola tambang asing.', explanation: 'Sumber daya alam strategis wajib memberi manfaat utama bagi kemakmuran rakyat Indonesia.' },
      { text: 'Dimiliki mutlak oleh pemerintah provinsi lokasi tambang tanpa dibagi ke APBN.', explanation: 'Hasil pengelolaan SDA dibagi adil antarwilayah dan pusat demi kemakmuran merata.' },
      { text: 'Membiayai proyek komersial negara lain secara gratis.', explanation: 'Pengelolaan SDA diprioritaskan bagi kepentingan nasional rakyat Indonesia.' },
      { text: 'Dikelola tertutup tanpa kewajiban pemulihan lingkungan pascatambang.', explanation: 'Pasal 33 Ayat (4) mengamanatkan ekonomi nasional berwawasan lingkungan dan berkelanjutan.' },
    ],
    detailedExplanation:
      'Pasal 33 Ayat (3) & Ayat (4) UUD 1945 menjadi landasan demokrasi ekonomi Indonesia: SDA dikuasai negara untuk sebesar-besar kemakmuran rakyat dengan prinsip berkelanjutan dan berwawasan lingkungan.',
    underlyingConcept: 'Demokrasi Ekonomi dan Pasal 33 UUD 1945.',
    quickTip: 'Pasal 33(3) = dikuasai negara untuk SEBESAR-BESAR KEMAKMURAN RAKYAT.',
  },
  {
    id: 'twk5-106',
    category: 'TWK',
    subcategory: 'Empat Konsensus Kebangsaan (Pancasila)',
    difficulty: 'Mahir',
    prompt:
      'Sebagai ideologi terbuka, Pancasila mampu mengikuti perkembangan zaman (seperti transformasi kecerdasan buatan dan ekonomi digital tahun 2026–2027) tanpa kehilangan jati dirinya. Hal ini dimungkinkan karena Pancasila memiliki tiga dimensi nilai, yaitu...',
    correct: {
      text: 'Dimensi idealistis (nilai dasar), dimensi normatif (nilai instrumental/hukum), dan dimensi realistis (nilai praksis).',
      explanation: 'Tepat. Nilai dasar Pancasila tetap abadi, sementara nilai instrumental dan praksis terus berkembang menyesuaikan dinamika masyarakat.',
    },
    distractors: [
      { text: 'Dimensi dogmatis, dimensi otoriter, dan dimensi eksklusif.', explanation: 'Ketiga sifat tersebut merupakan ciri ideologi tertutup, berlawanan dengan ideologi terbuka.' },
      { text: 'Dimensi militeristik, dimensi sentralistik, dan dimensi monokultur.', explanation: 'Pancasila bersifat demokratis, desentralistis dalam NKRI, dan majemuk.' },
      { text: 'Dimensi pragmatis tanpa batas yang membolehkan penggantian sila pertama.', explanation: 'Keterbukaan Pancasila tetap berbatas nilai dasar kelima silanya dan Pembukaan UUD 1945.' },
      { text: 'Dimensi ekonomi bebas tanpa perlindungan negara bagi kelompok rentan.', explanation: 'Ekonomi Pancasila mengedepankan asas kekeluargaan dan keadilan sosial.' },
    ],
    detailedExplanation:
      'Menurut Alfian dan kajian ketatanegaraan Indonesia, Pancasila sebagai ideologi terbuka memiliki dimensi realitas, idealitas, dan fleksibilitas (atau nilai dasar, instrumental, praksis) sehingga relevan sepanjang masa.',
    underlyingConcept: 'Pancasila sebagai Ideologi Terbuka (nilai dasar, instrumental, dan praksis).',
    quickTip: 'Ideologi terbuka: nilai dasar tetap, penjabaran hukum (instrumental) & praktik (praksis) adaptif.',
  },
  {
    id: 'twk5-107',
    category: 'TWK',
    subcategory: 'Empat Konsensus Kebangsaan (NKRI)',
    difficulty: 'Menengah',
    prompt:
      'Keberadaan daerah otonomi khusus seperti Daerah Istimewa Yogyakarta, Aceh, serta Provinsi-provinsi di Papua dalam sistem Negara Kesatuan Republik Indonesia diakui oleh UUD NRI Tahun 1945 melalui Pasal...',
    correct: {
      text: 'Pasal 18B Ayat (1) yang mengakui dan menghormati satuan-satuan pemerintahan daerah yang bersifat khusus atau istimewa yang diatur dengan undang-undang.',
      explanation: 'Tepat. Otonomi khusus/istimewa adalah pengakuan konstitusional keanekaragaman historis dan kultural di dalam bingkai NKRI.',
    },
    distractors: [
      { text: 'Pasal 1 Ayat (3) yang mengubah bentuk NKRI menjadi negara federasi.', explanation: 'Pasal 1 Ayat (3) menyatakan Indonesia adalah negara hukum, dan bentuk NKRI tetap negara kesatuan.' },
      { text: 'Pasal 37 Ayat (5) yang memberikan hak kemerdekaan politik daerah dari NKRI.', explanation: 'Pasal 37 Ayat (5) justru melarang perubahan bentuk Negara Kesatuan Republik Indonesia.' },
      { text: 'Pasal 29 Ayat (1) yang mengatur lembaga yudikatif di tingkat kabupaten.', explanation: 'Pasal 29 Ayat (1) menegaskan negara berdasar atas Ketuhanan Yang Maha Esa.' },
      { text: 'Pasal 10 yang menetapkan jabatan gubernur seumur hidup bagi seluruh provinsi.', explanation: 'Pasal 10 mengatur Presiden memegang kekuasaan tertinggi atas Angkatan Darat, Laut, dan Udara.' },
    ],
    detailedExplanation:
      'Pasal 18B Ayat (1) mengakomodasi kekhususan dan keistimewaan daerah dalam kerangka NKRI (desentralisasi asimetris), sedangkan Pasal 18B Ayat (2) mengakui kesatuan masyarakat hukum adat.',
    underlyingConcept: 'Desentralisasi asimetris dan Pasal 18B UUD 1945.',
    quickTip: 'Pasal 18B(1) = Daerah khusus/istimewa; Pasal 18B(2) = Masyarakat hukum adat.',
  },
  {
    id: 'twk5-108',
    category: 'TWK',
    subcategory: 'Empat Konsensus Kebangsaan (UUD 1945)',
    difficulty: 'Lanjutan',
    prompt:
      'Berdasarkan Pasal 7B UUD NRI Tahun 1945, pemberhentian Presiden dan/atau Wakil Presiden dalam masa jabatannya oleh MPR hanya dapat dilakukan apabila terbukti melakukan pelanggaran hukum berat setelah melalui proses konstitusional, yaitu...',
    correct: {
      text: 'Usul DPR dengan syarat dukungan minimal 2/3 rapat paripurna yang dihadiri minimal 2/3 anggota, diperiksa dan diputus terbukti oleh MK, lalu diputuskan dalam sidang MPR.',
      explanation: 'Tepat. Mekanisme berjenjang DPR -> MK -> MPR mencegah pemakzulan politis sewenang-wenang dalam sistem presidensial.',
    },
    distractors: [
      { text: 'Keputusan rapat tertutup pimpinan partai koalisi tanpa melibatkan DPR dan MK.', explanation: 'Pemakzulan harus menempuh pembuktian hukum oleh Mahkamah Konstitusi.' },
      { text: 'Putusan langsung Badan Pemeriksa Keuangan setelah audit anggaran tahunan.', explanation: 'BPK menyerahkan laporan hasil audit ke lembaga perwakilan, bukan memberhentikan Presiden.' },
      { text: 'Jajak pendapat daring oleh lembaga survei swasta yang mendapat suara mayoritas.', explanation: 'Konstitusi mengatur prosedur hukum formal melalui DPR, MK, dan MPR.' },
      { text: 'Keputusan sepihak Mahkamah Agung setelah menerima laporan dari gubernur.', explanation: 'Kewenangan mengadili usulan pemakzulan DPR berada di Mahkamah Konstitusi.' },
    ],
    detailedExplanation:
      'Mekanisme pemakzulan (impeachment) di Indonesia menjamin stabilitas sistem presidensial: DPR mengajukan usul (syarat kuorum & setuju 2/3), MK wajib memeriksa & memutus pendapat DPR, lalu MPR memutus secara akhir.',
    underlyingConcept: 'Prosedur checks and balances pemberhentian Presiden (Pasal 7B UUD 1945).',
    quickTip: 'Alur Pemakzulan Pasal 7B: Usul DPR (2/3) -> Uji Bukti Hukum MK -> Keputusan Sidang MPR.',
  },
  {
    id: 'twk5-109',
    category: 'TWK',
    subcategory: 'Empat Konsensus Kebangsaan (Pancasila)',
    difficulty: 'Menengah',
    prompt:
      'Sikap rela mengantre dengan tertib di ruang pelayanan publik meskipun memiliki kedudukan tinggi atau mengenal kepala kantor merupakan pengamalan nilai dasar Pancasila yaitu...',
    correct: {
      text: 'Menjunjung persamaan hak, martabat, serta keadilan bagi sesama warga pengguna layanan (Sila ke-2 dan ke-5).',
      explanation: 'Tepat. Tidak meminta perlakuan istimewa saat mengantre menghargai waktu dan hak orang lain secara adil.',
    },
    distractors: [
      { text: 'Menunjukkan kesetiaan kepada kebijakan sentralisasi jadwal kerja kantor pemerintah.', explanation: 'Tertib antrean menyangkut nilai kesetaraan martabat manusia dan keadilan hak bersama.' },
      { text: 'Mempercepat proses pembinaan komponen cadangan di lingkungan pegawai negeri.', explanation: 'Tertib antrean tidak berkaitan langsung dengan rekrutmen komponen cadangan.' },
      { text: 'Membatasi hak petugas keamanan dalam menanyakan keperluan tamu kantor.', explanation: 'Prosedur keamanan resepsionis tetap dihormati oleh setiap pengunjung.' },
      { text: 'Mengurangi jumlah loket pelayanan yang beroperasi pada siang hari.', explanation: 'Ketertiban pemohon dan kesiapan loket sama-sama meningkatkan kualitas layanan.' },
    ],
    detailedExplanation:
      'Menghargai antrean dan menolak jalan pintas koneksi pribadi memperlihatkan kesadaran kesamaan derajat (Sila ke-2) dan keadilan hak publik (Sila ke-5).',
    underlyingConcept: 'Etika kesetaraan dan keadilan di ruang publik (Sila ke-2 & ke-5).',
    quickTip: 'Antre tertib tanpa memakai "privilege" koneksi = penghormatan hak dan kesetaraan sesama.',
  },
  {
    id: 'twk5-110',
    category: 'TWK',
    subcategory: 'Empat Konsensus Kebangsaan (UUD 1945)',
    difficulty: 'Pemula',
    prompt:
      'Jaminan negara atas hak setiap warga negara untuk memperoleh informasi serta berkomunikasi mengembangkan pribadi dan lingkungan sosialnya dengan menggunakan segala jenis saluran yang tersedia diatur secara jelas dalam UUD NRI Tahun 1945 Pasal...',
    correct: {
      text: 'Pasal 28F.',
      explanation: 'Tepat. Pasal 28F mengatur hak berkomunikasi dan memperoleh informasi, bagian dari Bab XA tentang Hak Asasi Manusia.',
    },
    distractors: [
      { text: 'Pasal 28A.', explanation: 'Pasal 28A mengatur hak untuk hidup serta mempertahankan hidup dan kehidupannya.' },
      { text: 'Pasal 28H Ayat (4).', explanation: 'Pasal 28H Ayat (4) mengatur hak memiliki hak milik pribadi yang tidak boleh diambil sewenang-wenang.' },
      { text: 'Pasal 30 Ayat (1).', explanation: 'Pasal 30 Ayat (1) mengatur hak dan kewajiban dalam usaha pertahanan dan keamanan negara.' },
      { text: 'Pasal 32 Ayat (2).', explanation: 'Pasal 32 Ayat (2) mengatur penghormatan negara terhadap bahasa daerah sebagai kekayaan budaya nasional.' },
    ],
    detailedExplanation:
      'Pasal 28F UUD 1945 menjadi payung konstitusional kebebasan memperoleh informasi dan keterbukaan informasi publik (UU KIP) di era layanan digital.',
    underlyingConcept: 'Hak Asasi Manusia dalam Bab XA UUD 1945 (Pasal 28F).',
    quickTip: '28A = hidup; 28C = pendidikan/ilmu; 28E = agama/pendapat; 28F = komunikasi & informasi; 28H = sehat/lingkungan.',
  },
  {
    id: 'twk5-111',
    category: 'TWK',
    subcategory: 'Empat Konsensus Kebangsaan (NKRI)',
    difficulty: 'Lanjutan',
    prompt:
      'Bagaimana prinsip Wawasan Nusantara memandang keragaman kondisi geografis dan kekayaan sumber daya antar-pulau di Indonesia?',
    correct: {
      text: 'Seluruh wilayah beserta kekayaan alam Nusantara merupakan satu kesatuan politik, ekonomi, sosial budaya, dan pertahanan keamanan.',
      explanation: 'Tepat. Wawasan Nusantara memandang wilayah kepulauan sebagai satu ruang hidup utuh demi kemakmuran bersama.',
    },
    distractors: [
      { text: 'Provinsi yang memiliki tambang mineral tidak perlu terhubung dalam sistem logistik nasional.', explanation: 'Wawasan Nusantara menuntut keterhubungan ekonomi dan pemerataan harga antar-pulau.' },
      { text: 'Laut antar-pulau adalah pemisah mutlak yang tidak menjadi bagian wilayah hukum nasional.', explanation: 'Laut Nusantara merupakan pemersatu yang tak terpisahkan dalam kedaulatan NKRI.' },
      { text: 'Kebudayaan daerah luar Jawa dibiarkan berkembang terpisah tanpa masuk khazanah nasional.', explanation: 'Seluruh kekayaan budaya daerah merupakan satu kesatuan budaya bangsa Indonesia.' },
      { text: 'Pertahanan wilayah di pulau terluar sepenuhnya diserahkan kepada swadaya nelayan desa.', explanation: 'Ancaman terhadap satu daerah dianggap ancaman terhadap seluruh kedaulatan bangsa.' },
    ],
    detailedExplanation:
      'Wawasan Nusantara adalah cara pandang bangsa Indonesia tentang diri dan lingkungannya berdasarkan Pancasila dan UUD 1945 dalam empat kesatuan: POLEKSOSBUDHANKAM.',
    underlyingConcept: 'Konsep kesatuan Wawasan Nusantara (POLEKSOSBUDHANKAM).',
    quickTip: 'Wawasan Nusantara = Indonesia satu kesatuan Politik, Ekonomi, Sosial Budaya, dan Pertahanan Keamanan.',
  },
  {
    id: 'twk5-112',
    category: 'TWK',
    subcategory: 'Empat Konsensus Kebangsaan (Pancasila)',
    difficulty: 'Menengah',
    prompt:
      'Mengapa perbuatan main hakim sendiri (persekusi atau kekerasan massa) terhadap terduga pelaku pelanggaran hukum bertentangan keras dengan nilai Pancasila dan UUD 1945?',
    correct: {
      text: 'Melanggar asas negara hukum (Pasal 1 Ayat 3), asas praduga tak bersalah, dan nilai Kemanusiaan yang Adil dan Beradab.',
      explanation: 'Tepat. Indonesia adalah negara hukum (rechtsstaat), bukan negara kekuasaan massa atau balas dendam sepihak.',
    },
    distractors: [
      { text: 'Karena aparat kepolisian tidak memiliki kantor cabang di setiap kecamatan.', explanation: 'Polsek dan aparat hukum hadir menjamin proses hukum yang sah dan bermartabat.' },
      { text: 'Sebab pelaku kejahatan dibebaskan dari segala proses penyidikan pengadilan.', explanation: 'Proses penangkapan dan pembuktian tetap dilakukan tegas lewat jalur kepolisian dan peradilan.' },
      { text: 'Karena perbuatan tersebut mengurangi pendapatan pajak reklame pemerintah daerah.', explanation: 'Alasannya menyangkut pelanggaran HAM, hukum pidana, dan sila kemanusiaan.' },
      { text: 'Sebab warga dilarang mengamankan sementara terduga pelaku sebelum diserahkan kepada polisi.', explanation: 'Warga boleh mengamankan tertangkap tangan tanpa kekerasan lalu segera menyerahkannya ke polisi.' },
    ],
    detailedExplanation:
      'Negara hukum (Pasal 1 Ayat 3) menjamin setiap warga mendapatkan proses hukum yang adil dan melindungi martabat manusia dari kekerasan main hakim sendiri.',
    underlyingConcept: 'Negara Hukum Pasal 1 Ayat (3) dan Sila ke-2 anti-persekusi.',
    quickTip: 'Main hakim sendiri = melanggar Negara Hukum (Pasal 1 Ayat 3) + Sila ke-2.',
  },
  {
    id: 'twk5-113',
    category: 'TWK',
    subcategory: 'Empat Konsensus Kebangsaan (UUD 1945)',
    difficulty: 'Lanjutan',
    prompt:
      'Menurut Pasal 23 Ayat (1) sampai (3) UUD NRI Tahun 1945, apabila DPR tidak menyetujui Rancangan Anggaran Pendapatan dan Belanja Negara (RAPBN) yang diusulkan Presiden, maka langkah konstitusional yang dijalankan adalah...',
    correct: {
      text: 'Pemerintah menjalankan Anggaran Pendapatan dan Belanja Negara (APBN) tahun yang lalu.',
      explanation: 'Tepat. Pasal 23 Ayat (3) memastikan pemerintahan dan layanan masyarakat tidak lumpuh (government shutdown) meskipun RAPBN baru belum disepakati.',
    },
    distractors: [
      { text: 'Seluruh gaji ASN dan layanan publik nasional dihentikan total sampai RAPBN baru disetujui.', explanation: 'UUD 1945 mencegah kelumpuhan pemerintahan dengan ketentuan memakai APBN tahun sebelumnya.' },
      { text: 'Presiden langsung menerbitkan APBN baru sepihak tanpa persetujuan parlemen.', explanation: 'Presiden tetap wajib mengajukan RAPBN kepada DPR, tidak mengesahkan RAPBN baru sepihak.' },
      { text: 'Mahkamah Konstitusi mengambil alih penyusunan alokasi anggaran seluruh kementerian.', explanation: 'Penyusunan anggaran adalah fungsi eksekutif dan legislatif (DPR).' },
      { text: 'Gubernur setiap provinsi mencetak anggaran darurat daerah masing-masing.', explanation: 'Kebijakan fiskal dan pencetakan uang diatur secara nasional.' },
    ],
    detailedExplanation:
      'Pasal 23 Ayat (3) UUD 1945 adalah mekanisme pengaman konstitusional agar pelayanan dasar kepada rakyat tetap berjalan bila pembahasan RAPBN mengalami kebuntuan.',
    underlyingConcept: 'Mekanisme konstitusional RAPBN jika ditolak DPR (Pasal 23 Ayat 3).',
    quickTip: 'Jika DPR tolak RAPBN -> jalankan APBN tahun lalu (mencegah government shutdown).',
  },
  {
    id: 'twk5-114',
    category: 'TWK',
    subcategory: 'Empat Konsensus Kebangsaan (Pancasila)',
    difficulty: 'Menengah',
    prompt:
      'Dalam perspektif Sila Ketiga Pancasila ("Persatuan Indonesia"), cara tepat menyikapi munculnya organisasi kedaerahan di lingkungan kampus atau instansi kerja adalah...',
    correct: {
      text: 'Menjadikan komunitas daerah sebagai wadah silaturahmi serta pengenalan budaya yang tetap terbuka bekerja sama lintas daerah.',
      explanation: 'Tepat. Identitas daerah dirawat tanpa menjadikannya tembok eksklusif yang memisahkan sesama warga negara.',
    },
    distractors: [
      { text: 'Melarang seluruh pegawai memakai bahasa daerah bahkan saat berbincang santai di waktu luang.', explanation: 'Bahasa daerah diakui Pasal 32 Ayat (2) UUD 1945 sebagai kekayaan budaya.' },
      { text: 'Mengutamakan anggota paguyuban daerah sendiri dalam pembagian proyek dinas kantor.', explanation: 'Nepotisme kedaerahan merusak profesionalisme dan memicu perpecahan internal.' },
      { text: 'Membatasi anggota paguyuban agar tidak bergaul akrab dengan rekan dari pulau berbeda.', explanation: 'Eksklusivitas sosial bertentangan dengan nilai persatuan bangsa.' },
      { text: 'Mengubah seluruh kegiatan resmi kantor menggunakan tradisi satu paguyuban tertentu saja.', explanation: 'Kegiatan resmi nasional tetap berpedoman pada standar netral lintas budaya.' },
    ],
    detailedExplanation:
      'Sila ke-3 menempatkan persatuan dan kesatuan di atas kepentingan golongan atau daerah, sehingga komunitas daerah semestinya menjadi jembatan pertukaran budaya, bukan benteng eksklusif.',
    underlyingConcept: 'Pengelolaan identitas kedaerahan dalam bingkai Persatuan Indonesia (Sila ke-3).',
    quickTip: 'Rawat budaya daerah secara inklusif & terbuka; tolak nepotisme atau eksklusivisme daerah.',
  },

  // ================= BAHASA INDONESIA / BAHASA NEGARA (26 Soal: twk5-115 .. twk5-140) =================
  {
    id: 'twk5-115',
    category: 'TWK',
    subcategory: 'Bahasa Indonesia',
    difficulty: 'Lanjutan',
    sourceReferences: [REF_EYD_V],
    prompt:
      'Manakah kalimat berikut yang merupakan kalimat efektif dan bebas dari pemborosan kata (pleonasme) maupun ketidakjelasan subjek dalam penulisan naskah dinas?',
    correct: {
      text: 'Dalam rapat koordinasi kemarin, pimpinan unit membahas percepatan layanan digitalisasi arsip.',
      explanation: 'Tepat. Tanda koma memisahkan keterangan ("Dalam rapat koordinasi kemarin"), subjek ("pimpinan unit") jelas, predikat ("membahas") tepat, dan objek ("percepatan layanan digitalisasi arsip") lugas.',
    },
    distractors: [
      { text: 'Dalam rapat koordinasi kemarin membahas tentang percepatan layanan digitalisasi arsip.', explanation: 'Tidak efektif karena tidak memiliki subjek (didahului preposisi "dalam") dan boros kata "tentang" setelah verba transitif "membahas".' },
      { text: 'Para hadirin sekalian dimohon agar supaya segera memasuki ruang pertemuan utama.', explanation: 'Pleonasme ganda ("para hadirin sekalian" dan "agar supaya") membuat kalimat tidak hemat.' },
      { text: 'Bagi seluruh peserta seleksi diwajibkan untuk mengunggah berkas asli sebelum pukul 17.00 WIB.', explanation: 'Penggunaan preposisi "Bagi" di awal mengaburkan fungsi subjek kalimat aktif-pasif.' },
      { text: 'Laporan kinerja tahunan sangat penting sekali demi untuk meningkatkan mutu pelayanan publik.', explanation: 'Boros kata pada "sangat ... sekali" dan penggunaan ganda "demi untuk".' },
    ],
    detailedExplanation:
      'Dalam FR SKD 2024 Bahasa Indonesia, kalimat efektif sering diuji lewat kesalahan subjek ganda/hilang akibat kata depan ("dalam...", "bagi..."), pleonasme ("para hadirin sekalian", "sangat ... sekali"), serta preposisi berlebih setelah kata kerja transitif ("membahas tentang").',
    underlyingConcept: 'Ciri kalimat efektif: kejelasan struktur S-P, kehematan kata, dan ketepatan diksi.',
    quickTip: 'Cek cepat kalimat efektif: hindari "Di/Dalam/Bagi" langsung diikuti predikat pasif/aktif tanpa subjek!',
  },
  {
    id: 'twk5-116',
    category: 'TWK',
    subcategory: 'Bahasa Indonesia',
    difficulty: 'Menengah',
    sourceReferences: [REF_EYD_V],
    prompt:
      'Penulisan nama dan gelar akademik yang paling tepat menurut kaidah Ejaan Bahasa Indonesia yang Disempurnakan (EYD) Edisi V pada undangan resmi pemerintahan adalah...',
    correct: {
      text: 'Prof. Dr. Hendra Wijaya, S.E., M.M.',
      explanation: 'Tepat. Antara nama dan gelar di belakangnya dipisahkan tanda koma; antargelar di belakang dipisahkan tanda koma, dan setiap singkatan gelar diakhiri titik.',
    },
    distractors: [
      { text: 'Prof Dr. Hendra Wijaya S.E., M.M', explanation: 'Salah karena "Prof" tidak bertitik, tidak ada koma sebelum "S.E.", dan tidak diakhiri titik pada "M.M.".' },
      { text: 'Prof. Dr. Hendra Wijaya, S.E, [Link].', explanation: 'Salah karena singkatan "S.E." kurang tanda titik setelah E sebelum koma.' },
      { text: 'Prof. Dr. Hendra Wijaya. S.E., M.M.', explanation: 'Salah karena pemisah antara nama lengkap dan gelar belakang menggunakan tanda titik, seharusnya koma.' },
      { text: 'Prof. Dr. Hendra Wijaya, SE, MM.', explanation: 'Salah karena singkatan gelar sarjana/magister wajib diberi titik pemisah huruf ("S.E.", "M.M.").' },
    ],
    detailedExplanation:
      'Kaidah EYD V (muncul nyata di FR SKD 2024): (1) Gelar depan diakhiri titik dan dipisah spasi dengan nama; (2) Antara nama dan gelar belakang diberi koma; (3) Setiap gelar di belakang dipisahkan tanda koma dan unsur singkatan huruf diberi titik (misal `S.E., M.M.` atau `S.H., M.Kn.`).',
    underlyingConcept: 'Penulisan gelar akademik dan tanda baca koma/titik menurut EYD V.',
    quickTip: 'Rumus gelar belakang: Nama, Gelar1., Gelar2. (koma antar gelar + titik tiap singkatan).',
  },
  {
    id: 'twk5-117',
    category: 'TWK',
    subcategory: 'Bahasa Indonesia',
    difficulty: 'Lanjutan',
    sourceReferences: [REF_EYD_V],
    prompt:
      'Bacalah paragraf berikut dengan saksama!\n\n"Transformasi sistem administrasi elektronik tidak hanya mempercepat waktu penerbitan izin usaha, tetapi juga mengurangi tatap muka yang rawan memicu praktik percaloan. Selain itu, riwayat setiap permohonan dapat dipantau secara terbuka oleh pemohon melalui ponsel. Berbagai kemudahan dan keterbukaan inilah yang membuktikan bahwa digitalisasi pelayanan publik membawa dampak positif nyata bagi kepercayaan warga."\n\nBerdasarkan letak gagasan utamanya, jenis paragraf tersebut dan ide pokoknya adalah...',
    correct: {
      text: 'Paragraf induktif; ide pokoknya adalah bukti dampak positif nyata digitalisasi pelayanan publik bagi kepercayaan warga.',
      explanation: 'Tepat. Kalimat 1 dan 2 menyajikan perincian bukti/contoh manfaat, sedangkan simpulan gagasan umum terletak di kalimat terakhir.',
    },
    distractors: [
      { text: 'Paragraf deduktif; ide pokoknya adalah kewajiban pemohon membeli ponsel pintar.', explanation: 'Kalimat utama tidak berada di awal dan teks tidak mewajibkan pembelian ponsel.' },
      { text: 'Paragraf induktif; ide pokoknya adalah sejarah berdirinya perizinan usaha manual di daerah.', explanation: 'Teks sama sekali tidak membahas sejarah pendirian perizinan manual.' },
      { text: 'Paragraf deduktif; ide pokoknya adalah larangan tatap muka antara petugas dan pengusaha.', explanation: 'Kalimat utama merangkum manfaat umum di kalimat terakhir (induktif), bukan larangan mutlak di awal.' },
      { text: 'Paragraf naratif; ide pokoknya adalah kisah seorang pemohon yang kehilangan berkas di loket.', explanation: 'Teks bersifat eksposisi-induktif yang menjelaskan manfaat digitalisasi, bukan kisah naratif.' },
    ],
    detailedExplanation:
      'Sesuai pola soal paragraf panjang FR SKD 2024: paragraf induktif meletakkan kalimat penjelas/khusus di awal lalu menarik simpulan umum ("Berbagai kemudahan ... inilah yang membuktikan...") di akhir paragraf.',
    underlyingConcept: 'Identifikasi paragraf induktif vs deduktif dan penentuan ide pokok.',
    quickTip: 'Kata penunjuk simpulan di kalimat terakhir ("inilah...", "jadi...", "oleh karena itu...") umumnya menandai paragraf induktif.',
  },
  {
    id: 'twk5-118',
    category: 'TWK',
    subcategory: 'Bahasa Indonesia',
    difficulty: 'Pemula',
    sourceReferences: [REF_EYD_V],
    prompt:
      'Penulisan seluruh kata serapan dan kata baku bahasa Indonesia yang tepat sesuai KBBI V/VI terdapat pada kalimat...',
    correct: {
      text: 'Tim analisis risiko merancang sistem terpadu agar kualitas aktivitas pelayanan publik semakin meningkat.',
      explanation: 'Tepat. Seluruh kata baku terpenuhi: analisis (bukan analisa), risiko (bukan resiko), sistem (bukan sistim), kualitas (bukan kwalitas), aktivitas (bukan aktifitas).',
    },
    distractors: [
      { text: 'Tim analisa resiko merancang sistim terpadu agar kwalitas aktifitas layanan meningkat.', explanation: 'Terdapat lima bentuk tidak baku: analisa, resiko, sistim, kwalitas, aktifitas.' },
      { text: 'Jadwal antri di loket perijinan sudah diperbaharui demi efektipitas kerja harian.', explanation: 'Bentuk bakunya adalah antre, izin (perizinan), diperbarui, dan efektivitas.' },
      { text: 'Sekertaris unit memberikan nasehat kepada anggota baru mengenai hirarki organisasi.', explanation: 'Bentuk bakunya adalah sekretaris, nasihat, dan hierarki.' },
      { text: 'Karier pegawai tersebut semakin berkembang setelah memperoleh ijazah strata dua yang sah secara hukuum.', explanation: 'Kata "hukuum" salah ketik meskipun "karier" dan "ijazah" sudah baku.' },
    ],
    detailedExplanation:
      'Pasangan kata baku paling sering muncul pada SKD TWK Bahasa Negara: analisis (bukan analisa), risiko (bukan resiko), sistem (bukan sistim), kualitas (bukan kwalitas), aktivitas (bukan aktifitas), hierarki (bukan hirarki), nasihat (bukan nasehat), izin (bukan ijin), antre (bukan antri), sekretaris (bukan sekertaris).',
    underlyingConcept: 'Ketepatan kata baku dan kata serapan sesuai KBBI.',
    quickTip: 'Ingat pasangan kunci: risiko, analisis, sistem, kualitas, aktivitas, hierarki, izin, nasihat.',
  },
  {
    id: 'twk5-119',
    category: 'TWK',
    subcategory: 'Bahasa Indonesia',
    difficulty: 'Menengah',
    sourceReferences: [REF_EYD_V],
    prompt:
      'Penulisan kata depan "di" dan imbuhan pasif "di-" yang seluruhnya benar sesuai EYD Edisi V ditunjukkan oleh kalimat...',
    correct: {
      text: 'Dokumen usulan anggaran telah diperiksa di ruang arsip sebelum dikirim ke kantor pusat di Jakarta.',
      explanation: 'Tepat. "diperiksa" dan "dikirim" adalah verba pasif (dirangkai), sedangkan "di ruang" dan "di Jakarta" adalah kata depan penunjuk tempat (dipisah).',
    },
    distractors: [
      { text: 'Berkas pengajuan cuti harus di serahkan kepada petugas yang berjaga diruang administrasi.', explanation: '"diserahkan" seharusnya dirangkai (imbuhan verba pasif), sedangkan "di ruang" dipisah.' },
      { text: 'Pengumuman resmi dapat diakses diwebsite instansi atau di papan informasi lantai dasar.', explanation: 'Kata depan "di" di depan kata tempat/alamat situs ditulis terpisah ("di situs web").' },
      { text: 'Acara pelantikan pegawai diselenggarakan digedung utama dan disiarkan langsung kesemua unit.', explanation: 'Kata depan "di gedung" dan "ke semua" wajib ditulis terpisah.' },
      { text: 'Surat keputusan disimpan di dalam lemari besi agar tidak mudah di buka pihak tidak berwenang.', explanation: '"dibuka" adalah verba pasif sehingga wajib dirangkai tanpa spasi.' },
    ],
    detailedExplanation:
      'Aturan mudah EYD V: jika bisa diubah menjadi bentuk aktif berawalan "me-" (periksa -> memeriksa -> diperiksa), maka "di-" dirangkai. Jika menunjukkan lokasi/tempat/waktu (di ruang, di kota, di sini), "di" dipisah.',
    underlyingConcept: 'Pembedaan penulisan kata depan "di" dan awalan verba pasif "di-".',
    quickTip: 'Uji cepat: ubah ke "me-"; jika cocok ("memeriksa"), rangkai ("diperiksa"). Jika menunjukkan tempat, pisah ("di ruangan").',
  },
  {
    id: 'twk5-120',
    category: 'TWK',
    subcategory: 'Bahasa Indonesia',
    difficulty: 'Lanjutan',
    sourceReferences: [REF_EYD_V],
    prompt:
      'Manakah kalimat berikut yang mengandung kesalahan ejaan atau ketidaktepatan penerapan huruf kapital menurut EYD V?',
    correct: {
      text: 'Delegasi dari Kementrian Pendidikan mengunjungi pulau Jawa untuk meninjau Sekolah Dasar Negeri di Kota Bandung.',
      explanation: 'Tepat ditemukan kesalahan: "Kementrian" tidak baku (harusnya Kementerian), "pulau Jawa" harus kapital ("Pulau Jawa"), dan "Sekolah Dasar Negeri" tanpa nama diri tidak perlu kapital semua.',
    },
    distractors: [
      { text: 'Presiden meresmikan layanan terpadu di Provinsi Kalimantan Timur pada bulan Agustus lalu.', explanation: 'Penulisan jabatan diikuti unsur geografis (Provinsi Kalimantan Timur) dan nama bulan sudah tepat.' },
      { text: 'Warga membeli jeruk bali dan pisang ambon di pasar tradisional dekat Sungai Kapuas.', explanation: 'Jenis buah yang berasal dari nama daerah ditulis huruf kecil (jeruk bali, pisang ambon), sedangkan Sungai Kapuas adalah nama geografi spesifik.' },
      { text: 'Rapat tersebut membahas Undang-Undang Nomor 20 Tahun 2023 tentang Aparatur Sipil Negara.', explanation: 'Judul undang-undang resmi ditulis dengan huruf kapital pada setiap unsur utama.' },
      { text: 'Ayah meminta adik membelikan gula jawa sebelum berangkat ke Danau Toba.', explanation: '"gula jawa" adalah nama jenis produk sehingga tidak memakai huruf kapital.' },
    ],
    detailedExplanation:
      'Kaidah EYD V: nama geografi yang diikuti nama diri ("Pulau Jawa", "Sungai Kapuas", "Danau Toba") memakai kapital; nama jenis atau produk asal daerah ("jeruk bali", "gula jawa") ditulis kecil; kata bakunya ialah "Kementerian".',
    underlyingConcept: 'Huruf kapital nama geografi vs nama jenis serta kebakuan "Kementerian".',
    quickTip: 'Pulau Jawa (kapital); gula jawa & pisang ambon (kecil); Kementerian (bukan Kementrian).',
  },
  {
    id: 'twk5-121',
    category: 'TWK',
    subcategory: 'Bahasa Indonesia',
    difficulty: 'Lanjutan',
    sourceReferences: [REF_EYD_V],
    prompt:
      'Bacalah teks berikut!\n\n"Kemajuan teknologi penyusunan dokumen otomatis mempermudah pembuatan draf surat dinas dalam hitungan detik. Meskipun demikian, verifikasi manusia tetap tak tergantikan untuk menimbang konteks hukum, empati bahasa, dan kesesuaian etika publik. Tanpa pengawasan cermat pegawai, draf otomatis rentan memunculkan kekeliruan data maupun diksi yang kurang tepat."\n\nKalimat utama dan kesimpulan paling tepat dari paragraf di atas adalah...',
    correct: {
      text: 'Kecanggihan penyusunan dokumen otomatis tetap membutuhkan verifikasi cermat manusia demi ketepatan hukum, diksi, dan data.',
      explanation: 'Tepat. Gagasan sentral paragraf menekankan bahwa teknologi membantu kecepatan, namun peran pengawasan manusia tetap kunci akurasi dan etika.',
    },
    distractors: [
      { text: 'Penggunaan komputer harus dilarang di seluruh kantor pemerintahan agar tidak terjadi kekeliruan surat.', explanation: 'Paragraf tidak melarang teknologi, melainkan menekankan kombinasi teknologi dan verifikasi manusia.' },
      { text: 'Draf surat dinas yang dibuat otomatis selalu 100% akurat tanpa perlu dibaca kembali oleh pimpinan.', explanation: 'Kalimat terakhir justru mengingatkan risiko kekeliruan data tanpa pengawasan cermat.' },
      { text: 'Pegawai administrasi tidak perlu mempelajari aturan ejaan EYD V lagi di era digital modern.', explanation: 'Justru karena ada risiko diksi kurang tepat, pemahaman bahasa pegawai tetap mutlak dibutuhkan.' },
      { text: 'Pembuatan surat dinas manual dengan mesin ketik lama lebih cepat daripada perangkat lunak perkantoran.', explanation: 'Kalimat pertama mengakui teknologi mempercepat penyusunan draf awal.' },
    ],
    detailedExplanation:
      'Menarik simpulan paragraf yang tepat harus merangkum ide sentral (kalimat penengah "Meskipun demikian..." yang menjadi fokus kontras penulis) tanpa melampaui atau membalik fakta isi teks.',
    underlyingConcept: 'Penarikan simpulan wacana dan identifikasi ide utama bacaan.',
    quickTip: 'Simpulan baik selalu merangkum inti seluruh kalimat tanpa menambah asumsi di luar teks.',
  },
  {
    id: 'twk5-122',
    category: 'TWK',
    subcategory: 'Bahasa Indonesia',
    difficulty: 'Menengah',
    sourceReferences: [REF_EYD_V],
    prompt:
      'Penggunaan tanda hubung (-) dan tanda pisah (—) atau koma pada kalimat rincian menurut EYD V yang benar terdapat pada kalimat...',
    correct: {
      text: 'Instansi pusat mewajibkan tiga berkas utama, yakni KTP, ijazah asli, dan surat lamaran bermeterai elektronik.',
      explanation: 'Tepat. Pada perincian tiga unsur atau lebih, tanda koma wajib diletakkan sebelum kata penghubung "dan" (koma serial/Oxford comma ala EYD), serta ejaan "bermeterai" baku.',
    },
    distractors: [
      { text: 'Instansi pusat mewajibkan tiga berkas utama: KTP, ijazah asli dan surat lamaran bermaterai.', explanation: 'Kurang tanda koma sebelum "dan" pada rincian bertiga, serta kata "bermaterai" tidak baku (bakunya bermeterai).' },
      { text: 'Pelaksanaan ujian gelombang ke 2 akan di gelar serentak se Indonesia minggu depan.', explanation: 'Penulisan tepat adalah "ke-2", "digelar", dan "se-Indonesia" (tanda hubung antara imbuhan dan angka/kapital).' },
      { text: 'Semua peserta, harus membawa kartu ujian, pensil kayu, dan penggaris saat hadir dilokasi.', explanation: 'Tidak boleh ada koma memisahkan subjek dan predikat ("Semua peserta, harus..."), serta "di lokasi" harus dipisah.' },
      { text: 'Layanan pengaduan tersedia sejak tahun 2024 - 2026 di kantor wilayah setempat.', explanation: 'Rentang tahun yang berarti "sampai dengan" seharusnya memakai tanda pisah (– / —) atau kata "hingga", bukan tanda hubung berspasi.' },
    ],
    detailedExplanation:
      'EYD V menegaskan tiga hal krusial di atas: koma wajib sebelum "dan"/"atau" dalam perincian lebih dari dua unsur; tanda hubung dipakai pada `ke-2` / `se-Indonesia`; dan bentuk baku kata meterai ialah `meterai` (bukan materai).',
    underlyingConcept: 'Koma perincian, tanda hubung angka/kapital, dan kata baku meterai.',
    quickTip: 'Ingat: A, B, dan C (wajib ada koma sebelum "dan"); ke-2; se-Indonesia; meterai (pakai e).',
  },
  {
    id: 'twk5-123',
    category: 'TWK',
    subcategory: 'Bahasa Indonesia',
    difficulty: 'Lanjutan',
    sourceReferences: [REF_EYD_V],
    prompt:
      'Perhatikan kalimat tidak logis berikut: "Waktu dan tempat kami persilakan kepada Ibu Kepala Dinas untuk menyampaikan sambutan."\n\nPerbaikan kalimat tersebut agar baku, santun, dan logis dalam acara resmi adalah...',
    correct: {
      text: 'Yang terhormat Ibu Kepala Dinas dipersilakan untuk menyampaikan sambutan.',
      explanation: 'Tepat. Subjek yang dipersilakan adalah orangnya (Ibu Kepala Dinas), bukan "waktu dan tempat" sebagai benda mati.',
    },
    distractors: [
      { text: 'Kepada waktu dan tempat kami haturkan terima kasih atas kesediaannya.', explanation: 'Tetap tidak logis karena menyapa "waktu dan tempat" seolah manusia.' },
      { text: 'Waktu dan tempat kami persilakan dengan hormat agar segera naik ke atas panggung.', explanation: 'Masih keliru memanggil "waktu dan tempat", serta boros kata "naik ke atas".' },
      { text: 'Untuk mempersingkat waktu, kami persilakan kepada waktu dan tempat sekarang juga.', explanation: 'Mengandung kesalahan ganda: "mempersingkat waktu" (waktu tidak bisa dipendekkan, seharusnya menghemat waktu) dan subjek keliru.' },
      { text: 'Kepada Ibu Kepala Dinas, waktu serta tempatnya kami persilakan langsung berbicara.', explanation: 'Masih rancu menyebut kata depan "Kepada" sekaligus mencampur "waktu serta tempatnya".' },
    ],
    detailedExplanation:
      'Kalimat efektif menuntut kelogisan nalar: yang bisa berdiri dan berbicara menyampaikan sambutan adalah pejabat/pembicara, bukan "waktu dan tempat".',
    underlyingConcept: 'Kelogisan makna kalimat dalam bahasa Indonesia resmi.',
    quickTip: 'Hindari frasa klise tak logis: "Waktu dan tempat kami persilakan" atau "Untuk mempersingkat waktu".',
  },
  {
    id: 'twk5-124',
    category: 'TWK',
    subcategory: 'Bahasa Indonesia',
    difficulty: 'Menengah',
    sourceReferences: [REF_EYD_V],
    prompt:
      'Penulisan kata serapan bercetak miring atau unsur gabungan kata yang benar menurut EYD V adalah...',
    correct: {
      text: 'Seluruh unit kerja wajib melakukan pascapemutakhiran data dan kerja sama lintas sektor secara bertanggung jawab.',
      explanation: 'Tepat. Bentuk terikat "pasca-" dirangkai jika diikuti kata dasar/berimbuhan ("pascapemutakhiran"), sedangkan gabungan kata "kerja sama" dan "tanggung jawab" dipisah kecuali mendapat awalan sekaligus akhiran.',
    },
    distractors: [
      { text: 'Seluruh unit kerja wajib melakukan pasca pemutakhiran data dan kerjasama lintas sektor secara bertanggungjawab.', explanation: '"pasca-" harus dirangkai ("pascapemutakhiran"), "kerja sama" dipisah, dan "bertanggung jawab" dipisah (baru dirangkai bila "pertanggungjawaban").' },
      { text: 'Pemohon harus menanda tangani surat pernyataan sebelum dokumen di sebarluaskan.', explanation: 'Gabungan kata dengan awalan dan akhiran ("menandatangani", "disebarluaskan") wajib dirangkai tanpa spasi.' },
      { text: 'Instansi mengundang nara sumber ahli guna menyusun program anti korupsi terpadu.', explanation: 'Bentuk terikat/baku yang benar adalah "narasumber" (dirangkai) dan "antikorupsi" (dirangkai).' },
      { text: 'Pemerintah menyalurkan bantuan sub sektor perikanan bagi kelompok tani pra sejahtera.', explanation: 'Bentuk terikat "sub-", "pra-", "non-", "antar-" wajib dirangkai ("subsektor", "prasejahtera").' },
    ],
    detailedExplanation:
      'Aturan gabungan kata EYD V: (1) Unsur terikat (`pasca-`, `pra-`, `sub-`, `anti-`, `non-`, `antar-`, `nara-`) selalu dirangkai ke kata dasar berikutnya kecuali diikuti singkatan/kapital (`non-ASN`); (2) `kerja sama`, `tanggung jawab`, `tanda tangan` dipisah, tetapi dirangkai jika mendapat konfiks awal-akhir (`dipertanggungjawabkan`, `menandatangani`, `disebarluaskan`).',
    underlyingConcept: 'Penulisan bentuk terikat dan gabungan kata berimbuhan sesuai EYD V.',
    quickTip: 'Trik gabungan kata: hanya 1 imbuhan (awalan/akhiran) -> PISAH (`bertanggung jawab`); awalan + akhiran sekaligus -> RANGKAI (`pertanggungjawaban`).',
  },
  {
    id: 'twk5-125',
    category: 'TWK',
    subcategory: 'Bahasa Indonesia',
    difficulty: 'Lanjutan',
    sourceReferences: [REF_EYD_V],
    prompt:
      'Kalimat di bawah ini yang mengandung kata berimbuhan tidak tepat atau makna rancu menurut tata bahasa Indonesia baku adalah...',
    correct: {
      text: 'Kepala dinas mensosialisasikan kebijakan baru kepada seluruh camat di aula kabupaten.',
      explanation: 'Tepat teridentifikasi kesalahan: kata dasar berhuruf awal K-P-T-S yang diikuti vokal mengalami peluluhan ketika bertemu awalan "me-", kecuali gugus konsonan seperti "memprakarsai". Jadi "me- + sosialisasi" seharusnya menjadi "menyosialisasikan" (bukan mensosialisasikan).',
    },
    distractors: [
      { text: 'Panitia mengubah jadwal verifikasi berkas demi kelancaran pelayanan pemohon.', explanation: '"mengubah" (bukan merubah) sudah benar sesuai kaidah imbuhan kata dasar "ubah".' },
      { text: 'Petugas memengaruhi warga agar berpartisipasi dalam pendataan kesehatan desa.', explanation: '"memengaruhi" sudah benar karena huruf P pada "pengaruh" luluh bertemu "me-".' },
      { text: 'Tim ahli mengklasifikasikan arsip berdasarkan tahun pengesahan dokumen.', explanation: '"mengklasifikasikan" sudah benar karena "kl-" adalah gugus konsonan sehingga huruf K tidak luluh.' },
      { text: 'Pemerintah daerah memprioritaskan perbaikan jembatan penghubung antar-kecamatan.', explanation: '"memprioritaskan" sudah benar karena "pr-" merupakan gugus konsonan sehingga P tidak luluh.' },
    ],
    detailedExplanation:
      'Hukum K-P-T-S pada prefiks `meN-` & `peN-`: konsonan awal K, P, T, S LULUH apabila huruf keduanya vokal (`ubah -> mengubah`, `pengaruh -> memengaruhi`, `sosialisasi -> menyosialisasikan`, `terjemah -> menerjemahkan`, `taat -> menaati`). Tidak luluh jika dua konsonan awal (`klasifikasi -> mengklasifikasikan`, `prioritas -> memprioritaskan`).',
    underlyingConcept: 'Kaidah peluluhan konsonan K-P-T-S pada prefiks meN-.',
    quickTip: 'K-P-T-S + Vokal = LULUH (`menyosialisasikan`, `memengaruhi`, `menaati`). K-P-T-S + Konsonan = TIDAK LULUH (`memprioritaskan`).',
  },
  {
    id: 'twk5-126',
    category: 'TWK',
    subcategory: 'Bahasa Indonesia',
    difficulty: 'Pemula',
    sourceReferences: [REF_EYD_V],
    prompt:
      'Penggunaan tanda baca koma yang tepat pada kalimat majemuk bertingkat dengan anak kalimat mendahului induk kalimat terdapat pada...',
    correct: {
      text: 'Apabila berkas persyaratan telah lengkap, pemohon dapat mengunduh kartu tanda peserta ujian.',
      explanation: 'Tepat. Jika anak kalimat ("Apabila berkas persyaratan telah lengkap") mendahului induk kalimat, tanda koma wajib dipakai sebelum induk kalimat.',
    },
    distractors: [
      { text: 'Pemohon dapat mengunduh kartu tanda peserta ujian, apabila berkas persyaratan telah lengkap.', explanation: 'Jika induk kalimat berada di depan anak kalimat dengan konjungsi "apabila", tidak perlu koma sebelum "apabila".' },
      { text: 'Karena kendala jaringan, sehingga peserta ujian diminta menunggu lima menit dengan tertib.', explanation: 'Tidak boleh menggabungkan konjungsi sebab ("karena") dengan akibat ("sehingga") dalam satu kalimat.' },
      { text: 'Meskipun demikian sistem pendaftaran tetap dibuka dua puluh empat jam sehari.', explanation: 'Konjungsi antarkalimat di awal kalimat ("Meskipun demikian,") wajib diikuti tanda koma.' },
      { text: 'Oleh sebab itu maka seluruh panitia daerah wajib memeriksa keabsahan ijazah pelamar.', explanation: 'Konjungsi antarkalimat ("Oleh sebab itu") wajib diikuti koma dan tidak digandengkan dengan "maka".' },
    ],
    detailedExplanation:
      'Aturan tanda koma EYD V: (1) Anak kalimat di depan -> pakai koma; induk kalimat di depan -> umumnya tanpa koma; (2) Konjungsi antarkalimat (`Oleh karena itu,`, `Meskipun demikian,`, `Selain itu,`) selalu diikuti koma; (3) Hindari konjungsi ganda (`karena... sehingga`, `meskipun... tetapi`).',
    underlyingConcept: 'Penggunaan tanda koma pada kalimat majemuk bertingkat dan konjungsi antarkalimat.',
    quickTip: 'Anak kalimat di depan -> pakai koma. Induk kalimat di depan -> tanpa koma sebelum karena/jika/agar.',
  },
  {
    id: 'twk5-127',
    category: 'TWK',
    subcategory: 'Bahasa Indonesia',
    difficulty: 'Lanjutan',
    sourceReferences: [REF_EYD_V],
    prompt:
      'Cermatilah paragraf berikut!\n\n"(1) Pengelolaan sampah berbasis bank sampah desa mulai menunjukkan hasil ekonomis sejak awal tahun. (2) Warga memilah plastik dan kertas bersih sebelum ditimbang setiap hari Sabtu. (3) Selain mengurangi timbunan sampah di sungai, hasil tabungan bank sampah mampu membiayai iuran kesehatan puluhan keluarga. (4) Kemarin sore, kepala desa membeli seragam olahraga baru untuk pertandingan antar-RT. (5) Model ekonomi sirkular sederhana ini pun direncanakan direplikasi di empat desa tetangga."\n\nKalimat sumbang (tidak padu) dalam paragraf tersebut ditunjukkan oleh nomor...',
    correct: {
      text: 'Kalimat (4), karena membahas pembelian seragam olahraga pertandingan yang tidak relevan dengan topik bank sampah dan ekonomi sirkular.',
      explanation: 'Tepat. Kalimat (1)–(3) dan (5) membicarakan pengelolaan bank sampah serta manfaat ekonomi sirkular, sedangkan (4) menyimpang topik.',
    },
    distractors: [
      { text: 'Kalimat (1), karena hanya berperan sebagai pembuka paragraf eksposisi.', explanation: 'Kalimat (1) merupakan kalimat utama yang memayungi seluruh topik paragraf.' },
      { text: 'Kalimat (2), karena menyebutkan nama hari tertentu saat penimbangan.', explanation: 'Penjelasan aktivitas pemilahan tiap Sabtu mendukung langsung kalimat (1).' },
      { text: 'Kalimat (3), karena mengaitkan sampah plastik dengan program iuran kesehatan.', explanation: 'Manfaat finansial dari bank sampah memperkuat ide pokok hasil ekonomis pada kalimat (1).' },
      { text: 'Kalimat (5), karena membicarakan desa lain di luar lokasi awal bank sampah.', explanation: 'Rencana replikasi merupakan kelanjutan logis dampak keberhasilan model bank sampah.' },
    ],
    detailedExplanation:
      'Prinsip kepaduan paragraf (koherensi) menuntut setiap kalimat mendukung gagasan utama. Kalimat sumbang memutus alur topik secara tiba-tiba.',
    underlyingConcept: 'Identifikasi kalimat sumbang (kepaduan koherensi paragraf).',
    quickTip: 'Baca kalimat utama dulu, lalu cek kalimat mana yang keluar dari benang merah topik.',
  },
  {
    id: 'twk5-128',
    category: 'TWK',
    subcategory: 'Bahasa Indonesia',
    difficulty: 'Menengah',
    sourceReferences: [REF_EYD_V],
    prompt:
      'Penulisan singkatan gelar, sapaan resmi, dan akronim lembaga dalam tata naskah dinas sesuai EYD V yang seluruhnya benar adalah...',
    correct: {
      text: 'Surat pengantar tersebut ditujukan kepada Yth. Kepala BKN RI u.b. Deputi Bidang Sistem Informasi Kepegawaian.',
      explanation: 'Tepat. "Yth." (singkatan satu kata atau penghormatan dengan titik di akhir), "BKN RI" (singkatan nama lembaga huruf kapital tanpa titik), dan "u.b." (untuk beliau, huruf kecil diikuti titik tiap huruf).',
    },
    distractors: [
      { text: 'Surat pengantar ditujukan kepada Kepada Yth: Kepala BKN RI a/n Deputi Bidang Kepegawaian.', explanation: 'Salah karena boros "kepada Yth", memakai titik dua (harusnya titik), dan penulisan benar untuk atas nama adalah "a.n." bukan "a/n".' },
      { text: 'Undangan dikirim d.a: Jalan Letjen Sutoyo Nomor 12, Jakarta Timur.', explanation: 'Singkatan "dengan alamat" yang benar adalah "d.a." (dengan titik di belakang tiap huruf, tanpa titik dua).' },
      { text: 'Silakan melampirkan salinan kartu peserta dkk. atau s.d batas waktu besok.', explanation: 'Bentuk "s.d." wajib diakhiri titik setelah d ("s.d.").' },
      { text: 'Rapat dipimpin oleh Bapak Dr. Anwar S.H, MH di gedung serbaguna.', explanation: 'Gelar di belakang nama wajib dipisahkan tanda koma dan titik singkatan (`Dr. Anwar, S.H., M.H.`).' },
    ],
    detailedExplanation:
      'Singkatan umum dalam surat dinas menurut EYD V: `a.n.` (atas nama), `u.b.` (untuk beliau), `d.a.` (dengan alamat), `s.d.` (sampai dengan), `Yth.` (tanpa diawali "Kepada Yth."), serta akronim nama resmi huruf kapital tanpa titik (`BKN`, `KPK`, `BPK`).',
    underlyingConcept: 'Penulisan singkatan korespondensi resmi menurut EYD V.',
    quickTip: 'Ingat singkatan 2 huruf surat dinas: `a.n.`, `u.b.`, `d.a.`, `s.d.` (semua huruf kecil bertitik dua kali!).',
  },
  {
    id: 'twk5-129',
    category: 'TWK',
    subcategory: 'Bahasa Indonesia',
    difficulty: 'Lanjutan',
    sourceReferences: [REF_EYD_V],
    prompt:
      'Manakah kalimat berikut yang maknanya paling jelas (tidak ambigu / tidak bermakna ganda) untuk dicantumkan dalam pengumuman resmi seleksi instansi?',
    correct: {
      text: 'Panitia hanya menerima surat keterangan sehat asli yang diterbitkan oleh dokter rumah sakit pemerintah.',
      explanation: 'Tepat. Struktur kalimat jelas menyatakan objek yang diterima adalah surat keterangan sehat asli terbitan dokter RS pemerintah.',
    },
    distractors: [
      { text: 'Istri kepala dinas yang baru itu akan membacakan sambutan pembukaan acara.', explanation: 'Ambigu: apakah "yang baru" merujuk pada istrinya atau kepala dinasnya?' },
      { text: 'Pengumuman kelulusan tahun ini disampaikan lewat situs resmi bagi pelamar yang lulus kemarin.', explanation: 'Ambigu: apakah "kemarin" merujuk pada waktu penyampaian pengumuman atau waktu kelulusannya?' },
      { text: 'Lukisan pahlawan terkenal yang rusak itu sedang dipindahkan petugas museum.', explanation: 'Ambigu: apakah yang terkenal adalah lukisannya atau pahlawannya, dan yang rusak lukisannya?' },
      { text: 'Pendaftar baru dapat mengambil kartu ujian di loket utama minggu depan.', explanation: 'Ambigu: apakah "baru" bermakna pelamar baru atau bermakna keterangan waktu ("barulah dapat mengambil")?' },
    ],
    detailedExplanation:
      'Kalimat resmi publik harus bebas ambiguitas sintaksis (ketaksaan makna) agar tidak menimbulkan salah tafsir hukum maupun prosedur bagi pelamar.',
    underlyingConcept: 'Menghindari ambiguitas (ketaksaan) kalimat dalam naskah pengumuman resmi.',
    quickTip: 'Waspadai kata sifat/keterangan ambigu seperti "baru", "istri pejabat yang baru", atau penempatan "kemarin".',
  },
  {
    id: 'twk5-130',
    category: 'TWK',
    subcategory: 'Bahasa Indonesia',
    difficulty: 'Menengah',
    sourceReferences: [REF_EYD_V],
    prompt:
      'Fungsi utama bahasa Indonesia sebagaimana ditetapkan dalam Pasal 36 UUD NRI Tahun 1945 dan UU No. 24 Tahun 2009 dalam kedudukannya sebagai BAHASA NEGARA (bukan sekadar bahasa nasional) adalah...',
    correct: {
      text: 'Bahasa resmi kenegaraan, bahasa pengantar pendidikan, bahasa komunikasi tingkat nasional pembangunan, dan bahasa pengembangan ilmu pengetahuan serta teknologi.',
      explanation: 'Tepat. Empat fungsi tersebut merupakan kedudukan Bahasa Indonesia sebagai Bahasa Negara (resmi penyelenggaraan pemerintahan dan pendidikan).',
    },
    distractors: [
      { text: 'Alat komunikasi santai antar-anggota keluarga di lingkungan pedesaan terpencil.', explanation: 'Ranah komunikasi akrab keluarga sering menggunakan bahasa daerah sebagai kekayaan budaya.' },
      { text: 'Pengganti total seluruh bahasa daerah di Nusantara dalam upacara adat istiadat.', explanation: 'Bahasa daerah tetap dilindungi Pasal 32 Ayat (2) UUD 1945 dan dipelihara dalam budaya lokal.' },
      { text: 'Lambang kebanggaan kedaerahan satu provinsi tertentu yang ditetapkan dalam perda.', explanation: 'Bahasa Indonesia menjadi pemersatu seluruh bangsa Indonesia, bukan milik satu daerah.' },
      { text: 'Satu-satunya bahasa yang diizinkan digunakan dalam kontrak kerja perusahaan swasta luar negeri.', explanation: 'Naskah perjanjian internasional dapat dibuat dalam bahasa Indonesia bersama bahasa asing.' },
    ],
    detailedExplanation:
      'Sumpah Pemuda (1928) mengukuhkan bahasa Indonesia sebagai Bahasa Persatuan/Nasional; Pasal 36 UUD 1945 menetapkannya sebagai Bahasa Negara (administrasi resmi, pendidikan, pembangunan, dan IPTEK).',
    underlyingConcept: 'Perbedaan fungsi Bahasa Nasional vs Bahasa Negara (Pasal 36 UUD 1945).',
    quickTip: 'Bahasa Nasional = identitas & pemersatu (Sumpah Pemuda); Bahasa Negara = resmi pemerintahan, hukum, pendidikan, IPTEK (Pasal 36).',
  },
  {
    id: 'twk5-131',
    category: 'TWK',
    subcategory: 'Bahasa Indonesia',
    difficulty: 'Lanjutan',
    sourceReferences: [REF_EYD_V],
    prompt:
      'Penulisan angka dan bilangan dalam teks peraturan atau berita acara resmi berikut yang tepat sesuai EYD V adalah...',
    correct: {
      text: 'Sebanyak 15 peserta dari tiga kabupaten mengikuti uji coba sistem CAT gelombang kedua.',
      explanation: 'Tepat. Angka pada rincian/jumlah ("15 peserta") ditulis angka bila perlu kejelasan kuantitatif atau >2 kata, "tiga kabupaten" (satu kata) ditulis huruf, dan bilangan tingkat dapat ditulis "kedua" atau "ke-2".',
    },
    distractors: [
      { text: '15 peserta dari tiga kabupaten mengikuti uji coba sistem CAT gelombang ke dua.', explanation: 'Angka tidak disarankan memulai kalimat secara langsung ("Sebanyak 15..." atau "Lima belas...") dan "ke dua" seharusnya "kedua" atau "ke-2".' },
      { text: 'Panitia memesan dua puluh lima kursi, 4 meja rapat, serta tujuh belas lampu penerangan.', explanation: 'Dalam perincian sejajar, seluruh bilangan seharusnya ditulis konsisten dengan angka (`25 kursi, 4 meja rapat, dan 17 lampu`).' },
      { text: 'Anggaran kegiatan tersebut bernilai Rp. 49.000,- per bulan tanpa potongan administrasi.', explanation: 'EYD V menuliskan mata uang tanpa titik setelah Rp dan tanpa spasi/strip (`Rp49.000,00` atau `Rp49.000`).' },
      { text: 'Peringkat pertama hingga ke-V memperoleh sertifikat penghargaan dari kepala badan.', explanation: 'Bilangan Romawi tidak boleh diawali awalan "ke-" (`peringkat V` atau `kelima` atau `ke-5`).' },
    ],
    detailedExplanation:
      'Aturan bilangan EYD V: (1) Jangan memulai kalimat dengan angka digit; (2) Dalam perincian sejenis pakai angka secara konsisten (`25, 4, dan 17`); (3) Penulisan rupiah yang tepat ialah `Rp49.000` atau `Rp49.000,00` (tanpa titik setelah `Rp`); (4) Angka Romawi tidak pakai `ke-`.',
    underlyingConcept: 'Kaidah penulisan bilangan, angka perincian, dan mata uang rupiah sesuai EYD V.',
    quickTip: 'Rp49.000 (tanpa titik/spasi); angka di awal kalimat -> pakai huruf; perincian sejajar -> semua angka.',
  },
  {
    id: 'twk5-132',
    category: 'TWK',
    subcategory: 'Bahasa Indonesia',
    difficulty: 'Menengah',
    sourceReferences: [REF_EYD_V],
    prompt:
      'Pada kalimat manakah kata berimbuhan dan konjungsi "sedangkan" atau "melainkan" digunakan secara tepat menurut kaidah bahasa Indonesia baku?',
    correct: {
      text: 'Peserta tidak hanya diuji hafalan regulasi, tetapi juga penalaran pemecahan kasus pelayanan publik.',
      explanation: 'Tepat. Pasangan konjungsi korelatif yang baku adalah "tidak hanya ... tetapi juga ..." (atau "bukan ... melainkan ...").',
    },
    distractors: [
      { text: 'Peserta tidak hanya diuji hafalan regulasi, melainkan juga penalaran kasus pelayanan publik.', explanation: 'Pasangan "tidak hanya" seharusnya "tetapi juga", sedangkan "bukan hanya" baru dipasangkan dengan "melainkan juga".' },
      { text: 'Dokumen ini bukan untuk disebarluaskan, tetapi untuk dibaca internal tim audit.', explanation: 'Pasangan konjungsi "bukan ..." yang tepat adalah "melainkan ..." (bukan "tetapi").' },
      { text: 'Baik peserta umum atau peserta disabilitas memperoleh pendampingan informasi yang sama.', explanation: 'Pasangan korelatif baku dari "baik ..." adalah "maupun ..." (bukan "atau").' },
      { text: 'Antara laporan keuangan dan bukti kuitansi harus sesuai atau pun serasi secara nominal.', explanation: '"ataupun" ditulis serangkai, dan struktur "antara A dan B harus sesuai" tidak tepat memakai "ataupun".' },
    ],
    detailedExplanation:
      'Pasangan konjungsi korelatif baku yang sering keluar di tes Bahasa Negara: `tidak hanya ..., tetapi juga ...`; `bukan ..., melainkan ...`; `baik ..., maupun ...`; `entah ..., entah ...`; `jangankan ..., ... pun`.',
    underlyingConcept: 'Ketepatan konjungsi korelatif baku bahasa Indonesia.',
    quickTip: 'Hafalan pasangannya: TIDAK->TETAPI; BUKAN->MELAINKAN; BAIK->MAUPUN.',
  },
  {
    id: 'twk5-133',
    category: 'TWK',
    subcategory: 'Bahasa Indonesia',
    difficulty: 'Lanjutan',
    sourceReferences: [REF_EYD_V],
    prompt:
      'Penulisan kalimat dengan huruf miring (italik) dan tanda petik yang tepat menurut pedoman EYD Edisi V ditunjukkan pada...',
    correct: {
      text: 'Artikel berjudul "Standar Pelayanan Publik Digital" dimuat dalam majalah <i>Birokrasi Modern</i> edisi Desember.',
      explanation: 'Tepat. Judul artikel/bab dalam buku atau majalah diapit tanda petik ganda ("..."), sedangkan nama buku, majalah, atau surat kabar ditulis huruf miring.',
    },
    distractors: [
      { text: 'Artikel berjudul <i>Standar Pelayanan Publik Digital</i> dimuat dalam majalah "Birokrasi Modern" edisi Desember.', explanation: 'Penerapannya terbalik: judul artikel harus memakai tanda petik, sedangkan nama majalah/surat kabar dicetak miring.' },
      { text: 'Seluruh pegawai mempelajari kata baku dan istilah <i>gotong royong</i> dari kamus bahasa Indonesia.', explanation: '"gotong royong" merupakan kosakata asli bahasa Indonesia, sehingga tidak perlu dimiringkan.' },
      { text: 'Pegawai melaporkan gangguan jaringan melalui situs resmi kantor agar segera ditangani tim "helpdesk".', explanation: 'Kata/ungkapan bahasa asing yang belum diserap baku ("helpdesk") wajib ditulis huruf miring, bukan tanda petik.' },
      { text: 'Mereka membahas buku berjudul "Pedoman Umum EYD V" pada acara bimbingan teknis kantor.', explanation: 'Judul buku yang berdiri sendiri seharusnya ditulis huruf miring tanpa tanda petik.' },
    ],
    detailedExplanation:
      'EYD V mengatur huruf miring dipakai untuk: (1) judul buku, surat kabar, atau majalah; (2) menegaskan/mengkhususkan kata; (3) kata/ungkapan bahasa daerah atau bahasa asing yang belum diserap resmi.',
    underlyingConcept: 'Fungsi huruf miring dan tanda petik ganda pada judul karya serta istilah asing.',
    quickTip: 'Judul buku/majalah/istilah asing -> MIRING; Judul artikel/puisi/lagu/ujaran langsung -> PETIK ("...").',
  },
  {
    id: 'twk5-134',
    category: 'TWK',
    subcategory: 'Bahasa Indonesia',
    difficulty: 'Menengah',
    sourceReferences: [REF_EYD_V],
    prompt:
      'Cermatilah pilihan kata berikut! Dalam kalimat "Pemerintah berupaya melakukan ... proses perizinan agar investasi daerah berjalan lebih cepat", istilah serapan baku yang paling tepat mengisi bagian rumpang tersebut adalah...',
    correct: {
      text: 'penyederhanaan atau akselerasi (sesuai KBBI: bukan "akselerir").',
      explanation: 'Tepat. Kata benda serapan yang baku dari bahasa Inggris berakhiran -tion selalu menjadi "-si" (akselerasi, koordinasi, validasi), bukan akhiran "-ir".',
    },
    distractors: [
      { text: 'mengkoordinir atau akselerir proses perizinan.', explanation: 'Akhiran serapan Belanda "-ir" (`koordinir`, `legalisir`, `inventarisir`) tidak baku; bakunya `mengoordinasikan`, `mengesahkan/melegalisasi`, `menginventarisasi`.' },
      { text: 'standarisasi prosedur sesuai juklak.', explanation: 'Kata baku dari "standard" adalah "standardisasi" (mempertahankan d sebelum -isasi), bukan "standarisasi".' },
      { text: 'effisiensi birokrasi secara menyeluruh.', explanation: 'Bentuk bakunya adalah "efisiensi" (satu huruf f).' },
      { text: 'validasi data secara otentik.', explanation: 'Bentuk bakunya menurut KBBI adalah "autentik" (bukan otentik).' },
    ],
    detailedExplanation:
      'Kesalahan serapan yang kerap menjebak peserta SKD 2024: gunakan akhiran `-si` (`koordinasi`, `legalisasi`, `realisasi`, `akselerasi`), `standardisasi` (pakai huruf d), `autentik` (bukan otentik), dan `efisiensi` (satu f).',
    underlyingConcept: 'Ketepatan kata serapan baku akhiran -si dan vokal/konsonan KBBI.',
    quickTip: 'Hindari akhiran "-ir" (koordinir/legalisir); pakai "-si". Ingat juga `standardisasi` dan `autentik`!',
  },
  {
    id: 'twk5-135',
    category: 'TWK',
    subcategory: 'Bahasa Indonesia',
    difficulty: 'Lanjutan',
    sourceReferences: [REF_EYD_V],
    prompt:
      'Bacalah wacana deduktif-kebijakan berikut!\n\n"Kualitas layanan pengaduan publik sangat ditentukan oleh kecepatan respons unit pengelola sekaligus kejelasan tindak lanjut solusi di lapangan. Percuma sebuah instansi memiliki aplikasi aduan modern apabila laporan warga hanya berakhir menjadi statistik tanpa penyelesaian nyata. Ketika setiap keluhan ditangani tuntas beserta tenggat transparan, kepercayaan masyarakat terhadap pemerintah pun menguat secara alami."\n\nPertanyaan: Apa akibat utama apabila instansi hanya mengandalkan tampilan aplikasi pengaduan tanpa menuntaskan tindak lanjut lapangan menurut bacaan di atas?',
    correct: {
      text: 'Laporan warga sekadar menumpuk menjadi angka statistik tanpa memulihkan kepercayaan masyarakat.',
      explanation: 'Tepat. Informasi eksplisit kalimat kedua dan ketiga menegaskan aplikasi canggih tanpa penyelesaian nyata membuat laporan hanya menjadi angka tanpa memperkuat kepercayaan publik.',
    },
    distractors: [
      { text: 'Aplikasi pengaduan otomatis ditutup oleh kementerian komunikasi pusat dalam seminggu.', explanation: 'Teks tidak menyebut penutupan otomatis oleh kementerian komunikasi.' },
      { text: 'Masyarakat langsung beralih menggunakan layanan surat pos konvensional setiap hari.', explanation: 'Tidak terdapat keterangan mengenai perpindahan ke layanan pos.' },
      { text: 'Anggaran pemeliharaan perangkat lunak instansi melonjak tiga kali lipat tiap tahun.', explanation: 'Isu yang disorot adalah kualitas respons dan kepercayaan warga, bukan biaya perangkat lunak.' },
      { text: 'Unit pengelola pengaduan tidak perlu lagi menyusun laporan kinerja tahunan.', explanation: 'Statistik laporan masih muncul, namun kehilangan makna penyelesaiannya.' },
    ],
    detailedExplanation:
      'Soal pemahaman wacana kebijakan SKD menguji ketelitian membaca fakta tersurat dan implikasi logis langsung di dalam paragraf tanpa asumsi liar.',
    underlyingConcept: 'Pemahaman isi teks eksposisi kebijakan (penalaran wacana).',
    quickTip: 'Jawab sesuai fakta teks—hindari pilihan yang mengarang data baru di luar paragraf.',
  },
  {
    id: 'twk5-136',
    category: 'TWK',
    subcategory: 'Bahasa Indonesia',
    difficulty: 'Pemula',
    sourceReferences: [REF_EYD_V],
    prompt:
      'Penulisan partikel "pun" dan "-lah" yang benar sesuai kaidah EYD V terdapat pada kalimat...',
    correct: {
      text: 'Apa pun kendala teknis di lapangan, petugas tetap wajib melayani warga dengan ramah.',
      explanation: 'Tepat. Partikel "pun" pada umumnya ditulis terpisah dari kata yang mendahuluinya ("apa pun", "kapan pun", "siapa pun"), kecuali pada 12 kata penghubung baku seperti "meskipun", "walaupun", "bagaimanapun", dan "sekalipun" (arti meski).',
    },
    distractors: [
      { text: 'Apapun kendala teknis di lapangan, petugas tetap wajib melayani warga.', explanation: '"apa pun" harus ditulis terpisah karena "pun" berfungsi berarti "juga / saja", bukan konjungsi baku.' },
      { text: 'Meskipun sudah larut malam, namun warga masih berkumpul membahas ronda kampung.', explanation: 'Walaupun "meskipun" sudah benar dirangkai, penggunaan "namun" setelahnya membuat kalimat rancu dua konjungsi pertentangan.' },
      { text: 'Siapapun yang hadir lebih awal berhak memilih kursi depan diruang ujian.', explanation: 'Penulisan tepat adalah "Siapa pun" (dipisah) dan "di ruang" (dipisah).' },
      { text: 'Satu kali pun ia belum pernah datang, sekalipun di undang secara tertulis.', explanation: 'Kata kerja pasif "diundang" seharusnya dirangkai.' },
    ],
    detailedExplanation:
      'Ingat 12 kata penghubung yang merangkai "pun": adapun, andaipun, ataupun, bagaimanapun, biarpun, kalaupun, kendatipun, maupun, meskipun, sekalipun (bermakna meskipun), sungguhpun, walaupun. Selain itu, "pun" selalu DIPISAH (`apa pun`, `siapa pun`, `satu kali pun`).',
    underlyingConcept: 'Penulisan partikel "pun" terpisah vs dirangkai menurut EYD V.',
    quickTip: 'Selain 12 konjungsi baku (`meskipun`, `walaupun`, `maupun`, dll.), partikel `pun` SELALU DIPISAH (`apa pun`, `siapa pun`).',
  },
  {
    id: 'twk5-137',
    category: 'TWK',
    subcategory: 'Bahasa Indonesia',
    difficulty: 'Lanjutan',
    sourceReferences: [REF_EYD_V],
    prompt:
      'Manakah pasangan kalimat yang menggunakan kata berimbuhan berakhiran "-i" dan "-kan" secara paling tepat dalam konteks tata bahasa Indonesia baku?',
    correct: {
      text: 'Kepala badan menugasi staf menyusun laporan, lalu menugaskan tugas lapangan itu kepada tim teknis.',
      explanation: 'Tepat. Akhiran "-i" diikuti objek bernyawa/penerima ("menugasi staf", "memberi adik", "mengajar siswa"), sedangkan "-kan" diikuti objek pekerjaan/benda yang dipindahkan ("menugaskan pekerjaan kepada tim").',
    },
    distractors: [
      { text: 'Kepala badan menugaskan staf untuk menyusun laporan sementara ia memberi tugas itu.', explanation: 'Verba "menugaskan" seharusnya diikuti tugasnya ("menugaskan pembuatan laporan kepada staf"), bukan orangnya secara langsung.' },
      { text: 'Instruktur memberikan peserta baru modul pelatihan yang mudah dipahami.', explanation: '"memberikan" harus diikuti benda yang diberikan ("memberikan modul kepada peserta"), atau memakai "memberi peserta modul".' },
      { text: 'Atasan menghadiahi sebuah piagam penghargaan kepada unit pelayanan terbaik.', explanation: 'Seharusnya "menghadiahkan piagam kepada unit" atau "menghadiahi unit dengan piagam".' },
      { text: 'Panitia menyodori formulir pendaftaran baru untuk setiap peserta datang.', explanation: 'Seharusnya "menyodorkan formulir kepada peserta" atau "menyodori peserta dengan formulir".' },
    ],
    detailedExplanation:
      'Perbedaan sufiks `-i` dan `-kan`: verba berakhiran `-i` membutuhkan objek langsung berupa penerima/lokasi (`menugasi staf`, `menghadiahi unit`, `memberi peserta`), sedangkan `-kan` membutuhkan objek benda/tindakan yang dikenakan (`menugaskan laporan kepada staf`, `memberikan modul kepada peserta`).',
    underlyingConcept: 'Ketepatan objek verba berakhiran "-i" dan "-kan".',
    quickTip: 'Rumus: `-i + Orang/Lokasi` (`menugasi staf`), `-kan + Benda/Tugas` (`menugaskan proyek kepada staf`).',
  },
  {
    id: 'twk5-138',
    category: 'TWK',
    subcategory: 'Bahasa Indonesia',
    difficulty: 'Menengah',
    sourceReferences: [REF_EYD_V],
    prompt:
      'Manakah kalimat di bawah ini yang memenuhi kesejajaran (paralelisme) bentuk kata dalam penulisan kalimat efektif?',
    correct: {
      text: 'Tahapan seleksi administrasi meliputi pengunggahan berkas, pemeriksaan keaslian dokumen, dan penetapan hasil verifikasi.',
      explanation: 'Tepat. Seluruh unsur rincian menggunakan bentuk kata benda berimbuhan sama (`pengunggahan`, `pemeriksaan`, `penetapan`).',
    },
    distractors: [
      { text: 'Tahapan seleksi administrasi meliputi mengunggah berkas, pemeriksaan keaslian dokumen, dan menetapkan hasil.', explanation: 'Tidak paralel karena mencampur kata benda (`pemeriksaan`) dengan kata kerja aktif (`mengunggah`, `menetapkan`).' },
      { text: 'Tujuan lokakarya adalah mempercepat layanan, meningkatkan transparansi, dan evaluasi kinerja pegawai.', explanation: 'Tidak sejajar antara verba aktif (`mempercepat`, `meningkatkan`) dan nomina (`evaluasi`).' },
      { text: 'Petugas diminta memeriksa jaringan, bersihkan ruang arsip, dan mencatat tamu hadir.', explanation: 'Mencampur bentuk pasif/imperatif tak berimbuhan (`bersihkan`) dengan bentuk `me-` (`memeriksa`, `mencatat`).' },
      { text: 'Setelah data diverifikasi, panitia mengarsipkan dokumen serta pencetakan kartu ujian dilakukan.', explanation: 'Bergeser dari kalimat aktif menjadi pasif di tengah perincian klausa setara.' },
    ],
    detailedExplanation:
      'Kesejajaran bentuk (paralelisme) menuntut unsur-unsur yang berada pada fungsi rincian sejajar memakai kategori gramatikal sama (misalnya semua verba `me-` atau semua nomina `peN-...-an`).',
    underlyingConcept: 'Syarat paralelisme (kesejajaran bentuk) dalam kalimat efektif.',
    quickTip: 'Perhatikan rincian A, B, dan C: pastikan semua memakai pola sama (`pe-...-an` semua atau `me-` semua)!',
  },
  {
    id: 'twk5-139',
    category: 'TWK',
    subcategory: 'Bahasa Indonesia',
    difficulty: 'Lanjutan',
    sourceReferences: [REF_EYD_V],
    prompt:
      'Cermatilah kata serapan berpasangan berikut. Manakah kelompok kata yang SELURUHNYA sudah ditulis sesuai ejaan baku KBBI?',
    correct: {
      text: 'Apotek, teknik, konkret, jadwal, kuitansi, objek, subjek, dan napas.',
      explanation: 'Tepat. Delapan kata tersebut 100% baku KBBI (bukan apotik, tehnik, kongkret, jadual, kwitansi, obyek, subyek, nafas).',
    },
    distractors: [
      { text: 'Apotik, teknik, kongkret, jadwal, kuitansi, obyek, subjek, dan nafas.', explanation: 'Tidak baku pada apotik, kongkret, obyek, dan nafas.' },
      { text: 'Apotek, tehnik, konkret, jadual, kwitansi, objek, subyek, dan napas.', explanation: 'Tidak baku pada tehnik, jadual, kwitansi, dan subyek.' },
      { text: 'Apotek, teknik, konkret, jadwal, kwitansi, objek, subjek, dan kreatifitas.', explanation: 'Kata baku dari kreativitas memakai huruf v (bukan f) dan kuitansi pakai u.' },
      { text: 'Sekedar, cendera mata, paham, khawatir, karir, dan ekspor.', explanation: '"Sekedar" tidak baku (bakunya sekadar) dan "karir" tidak baku (bakunya karier).' },
    ],
    detailedExplanation:
      'Daftar kata baku yang wajib dikuasai untuk SKD TWK: `apotek`, `teknik`, `konkret`, `jadwal`, `kuitansi`, `objek`, `subjek`, `napas`, `kreativitas`, `sekadar`, `karier`, `cenderamata` / `cendera mata`, `paham`, `khawatir`.',
    underlyingConcept: 'Kebakuan ejaan kata serapan dan huruf serapan KBBI.',
    quickTip: 'Ingat pasangan jebakan: apotek (e), teknik (k), kuitansi (ui), sekadar (a), karier (ie), kreativitas (v).',
  },
  {
    id: 'twk5-140',
    category: 'TWK',
    subcategory: 'Bahasa Indonesia',
    difficulty: 'Menengah',
    sourceReferences: [REF_EYD_V],
    prompt:
      'Kalimat penutup surat dinas resmi pemerintahan yang paling santun, ringkas, efektif, dan sesuai pedoman tata naskah dinas modern adalah...',
    correct: {
      text: 'Atas perhatian dan kerja sama Saudara, kami ucapkan terima kasih.',
      explanation: 'Tepat. Ringkas, tidak menggunakan kata ganti milik jamak tak tepat ("-nya" pada Atas perhatiannya), serta menyapa penerima langsung atau jabatannya.',
    },
    distractors: [
      { text: 'Atas perhatiannya, saya menghaturkan banyak-banyak beribu terima kasih.', explanation: 'Tidak baku dan rancu ("-nya" tidak merujuk pada penerima jelas + pleonasme "banyak-banyak beribu").' },
      { text: 'Demikianlah surat pemberitahuan ini dibuat untuk menjadi maklum adanya, terima kasih.', explanation: 'Terlalu berbelit-belit dan menggunakan struktur arkais kurang lugas.' },
      { text: 'Atas segala perhatian dari pada Bapak/Ibu sekalian kami sampaikan banyak terima kasih.', explanation: '"dari pada" hanya untuk perbandingan, bukan keterangan kepemilikan, serta boros "Bapak/Ibu sekalian".' },
      { text: 'Sekian kami akhiri surat ini, semoga bisa dipahami bersama.', explanation: 'Nada bahasa terlalu kasual dan kurang mencerminkan ragam surat resmi kedinasan.' },
    ],
    detailedExplanation:
      'Penutup surat resmi menghindari `-nya` mengambang ("Atas perhatiannya...") karena yang dimaksud bukan pihak ketiga melainkan penerima surat (`Bapak/Ibu` atau `Saudara`), serta menghindari kata berlebihan (`banyak-banyak terima kasih`).',
    underlyingConcept: 'Kaidah keefektifan dan kesantunan kalimat penutup surat dinas.',
    quickTip: 'Pakai: "Atas perhatian Bapak/Ibu [atau Saudara], kami ucapkan terima kasih" (jangan pakai "-nya").',
  },
];

export const TWK_BANK_PART_2: Question[] = SEEDS.map(buildMcqQuestion);

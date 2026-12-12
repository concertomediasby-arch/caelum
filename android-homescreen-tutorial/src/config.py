"""Single source of truth for the tutorial: scenes, narration, captions, timing."""

FPS = 30
WIDTH, HEIGHT = 1080, 1920
VOICE = "id-ID-GadisNeural"
VOICE_RATE = "+4%"

SITE_URL = "mawarsharon.github.io/mawarsharon"
ICON_NAME = "Mawar Sharon"
CHAT_NAME = "Mawar Sharon Lamongan"

# lead: seconds of silence before narration starts in the scene
# min_dur: minimum scene length needed by the on-screen animation (see tutorial.html)
# tail: silence kept after narration ends
SCENES = [
    dict(id="intro", lead=0.7, tail=0.6, min_dur=6.0,
         step="", title="",
         narr="Halo! Di video ini, kita belajar cara menambahkan ikon website Mawar Sharon "
              "ke layar utama HP Android, langsung dari link yang dikirim lewat WhatsApp. "
              "Yuk, ikuti langkah-langkahnya."),
    dict(id="s1", lead=0.3, tail=0.5, min_dur=5.5,
         step="Langkah 1", title="Buka chat WhatsApp yang berisi link",
         narr="Langkah pertama. Buka WhatsApp, lalu buka chat yang berisi link website Mawar Sharon."),
    dict(id="s2", lead=0.3, tail=0.6, min_dur=7.0,
         step="Langkah 2", title="Ketuk link website di dalam chat",
         narr="Langkah kedua. Ketuk link website di dalam chat. Website akan terbuka di Google Chrome."),
    dict(id="s3", lead=0.3, tail=0.5, min_dur=6.6,
         step="Langkah 3", title="Ketuk ikon titik tiga  ⋮  di kanan atas",
         narr="Langkah ketiga. Setelah website terbuka di Chrome, ketuk ikon titik tiga di pojok kanan atas."),
    dict(id="s4", lead=0.3, tail=0.5, min_dur=10.4,
         step="Langkah 4", title="Pilih “Tambahkan ke layar utama”",
         narr="Langkah keempat. Pilih menu, Tambahkan ke layar utama. "
              "Kalau yang muncul tulisan Instal aplikasi, pilih itu saja."),
    dict(id="s5", lead=0.3, tail=0.5, min_dur=7.6,
         step="Langkah 5", title="Atur nama ikon, lalu ketuk “Tambahkan”",
         narr="Langkah kelima. Nama ikon bisa diubah sesuai keinginan. Lalu ketuk Tambahkan."),
    dict(id="s6", lead=0.3, tail=0.5, min_dur=7.0,
         step="Langkah 6", title="Ketuk “Tambahkan” sekali lagi",
         narr="Kalau muncul jendela konfirmasi, ketuk Tambahkan sekali lagi. "
              "Ikon akan otomatis ditempatkan di layar utama."),
    dict(id="s7", lead=0.3, tail=0.6, min_dur=8.0,
         step="Selesai!", title="Ikon sudah ada di layar utama",
         narr="Selesai! Ikon website sekarang sudah ada di layar utama. "
              "Cukup ketuk ikonnya, dan website langsung terbuka."),
    dict(id="outro", lead=0.4, tail=1.6, min_dur=5.5,
         step="", title="",
         narr="Mudah, kan? Selamat mencoba, dan sampai jumpa!"),
]

# audio mix
NARR_GAIN_DB = 0.0
TAP_GAIN_DB = -14.0
PAD_GAIN_DB = -30.0

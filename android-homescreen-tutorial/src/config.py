"""Single source of truth for the tutorial: scenes, narration, captions, timing."""

FPS = 30
WIDTH, HEIGHT = 1080, 1920
VOICE = "id-ID-GadisNeural"

SITE_URL = "mawarsharon.github.io/mawarsharon"
ICON_NAME = "Mawar Sharon"
CHAT_NAME = "Mawar Sharon Lamongan"

# lead: seconds of silence before narration starts in the scene
# min_dur: minimum scene length
# tail: silence kept after narration ends
# tap: seconds into the scene when the step's tap happens (all step animation is timed from it);
#      or tap_after: tap this long after the narration ends (may be negative)
# ring: how long the highlight ring + hand show before the tap
# post: minimum time the scene lasts after the tap
# sub / sub_at: optional second caption line and when it appears
SCENES = [
    dict(id="intro", lead=0.7, tail=0.6, min_dur=6.0,
         step="", title="",
         narr="Halo! Di video ini, kita belajar cara menambahkan ikon website Mawar Sharon "
              "ke layar utama HP Android, langsung dari link yang dikirim lewat WhatsApp. "
              "Yuk, ikuti langkah-langkahnya."),
    dict(id="s1", tap=3.5, ring=1.6,
         lead=0.3, tail=0.5, min_dur=5.5,
         step="Langkah 1", title="Buka chat WhatsApp yang berisi link",
         narr="Langkah pertama. Buka WhatsApp, lalu buka chat yang berisi link website Mawar Sharon."),
    dict(id="s2", tap=4.4, ring=2.6, sub="Jika diminta memilih aplikasi, pilih Chrome", sub_at=4.9,
         lead=0.3, tail=0.6, min_dur=7.0,
         step="Langkah 2", title="Ketuk link website di dalam chat",
         narr="Langkah kedua. Ketuk link website di dalam chat. Website akan terbuka di Google Chrome."),
    dict(id="s3", tap=7.1, ring=2.7,
         lead=0.3, tail=0.5, min_dur=6.6,
         step="Langkah 3", title="Ketuk ikon titik tiga  ⋮  di kanan atas",
         narr="Langkah ketiga. Setelah website terbuka di Chrome, ketuk ikon titik tiga di pojok kanan atas."),
    dict(id="s4", tap=9.4, ring=7.8, sub="Atau pilih “Instal aplikasi” jika itu yang muncul", sub_at=5.0,
         lead=0.3, tail=0.5, min_dur=10.4,
         step="Langkah 4", title="Pilih “Tambahkan ke layar utama”",
         narr="Langkah keempat. Pilih menu, Tambahkan ke layar utama. "
              "Kalau yang muncul tulisan Instal aplikasi, pilih itu saja."),
    dict(id="s5", tap=6.8, ring=1.8, field_ring=True, sub="Nama bisa diubah sesuai keinginan", sub_at=1.4,
         lead=0.3, tail=0.5, min_dur=7.6,
         step="Langkah 5", title="Atur nama ikon, lalu ketuk “Tambahkan”",
         narr="Langkah kelima. Nama ikon bisa diubah sesuai keinginan. Lalu ketuk Tambahkan."),
    dict(id="s6", tap=3.8, ring=2.3,
         lead=0.3, tail=0.5, min_dur=7.0,
         step="Langkah 6", title="Ketuk “Tambahkan” sekali lagi",
         narr="Kalau muncul jendela konfirmasi, ketuk Tambahkan sekali lagi. "
              "Ikon akan otomatis ditempatkan di layar utama."),
    dict(id="s7", tap=5.6, ring=4.6, sub="Ketuk ikonnya untuk membuka website", sub_at=1.0,
         lead=0.3, tail=0.6, min_dur=8.0,
         step="Selesai!", title="Ikon sudah ada di layar utama",
         narr="Selesai! Ikon website sekarang sudah ada di layar utama. "
              "Cukup ketuk ikonnya, dan website langsung terbuka."),
    dict(id="outro", lead=0.4, tail=1.6, min_dur=5.5,
         step="", title="",
         narr="Mudah, kan? Selamat mencoba, dan sampai jumpa!"),
]

# Fast version: short narration, no recap
SCENES_FAST = [
    dict(id="intro", lead=0.4, tail=0.5, min_dur=3.4, step="", title="",
         narr="Cara pasang ikon Mawar Sharon di layar utama HP Android."),
    dict(id="s1", lead=0.15, tail=0.0, min_dur=0, tap_after=-0.1, ring=1.0, post=1.0,
         step="Langkah 1", title="Buka chat WhatsApp yang berisi link",
         narr="Buka chat WhatsApp yang berisi link."),
    dict(id="s2", lead=0.15, tail=0.0, min_dur=0, tap_after=-1.2, ring=1.0, post=1.8,
         step="Langkah 2", title="Ketuk link, website terbuka di Chrome",
         narr="Ketuk linknya, website terbuka di Chrome."),
    dict(id="s3", lead=0.15, tail=0.0, min_dur=0, tap_after=-0.1, ring=1.0, post=0.55,
         step="Langkah 3", title="Ketuk ikon titik tiga  ⋮  di kanan atas",
         narr="Ketuk titik tiga di kanan atas."),
    dict(id="s4", lead=0.15, tail=0.0, min_dur=0, tap_after=0.0, ring=1.4, post=0.75,
         step="Langkah 4", title="Pilih “Tambahkan ke layar utama”",
         sub="Atau “Instal aplikasi” jika itu yang muncul", sub_at=0.5,
         narr="Pilih, Tambahkan ke layar utama."),
    dict(id="s5", lead=0.15, tail=0.0, min_dur=0, tap_after=-0.1, ring=1.0, post=0.65,
         step="Langkah 5", title="Ketuk “Tambahkan”",
         narr="Lalu ketuk Tambahkan."),
    dict(id="s6", lead=0.15, tail=0.0, min_dur=0, tap_after=-0.1, ring=1.0, post=2.4,
         step="Langkah 6", title="Ketuk “Tambahkan” sekali lagi",
         narr="Ketuk Tambahkan sekali lagi."),
    dict(id="s7", lead=0.15, tail=0.3, min_dur=0, tap_after=0.0, ring=1.4, post=2.9,
         step="Selesai!", title="Ikon sudah ada di layar utama",
         narr="Selesai! Tinggal ketuk ikonnya untuk membuka website."),
]

VARIANTS = {
    "full": dict(scenes=SCENES, rate="+4%", out="tutorial_ikon_homescreen_android"),
    "fast": dict(scenes=SCENES_FAST, rate="+10%", out="tutorial_ikon_homescreen_android_cepat"),
}

# audio mix
NARR_GAIN_DB = 0.0
TAP_GAIN_DB = -14.0
PAD_GAIN_DB = -30.0

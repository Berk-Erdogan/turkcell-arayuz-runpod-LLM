
const metinler = [
    "Mobil veri sürekli kesiliyor, sinyal zayıf. Hiç memnun değilim.",
    "Müşteri temsilcisi çok ilgiliydi, anında çözdüler teşekkürler.",
    "Kota tamamen bitmediği halde hızım inanılmaz düştü, böyle saçmalık olmaz!",
    "Faturam beklediğimden çok yüksek geldi, haksız yere 780 TL kesilmiş.",
    "5G yatırımı diyorsunuz ama kapsama alanı berbat, paranın yandığını hissediyorum.",
    "Numara taşıma sürecinde izinsiz işlem yapıldı, dava açacağım bilginize.",
    "Turkcell kabin uygulaması gayet kullanışlı olmuş, elinize sağlık.",
    "Satış sırasında bana söylenen paketle alakası yok, dolandırıcılık bu."
];

async function run() {
    for (const metin of metinler) {
        try {
            await fetch("http://localhost:8080/api/geri-bildirim", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ metin })
            });
            console.log("Gönderildi: " + metin);
            await new Promise(r => setTimeout(r, 500));
        } catch(e) {
            console.error("Hata:", e.message);
        }
    }
}
run();


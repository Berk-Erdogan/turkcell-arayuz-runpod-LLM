# -*- coding: utf-8 -*-
"""
Sikayetvar - Turkcell Kategori Bazli Sikayet Kaziyici
=====================================================
Bitirme Projesi icin lokal Windows ortaminda calisacak sekilde hazirlanmistir.

Yaklasim: requests + BeautifulSoup (Selenium KULLANILMAZ)
Site SSR (Server-Side Rendered) oldugu icin tarayiciya gerek yoktur.
Cloudflare/Captcha sorunu ortadan kalkar.

Gereksinimler:
    pip install requests beautifulsoup4 pandas

Kullanim:
    python sikayet_cekici.py
"""

import requests
from bs4 import BeautifulSoup
import pandas as pd
import time
import random
import os
import sys
import csv
import re
import base64
from datetime import datetime

# Windows console Unicode sorunlarini coz
if sys.platform == 'win32':
    try:
        sys.stdout.reconfigure(encoding='utf-8', errors='replace')
    except Exception:
        pass

# ========================== AYARLAR ==========================
MAX_SAYFA_PER_KATEGORI = 0      # Her kategoride max kac sayfa taranacak (0 = sinir yok, TUM sayfalar taranir)
BEKLEME_LISTE = (1.0, 2.0)      # Liste sayfalari arasi bekleme (sn)
BEKLEME_DETAY = (1.0, 2.5)      # Detay sayfalari arasi bekleme (sn)
BEKLEME_HATA = 30               # HTTP 403/429 hatasinda bekleme (sn)
MAX_RETRY = 3                   # Baglanti hatasinda max tekrar deneme
TIMEOUT = 20                    # HTTP istek zaman asimi (sn)
DOSYA_ADI = "sikayetvar_lokal_veri.csv"
# =============================================================

# 39 Kategori -> URL slug haritasi (siteden dogrulanmis)
KATEGORILER = {
    "Arac Takip": "arac-takip",
    "Askercell": "askercell",
    "Avans TL": "avans-tl",
    "Cayma Bedeli": "cayma-bedeli",
    "Cocuk Hatti": "cocuk-hatti",
    "Dijital Servisler": "dijital-servisler",
    "eSIM": "esim",
    "Fatura": "fatura",
    "Faturali Paketler": "faturali-paketler",
    "Faturasiz Paketler": "faturasiz-paketler",
    "Gnctrkcll": "gnctrkcll",
    "Hat Aktivasyonu": "hat-aktivasyonu",
    "Hat Devir": "hat-devir",
    "Hat Kapatma": "hat-kapatma",
    "Hat Kisitlama": "hat-kisitlama",
    "Hesap": "hesap",
    "Hiz Testi": "hiz-testi",
    "Internet": "internet",
    "Kampanya": "kampanya",
    "Kamu Tarifeleri": "kamu-tarifeleri",
    "Kontor": "kontor",
    "Mobil Imza": "mobil-imza",
    "Mobil Odeme": "mobil-odeme",
    "Numara Degistirme": "numara-degistirme",
    "Numara Engelleme": "numara-engelleme",
    "Numara Tasima": "numara-tasima",
    "Pin Kodu": "pin-kodu",
    "Platinum": "platinum",
    "Puk Kodu": "puk-kodu",
    "Rahat Paketler": "rahat-paketler",
    "Salla Kazan": "salla-kazan",
    "Sim Kart": "sim-kart",
    "Superbox": "superbox",
    "Sebeke": "sebeke",
    "Taahhut": "taahhut",
    "Tarife Degisikligi": "tarife-degisikligi",
    "TL Yukle": "tl-yukle",
    "Upcall": "upcall",
    "Vinn": "vinn",
    "Yurt Disi Paketleri": "yurt-disi-paketleri",
}

# Tarayici gibi gorunmek icin HTTP baslik bilgileri
HEADERS = {
    "User-Agent": (
        "Mozilla/5.0 (Windows NT 10.0; Win64; x64) "
        "AppleWebKit/537.36 (KHTML, like Gecko) "
        "Chrome/125.0.0.0 Safari/537.36"
    ),
    "Accept": "text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8",
    "Accept-Language": "tr-TR,tr;q=0.9,en-US;q=0.8,en;q=0.7",
    "Connection": "keep-alive",
    "Upgrade-Insecure-Requests": "1",
}


def oturum_olustur():
    """Tarayici gibi davranan bir requests Session olusturur."""
    session = requests.Session()
    session.headers.update(HEADERS)
    return session


def guvenli_istek(session, url, deneme=0):
    """
    HTTP GET istegi atar. Hata durumunda retry yapar.
    Basarili: Response objesi doner.
    Basarisiz: None doner.
    """
    try:
        response = session.get(url, timeout=TIMEOUT)

        if response.status_code == 200:
            return response

        elif response.status_code == 403:
            print("  [!] HTTP 403 - Erisim engellendi.")
            if deneme < MAX_RETRY:
                print("      %d sn bekleniyor ve tekrar denenecek... (deneme %d/%d)" % (
                    BEKLEME_HATA, deneme + 1, MAX_RETRY))
                sys.stdout.flush()
                time.sleep(BEKLEME_HATA)
                return guvenli_istek(session, url, deneme + 1)
            else:
                print("      Maksimum deneme sayisina ulasildi, atlaniyor.")
                return None

        elif response.status_code == 429:
            print("  [!] HTTP 429 - Rate limit. 60 sn bekleniyor...")
            sys.stdout.flush()
            time.sleep(60)
            if deneme < MAX_RETRY:
                return guvenli_istek(session, url, deneme + 1)
            return None

        elif response.status_code == 404:
            # Sayfa bulunamadi - kategori bitmis olabilir
            return None

        else:
            print("  [!] Beklenmeyen HTTP %d - %s" % (response.status_code, url))
            return None

    except requests.exceptions.Timeout:
        print("  [!] Zaman asimi: %s" % url)
        if deneme < MAX_RETRY:
            print("      Tekrar deneniyor... (deneme %d/%d)" % (deneme + 1, MAX_RETRY))
            time.sleep(5)
            return guvenli_istek(session, url, deneme + 1)
        return None

    except requests.exceptions.ConnectionError:
        print("  [!] Baglanti hatasi: %s" % url)
        if deneme < MAX_RETRY:
            print("      10 sn bekleniyor, tekrar deneniyor... (deneme %d/%d)" % (deneme + 1, MAX_RETRY))
            time.sleep(10)
            return guvenli_istek(session, url, deneme + 1)
        return None

    except Exception as e:
        print("  [!] Beklenmeyen hata: %s" % str(e))
        return None


def _data_url_decode(encoded):
    """
    Article icindeki data-url attribute'unu decode eder.
    Site, bazi sikayetlerin URL'lerini base64 ile kodlar.
    Ornek: 'L3R1cmtjZWxsLy4uLg==' -> '/turkcell/...'
    """
    try:
        encoded = encoded.strip()
        # Base64 padding duzelt
        padding = 4 - len(encoded) % 4
        if padding != 4:
            encoded += "=" * padding
        decoded = base64.b64decode(encoded).decode("utf-8")
        # Yorum anchor'unu kaldir (#comments vs.)
        decoded = decoded.split("#")[0]
        return decoded
    except Exception:
        return ""


def liste_sayfasi_parse(html_icerik):
    """
    Kategori liste sayfasindan sikayet basliklarini ve linklerini cikarir.
    3 katmanli strateji:
      1) <a class="complaint-layer"> dogrudan link (yeni sikayetler)
      2) data-url attribute (base64 encoded URL, eski sikayetler)
      3) Basliktan slug olusturma (son care)
    Doner: [(baslik, link, ozet), ...]
    """
    soup = BeautifulSoup(html_icerik, "html.parser")
    sonuclar = []
    gorulmus = set()

    articles = soup.find_all("article", class_="card-v2")

    for article in articles:
        href = ""
        baslik = ""

        # --- Strateji 1: complaint-layer linki (dogrudan link) ---
        a_tag = article.find("a", class_="complaint-layer")
        if a_tag:
            href = a_tag.get("href", "")
            baslik = a_tag.get_text(strip=True)

        # --- Strateji 2: data-url attribute (base64 encoded) ---
        if not href:
            # data-url iceren ilk uygun elementi bul (div veya p)
            for elem in article.find_all(attrs={"data-url": True}):
                encoded = elem.get("data-url", "")
                decoded = _data_url_decode(encoded)
                if decoded and "/turkcell/" in decoded:
                    href = decoded
                    break

        # Baslik alinamazsa h2/h3'den al
        if not baslik:
            title_elem = article.find(["h2", "h3"])
            if title_elem:
                # Baslik icindeki link'ten de al
                title_a = title_elem.find("a", href=True)
                if title_a:
                    baslik = title_a.get_text(strip=True)
                    if not href:
                        href = title_a.get("href", "")
                else:
                    baslik = title_elem.get_text(strip=True)

        # Hala href yoksa basliktan slug olustur (son care)
        if not href and baslik:
            # Turkce karakterleri donustur
            tr_map = str.maketrans(
                "çğıöşüÇĞİÖŞÜâîûêôÂÎÛÊÔ",
                "cgiosuCGIOSUaiueoAIUEO"
            )
            slug = baslik.translate(tr_map).lower()
            slug = re.sub(r"[^a-z0-9\s-]", "", slug)
            slug = re.sub(r"[\s]+", "-", slug.strip())
            slug = re.sub(r"-+", "-", slug)
            slug = slug.strip("-")
            if len(slug) > 10:
                href = "/turkcell/" + slug

        if not href or not baslik:
            continue

        # Tam URL olustur
        if href.startswith("/"):
            href = "https://www.sikayetvar.com" + href

        # Kategori ana linkleri atla
        slug_kalan = href.split("/turkcell/")[-1].split("?")[0]
        if slug_kalan in KATEGORILER.values():
            continue

        # Tekrar kontrolu
        if href in gorulmus:
            continue
        gorulmus.add(href)

        # Ozet metni cikar
        ozet = ""
        desc_elem = article.find(class_="complaint-description")
        if desc_elem:
            ozet = desc_elem.get_text(strip=True)
        else:
            for p in article.find_all("p"):
                text = p.get_text(strip=True)
                if len(text) > 50 and text != baslik:
                    ozet = text
                    break

        sonuclar.append((baslik, href, ozet))

    return sonuclar


def toplam_sayfa_bul(html_icerik):
    """
    Sayfa HTML'inden toplam sayfa sayisini bulur.
    Sitenin pagination-v2 yapisindaki son sayfa numarasini arar.
    Bulamazsa 0 doner (sayfa sayisi bilinemedi).
    """
    soup = BeautifulSoup(html_icerik, "html.parser")

    # Yontem 1: pagination-v2 nav icindeki son sayfa numarasi
    # Ornek: <div class="page js-replace-to-link">49</div>
    pagination = soup.find("nav", class_="pagination-v2")
    if pagination:
        max_page = 0
        for elem in pagination.find_all(True):
            text = elem.get_text(strip=True)
            if text.isdigit():
                num = int(text)
                if num > max_page:
                    max_page = num
        if max_page > 0:
            return max_page

    # Yontem 2: Tum page= linklerinden max'i bul
    max_page = 0
    for a_tag in soup.find_all("a", href=True):
        href = a_tag.get("href", "")
        match = re.search(r'page=(\d+)', href)
        if match:
            page_num = int(match.group(1))
            if page_num > max_page:
                max_page = page_num

    return max_page


def detay_sayfasi_parse(html_icerik):
    """
    Sikayet detay sayfasindan tam metni cikarir.
    HTML yapisi: .complaint-detail-description icinde tam metin
    Doner: tam_metin (string)
    """
    soup = BeautifulSoup(html_icerik, "html.parser")
    tam_metin = ""

    # Dogrulanmis: class="complaint-detail-description"
    elem = soup.find(class_="complaint-detail-description")
    if elem:
        tam_metin = elem.get_text(strip=True)

    # Fallback seciciler
    if not tam_metin:
        for cls in ["complaint-detail__content", "card-text"]:
            elem = soup.find(class_=cls)
            if elem:
                tam_metin = elem.get_text(strip=True)
                if tam_metin:
                    break

    # Fallback: itemprop="description"
    if not tam_metin:
        elem = soup.find(attrs={"itemprop": "description"})
        if elem:
            tam_metin = elem.get_text(strip=True)

    # Son fallback: article icindeki uzun metin
    if not tam_metin:
        for article in soup.find_all("article"):
            text = article.get_text(strip=True)
            if len(text) > 100:
                tam_metin = text
                break

    return tam_metin


def csv_kaydet(veriler, dosya_adi):
    """Veri listesini CSV dosyasina artimli olarak yazar."""
    dosya_var = os.path.exists(dosya_adi)

    with open(dosya_adi, "a", newline="", encoding="utf-8-sig") as f:
        writer = csv.DictWriter(f, fieldnames=["kategori", "baslik", "tam_metin", "link"])
        if not dosya_var:
            writer.writeheader()
        for veri in veriler:
            writer.writerow(veri)


def mevcut_linkleri_yukle(dosya_adi):
    """Daha onceden cekilmis linkleri yukler (duplicate onleme)."""
    if not os.path.exists(dosya_adi):
        return set()
    try:
        df = pd.read_csv(dosya_adi, usecols=["link"], dtype=str)
        return set(df["link"].dropna().tolist())
    except Exception:
        return set()


def kategori_sayilarini_yukle(dosya_adi):
    """CSV'den her kategorinin mevcut sikayet sayisini yukler."""
    if not os.path.exists(dosya_adi):
        return {}
    try:
        df = pd.read_csv(dosya_adi, usecols=["kategori"], dtype=str)
        return df["kategori"].dropna().value_counts().to_dict()
    except Exception:
        return {}


def rastgele_bekle(aralik):
    """Verilen aralikta rastgele sure bekler."""
    sure = random.uniform(aralik[0], aralik[1])
    time.sleep(sure)


def ilerleme_cubugu(mevcut, toplam, genislik=30):
    """Basit bir ASCII ilerleme cubugu olusturur."""
    if toplam == 0:
        return "[" + "=" * genislik + "]"
    dolu = int(genislik * mevcut / toplam)
    return "[" + "=" * dolu + " " * (genislik - dolu) + "]"


def main():
    print("=" * 65)
    print("  SIKAYETVAR TURKCELL KATEGORI BAZLI KAZIYICI")
    print("  Yontem: requests + BeautifulSoup (Selenium YOK)")
    print("  Tarih: %s" % datetime.now().strftime("%Y-%m-%d %H:%M"))
    print("=" * 65)
    print("")
    print("  Kategori sayisi   : %d" % len(KATEGORILER))
    print("  Max sayfa/kategori: %s" % (str(MAX_SAYFA_PER_KATEGORI) if MAX_SAYFA_PER_KATEGORI > 0 else "Sinirsiz"))
    print("  Cikti dosyasi     : %s" % DOSYA_ADI)
    print("")
    sys.stdout.flush()

    # Oturum olustur ve cookie warmup yap
    session = oturum_olustur()

    print("  Cookie warmup yapiliyor (ana sayfa ziyaret ediliyor)...")
    sys.stdout.flush()
    try:
        warmup = session.get("https://www.sikayetvar.com/", timeout=TIMEOUT)
        print("  [OK] Warmup tamam. Status: %d, Cookie: %d" % (warmup.status_code, len(session.cookies)))
    except Exception as e:
        print("  [!] Warmup hatasi: %s (devam ediliyor)" % str(e))
    print("")
    sys.stdout.flush()
    time.sleep(2)  # Cloudflare cookie'lerinin yerlesmesi icin kisa bekleme

    # Mevcut linkleri yukle (artimli calisma icin)
    cekilmis_linkler = mevcut_linkleri_yukle(DOSYA_ADI)
    kategori_sayilari = kategori_sayilarini_yukle(DOSYA_ADI)
    if cekilmis_linkler:
        print("  [i] Mevcut CSV'de %d sikayet zaten var, bunlar atlanacak." % len(cekilmis_linkler))
        print("")

    toplam_yeni = 0
    toplam_atlanan = 0
    toplam_hata = 0

    kategori_listesi = list(KATEGORILER.items())

    for kat_idx, (kategori_adi, slug) in enumerate(kategori_listesi, 1):
        print("-" * 65)
        print("  KATEGORI [%d/%d]: %s" % (kat_idx, len(KATEGORILER), kategori_adi))
        print("-" * 65)
        sys.stdout.flush()

        sayfa = 1
        kategori_sikayet_sayisi = 0
        ardisik_tekrar_sayisi = 0  # Ayni icerik tekrar gelirse dur
        kategori_toplam_sayfa = 0  # Ilk sayfadan ogrenilecek

        while True:
            # Max sayfa kontrolu
            if MAX_SAYFA_PER_KATEGORI > 0 and sayfa > MAX_SAYFA_PER_KATEGORI:
                print("  Max sayfa limitine ulasildi (%d)." % MAX_SAYFA_PER_KATEGORI)
                break

            url = "https://www.sikayetvar.com/turkcell/%s?page=%d" % (slug, sayfa)
            if kategori_toplam_sayfa > 0:
                print("")
                print("  Sayfa %d/%d: %s" % (sayfa, kategori_toplam_sayfa, url))
            else:
                print("")
                print("  Sayfa %d: %s" % (sayfa, url))
            sys.stdout.flush()

            # Liste sayfasini cek
            response = guvenli_istek(session, url)
            if response is None:
                print("  [!] Sayfa alinamadi, kategorinin sonraki sayfasina geciliyor.")
                break

            html = response.text

            # Ilk sayfada toplam sayfa sayisini bul
            if sayfa == 1:
                kategori_toplam_sayfa = toplam_sayfa_bul(html)
                if kategori_toplam_sayfa > 0:
                    tahmini_toplam = kategori_toplam_sayfa * 22
                    mevcut_kategori = kategori_sayilari.get(kategori_adi, 0)
                    print("  [i] Toplam %d sayfa tespit edildi (~%d sikayet). CSV'de mevcut: %d" % (
                        kategori_toplam_sayfa, tahmini_toplam, mevcut_kategori))
                    # Kategori zaten buyuk oranda cekildiyse atla
                    if mevcut_kategori >= tahmini_toplam * 0.9:
                        print("  [OK] Bu kategorinin verileri zaten tamamlanmis (%%%.0f). Atlaniyor." % (
                            mevcut_kategori / tahmini_toplam * 100))
                        break

            # Sikayet linklerini parse et
            sikayetler = liste_sayfasi_parse(html)

            if not sikayetler:
                print("  Sikayet bulunamadi, kategori tamamlandi.")
                break

            print("  %d sikayet bulundu." % len(sikayetler))
            sys.stdout.flush()

            # Duplicate guard: Tahmini toplam ile cekilmis veriyi karsilastir
            yeni_link_sayisi = sum(1 for (_, link, _) in sikayetler if link not in cekilmis_linkler)
            if yeni_link_sayisi == 0:
                # Tahmini toplam varsa veri-bazli karar ver
                mevcut_kategori = kategori_sayilari.get(kategori_adi, 0) + kategori_sikayet_sayisi
                if kategori_toplam_sayfa > 0:
                    tahmini_toplam = kategori_toplam_sayfa * 22
                    oran = (mevcut_kategori / tahmini_toplam * 100) if tahmini_toplam > 0 else 0
                    print("  [!] Yeni sikayet yok. Cekilmis: %d / Tahmini: %d (%%%.0f)" % (
                        mevcut_kategori, tahmini_toplam, oran))
                    if mevcut_kategori >= tahmini_toplam * 0.9:
                        print("  [OK] Kategorinin >=%%90'i cekilmis, tamamlandi.")
                        break
                else:
                    print("  [!] Bu sayfadaki tum sikayetler zaten cekilmis.")

                # Tahmini yoksa veya %90'a ulasilmadiysa fallback: ardisik tekrar sayaci
                ardisik_tekrar_sayisi += 1
                if ardisik_tekrar_sayisi >= 3:
                    print("  [!] 3 ardisik sayfada yeni icerik bulunamadi, kategori tamamlandi.")
                    break
                sayfa += 1
                rastgele_bekle(BEKLEME_LISTE)
                continue
            else:
                ardisik_tekrar_sayisi = 0  # Yeni icerik bulundu, sayaci sifirla

            # Her sikayetin detayina gir
            yeni_veriler = []

            for s_idx, (baslik, link, ozet) in enumerate(sikayetler, 1):
                # Duplicate kontrolu
                if link in cekilmis_linkler:
                    toplam_atlanan += 1
                    continue

                baslik_safe = baslik[:45].encode('ascii', errors='replace').decode('ascii')
                sys.stdout.write("\r    [%d/%d] %s..." % (s_idx, len(sikayetler), baslik_safe))
                sys.stdout.flush()

                # Detay sayfasini cek
                rastgele_bekle(BEKLEME_DETAY)
                detay_response = guvenli_istek(session, link)

                tam_metin = ""
                if detay_response:
                    tam_metin = detay_sayfasi_parse(detay_response.text)

                # Tam metin alinamazsa ozeti kullan
                if not tam_metin:
                    tam_metin = ozet if ozet else baslik
                    toplam_hata += 1

                veri = {
                    "kategori": kategori_adi,
                    "baslik": baslik,
                    "tam_metin": tam_metin,
                    "link": link,
                }
                yeni_veriler.append(veri)
                cekilmis_linkler.add(link)
                toplam_yeni += 1
                kategori_sikayet_sayisi += 1

            # Satirbasina gec (onceki \r satirini temizle)
            print("")

            # Bu sayfanin verilerini hemen CSV'ye yaz (artimli kayit)
            if yeni_veriler:
                csv_kaydet(yeni_veriler, DOSYA_ADI)
                print("    [OK] %d yeni sikayet CSV'ye kaydedildi." % len(yeni_veriler))
                sys.stdout.flush()

            # Son sayfa kontrolu: Toplam sayfa biliniyorsa ona gore dur
            if kategori_toplam_sayfa > 0 and sayfa >= kategori_toplam_sayfa:
                print("  Toplam %d sayfanin tamamina ulasildi." % kategori_toplam_sayfa)
                break

            # Toplam sayfa bilinmiyorsa: sikayetler < 20 ise son sayfa
            if len(sikayetler) < 20:
                print("  Son sayfa (az sikayet: %d)." % len(sikayetler))
                break

            # Ek kontrol: Sayfada sonraki sayfa linki var mi?
            if kategori_toplam_sayfa == 0:
                sonraki_var = False
                for a_tag in BeautifulSoup(html, "html.parser").find_all("a", href=True):
                    href = a_tag.get("href", "")
                    if "page=%d" % (sayfa + 1) in href:
                        sonraki_var = True
                        break
                    match = re.search(r'page=(\d+)', href)
                    if match and int(match.group(1)) > sayfa:
                        sonraki_var = True
                        break
                if not sonraki_var:
                    print("  Son sayfaya ulasildi (pagination linki yok).")
                    break

            sayfa += 1

            # Sayfalar arasi bekleme
            rastgele_bekle(BEKLEME_LISTE)

        print("  Kategori toplam: %d yeni sikayet." % kategori_sikayet_sayisi)
        sys.stdout.flush()

    # Final rapor
    print("")
    print("=" * 65)
    print("  ISLEM TAMAMLANDI!")
    print("=" * 65)
    print("  Yeni cekilen    : %d sikayet" % toplam_yeni)
    print("  Atlanan (tekrar): %d sikayet" % toplam_atlanan)
    print("  Hata (ozet kull): %d sikayet" % toplam_hata)
    print("  Dosya            : %s" % os.path.abspath(DOSYA_ADI))
    print("")

    # Son durum
    if os.path.exists(DOSYA_ADI):
        df = pd.read_csv(DOSYA_ADI)
        print("  CSV'deki toplam kayit: %d" % len(df))
        print("  Kategori dagilimi:")
        for kat, sayi in df["kategori"].value_counts().items():
            print("    - %-25s: %d" % (kat, sayi))
    print("")
    print("=" * 65)


if __name__ == "__main__":
    main()
# -*- coding: utf-8 -*-
import sys
import json
import random
import os

sys.path.append('/app/sikayetvar')
try:
    from sikayet_cekici import oturum_olustur, guvenli_istek, liste_sayfasi_parse, detay_sayfasi_parse, KATEGORILER
except ImportError:
    # Lokal testler için aynı dizinden
    from sikayet_cekici import oturum_olustur, guvenli_istek, liste_sayfasi_parse, detay_sayfasi_parse, KATEGORILER

def main():
    if len(sys.argv) < 2:
        hedef_adet = 10
    else:
        hedef_adet = int(sys.argv[1])

    session = oturum_olustur()
    
    # Warmup
    try:
        session.get("https://www.sikayetvar.com/", timeout=10)
    except:
        pass

    kategoriler_list = list(KATEGORILER.items())
    random.shuffle(kategoriler_list)

    sonuclar = []

    for kategori_adi, slug in kategoriler_list:
        if len(sonuclar) >= hedef_adet:
            break
            
        url = f"https://www.sikayetvar.com/turkcell/{slug}?page=1"
        response = guvenli_istek(session, url)
        if not response:
            continue
            
        sikayetler = liste_sayfasi_parse(response.text)
        
        for baslik, link, ozet in sikayetler:
            if len(sonuclar) >= hedef_adet:
                break
                
            detay_response = guvenli_istek(session, link)
            tam_metin = ""
            if detay_response:
                tam_metin = detay_sayfasi_parse(detay_response.text)
            
            if not tam_metin:
                tam_metin = ozet if ozet else baslik
                
            sonuclar.append({
                "metin": tam_metin,
                "kaynak": "Sikayetvar"
            })

    print(json.dumps(sonuclar, ensure_ascii=False))

if __name__ == "__main__":
    main()

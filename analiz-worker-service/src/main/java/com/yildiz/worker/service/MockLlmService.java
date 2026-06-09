package com.yildiz.worker.service;

import com.yildiz.worker.dto.BilesenDto;
import com.yildiz.worker.dto.LlmCevap;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.context.annotation.Profile;
import org.springframework.stereotype.Service;

import java.util.ArrayList;
import java.util.List;
import java.util.concurrent.ThreadLocalRandom;

/**
 * Mock LLM servisi — RunPod kapalıyken veya test amacıyla
 * eğitim verisine uygun gerçekçi örnek sonuçlar üretir.
 * LLM_MOCK=mock ortam değişkeni ile aktif olur.
 */
@Service
@Profile("mock")
public class MockLlmService implements LlmService {

    private static final Logger log = LoggerFactory.getLogger(MockLlmService.class);

    // Eğitim verisinden alınmış örnek senaryolar
    private static final List<MockSenaryo> SENARYOLAR = List.of(
            new MockSenaryo(
                    List.of("Sikayet_Sorun_Bildirimi"),
                    List.of(
                            new BilesenDto("Altyapi_ve_Sebeke", "Guclu_Negatif", "Mobil veri kesintileri, sinyal zayıflığı"),
                            new BilesenDto("Musteri_Hizmetleri", "Negatif", "Canlı sohbet desteği yetersiz")
                    )
            ),
            new MockSenaryo(
                    List.of("Churn_Sinyali", "Sikayet_Sorun_Bildirimi"),
                    List.of(
                            new BilesenDto("Internet_Sikayeti", "Negatif", "Mobil internet hızı vaad edilenin altında"),
                            new BilesenDto("Fatura_ve_Ucretlendirme", "Negatif", "Fiyat artışı beklentinin üzerinde")
                    )
            ),
            new MockSenaryo(
                    List.of("Hukuki_Surec_Tehdidi", "Sikayet_Sorun_Bildirimi"),
                    List.of(
                            new BilesenDto("Dijital_Uygulamalar", "Guclu_Negatif", "Giriş sorunları ve uygulama çökmeleri"),
                            new BilesenDto("Hat", "Guclu_Negatif", "Numara taşıma sürecinde hukuki ihlal")
                    )
            ),
            new MockSenaryo(
                    List.of("Memnuniyet_ve_Tesekkur"),
                    List.of(
                            new BilesenDto("Musteri_Hizmetleri", "Pozitif", "Müşteri temsilcisi ilgili ve çözüm odaklı"),
                            new BilesenDto("Dijital_Uygulamalar", "Pozitif", "Turkcell kabin uygulaması kullanışlı")
                    )
            ),
            new MockSenaryo(
                    List.of("Sikayet_Sorun_Bildirimi"),
                    List.of(
                            new BilesenDto("Dolandiricilik", "Guclu_Negatif", "Satış sırasında yanıltıcı paket bilgisi verildi"),
                            new BilesenDto("Fatura_ve_Ucretlendirme", "Guclu_Negatif", "Haksız 780 TL fatura kesildi")
                    )
            ),
            new MockSenaryo(
                    List.of("Churn_Sinyali"),
                    List.of(
                            new BilesenDto("Hat", "Guclu_Negatif", "SIM kartı 1 haftadır aktif edilmedi"),
                            new BilesenDto("Musteri_Hizmetleri", "Guclu_Negatif", "20 gün boyunca çözüm üretilmedi")
                    )
            ),
            new MockSenaryo(
                    List.of("Sikayet_Sorun_Bildirimi"),
                    List.of(
                            new BilesenDto("Internet_Sikayeti", "Guclu_Negatif", "Kota tamamen tüketilmeden hız kısıtlaması"),
                            new BilesenDto("Diger", "Guclu_Negatif", "Müşteri hizmetleri sorunu çözmek yerine paket satmaya çalışıyor")
                    )
            ),
            new MockSenaryo(
                    List.of("Sikayet_Sorun_Bildirimi", "Churn_Sinyali"),
                    List.of(
                            new BilesenDto("Altyapi_ve_Sebeke", "Negatif", "5G yatırımlarına rağmen kapsama alanı yetersiz"),
                            new BilesenDto("Fatura_ve_Ucretlendirme", "Negatif", "Aynı içerik için farklı ücretlendirme")
                    )
            ),
            new MockSenaryo(
                    List.of("Churn_Sinyali", "Sikayet_Sorun_Bildirimi"),
                    List.of(
                            new BilesenDto("Internet_Sikayeti", "Guclu_Negatif", "Bağlantı kesintileri sürekli yaşanıyor"),
                            new BilesenDto("Fatura_ve_Ucretlendirme", "Guclu_Negatif", "Paranın yanmış gibi hissediyorum")
                    )
            ),
            new MockSenaryo(
                    List.of("Hukuki_Surec_Tehdidi"),
                    List.of(
                            new BilesenDto("Hat", "Guclu_Negatif", "Numara taşıma sırasında izinsiz hat açılmış")
                    )
            )
    );

    @Override
    public LlmCevap analiz(String metin) {
        log.info("[MOCK] Eğitim verisine uygun analiz sonucu üretiliyor, metin uzunluğu: {}", metin.length());

        // Simulate processing time
        try {
            Thread.sleep(ThreadLocalRandom.current().nextInt(300, 800));
        } catch (InterruptedException e) {
            Thread.currentThread().interrupt();
        }

        MockSenaryo senaryo = SENARYOLAR.get(ThreadLocalRandom.current().nextInt(SENARYOLAR.size()));

        LlmCevap cevap = new LlmCevap(senaryo.niyetler(), senaryo.bilesenler());
        log.info("[MOCK] Sonuç — niyetler: {}, bileşen sayısı: {}", cevap.niyetler(), cevap.bilesenler().size());
        return cevap;
    }

    private record MockSenaryo(List<String> niyetler, List<BilesenDto> bilesenler) {}
}

package com.yildiz.worker.listener;

import com.yildiz.worker.dto.AnalizMesaji;
import com.yildiz.worker.dto.BilesenDto;
import com.yildiz.worker.dto.LlmCevap;
import com.yildiz.worker.entity.AnalizSonucuEntity;
import com.yildiz.worker.entity.BilesenEntity;
import com.yildiz.worker.repository.AnalizSonucuRepository;
import com.yildiz.worker.service.LlmService;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.amqp.rabbit.annotation.RabbitListener;
import org.springframework.stereotype.Component;

import java.time.LocalDateTime;
import java.util.ArrayList;

@Component
public class AnalizListener {

    private static final Logger log = LoggerFactory.getLogger(AnalizListener.class);
    private static final int MAX_RETRY = 3;

    private final LlmService llmService;
    private final AnalizSonucuRepository repository;
    private final ObjectMapper objectMapper;

    public AnalizListener(LlmService llmService, AnalizSonucuRepository repository, ObjectMapper objectMapper) {
        this.llmService = llmService;
        this.repository = repository;
        this.objectMapper = objectMapper;
    }

    @RabbitListener(queues = "analiz-kuyrugu")
    public void mesajIsle(AnalizMesaji mesaj) {
        log.info("Kuyruktan mesaj alındı — id: {}, metin uzunluğu: {}", mesaj.id(), mesaj.metin().length());

        LlmCevap cevap = null;
        Exception lastException = null;

        for (int attempt = 1; attempt <= MAX_RETRY; attempt++) {
            try {
                cevap = llmService.analiz(mesaj.metin());
                break;
            } catch (Exception e) {
                lastException = e;
                log.warn("LLM isteği başarısız (deneme {}/{}): {}", attempt, MAX_RETRY, e.getMessage());
                if (attempt < MAX_RETRY) {
                    try {
                        // Exponential backoff: 2s, 4s
                        Thread.sleep(2000L * attempt);
                    } catch (InterruptedException ie) {
                        Thread.currentThread().interrupt();
                        throw new RuntimeException("Retry beklemesi kesintiye uğradı", ie);
                    }
                }
            }
        }

        if (cevap == null) {
            log.error("LLM'den {} deneme sonrası cevap alınamadı, mesaj DLQ'ya gönderilecek — id: {}",
                    MAX_RETRY, mesaj.id());
            throw new RuntimeException("LLM analizi başarısız: " + (lastException != null ? lastException.getMessage() : "bilinmeyen hata"));
        }

        // Map LLM response to entity
        AnalizSonucuEntity entity = new AnalizSonucuEntity();
        entity.setId(mesaj.id());
        entity.setMetin(mesaj.metin());
        entity.setKaynak(mesaj.kaynak() != null && !mesaj.kaynak().isBlank() ? mesaj.kaynak() : "Web Form");
        entity.setNiyetler(cevap.niyetler() != null ? new ArrayList<>(cevap.niyetler()) : new ArrayList<>());
        entity.setOlusturmaZamani(LocalDateTime.now());
        
        try {
            entity.setLlmCikti(objectMapper.writeValueAsString(cevap));
        } catch (Exception e) {
            log.error("LLM çıktısı JSON'a dönüştürülemedi", e);
        }

        if (cevap.bilesenler() != null) {
            for (BilesenDto dto : cevap.bilesenler()) {
                BilesenEntity bilesen = new BilesenEntity(dto.hedef(), dto.duygu(), dto.neden());
                entity.addBilesen(bilesen);
            }
        }

        repository.save(entity);
        log.info("Analiz sonucu PostgreSQL'e kaydedildi — id: {}", mesaj.id());
    }
}

package com.yildiz.worker.service;

import com.yildiz.worker.dto.LlmCevap;
import com.yildiz.worker.dto.LlmIstek;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.context.annotation.Profile;
import org.springframework.http.MediaType;
import org.springframework.http.client.JdkClientHttpRequestFactory;
import org.springframework.stereotype.Service;
import org.springframework.web.client.RestClient;

import java.net.http.HttpClient;
import java.time.Duration;

@Service
@Profile("!mock")
public class LlmServiceImpl implements LlmService {

    private static final Logger log = LoggerFactory.getLogger(LlmServiceImpl.class);

    private final RestClient restClient;
    private final String apiKey;

    public LlmServiceImpl(
            @Value("${llm.base-url}") String baseUrl,
            @Value("${llm.api-key:}") String apiKey) {
        this.apiKey = apiKey;

        HttpClient httpClient = HttpClient.newBuilder()
                .connectTimeout(Duration.ofSeconds(10))
                .build();

        JdkClientHttpRequestFactory requestFactory = new JdkClientHttpRequestFactory(httpClient);
        requestFactory.setReadTimeout(Duration.ofSeconds(90));

        this.restClient = RestClient.builder()
                .baseUrl(baseUrl)
                .requestFactory(requestFactory)
                .build();
    }

    @Override
    public LlmCevap analiz(String metin) {
        log.info("LLM'e analiz isteği gönderiliyor, metin uzunluğu: {}", metin.length());

        RestClient.RequestBodySpec request = restClient.post()
                .uri("/analiz")
                .contentType(MediaType.APPLICATION_JSON)
                .body(new LlmIstek(metin));

        if (apiKey != null && !apiKey.isBlank()) {
            request.header("x-api-key", apiKey);
        }

        LlmCevap cevap = request.retrieve().body(LlmCevap.class);

        log.info("LLM cevabı alındı — niyetler: {}, bileşen sayısı: {}",
                cevap != null ? cevap.niyetler() : "null",
                cevap != null && cevap.bilesenler() != null ? cevap.bilesenler().size() : 0);

        return cevap;
    }
}

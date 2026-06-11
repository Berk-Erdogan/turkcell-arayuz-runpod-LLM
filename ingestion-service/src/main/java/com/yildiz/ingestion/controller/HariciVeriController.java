package com.yildiz.ingestion.controller;

import com.yildiz.ingestion.config.RabbitMQConfig;
import com.yildiz.ingestion.dto.AnalizMesaji;
import org.springframework.amqp.rabbit.core.RabbitTemplate;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.fasterxml.jackson.core.type.TypeReference;

import java.io.BufferedReader;
import java.io.FileReader;
import java.io.InputStreamReader;
import java.util.*;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.web.client.RestTemplate;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpEntity;

@RestController
@RequestMapping("/api/harici")
public class HariciVeriController {

    private final RabbitTemplate rabbitTemplate;
    private final ObjectMapper objectMapper;
    private final RestTemplate restTemplate = new RestTemplate();

    @Value("${APIFY_TOKEN:}")
    private String apifyToken;

    public HariciVeriController(RabbitTemplate rabbitTemplate, ObjectMapper objectMapper) {
        this.rabbitTemplate = rabbitTemplate;
        this.objectMapper = objectMapper;
    }

    @PostMapping("/csv")
    public ResponseEntity<Map<String, Object>> cekCsv(@RequestParam(defaultValue = "10") int adet) {
        int eklendi = 0;
        try (BufferedReader br = new BufferedReader(new FileReader("/app/sikayetvar/sikayetvar_lokal_veri.csv"))) {
            String line;
            boolean headerSkipped = false;
            
            // Rastgele satırlar seçmek için listeye alabiliriz ama çok büyük olabilir.
            // Bu yüzden sıradan okuyup rastgele atlama yapabiliriz veya listeye alıp karıştırabiliriz.
            // Dosya çok büyükse hafıza sorunu olur, o yüzden ilk 1000 satırı okuyup içinden rastgele adet seçelim.
            List<String[]> lines = new ArrayList<>();
            while ((line = br.readLine()) != null && lines.size() < 5000) {
                if (!headerSkipped) {
                    headerSkipped = true;
                    continue;
                }
                // Basit CSV parser
                String[] parts = line.split(",(?=(?:[^\"]*\"[^\"]*\")*[^\"]*$)");
                if (parts.length >= 3) {
                    lines.add(parts);
                }
            }
            
            Collections.shuffle(lines);
            
            for (int i = 0; i < Math.min(adet, lines.size()); i++) {
                String[] parts = lines.get(i);
                String tamMetin = parts[2].replaceAll("^\"|\"$", ""); // tam_metin
                
                String id = UUID.randomUUID().toString();
                AnalizMesaji mesaj = new AnalizMesaji(id, tamMetin, "Sikayetvar (CSV)");
                rabbitTemplate.convertAndSend(RabbitMQConfig.EXCHANGE_NAME, RabbitMQConfig.ROUTING_KEY, mesaj);
                eklendi++;
            }
        } catch (Exception e) {
            return ResponseEntity.internalServerError().body(Map.of("hata", e.getMessage()));
        }

        return ResponseEntity.ok(Map.of("mesaj", eklendi + " data successfully fetched from CSV and queued."));
    }

    @PostMapping("/script")
    public ResponseEntity<Map<String, Object>> cekScript(@RequestParam(defaultValue = "10") int adet) {
        int eklendi = 0;
        try {
            ProcessBuilder pb = new ProcessBuilder("python3", "/app/sikayetvar/sikayet_hizli_cekici.py", String.valueOf(adet));
            Process p = pb.start();
            
            BufferedReader reader = new BufferedReader(new InputStreamReader(p.getInputStream()));
            StringBuilder sb = new StringBuilder();
            String line;
            while ((line = reader.readLine()) != null) {
                sb.append(line);
            }
            p.waitFor();
            
            String output = sb.toString().trim();
            if (output.startsWith("[")) {
                List<Map<String, String>> sonuclar = objectMapper.readValue(output, new TypeReference<List<Map<String, String>>>(){});
                for (Map<String, String> sonuc : sonuclar) {
                    String id = UUID.randomUUID().toString();
                    AnalizMesaji mesaj = new AnalizMesaji(id, sonuc.get("metin"), "Sikayetvar (Script)");
                    rabbitTemplate.convertAndSend(RabbitMQConfig.EXCHANGE_NAME, RabbitMQConfig.ROUTING_KEY, mesaj);
                    eklendi++;
                }
            } else {
                return ResponseEntity.internalServerError().body(Map.of("hata", "Script geçersiz çıktı üretti", "cikti", output));
            }
            
        } catch (Exception e) {
            return ResponseEntity.internalServerError().body(Map.of("hata", e.getMessage()));
        }

        return ResponseEntity.ok(Map.of("mesaj", eklendi + " data fetched live and queued."));
    }

    @PostMapping("/x")
    public ResponseEntity<Map<String, Object>> cekX(@RequestParam(defaultValue = "10") int adet) {
        if (apifyToken == null || apifyToken.isEmpty()) {
            return ResponseEntity.internalServerError().body(Map.of("hata", "APIFY_TOKEN is not configured"));
        }

        int eklendi = 0;
        
        try {
            String url = "https://api.apify.com/v2/acts/kaitoeasyapi~twitter-x-data-tweet-scraper-pay-per-result-cheapest/run-sync-get-dataset-items?token=" + apifyToken;
            
            Map<String, Object> payload = new HashMap<>();
            payload.put("searchTerms", Arrays.asList("turkcell", "turkcellsikayet"));
            payload.put("maxItems", adet);
            payload.put("sort", "Latest");

            HttpHeaders headers = new HttpHeaders();
            headers.setContentType(org.springframework.http.MediaType.APPLICATION_JSON);
            
            HttpEntity<Map<String, Object>> request = new HttpEntity<>(payload, headers);
            
            ResponseEntity<List> response = restTemplate.postForEntity(url, request, List.class);
            
            if (response.getStatusCode().is2xxSuccessful() && response.getBody() != null) {
                List<Map<String, Object>> tweets = (List<Map<String, Object>>) response.getBody();
                for (int i = 0; i < Math.min(adet, tweets.size()); i++) {
                    Map<String, Object> tweet = tweets.get(i);
                    String text = (String) tweet.get("text");
                    if (text != null && !text.trim().isEmpty()) {
                        String id = UUID.randomUUID().toString();
                        AnalizMesaji mesaj = new AnalizMesaji(id, text, "X (Apify)");
                        rabbitTemplate.convertAndSend(RabbitMQConfig.EXCHANGE_NAME, RabbitMQConfig.ROUTING_KEY, mesaj);
                        eklendi++;
                    }
                }
            } else {
                return ResponseEntity.internalServerError().body(Map.of("hata", "Apify API failed with status " + response.getStatusCode()));
            }
        } catch (Exception e) {
            return ResponseEntity.internalServerError().body(Map.of("hata", "Apify Error: " + e.getMessage()));
        }

        return ResponseEntity.ok(Map.of("mesaj", eklendi + " data fetched from X (Apify) and queued."));
    }

    @PostMapping("/linkedin")
    public ResponseEntity<Map<String, Object>> cekLinkedIn(@RequestParam(defaultValue = "10") int adet) {
        if (apifyToken == null || apifyToken.isEmpty()) {
            return ResponseEntity.internalServerError().body(Map.of("hata", "APIFY_TOKEN is not configured"));
        }

        int eklendi = 0;
        
        try {
            String url = "https://api.apify.com/v2/acts/harvestapi~linkedin-post-search/run-sync-get-dataset-items?token=" + apifyToken;
            
            Map<String, Object> payload = new HashMap<>();
            payload.put("searchQueries", Arrays.asList("turkcell", "turkcell şikayet", "turkcell müşteri"));
            payload.put("maxPosts", adet);
            payload.put("sortBy", "date");
            // Pick a random page (1-5) each time to avoid duplicate results on repeated calls
            payload.put("startPage", new Random().nextInt(5) + 1);

            HttpHeaders headers = new HttpHeaders();
            headers.setContentType(org.springframework.http.MediaType.APPLICATION_JSON);
            
            HttpEntity<Map<String, Object>> request = new HttpEntity<>(payload, headers);
            
            ResponseEntity<List> response = restTemplate.postForEntity(url, request, List.class);
            
            if (response.getStatusCode().is2xxSuccessful() && response.getBody() != null) {
                List<Map<String, Object>> posts = (List<Map<String, Object>>) response.getBody();
                for (int i = 0; i < Math.min(adet, posts.size()); i++) {
                    Map<String, Object> post = posts.get(i);
                    String content = (String) post.get("content");
                    if (content != null && !content.trim().isEmpty()) {
                        String id = UUID.randomUUID().toString();
                        AnalizMesaji mesaj = new AnalizMesaji(id, content, "LinkedIn (Apify)");
                        rabbitTemplate.convertAndSend(RabbitMQConfig.EXCHANGE_NAME, RabbitMQConfig.ROUTING_KEY, mesaj);
                        eklendi++;
                    }
                }
            } else {
                return ResponseEntity.internalServerError().body(Map.of("hata", "Apify LinkedIn API failed with status " + response.getStatusCode()));
            }
        } catch (Exception e) {
            return ResponseEntity.internalServerError().body(Map.of("hata", "Apify LinkedIn Error: " + e.getMessage()));
        }

        return ResponseEntity.ok(Map.of("mesaj", eklendi + " data fetched from LinkedIn (Apify) and queued."));
    }
}

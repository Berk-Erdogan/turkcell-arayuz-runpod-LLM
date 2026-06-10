package com.yildiz.ingestion.controller;

import com.yildiz.ingestion.config.RabbitMQConfig;
import com.yildiz.ingestion.dto.AnalizMesaji;
import com.yildiz.ingestion.dto.GeriBildirimIstegi;
import jakarta.validation.Valid;
import org.springframework.amqp.rabbit.core.RabbitTemplate;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.Map;
import java.util.UUID;

@RestController
@RequestMapping("/api")
public class GeriBildirimController {

    private final RabbitTemplate rabbitTemplate;

    public GeriBildirimController(RabbitTemplate rabbitTemplate) {
        this.rabbitTemplate = rabbitTemplate;
    }

    @PostMapping("/geri-bildirim")
    public ResponseEntity<Map<String, String>> geriBildirimAl(
            @Valid @RequestBody GeriBildirimIstegi istek) {

        String id = UUID.randomUUID().toString();
        AnalizMesaji mesaj = new AnalizMesaji(id, istek.metin(), istek.kaynak() != null ? istek.kaynak() : "Web Form");

        rabbitTemplate.convertAndSend(
                RabbitMQConfig.EXCHANGE_NAME,
                RabbitMQConfig.ROUTING_KEY,
                mesaj
        );

        return ResponseEntity.status(HttpStatus.ACCEPTED)
                .body(Map.of(
                        "id", id,
                        "durum", "kuyruga_alindi"
                ));
    }
}

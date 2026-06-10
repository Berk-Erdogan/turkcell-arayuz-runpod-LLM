package com.yildiz.ingestion.dto;

import jakarta.validation.constraints.NotBlank;

public record GeriBildirimIstegi(
        @NotBlank(message = "Metin boş olamaz") String metin,
        String kaynak
) {
}

package com.yildiz.worker.dto;

import java.util.List;

public record LlmCevap(List<String> niyetler, List<BilesenDto> bilesenler) {
}

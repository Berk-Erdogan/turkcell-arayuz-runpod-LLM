package com.yildiz.worker.dto;

import java.util.List;
import java.util.Map;

public record IstatistikCevap(
        Map<String, Long> niyetDagilimi,
        Map<String, Long> duyguDagilimi,
        Map<String, Long> hedefDagilimi,
        List<ZamanTrend> zamanTrendi,
        String llmMode
) {
}

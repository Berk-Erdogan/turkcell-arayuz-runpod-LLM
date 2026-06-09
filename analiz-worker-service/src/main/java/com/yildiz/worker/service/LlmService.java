package com.yildiz.worker.service;

import com.yildiz.worker.dto.LlmCevap;

public interface LlmService {

    LlmCevap analiz(String metin);
}

package com.yildiz.worker.controller;

import com.yildiz.worker.dto.IstatistikCevap;
import com.yildiz.worker.dto.ZamanTrend;
import com.yildiz.worker.entity.AnalizSonucuEntity;
import com.yildiz.worker.entity.BilesenEntity;
import com.yildiz.worker.repository.AnalizSonucuRepository;
import org.springframework.core.env.Environment;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import java.time.format.DateTimeFormatter;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.util.stream.Collectors;

@RestController
@RequestMapping("/api")
public class SonucController {

    private final AnalizSonucuRepository repository;
    private final Environment env;

    public SonucController(AnalizSonucuRepository repository, Environment env) {
        this.repository = repository;
        this.env = env;
    }

    @GetMapping("/sonuclar")
    public ResponseEntity<List<AnalizSonucuEntity>> sonuclariGetir(
            @RequestParam(name = "limit", defaultValue = "50") int limit) {
        List<AnalizSonucuEntity> sonuclar = repository.findAllByOrderByOlusturmaZamaniDesc();
        if (sonuclar.size() > limit) {
            sonuclar = sonuclar.subList(0, limit);
        }
        return ResponseEntity.ok(sonuclar);
    }

    @GetMapping("/sonuclar/{id}")
    public ResponseEntity<AnalizSonucuEntity> sonucGetir(@PathVariable String id) {
        Optional<AnalizSonucuEntity> sonuc = repository.findById(id);
        return sonuc.map(ResponseEntity::ok)
                .orElse(ResponseEntity.notFound().build());
    }

    @GetMapping("/istatistik")
    public ResponseEntity<IstatistikCevap> istatistikGetir() {
        List<AnalizSonucuEntity> tumSonuclar = repository.findAllByOrderByOlusturmaZamaniDesc();

        // Niyet dağılımı
        Map<String, Long> niyetDagilimi = tumSonuclar.stream()
                .flatMap(s -> s.getNiyetler().stream())
                .collect(Collectors.groupingBy(n -> n, Collectors.counting()));

        // Duygu dağılımı (aynı metinde aynı duygu birden fazla geçse bile 1 sayılır)
        Map<String, Long> duyguDagilimi = tumSonuclar.stream()
                .flatMap(s -> s.getBilesenler().stream()
                        .map(BilesenEntity::getDuygu)
                        .distinct())
                .collect(Collectors.groupingBy(d -> d, Collectors.counting()));

        // Hedef dağılımı
        Map<String, Long> hedefDagilimi = tumSonuclar.stream()
                .flatMap(s -> s.getBilesenler().stream())
                .map(BilesenEntity::getHedef)
                .collect(Collectors.groupingBy(h -> h, Collectors.counting()));

        // Zaman trendi (gün bazında)
        DateTimeFormatter formatter = DateTimeFormatter.ofPattern("yyyy-MM-dd");
        Map<String, Long> trendMap = tumSonuclar.stream()
                .collect(Collectors.groupingBy(
                        s -> s.getOlusturmaZamani().format(formatter),
                        LinkedHashMap::new,
                        Collectors.counting()
                ));

        List<ZamanTrend> zamanTrendi = trendMap.entrySet().stream()
                .sorted(Map.Entry.comparingByKey())
                .map(e -> new ZamanTrend(e.getKey(), e.getValue()))
                .toList();

        boolean isMock = false;
        for (String profile : env.getActiveProfiles()) {
            if ("mock".equals(profile)) {
                isMock = true;
                break;
            }
        }
        String llmMode = isMock ? "mock" : "runpod";

        IstatistikCevap cevap = new IstatistikCevap(niyetDagilimi, duyguDagilimi, hedefDagilimi, zamanTrendi, llmMode);
        return ResponseEntity.ok(cevap);
    }
}

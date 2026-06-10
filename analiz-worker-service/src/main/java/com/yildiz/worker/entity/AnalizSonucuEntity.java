package com.yildiz.worker.entity;

import jakarta.persistence.CascadeType;
import jakarta.persistence.CollectionTable;
import jakarta.persistence.Column;
import jakarta.persistence.ElementCollection;
import jakarta.persistence.Entity;
import jakarta.persistence.FetchType;
import jakarta.persistence.Id;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.OneToMany;
import jakarta.persistence.Table;

import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.List;

@Entity
@Table(name = "analiz_sonuclari")
public class AnalizSonucuEntity {

    @Id
    @Column(name = "id", nullable = false, length = 36)
    private String id;

    @Column(name = "metin", columnDefinition = "TEXT", nullable = false)
    private String metin;

    @ElementCollection(fetch = FetchType.EAGER)
    @CollectionTable(name = "analiz_niyetler", joinColumns = @JoinColumn(name = "analiz_id"))
    @Column(name = "niyet")
    private List<String> niyetler = new ArrayList<>();

    @OneToMany(mappedBy = "analizSonucu", cascade = CascadeType.ALL, orphanRemoval = true, fetch = FetchType.EAGER)
    private List<BilesenEntity> bilesenler = new ArrayList<>();

    @Column(name = "kaynak", length = 100)
    private String kaynak;

    @Column(name = "llm_cikti", columnDefinition = "TEXT")
    private String llmCikti;

    @Column(name = "olusturma_zamani", nullable = false)
    private LocalDateTime olusturmaZamani;

    public AnalizSonucuEntity() {
    }

    public AnalizSonucuEntity(String id, String metin, String kaynak, String llmCikti, LocalDateTime olusturmaZamani, List<String> niyetler) {
        this.id = id;
        this.metin = metin;
        this.kaynak = kaynak;
        this.llmCikti = llmCikti;
        this.olusturmaZamani = olusturmaZamani;
        this.niyetler = niyetler;
    }

    public String getId() {
        return id;
    }

    public void setId(String id) {
        this.id = id;
    }

    public String getMetin() {
        return metin;
    }

    public void setMetin(String metin) {
        this.metin = metin;
    }

    public String getKaynak() {
        return kaynak;
    }

    public void setKaynak(String kaynak) {
        this.kaynak = kaynak;
    }

    public List<String> getNiyetler() {
        return niyetler;
    }

    public void setNiyetler(List<String> niyetler) {
        this.niyetler = niyetler;
    }

    public List<BilesenEntity> getBilesenler() {
        return bilesenler;
    }

    public void setBilesenler(List<BilesenEntity> bilesenler) {
        this.bilesenler = bilesenler;
    }

    public String getLlmCikti() {
        return llmCikti;
    }

    public void setLlmCikti(String llmCikti) {
        this.llmCikti = llmCikti;
    }

    public LocalDateTime getOlusturmaZamani() {
        return olusturmaZamani;
    }

    public void setOlusturmaZamani(LocalDateTime olusturmaZamani) {
        this.olusturmaZamani = olusturmaZamani;
    }

    public void addBilesen(BilesenEntity bilesen) {
        bilesenler.add(bilesen);
        bilesen.setAnalizSonucu(this);
    }
}

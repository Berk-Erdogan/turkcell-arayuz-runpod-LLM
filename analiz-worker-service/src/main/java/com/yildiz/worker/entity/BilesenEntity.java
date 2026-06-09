package com.yildiz.worker.entity;

import com.fasterxml.jackson.annotation.JsonIgnore;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.FetchType;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.Table;

@Entity
@Table(name = "analiz_bilesenler")
public class BilesenEntity {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "hedef", nullable = false)
    private String hedef;

    @Column(name = "duygu", nullable = false)
    private String duygu;

    @Column(name = "neden", columnDefinition = "TEXT")
    private String neden;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "analiz_id", nullable = false)
    @JsonIgnore
    private AnalizSonucuEntity analizSonucu;

    public BilesenEntity() {
    }

    public BilesenEntity(String hedef, String duygu, String neden) {
        this.hedef = hedef;
        this.duygu = duygu;
        this.neden = neden;
    }

    public Long getId() {
        return id;
    }

    public void setId(Long id) {
        this.id = id;
    }

    public String getHedef() {
        return hedef;
    }

    public void setHedef(String hedef) {
        this.hedef = hedef;
    }

    public String getDuygu() {
        return duygu;
    }

    public void setDuygu(String duygu) {
        this.duygu = duygu;
    }

    public String getNeden() {
        return neden;
    }

    public void setNeden(String neden) {
        this.neden = neden;
    }

    public AnalizSonucuEntity getAnalizSonucu() {
        return analizSonucu;
    }

    public void setAnalizSonucu(AnalizSonucuEntity analizSonucu) {
        this.analizSonucu = analizSonucu;
    }
}

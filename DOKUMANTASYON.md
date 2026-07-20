# 📡 Telekom Müşteri Geri Bildirim Analiz Platformu — Teknik Dokümantasyon

> **Sürüm:** 1.0.0 · **Tarih:** Temmuz 2026 · **Grup:** com.yildiz

---

## 1. Projeye Genel Bakış

Bu platform, Türk telekomünikasyon sektörüne (özellikle Turkcell) yönelik müşteri geri bildirimlerini **çoklu kaynaklardan** toplayıp, **LLM (Büyük Dil Modeli)** ile Türkçe doğal dil analizi yapan ve sonuçları **interaktif bir dashboard** üzerinde görselleştiren uçtan uca bir sistemdir.

### Temel Yetenekler

| Yetenek | Açıklama |
|---------|----------|
| **Çok Kanallı Veri Toplama** | Web formu, Şikayetvar CSV, Şikayetvar canlı scraping, X/Twitter, LinkedIn |
| **Asenkron İşleme** | RabbitMQ mesaj kuyruğu ile gevşek bağlı (loosely coupled) mimari |
| **LLM Tabanlı Analiz** | RunPod üzerinde barındırılan LLM ile niyet, duygu ve hedef tespiti |
| **Mock Modu** | RunPod kapalıyken bile çalışabilen, eğitim verisine uygun mock analiz |
| **Canlı Dashboard** | 3 saniyede bir otomatik yenilenen React arayüzü |
| **Containerized Deployment** | Tek komutla tüm sistem: `docker compose up --build` |

---

## 2. Sistem Mimarisi

```
┌──────────────┐     ┌──────────────┐     ┌──────────────────────┐     ┌────────────┐
│  Kullanıcı   │────▶│  ingestion   │────▶│      RabbitMQ        │────▶│   analiz   │
│  / Arayüz    │     │  :8080       │     │   :5672 / :15672     │     │   worker   │
│  :8082       │     └──────────────┘     └──────────────────────┘     │   :8081    │
│              │                                                       │            │
│              │◀──────────────────GET /api/sonuclar───────────────────│            │
│              │◀──────────────────GET /api/istatistik─────────────────│            │
└──────────────┘                                                       │            │
                                                                       │     ▼      │
                                                                  ┌────┴──────┐    │
                                                                  │ PostgreSQL│◀───┘
                                                                  │  :5432    │
                                                                  └───────────┘
                                                                       │     ▲
                                                                       │     │
                                                                  ┌────┴─────┐
                                                                  │ RunPod   │
                                                                  │ LLM API  │
                                                                  └──────────┘
```

### Veri Akış Senaryosu

1. Kullanıcı web arayüzünden veya harici veri kaynağından geri bildirim gönderir.
2. **ingestion-service** metni alır, UUID atar ve RabbitMQ kuyruğuna (`analiz-kuyrugu`) JSON mesaj olarak gönderir.
3. **analiz-worker-service** kuyruktan mesajı tüketir, LLM'e (veya Mock servisine) gönderir.
4. LLM cevabı parse edilir, `AnalizSonucuEntity` + `BilesenEntity` olarak PostgreSQL'e yazılır.
5. React arayüzü 3 saniyede bir `/api/sonuclar` ve `/api/istatistik` endpoint'lerini sorgulayarak canlı güncellenir.

---

## 3. Servis Detayları

### 3.1 ingestion-service (Port 8080)

**Görev:** Müşteri geri bildirimlerini çeşitli kaynaklardan alıp RabbitMQ kuyruğuna iletmek.

**Teknoloji:** Java 21, Spring Boot 3.5.14, Spring AMQP, Spring Web, Spring Validation

#### Paket Yapısı

```
com.yildiz.ingestion
├── IngestionServiceApplication.java    # Spring Boot giriş noktası
├── config/
│   ├── RabbitMQConfig.java             # Exchange, Queue, DLQ tanımları
│   └── CorsConfig.java                # CORS ayarları
├── controller/
│   ├── GeriBildirimController.java     # Manuel geri bildirim endpoint'i
│   └── HariciVeriController.java       # CSV, Script, X, LinkedIn endpoint'leri
└── dto/
    ├── GeriBildirimIstegi.java         # record(metin, kaynak) — @NotBlank validasyonlu
    └── AnalizMesaji.java              # record(id, metin, kaynak) — kuyruk mesaj formatı
```

#### API Endpoint'leri

| Method | Endpoint | Açıklama | Parametre |
|--------|----------|----------|-----------|
| `POST` | `/api/geri-bildirim` | Manuel metin girişi | Body: `{"metin": "...", "kaynak": "..."}` |
| `POST` | `/api/harici/csv` | Şikayetvar CSV'den rastgele veri | `?adet=10` |
| `POST` | `/api/harici/script` | Şikayetvar canlı Python scraping | `?adet=10` |
| `POST` | `/api/harici/x` | X/Twitter Apify API | `?adet=10` |
| `POST` | `/api/harici/linkedin` | LinkedIn Apify API | `?adet=10` |

#### RabbitMQ Konfigürasyonu

```
Exchange:    analiz-exchange (DirectExchange)
Queue:       analiz-kuyrugu (durable)
Routing Key: analiz.geribildirm
DLX:         analiz-dlx-exchange
DLQ Key:     analiz.dead
Converter:   Jackson2JsonMessageConverter
```

#### Dockerfile

Multi-stage build: Maven ile derleme + Python ortamı (requests, beautifulsoup4, pandas) kurulumu.

---

### 3.2 analiz-worker-service (Port 8081)

**Görev:** Kuyruktan mesaj tüketmek, LLM ile analiz yapmak ve sonuçları PostgreSQL'e kaydetmek.

**Teknoloji:** Java 21, Spring Boot 3.5.14, Spring AMQP, Spring Data JPA, PostgreSQL, Jackson

#### Paket Yapısı

```
com.yildiz.worker
├── WorkerServiceApplication.java
├── config/
│   └── (RabbitMQ, CORS, JPA config)
├── controller/
│   └── SonucController.java            # Sonuç ve istatistik REST API
├── dto/
│   ├── AnalizMesaji.java              # record(id, metin, kaynak)
│   ├── LlmIstek.java                 # record(text)
│   ├── LlmCevap.java                 # record(niyetler, bilesenler)
│   ├── BilesenDto.java               # record(hedef, duygu, neden)
│   ├── IstatistikCevap.java          # Niyet/duygu/hedef dağılımları + zaman trendi
│   └── ZamanTrend.java               # record(tarih, adet)
├── entity/
│   ├── AnalizSonucuEntity.java        # JPA entity — analiz_sonuclari tablosu
│   └── BilesenEntity.java            # JPA entity — analiz_bilesenler tablosu
├── listener/
│   └── AnalizListener.java           # @RabbitListener — mesaj işleme + retry mantığı
├── repository/
│   └── AnalizSonucuRepository.java    # JpaRepository arayüzü
└── service/
    ├── LlmService.java               # Interface
    ├── LlmServiceImpl.java           # @Profile("!mock") — gerçek RunPod çağrısı
    └── MockLlmService.java           # @Profile("mock") — 10 senaryo ile mock analiz
```

#### API Endpoint'leri

| Method | Endpoint | Açıklama |
|--------|----------|----------|
| `GET` | `/api/sonuclar?limit=50` | Analiz sonuçlarını listeler (en yeniden eskiye) |
| `GET` | `/api/sonuclar/{id}` | Belirli bir analiz sonucunu getirir |
| `GET` | `/api/istatistik` | Toplu istatistik: niyet, duygu, hedef dağılımları + zaman trendi |

#### Veritabanı Şeması

**Tablo: `analiz_sonuclari`**

| Kolon | Tip | Açıklama |
|-------|-----|----------|
| `id` | VARCHAR(36) PK | UUID |
| `metin` | TEXT | Orijinal müşteri metni |
| `kaynak` | VARCHAR(100) | Veri kaynağı (Web Form, Sikayetvar, X, LinkedIn) |
| `llm_cikti` | TEXT | LLM'den dönen ham JSON |
| `olusturma_zamani` | TIMESTAMP | Analiz zamanı |

**Tablo: `analiz_niyetler`** (ElementCollection)

| Kolon | Tip |
|-------|-----|
| `analiz_id` | FK → analiz_sonuclari |
| `niyet` | VARCHAR |

**Tablo: `analiz_bilesenler`** (OneToMany)

| Kolon | Tip |
|-------|-----|
| `id` | BIGINT PK (auto) |
| `analiz_id` | FK → analiz_sonuclari |
| `hedef` | VARCHAR |
| `duygu` | VARCHAR |
| `neden` | TEXT |

#### Hata Yönetimi ve Retry

- **Retry:** 3 deneme, exponential backoff (2s, 4s)
- **Başarısız:** `RuntimeException` fırlatılır → RabbitMQ DLQ'ya (`analiz-dlq`) yönlendirir
- **Thread interrupt:** Düzgün şekilde handle edilir

#### LLM Entegrasyonu

**Gerçek Mod (`@Profile("!mock")`):**
- `RestClient` ile `POST {baseUrl}/analiz` çağrısı
- Connect timeout: 10s, Read timeout: 90s
- Opsiyonel `x-api-key` header'ı

**Mock Mod (`@Profile("mock")`):**
- 10 farklı gerçekçi senaryo (eğitim verisinden türetilmiş)
- 300–800ms arası rastgele gecikme simülasyonu
- RunPod kapalıyken test ve demo için ideal

---

### 3.3 raporlama-arayuz (Port 8082)

**Görev:** Kullanıcı arayüzü — veri girişi, canlı sonuç takibi ve grafiksel raporlama.

**Teknoloji:** React 18, Vite 5, Recharts, Vanilla CSS, Nginx

#### Bileşen Yapısı

```
raporlama-arayuz/src/
├── main.jsx                    # React DOM render
├── App.jsx                     # Ana uygulama (state yönetimi, layout, tema)
├── api.js                      # Backend API çağrıları
├── index.css                   # Tasarım sistemi (dark/light tema, animasyonlar)
└── components/
    ├── GeriBildirimForm.jsx    # Manuel metin giriş formu
    ├── HariciVeriKarti.jsx     # Harici veri kaynakları (CSV, Script, X, LinkedIn)
    ├── SonucTablosu.jsx        # Accordion tabanlı sonuç tablosu (arama, sıralama)
    └── Raporlama.jsx           # Grafik paneli (Pie, Bar, Line chart'lar)
```

#### Özellikler

- **Tema Desteği:** Dark/Light mod (localStorage ile kalıcı)
- **Canlı Güncelleme:** 3 saniyede bir `sonuclariGetir()` + `istatistikGetir()`
- **İstatistik Kartları:** Toplam analiz, negatif, nötr, pozitif, en çok şikayet edilen alan
- **Sekmeli Arayüz:** Sol: Manuel giriş / Harici veri | Sağ: Canlı feed / Tüm şikayetler
- **Accordion Tablo:** Niyetlere göre gruplandırma, arama, sıralama
- **Grafikler:**
  - Niyet Dağılımı → Donut (Pie) Chart
  - Duygu Dağılımı → Bar Chart
  - Hedef Dağılımı → Yatay Bar Chart
  - Zaman Trendi → Line Chart
- **LLM Durum Göstergesi:** Mock/RunPod durumunu header'da gösterir

#### Deployment

Nginx üzerinden serve edilir. `nginx.conf` ile SPA routing, gzip sıkıştırma ve statik dosya cache'leme yapılandırılmıştır.

---

## 4. Altyapı Servisleri

### RabbitMQ

| Parametre | Değer |
|-----------|-------|
| Image | `rabbitmq:3-management` |
| AMQP Port | 5672 |
| Management UI | 15672 (guest/guest) |
| Healthcheck | `rabbitmq-diagnostics -q ping` |
| Volume | `rabbitmq-data` |

### PostgreSQL

| Parametre | Değer |
|-----------|-------|
| Image | `postgres:16` |
| Port | 5432 |
| Database | `telekom` |
| User/Pass | `telekom/telekom` |
| DDL Strategy | `update` (Hibernate auto-create) |
| Volume | `postgres-data` |

---

## 5. LLM Sözleşmesi (API Contract)

### Sağlık Kontrolü

```
GET {LLM_BASE_URL}/health
```

### Analiz İsteği

```http
POST {LLM_BASE_URL}/analiz
Content-Type: application/json
x-api-key: {LLM_API_KEY}    # opsiyonel

{"text": "müşteri geri bildirim metni..."}
```

### Analiz Cevabı

```json
{
  "niyetler": ["Sikayet_Sorun_Bildirimi", "Churn_Sinyali"],
  "bilesenler": [
    {
      "hedef": "Internet_Sikayeti",
      "duygu": "Negatif",
      "neden": "İnternet hızı vaad edilenin altında"
    }
  ]
}
```

### Geçerli Değerler (Taxonomy)

| Alan | Değerler |
|------|----------|
| **Niyetler** | `Sikayet_Sorun_Bildirimi`, `Churn_Sinyali`, `Hukuki_Surec_Tehdidi`, `Memnuniyet_ve_Tesekkur` |
| **Hedef** | `Altyapi_ve_Sebeke`, `Dijital_Uygulamalar`, `Fatura_ve_Ucretlendirme`, `Hat`, `Internet_Sikayeti`, `Musteri_Hizmetleri`, `Dolandiricilik`, `Diger` |
| **Duygu** | `Guclu_Negatif`, `Negatif`, `Notr`, `Pozitif` |

> **Not:** Arayüzde `Guclu_Negatif` değerleri `Negatif` ile birleştirilir.

---

## 6. Harici Veri Kaynakları

### Şikayetvar (CSV)

- **Dosya:** `/app/sikayetvar/sikayetvar_lokal_veri.csv` (~44 MB)
- **Yöntem:** İlk 5000 satırı okur, `Collections.shuffle()` ile karıştırır, istenen adet kadar seçer
- **CSV Parser:** Regex tabanlı (`","` ayrıştırma, tırnak içi virgülleri handle eder)

### Şikayetvar (Canlı Script)

- **Script:** `sikayet_hizli_cekici.py` (Python 3)
- **Bağımlılıklar:** requests, beautifulsoup4, pandas (Docker içinde kurulu)
- **Çıktı:** JSON dizisi `[{"metin": "..."}]`

### X/Twitter (Apify)

- **Actor:** `kaitoeasyapi~twitter-x-data-tweet-scraper-pay-per-result-cheapest`
- **Arama:** `["turkcell", "turkcellsikayet"]`
- **Sıralama:** `Latest`

### LinkedIn (Apify)

- **Actor:** `harvestapi~linkedin-post-search`
- **Arama:** `["turkcell", "turkcell şikayet", "turkcell müşteri"]`
- **Sayfa Rastgeleleştirme:** `startPage: random(1-5)` — tekrarlı çağrılarda farklı sonuçlar

---

## 7. Ortam Değişkenleri

| Değişken | Varsayılan | Açıklama |
|----------|-----------|----------|
| `LLM_BASE_URL` | `http://host.docker.internal:8000` | RunPod LLM endpoint URL'i |
| `LLM_API_KEY` | *(boş)* | RunPod API anahtarı |
| `LLM_MOCK` | `mock` | `mock` → sabit sonuç; `default` → gerçek LLM |
| `APIFY_TOKEN` | *(boş)* | Apify API anahtarı (X ve LinkedIn için) |
| `VITE_INGESTION_URL` | `http://localhost:8080` | Arayüz → Ingestion API adresi |
| `VITE_WORKER_URL` | `http://localhost:8081` | Arayüz → Worker API adresi |

---

## 8. Kurulum ve Çalıştırma

### Ön Gereksinimler

1. **Docker Desktop** (çalışır durumda)
2. **Git** (kaynak kodu klonlamak için)
3. *Geliştirme için ek:* JDK 21+, Node.js 20+, IDE (IntelliJ / VS Code)

### Hızlı Başlatma

```bash
# 1. Projeyi klonlayın
git clone <repo-url>
cd telekom-analizi

# 2. .env dosyasını yapılandırın (gerekirse)

# 3a. Mock modda çalıştırın (RunPod gereksiz):
docker compose up --build

# 3b. Gerçek LLM ile çalıştırın:
LLM_BASE_URL=https://xxx.proxy.runpod.net LLM_MOCK=default docker compose up --build
```

### Erişim Noktaları

| Servis | URL |
|--------|-----|
| Web Arayüzü | http://localhost:8082 |
| RabbitMQ Management | http://localhost:15672 (guest/guest) |
| Ingestion API | http://localhost:8080 |
| Worker API | http://localhost:8081 |

### Sistemi Durdurma

```bash
# Ön planda çalışıyorsa: CTRL+C
# Arka planda çalışıyorsa:
docker compose down

# Verileri de silmek için:
docker compose down -v
```

---

## 9. Proje Dizin Yapısı

```
telekom-analizi/
├── .env                            # Ortam değişkenleri
├── docker-compose.yml              # Tüm servislerin orkestrasyon dosyası
├── README.md                       # Hızlı başlangıç kılavuzu
├── Açıklama.txt                    # Gerekli yazılımlar listesi
├── Run.txt                         # Çalıştırma adımları
│
├── ingestion-service/              # Veri toplama servisi (Java/Spring Boot)
│   ├── Dockerfile
│   ├── pom.xml
│   └── src/main/java/com/yildiz/ingestion/
│       ├── config/                 # RabbitMQ + CORS konfigürasyonu
│       ├── controller/             # REST endpoint'leri
│       └── dto/                    # Veri transfer objeleri (record)
│
├── analiz-worker-service/          # Analiz işçi servisi (Java/Spring Boot)
│   ├── Dockerfile
│   ├── pom.xml
│   └── src/main/java/com/yildiz/worker/
│       ├── config/                 # RabbitMQ + JPA konfigürasyonu
│       ├── controller/             # Sonuç ve istatistik API
│       ├── dto/                    # LLM istek/cevap record'ları
│       ├── entity/                 # JPA entity'leri
│       ├── listener/               # RabbitMQ mesaj dinleyici
│       ├── repository/             # Spring Data JPA repository
│       └── service/                # LLM servisi (real + mock)
│
├── raporlama-arayuz/               # Web arayüzü (React/Vite)
│   ├── Dockerfile
│   ├── nginx.conf
│   ├── package.json
│   └── src/
│       ├── App.jsx                 # Ana uygulama bileşeni
│       ├── api.js                  # Backend API modülü
│       ├── index.css               # Tasarım sistemi
│       └── components/             # React bileşenleri
│
├── sikayetvar/                     # Şikayetvar veri araçları
│   ├── sikayet_cekici.py          # Tam kapsamlı web scraper
│   ├── sikayet_hizli_cekici.py    # Hızlı veri çekme scripti
│   └── sikayetvar_lokal_veri.csv  # Lokal veri seti (~44 MB)
│
├── test_apify.py                   # Apify API test scripti
├── test_client.py                  # Genel API test scripti
├── test_linkedin.py                # LinkedIn API test scripti
└── mock_data.js                    # Örnek test verisi
```

---

## 10. Teknoloji Özeti

| Katman | Teknoloji | Sürüm |
|--------|-----------|-------|
| Backend | Java | 21 |
| Framework | Spring Boot | 3.5.14 |
| Mesajlaşma | RabbitMQ | 3 (management) |
| Veritabanı | PostgreSQL | 16 |
| ORM | Hibernate/JPA | (Spring Boot managed) |
| Frontend | React | 18.3 |
| Build Tool | Vite | 5.4 |
| Grafikler | Recharts | 2.12 |
| Web Sunucu | Nginx | Alpine |
| Container | Docker + Docker Compose | — |
| Scraping | Python 3 + BeautifulSoup4 | — |
| Harici API | Apify (X + LinkedIn) | — |
| LLM | RunPod (özel model) | — |

> **Not:** Proje Lombok kullanmaz — saf Java `record` ve standart entity sınıfları kullanır.

---

## 11. Tasarım Kararları

1. **Neden RabbitMQ?** Ingestion ve analiz katmanlarını birbirinden ayırarak bağımsız ölçeklendirme sağlar. Yoğun dönemlerde mesajlar kuyrukta birikir, worker kendi hızında işler.

2. **Neden Mock Modu?** RunPod GPU sunucuları pahalıdır ve her zaman açık olmayabilir. Mock mod, geliştirme ve demo süreçlerinde maliyet olmadan sistemi test etmeyi sağlar.

3. **Neden DLQ (Dead Letter Queue)?** LLM hataları sonsuz retry döngüsüne yol açmasın diye 3 deneme sonrası mesaj DLQ'ya yönlendirilir.

4. **Neden Multi-Stage Docker Build?** Final image boyutunu küçültür (JDK yerine JRE, build araçlarını dışarıda bırakır).

5. **Neden CSV + Canlı Scraping?** CSV hızlı demo ve test için, canlı script güncel veri gerektiğinde devreye girer.

---

*Bu dokümantasyon, projenin kaynak kodu incelenerek otomatik olarak oluşturulmuştur.*

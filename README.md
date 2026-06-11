# Telekom Müşteri Geri Bildirim Analiz Platformu

Asenkron mesaj broker tabanlı mikroservis mimarisi ile Türkçe müşteri geri bildirimlerini analiz eden uçtan uca sistem.

## 🏗️ Mimari

```
┌──────────────┐     ┌──────────────┐     ┌──────────────────────┐     ┌────────────┐
│  Kullanıcı   │────▶│  ingestion   │────▶│      RabbitMQ        │────▶│   analiz   │
│  / Arayüz    │     │  :8080       │     │   :5672 / :15672     │     │   worker   │
│  :8082       │     └──────────────┘     └──────────────────────┘     │   :8081    │
│              │                                                       │            │
│              │◀──────────────────────GET /api/sonuclar───────────────│            │
│              │◀──────────────────────GET /api/istatistik────────────│            │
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

### Bileşenler

| Servis | Port | Açıklama |
|--------|------|----------|
| **ingestion-service** | 8080 | REST ile geri bildirim alır (Sikayetvar CSV, X/Twitter, LinkedIn), RabbitMQ'ya mesaj atar |
| **analiz-worker-service** | 8081 | Kuyruktan mesaj tüketir, LLM'e sorar, PostgreSQL'e yazar |
| **raporlama-arayuz** | 8082 | React dashboard — form, canlı tablo, grafikler |
| **RabbitMQ** | 5672 / 15672 | Mesaj broker (management paneli dahil) |
| **PostgreSQL** | 5432 | Analiz sonuç deposu |

## 🚀 Hızlı Başlangıç

### Tüm Sistemi Ayağa Kaldır

```bash
# Mock mod (RunPod olmadan test):
docker compose up --build

# RunPod ile gerçek LLM:
LLM_BASE_URL=https://xxx-runpod-url.proxy.runpod.net \
LLM_API_KEY=your-api-key \
LLM_MOCK=default \
docker compose up --build
```

> **Not:** Varsayılan olarak `LLM_MOCK=mock` ayarlanmıştır, bu sayede RunPod kapalıyken bile sistem çalışır ve sabit örnek sonuçlar üretir.

### Erişim Noktaları

- **Web Arayüzü:** [http://localhost:8082](http://localhost:8082)
- **RabbitMQ Management:** [http://localhost:15672](http://localhost:15672) (guest/guest)
- **Ingestion API:** http://localhost:8080
- **Worker API:** http://localhost:8081

## 📋 Örnek Akış

### 1. Geri Bildirim Gönder

```bash
curl -X POST http://localhost:8080/api/geri-bildirim \
  -H "Content-Type: application/json" \
  -d '{"metin":"İnternet hızım son 3 aydır çok düşük, müşteri hizmetlerini aradım ama çözüm bulamadılar. Sözleşmemi iptal etmeyi düşünüyorum."}'
```

**Cevap (202 Accepted):**
```json
{
  "id": "a1b2c3d4-e5f6-7890-abcd-ef1234567890",
  "durum": "kuyruga_alindi"
}
```

### 2. RabbitMQ'da Mesajı İzle

[http://localhost:15672](http://localhost:15672) → Queues → `analiz-kuyrugu` — mesajın kuyruğa düştüğünü ve worker tarafından tüketildiğini görebilirsiniz.

### 3. Analiz Sonucunu Sorgula

Birkaç saniye bekleyip:

```bash
# Tüm sonuçları getir
curl http://localhost:8081/api/sonuclar

# Belirli sonucu getir
curl http://localhost:8081/api/sonuclar/{id}

# İstatistikleri getir
curl http://localhost:8081/api/istatistik
```

### 4. Web Arayüzünden İzle

[http://localhost:8082](http://localhost:8082) adresine gidin:

1. **Formu doldurun** — textarea'ya müşteri geri bildirimi yazıp "Analiz Et" butonuna tıklayın
2. **Tabloda izleyin** — 3 saniye içinde analiz sonucu tabloda canlı olarak belirir
3. **Grafikleri inceleyin** — Niyet, duygu, hedef dağılımları ve zaman trendi grafiklerle görselleşir

## 🔧 Yapılandırma

### Ortam Değişkenleri

| Değişken | Varsayılan | Açıklama |
|----------|-----------|----------|
| `LLM_BASE_URL` | `http://host.docker.internal:8000` | RunPod LLM endpoint URL'i |
| `LLM_API_KEY` | *(boş)* | RunPod API anahtarı (doluysa `x-api-key` header'ı eklenir) |
| `LLM_MOCK` | `mock` | `mock` → sabit sonuç üretir; `default` → gerçek LLM'e gider |
| `APIFY_TOKEN` | *(boş)* | X/Twitter ve LinkedIn'den otomatik veri çekmek için Apify API anahtarı |
| `VITE_INGESTION_URL` | `http://localhost:8080` | Arayüzün ingestion API adresi |
| `VITE_WORKER_URL` | `http://localhost:8081` | Arayüzün worker API adresi |

### LLM Sözleşmesi (RunPod)

**Sağlık kontrolü:**
```
GET {LLM_BASE_URL}/health
```

**Analiz isteği:**
```
POST {LLM_BASE_URL}/analiz
Body: {"text": "müşteri metni..."}
Header: x-api-key: {LLM_API_KEY} (opsiyonel)
```

**Cevap:**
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

**Geçerli Değerler:**

| Alan | Değerler |
|------|---------|
| Niyetler | `Sikayet_Sorun_Bildirimi`, `Churn_Sinyali`, `Hukuki_Surec_Tehdidi`, `Memnuniyet_ve_Tesekkur` |
| Hedef | `Altyapi_ve_Sebeke`, `Dijital_Uygulamalar`, `Fatura_ve_Ucretlendirme`, `Hat`, `Internet_Sikayeti`, `Musteri_Hizmetleri`, `Diger` |
| Duygu | `Negatif`, `Notr`, `Pozitif` |

## 🛑 Hata Yönetimi

- **LLM timeout/hata:** Worker 3 kez tekrar dener (exponential backoff: 2s, 4s)
- **Tüm denemeler başarısız:** Mesaj Dead Letter Queue'ya (`analiz-dlq`) atılır, sonsuz döngü oluşmaz
- **Boş metin:** ingestion-service `400 Bad Request` döner

## 🧰 Teknoloji

- **Java 21** + **Spring Boot 3.5.14** + **Maven**
- **RabbitMQ** (asenkron mesajlaşma)
- **PostgreSQL** (JPA/Hibernate ile)
- **React 18** + **Vite** + **recharts**
- **Apify API** (X/Twitter ve LinkedIn veri çekimi için)
- **Docker** multi-stage builds + **Docker Compose**
- Lombok kullanılmadı — saf Java record + entity

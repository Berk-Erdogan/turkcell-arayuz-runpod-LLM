import { useState, useEffect } from 'react';
import { sonuclariGetir, istatistikGetir } from './api';
import GeriBildirimForm from './components/GeriBildirimForm';
import SonucTablosu from './components/SonucTablosu';
import Raporlama from './components/Raporlama';

export default function App() {
  const [sonuclar, setSonuclar] = useState([]);
  const [istatistik, setIstatistik] = useState(null);
  const [grafikGoster, setGrafikGoster] = useState(true);

  const veriCek = async () => {
    try {
      const [s, i] = await Promise.all([sonuclariGetir(), istatistikGetir()]);
      setSonuclar(s);
      setIstatistik(i);
    } catch (_) { /* retry on next interval */ }
  };

  useEffect(() => {
    veriCek();
    const interval = setInterval(veriCek, 3000);
    return () => clearInterval(interval);
  }, []);

  const toplamAnaliz = sonuclar.length;
  const gucluNegatif = istatistik?.duyguDagilimi?.Guclu_Negatif || 0;
  const negatif = istatistik?.duyguDagilimi?.Negatif || 0;
  const toplamNegatif = gucluNegatif + negatif;
  const toplamPozitif = istatistik?.duyguDagilimi?.Pozitif || 0;
  const enCokHedef = istatistik?.hedefDagilimi
    ? Object.entries(istatistik.hedefDagilimi).sort((a, b) => b[1] - a[1])[0]
    : null;

  return (
    <div className="app">
      <header className="app-header">
        <div className="header-content">
          <div className="logo-area">
            <div className="logo-icon">📡</div>
            <div>
              <h1>Telekom Analiz Platformu</h1>
              <p className="header-subtitle">Müşteri Geri Bildirim Analiz Sistemi</p>
            </div>
          </div>
          <div className="header-status" style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
            <button 
              onClick={() => setGrafikGoster(!grafikGoster)} 
              style={{ padding: '0.4rem 0.8rem', borderRadius: '4px', border: '1px solid var(--border-medium)', background: 'white', cursor: 'pointer', fontSize: '0.85rem' }}
            >
              {grafikGoster ? '📊 Grafikleri Gizle' : '📊 Grafikleri Göster'}
            </button>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
              <span className={`status-dot ${istatistik?.llmMode === 'runpod' ? 'canli' : 'mock'}`} style={{ backgroundColor: istatistik?.llmMode === 'runpod' ? '#10b981' : '#f59e0b' }}></span>
              <span style={{ fontWeight: 500 }}>
                {istatistik?.llmMode === 'runpod' ? 'Canlı (RunPod)' : 'Test (Mock)'}
              </span>
            </div>
          </div>
        </div>
      </header>
      <main className="main-content">
        <div className="stat-cards-row">
          <div className="stat-card">
            <div className="stat-card-icon blue">📊</div>
            <div className="stat-card-info">
              <div className="stat-card-value">{toplamAnaliz}</div>
              <div className="stat-card-label">Toplam Analiz</div>
            </div>
          </div>
          <div className="stat-card">
            <div className="stat-card-icon rose">🔴</div>
            <div className="stat-card-info">
              <div className="stat-card-value">{toplamNegatif}</div>
              <div className="stat-card-label">Negatif ({gucluNegatif} güçlü)</div>
            </div>
          </div>
          <div className="stat-card">
            <div className="stat-card-icon purple">🟢</div>
            <div className="stat-card-info">
              <div className="stat-card-value">{toplamPozitif}</div>
              <div className="stat-card-label">Pozitif Duygu</div>
            </div>
          </div>
          <div className="stat-card">
            <div className="stat-card-icon orange">🎯</div>
            <div className="stat-card-info">
              <div className="stat-card-value">{enCokHedef ? enCokHedef[0].replace(/_/g, ' ') : '—'}</div>
              <div className="stat-card-label">En Çok Şikâyet</div>
            </div>
          </div>
        </div>
        <div className="two-column">
          <GeriBildirimForm />
          <SonucTablosu sonuclar={sonuclar} />
        </div>
        {grafikGoster && <Raporlama istatistik={istatistik} />}
      </main>
      <footer className="app-footer">
        <p>Telekom Analiz Platformu © 2026 — ingestion :8080 → RabbitMQ → worker :8081 → PostgreSQL</p>
      </footer>
    </div>
  );
}

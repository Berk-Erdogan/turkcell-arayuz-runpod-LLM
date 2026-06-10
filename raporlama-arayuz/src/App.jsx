import { useState, useEffect } from 'react';
import { sonuclariGetir, istatistikGetir } from './api';
import GeriBildirimForm from './components/GeriBildirimForm';
import HariciVeriKarti from './components/HariciVeriKarti';
import SonucTablosu from './components/SonucTablosu';
import Raporlama from './components/Raporlama';

export default function App() {
  const [sonuclar, setSonuclar] = useState([]);
  const [istatistik, setIstatistik] = useState(null);
  const [grafikGoster, setGrafikGoster] = useState(true);
  const [aktifSekme, setAktifSekme] = useState('manuel');
  const [sagSekme, setSagSekme] = useState('realtime');
  const [tema, setTema] = useState(() => localStorage.getItem('theme') || 'dark');

  useEffect(() => {
    document.body.setAttribute('data-theme', tema);
    localStorage.setItem('theme', tema);
  }, [tema]);

  useEffect(() => {
    const handleMouseMove = (e) => {
      document.documentElement.style.setProperty('--mouse-x', `${e.clientX}px`);
      document.documentElement.style.setProperty('--mouse-y', `${e.clientY}px`);
    };
    window.addEventListener('mousemove', handleMouseMove);
    return () => window.removeEventListener('mousemove', handleMouseMove);
  }, []);

  const toggleTema = () => {
    setTema(prev => prev === 'dark' ? 'light' : 'dark');
  };

  const veriCek = async () => {
    try {
      const [s, i] = await Promise.all([sonuclariGetir(1000), istatistikGetir()]);
      setSonuclar(s);
      setIstatistik(i);
    } catch (_) { /* retry on next interval */ }
  };

  useEffect(() => {
    veriCek();
    const interval = setInterval(veriCek, 3000);
    return () => clearInterval(interval);
  }, []);

  const gucluNegatif = istatistik?.duyguDagilimi?.Guclu_Negatif || 0;
  const negatif = istatistik?.duyguDagilimi?.Negatif || 0;
  const toplamNegatif = gucluNegatif + negatif;
  const toplamNotr = istatistik?.duyguDagilimi?.Notr || 0;
  const toplamPozitif = istatistik?.duyguDagilimi?.Pozitif || 0;
  const toplamAnaliz = toplamNegatif + toplamNotr + toplamPozitif;
  const enCokHedef = istatistik?.hedefDagilimi
    ? Object.entries(istatistik.hedefDagilimi).sort((a, b) => b[1] - a[1])[0]
    : null;

  const getDuyguClass = (d) => {
    if (!d) return 'notr';
    return d.toLowerCase().replace(/ü/g, 'u').replace(/ç/g, 'c').replace(/\s+/g, '-');
  };

  return (
    <div className="app">
      <div className="mouse-glow"></div>
      <header className="app-header">
        <div className="header-content">
          <div className="logo-area">
            <div className="logo-icon">📡</div>
            <div>
              <h1>Telecom Analytics Platform</h1>
              <p className="header-subtitle">Customer Feedback Analysis System</p>
            </div>
          </div>
          <div className="header-status" style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
            <button 
              className="theme-toggle"
              onClick={toggleTema}
              title={tema === 'dark' ? 'Switch to Light Theme' : 'Switch to Dark Theme'}
            >
              {tema === 'dark' ? '🌞' : '🌙'}
            </button>

            <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
              <span className={`status-dot ${istatistik?.llmMode === 'runpod' ? 'canli' : 'mock'}`} style={{ backgroundColor: istatistik?.llmMode === 'runpod' ? '#10b981' : '#f59e0b' }}></span>
              <span style={{ fontWeight: 500 }}>
                {istatistik?.llmMode === 'runpod' ? 'Live (RunPod)' : 'Test (Mock)'}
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
              <div className="stat-card-label">Total Analysis</div>
            </div>
          </div>
          <div className="stat-card">
            <div className="stat-card-icon rose">🔴</div>
            <div className="stat-card-info">
              <div className="stat-card-value">{toplamNegatif}</div>
              <div className="stat-card-label">Negative</div>
            </div>
          </div>
          <div className="stat-card">
            <div className="stat-card-icon" style={{ background: 'var(--notr-bg)', color: 'var(--notr)' }}>⚪</div>
            <div className="stat-card-info">
              <div className="stat-card-value">{toplamNotr}</div>
              <div className="stat-card-label">Neutral</div>
            </div>
          </div>
          <div className="stat-card">
            <div className="stat-card-icon purple">🟢</div>
            <div className="stat-card-info">
              <div className="stat-card-value">{toplamPozitif}</div>
              <div className="stat-card-label">Positive Sentiment</div>
            </div>
          </div>
          <div className="stat-card">
            <div className="stat-card-icon orange">🎯</div>
            <div className="stat-card-info">
              <div className="stat-card-value" style={{ fontSize: (enCokHedef && enCokHedef[0].length > 12) ? '1.2rem' : '2rem' }}>
                {enCokHedef ? enCokHedef[0].replace(/_/g, ' ') : '—'}
              </div>
              <div className="stat-card-label">Top Complaint</div>
            </div>
          </div>
        </div>
        <div className="two-column">
          <div className="veri-giris-sekmeleri" style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
            <div className="tabs-container" style={{ display: 'flex', gap: '0.5rem', borderBottom: '2px solid var(--border-light)', paddingBottom: '0.5rem' }}>
              <button 
                onClick={() => setAktifSekme('manuel')}
                style={{ background: aktifSekme === 'manuel' ? 'var(--accent)' : 'transparent', color: aktifSekme === 'manuel' ? 'white' : 'var(--text-secondary)', border: 'none', padding: '0.5rem 1rem', borderRadius: '4px', cursor: 'pointer', fontWeight: 500, transition: 'all 0.2s', lineHeight: 1 }}
              >
                📝 Manual Entry
              </button>
              <button 
                onClick={() => setAktifSekme('disVeri')}
                style={{ background: aktifSekme === 'disVeri' ? 'var(--accent)' : 'transparent', color: aktifSekme === 'disVeri' ? 'white' : 'var(--text-secondary)', border: 'none', padding: '0.5rem 1rem', borderRadius: '4px', cursor: 'pointer', fontWeight: 500, transition: 'all 0.2s', lineHeight: 1 }}
              >
                🌐 External Data (Bot)
              </button>
            </div>
            
            {aktifSekme === 'manuel' ? (
              <GeriBildirimForm />
            ) : (
              <div style={{ animation: 'fadeIn 0.3s ease-out' }}>
                <HariciVeriKarti />
              </div>
            )}
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
            <div className="tabs-container" style={{ display: 'flex', gap: '0.5rem', borderBottom: '2px solid var(--border-light)', paddingBottom: '0.5rem' }}>
              <button 
                onClick={() => setSagSekme('realtime')}
                style={{ background: sagSekme === 'realtime' ? 'var(--accent)' : 'transparent', color: sagSekme === 'realtime' ? 'white' : 'var(--text-secondary)', border: 'none', padding: '0.5rem 1rem', borderRadius: '4px', cursor: 'pointer', fontWeight: 500, transition: 'all 0.2s', lineHeight: 1 }}
              >
                ⚡ Live Feed
              </button>
              <button 
                onClick={() => setSagSekme('all')}
                style={{ background: sagSekme === 'all' ? 'var(--accent)' : 'transparent', color: sagSekme === 'all' ? 'white' : 'var(--text-secondary)', border: 'none', padding: '0.5rem 1rem', borderRadius: '4px', cursor: 'pointer', fontWeight: 500, transition: 'all 0.2s', lineHeight: 1 }}
              >
                📋 All Complaints
              </button>
            </div>
            
            <div style={{ animation: 'fadeIn 0.3s ease-out' }}>
              {sagSekme === 'realtime' ? (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
                  {sonuclar.slice(0, 5).map(s => {
                    const genelDuygu = (s.bilesenler && s.bilesenler.length > 0) ? s.bilesenler[0].duygu : 'Notr';
                    const dClass = getDuyguClass(genelDuygu);
                    const formattedDate = new Date(s.olusturmaZamani).toLocaleString('tr-TR', { day: '2-digit', month: '2-digit', hour: '2-digit', minute:'2-digit' });
                    return (
                    <div key={s.id} className="card" style={{ padding: '1rem', borderLeft: `4px solid var(--${dClass})` }}>
                      <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)', marginBottom: '0.5rem' }}>
                        {formattedDate} - {s.kaynak}
                      </div>
                      <div style={{ marginBottom: '0.5rem' }}>{s.metin}</div>
                      <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
                        <span className={`badge badge-${dClass}`}>{genelDuygu.replace(/_/g, ' ')}</span>
                        {(s.niyetler || []).map((n, i) => (
                          <span key={`n-${i}`} className="badge" style={{ background: 'var(--accent)', color: 'white', border: 'none' }}>
                            {n.replace(/_/g, ' ')}
                          </span>
                        ))}
                        {(s.bilesenler || []).map((b, i) => (
                          <span key={`b-${i}`} className="badge badge-niyet" title={b.neden}>
                            {b.hedef?.replace(/_/g, ' ')}
                          </span>
                        ))}
                      </div>
                    </div>
                  )})}
                  {sonuclar.length === 0 && <p style={{ color: 'var(--text-muted)' }}>No recent data.</p>}
                </div>
              ) : (
                <SonucTablosu sonuclar={sonuclar} />
              )}
            </div>
          </div>
        </div>
        <Raporlama istatistik={istatistik} grafikGoster={grafikGoster} setGrafikGoster={setGrafikGoster} />
      </main>
      <footer className="app-footer">
        <p>Telecom Analytics Platform © 2026 — ingestion :8080 → RabbitMQ → worker :8081 → PostgreSQL</p>
      </footer>
    </div>
  );
}

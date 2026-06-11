import { useState } from 'react';
import { hariciVeriCek } from '../api';

export default function HariciVeriKarti() {
  const [adetCsv, setAdetCsv] = useState(10);
  const [adetScript, setAdetScript] = useState(10);
  const [adetX, setAdetX] = useState(10);
  const [adetLinkedin, setAdetLinkedin] = useState(10);
  const [durum, setDurum] = useState({ tip: null, mesaj: '' });
  const [yukleniyor, setYukleniyor] = useState(null);

  const handleCek = async (tip, adet) => {
    setYukleniyor(tip);
    setDurum({ tip: null, mesaj: '' });
    
    try {
      const res = await hariciVeriCek(tip, adet);
      setDurum({ tip: 'basari', mesaj: res.mesaj });
    } catch (e) {
      setDurum({ tip: 'hata', mesaj: e.message });
    } finally {
      setYukleniyor(null);
    }
  };

  return (
    <section className="card form-card">
      <div className="card-header">
        <div className="card-icon" style={{ background: '#f59e0b', color: 'white' }}>🌐</div>
        <div>
          <h2>External Data Sources</h2>
          <p className="card-subtitle">Automatic data extraction from Sikayetvar, X and LinkedIn</p>
        </div>
      </div>

      {durum.mesaj && (
        <div className={`alert ${durum.tip === 'hata' ? 'alert-error' : 'alert-success'}`} style={{ marginBottom: '1rem', padding: '0.75rem', borderRadius: '4px', background: durum.tip === 'hata' ? '#fee2e2' : '#d1fae5', color: durum.tip === 'hata' ? '#991b1b' : '#065f46' }}>
          {durum.mesaj}
        </div>
      )}

      <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
        
        <div style={{ padding: '1rem', border: '1px solid var(--border-light)', borderRadius: 'var(--radius-md)' }}>
          <h4 style={{ margin: '0 0 0.5rem 0' }}>Sikayetvar (Fast from CSV)</h4>
          <p style={{ fontSize: '0.85rem', color: 'var(--text-muted)', marginBottom: '0.75rem' }}>Randomly selects the specified number of data from the local CSV file and adds to the queue.</p>
          <div style={{ display: 'flex', gap: '0.5rem' }}>
            <input 
              type="number" 
              value={adetCsv} 
              onChange={e => setAdetCsv(e.target.value)} 
              min="1" max="100"
              style={{ width: '80px', padding: '0.5rem', borderRadius: '4px', border: '1px solid var(--border-medium)' }}
            />
            <button 
              className="btn btn-primary" 
              onClick={() => handleCek('csv', adetCsv)}
              disabled={yukleniyor !== null}
              style={{ flex: 1, background: '#f97316' }}
            >
              {yukleniyor === 'csv' ? 'Extracting...' : 'Extract from CSV'}
            </button>
          </div>
        </div>

        <div style={{ padding: '1rem', border: '1px solid var(--border-light)', borderRadius: 'var(--radius-md)' }}>
          <h4 style={{ margin: '0 0 0.5rem 0' }}>Sikayetvar (Live Script)</h4>
          <p style={{ fontSize: '0.85rem', color: 'var(--text-muted)', marginBottom: '0.75rem' }}>Extracts current data from the site by running a Python script (May be slow).</p>
          <div style={{ display: 'flex', gap: '0.5rem' }}>
            <input 
              type="number" 
              value={adetScript} 
              onChange={e => setAdetScript(e.target.value)} 
              min="1" max="50"
              style={{ width: '80px', padding: '0.5rem', borderRadius: '4px', border: '1px solid var(--border-medium)' }}
            />
            <button 
              className="btn btn-primary" 
              onClick={() => handleCek('script', adetScript)}
              disabled={yukleniyor !== null}
              style={{ flex: 1, background: '#ef4444' }}
            >
              {yukleniyor === 'script' ? 'Extracting...' : 'Run Live Script'}
            </button>
          </div>
        </div>

        <div style={{ padding: '1rem', border: '1px solid var(--border-light)', borderRadius: 'var(--radius-md)' }}>
          <h4 style={{ margin: '0 0 0.5rem 0' }}>X / Twitter (Apify)</h4>
          <p style={{ fontSize: '0.85rem', color: 'var(--text-muted)', marginBottom: '0.75rem' }}>Fetches latest tweets about Turkcell via Apify API.</p>
          <div style={{ display: 'flex', gap: '0.5rem' }}>
            <input 
              type="number" 
              value={adetX} 
              onChange={e => setAdetX(e.target.value)} 
              min="1" max="50"
              style={{ width: '80px', padding: '0.5rem', borderRadius: '4px', border: '1px solid var(--border-medium)' }}
            />
            <button 
              className="btn btn-primary" 
              onClick={() => handleCek('x', adetX)}
              disabled={yukleniyor !== null}
              style={{ flex: 1, background: '#0ea5e9' }}
            >
              {yukleniyor === 'x' ? 'Extracting...' : 'Extract from X'}
            </button>
          </div>
        </div>

        <div style={{ padding: '1rem', border: '1px solid var(--border-light)', borderRadius: 'var(--radius-md)' }}>
          <h4 style={{ margin: '0 0 0.5rem 0' }}>LinkedIn (Apify)</h4>
          <p style={{ fontSize: '0.85rem', color: 'var(--text-muted)', marginBottom: '0.75rem' }}>Fetches latest LinkedIn posts about Turkcell via Apify API.</p>
          <div style={{ display: 'flex', gap: '0.5rem' }}>
            <input 
              type="number" 
              value={adetLinkedin} 
              onChange={e => setAdetLinkedin(e.target.value)} 
              min="1" max="50"
              style={{ width: '80px', padding: '0.5rem', borderRadius: '4px', border: '1px solid var(--border-medium)' }}
            />
            <button 
              className="btn btn-primary" 
              onClick={() => handleCek('linkedin', adetLinkedin)}
              disabled={yukleniyor !== null}
              style={{ flex: 1, background: '#0a66c2' }}
            >
              {yukleniyor === 'linkedin' ? 'Extracting...' : 'Extract from LinkedIn'}
            </button>
          </div>
        </div>

      </div>
    </section>
  );
}

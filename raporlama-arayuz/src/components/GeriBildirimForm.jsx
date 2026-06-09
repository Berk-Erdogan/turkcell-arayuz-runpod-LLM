import { useState } from 'react';
import { geriBildirimGonder } from '../api';

export default function GeriBildirimForm() {
  const [metin, setMetin] = useState('');
  const [loading, setLoading] = useState(false);
  const [sonuc, setSonuc] = useState(null);
  const [hata, setHata] = useState(null);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!metin.trim()) return;

    setLoading(true);
    setHata(null);
    setSonuc(null);

    try {
      const data = await geriBildirimGonder(metin.trim());
      setSonuc(data);
      setMetin('');
    } catch (err) {
      setHata(err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <section className="card form-card" id="geri-bildirim-form">
      <div className="card-header">
        <div className="card-icon">💬</div>
        <div>
          <h2>Geri Bildirim Gönder</h2>
          <p className="card-subtitle">Müşteri geri bildirimini analiz için gönder</p>
        </div>
      </div>

      <form onSubmit={handleSubmit}>
        <div className="textarea-wrapper">
          <textarea
            id="metin-input"
            value={metin}
            onChange={(e) => setMetin(e.target.value)}
            placeholder="Müşteri geri bildirim metnini buraya yazın...&#10;&#10;Örnek: İnternet hızım son 3 aydır çok düşük. Müşteri hizmetlerini aradım ama hiçbir çözüm sunmadılar. Sözleşmemi iptal etmeyi düşünüyorum."
            rows={5}
            disabled={loading}
          />
          <div className="char-count">{metin.length} karakter</div>
        </div>

        <button
          type="submit"
          className="btn-primary"
          id="analiz-btn"
          disabled={loading || !metin.trim()}
        >
          {loading ? (
            <>
              <span className="spinner"></span>
              Analiz ediliyor...
            </>
          ) : (
            <>
              <span className="btn-icon">🔍</span>
              Analiz Et
            </>
          )}
        </button>
      </form>

      {sonuc && (
        <div className="alert alert-success" id="success-alert">
          <span className="alert-icon">✅</span>
          <div>
            <strong>Kuyruğa alındı!</strong>
            <p>ID: <code>{sonuc.id}</code></p>
            <p>Sonuç birkaç saniye içinde aşağıdaki tabloda görünecek.</p>
          </div>
        </div>
      )}

      {hata && (
        <div className="alert alert-error" id="error-alert">
          <span className="alert-icon">❌</span>
          <div>
            <strong>Hata oluştu</strong>
            <p>{hata}</p>
          </div>
        </div>
      )}
    </section>
  );
}

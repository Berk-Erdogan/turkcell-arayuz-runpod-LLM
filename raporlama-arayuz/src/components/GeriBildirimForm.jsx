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
          <h2>Submit Feedback</h2>
          <p className="card-subtitle">Submit customer feedback for analysis</p>
        </div>
      </div>

      <form onSubmit={handleSubmit}>
        <div className="textarea-wrapper">
          <textarea
            id="metin-input"
            value={metin}
            onChange={(e) => setMetin(e.target.value)}
            placeholder="Enter customer feedback text here...&#10;&#10;Example: My internet speed has been very slow for 3 months. I called customer service but they didn't provide a solution. I am thinking of canceling my contract."
            rows={5}
            disabled={loading}
          />
          <div className="char-count">{metin.length} characters</div>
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
              Analyzing...
            </>
          ) : (
            <>
              <span className="btn-icon">🔍</span>
              Analyze
            </>
          )}
        </button>
      </form>

      {sonuc && (
        <div className="alert alert-success" id="success-alert">
          <span className="alert-icon">✅</span>
          <div>
            <strong>Queued!</strong>
            <p>ID: <code>{sonuc.id}</code></p>
            <p>The result will appear in the table below in a few seconds.</p>
          </div>
        </div>
      )}

      {hata && (
        <div className="alert alert-error" id="error-alert">
          <span className="alert-icon">❌</span>
          <div>
            <strong>An error occurred</strong>
            <p>{hata}</p>
          </div>
        </div>
      )}
    </section>
  );
}

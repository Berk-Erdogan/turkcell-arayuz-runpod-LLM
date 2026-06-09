import { useState } from 'react';

const DUYGU_RENK = {
  'Guclu_Negatif': 'badge-guclu-negatif',
  'Negatif': 'badge-negatif',
  'Notr': 'badge-notr',
  'Pozitif': 'badge-pozitif',
};

const DUYGU_LABEL = {
  'Guclu_Negatif': 'Güçlü Negatif',
  'Negatif': 'Negatif',
  'Notr': 'Nötr',
  'Pozitif': 'Pozitif',
};

function kisalt(metin, max = 80) {
  if (!metin) return '';
  return metin.length > max ? metin.substring(0, max) + '…' : metin;
}

function zamanFormat(dateStr) {
  if (!dateStr) return '';
  const d = new Date(dateStr);
  return d.toLocaleString('tr-TR', {
    day: '2-digit', month: '2-digit', year: 'numeric',
    hour: '2-digit', minute: '2-digit',
  });
}

function formatJson(str) {
  if (!str) return '';
  try {
    return JSON.stringify(JSON.parse(str), null, 2);
  } catch (e) {
    return str;
  }
}

function AccordionPanel({ niyetAdi, sonuclar }) {
  const [isExpanded, setIsExpanded] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [sortKey, setSortKey] = useState('zaman'); // 'zaman' | 'metin'
  const [sortOrder, setSortOrder] = useState('desc'); // 'asc' | 'desc'

  const filtered = sonuclar.filter(s => s.metin.toLowerCase().includes(searchQuery.toLowerCase()));

  const sorted = [...filtered].sort((a, b) => {
    if (sortKey === 'zaman') {
      const dateA = new Date(a.olusturmaZamani).getTime();
      const dateB = new Date(b.olusturmaZamani).getTime();
      return sortOrder === 'desc' ? dateB - dateA : dateA - dateB;
    } else {
      return sortOrder === 'desc' 
        ? b.metin.localeCompare(a.metin) 
        : a.metin.localeCompare(b.metin);
    }
  });

  return (
    <section className={`card accordion-card ${isExpanded ? 'expanded' : ''}`} style={{ padding: '1.25rem', marginBottom: '0' }}>
      <div 
        className="card-header accordion-header" 
        onClick={() => setIsExpanded(!isExpanded)}
        style={{ cursor: 'pointer', marginBottom: isExpanded ? '1rem' : '0', userSelect: 'none' }}
      >
        <div className="card-icon" style={{ background: isExpanded ? 'var(--accent)' : 'var(--accent-light)', color: isExpanded ? 'white' : 'inherit', transition: 'all 0.2s' }}>
          {isExpanded ? '▼' : '▶'}
        </div>
        <div>
          <h2>{niyetAdi}</h2>
          <p className="card-subtitle">
            <span className="pulse-dot"></span> {isExpanded ? 'Aramak veya filtrelemek için kullanın' : 'Detayları görmek için tıklayın'}
          </p>
        </div>
        <div className="header-badge">{sonuclar.length} kayıt</div>
      </div>

      {isExpanded && (
        <div className="accordion-body">
          <div className="accordion-toolbar" style={{ display: 'flex', gap: '0.75rem', marginBottom: '1rem', flexWrap: 'wrap' }}>
            <input 
              type="text" 
              placeholder="Metin içinde ara..." 
              value={searchQuery} 
              onChange={e => setSearchQuery(e.target.value)}
              style={{ flex: 1, minWidth: '200px', padding: '0.65rem 1rem', borderRadius: 'var(--radius-md)', border: '1px solid var(--border-medium)', outline: 'none' }}
            />
            <select 
              value={sortKey} 
              onChange={e => setSortKey(e.target.value)}
              style={{ padding: '0.65rem 1rem', borderRadius: 'var(--radius-md)', border: '1px solid var(--border-medium)', background: 'white', cursor: 'pointer', outline: 'none' }}
            >
              <option value="zaman">Zamana Göre Sırala</option>
              <option value="metin">Metne Göre Sırala</option>
            </select>
            <button 
              onClick={() => setSortOrder(o => o === 'asc' ? 'desc' : 'asc')}
              style={{ padding: '0.65rem 1rem', borderRadius: 'var(--radius-md)', border: '1px solid var(--border-medium)', background: 'var(--bg-hover)', cursor: 'pointer', fontWeight: '500' }}
            >
              {sortOrder === 'desc' ? 'Azalan ⬇' : 'Artan ⬆'}
            </button>
          </div>

          <div className="table-container">
            <table>
              <thead>
                <tr>
                  <th>Metin</th>
                  <th>Bileşenler</th>
                  <th>Ham Çıktı (JSON)</th>
                  <th>Zaman</th>
                </tr>
              </thead>
              <tbody>
                {sorted.length === 0 ? (
                  <tr>
                    <td colSpan="4" style={{ textAlign: 'center', padding: '2rem', color: 'var(--text-muted)' }}>
                      Aradığınız kritere uygun sonuç bulunamadı.
                    </td>
                  </tr>
                ) : (
                  sorted.map((s) => (
                    <tr key={s.id}>
                      <td className="metin-col" title={s.metin}>{kisalt(s.metin)}</td>
                      <td>
                        <div className="bilesen-list">
                          {(s.bilesenler || []).map((b, i) => (
                            <div key={i} className="bilesen-item">
                              <span className="bilesen-hedef">{b.hedef.replace(/_/g, ' ')}</span>
                              <span className={`badge ${DUYGU_RENK[b.duygu] || 'badge-notr'}`}>
                                {DUYGU_LABEL[b.duygu] || b.duygu}
                              </span>
                              {b.neden && <span className="bilesen-neden" title={b.neden}>{kisalt(b.neden, 50)}</span>}
                            </div>
                          ))}
                        </div>
                      </td>
                      <td>
                        {s.llmCikti ? (
                          <details className="raw-json-details">
                            <summary>JSON Göster</summary>
                            <pre className="raw-json-pre">{formatJson(s.llmCikti)}</pre>
                          </details>
                        ) : (
                          <span className="text-muted">—</span>
                        )}
                      </td>
                      <td className="zaman-col">{zamanFormat(s.olusturmaZamani)}</td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </section>
  );
}

export default function SonucTablosu({ sonuclar = [] }) {
  if (sonuclar.length === 0) {
    return (
      <section className="card table-card" id="sonuc-tablosu">
        <div className="card-header">
          <div className="card-icon">📋</div>
          <div>
            <h2>Canlı Sonuçlar</h2>
            <p className="card-subtitle"><span className="pulse-dot"></span> 3 sn'de bir güncellenir</p>
          </div>
          <div className="header-badge">0 kayıt</div>
        </div>
        <div className="empty-state">
          <div className="empty-icon">📭</div>
          <p>Henüz analiz sonucu yok.</p>
          <p className="text-muted">Formdan geri bildirim gönderin.</p>
        </div>
      </section>
    );
  }

  const groupedByNiyet = {};
  sonuclar.forEach((s) => {
    const niyetlerList = s.niyetler && s.niyetler.length > 0 ? s.niyetler : ['Belirtilmemiş'];
    niyetlerList.forEach((n) => {
      const cleanName = n.replace(/_/g, ' ');
      if (!groupedByNiyet[cleanName]) {
        groupedByNiyet[cleanName] = [];
      }
      groupedByNiyet[cleanName].push(s);
    });
  });

  const niyetlerKeys = Object.keys(groupedByNiyet).sort();

  return (
    <div className="sonuclar-panels" style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
      {niyetlerKeys.map((niyetAdi) => (
        <AccordionPanel 
          key={niyetAdi} 
          niyetAdi={niyetAdi} 
          sonuclar={groupedByNiyet[niyetAdi]} 
        />
      ))}
    </div>
  );
}

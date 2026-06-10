import { useState } from 'react';

const DUYGU_RENK = {
  'Guclu_Negatif': 'badge-negatif',
  'Negatif': 'badge-negatif',
  'Notr': 'badge-notr',
  'Pozitif': 'badge-pozitif',
};

const DUYGU_LABEL = {
  'Guclu_Negatif': 'Strong Negative',
  'Negatif': 'Negative',
  'Notr': 'Neutral',
  'Pozitif': 'Positive',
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

function ExpandableText({ text, max = 100 }) {
  const [expanded, setExpanded] = useState(false);

  if (!text) return <span></span>;

  if (text.length <= max) {
    return <span>{text}</span>;
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-start' }}>
      <span>{expanded ? text : kisalt(text, max)}</span>
      <button 
        onClick={() => setExpanded(!expanded)} 
        style={{
          background: 'none', border: 'none', color: 'var(--accent)',
          fontSize: '0.8rem', fontWeight: 600, cursor: 'pointer',
          marginTop: '0.4rem', padding: 0,
        }}
      >
        {expanded ? 'Show Less ▲' : 'Read More ▼'}
      </button>
    </div>
  );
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
            <span className="pulse-dot"></span> {isExpanded ? 'Use to search or filter' : 'Click to view details'}
          </p>
        </div>
        <div className="header-badge">{sonuclar.length} records</div>
      </div>

      {isExpanded && (
        <div className="accordion-body">
          <div className="accordion-toolbar" style={{ display: 'flex', gap: '0.75rem', marginBottom: '1rem', flexWrap: 'wrap' }}>
            <input 
              type="text" 
              placeholder="Search in text..." 
              value={searchQuery} 
              onChange={e => setSearchQuery(e.target.value)}
              style={{ flex: 1, minWidth: '200px', padding: '0.65rem 1rem', borderRadius: 'var(--radius-md)', border: '1px solid var(--border-medium)', outline: 'none' }}
            />
            <select 
              value={sortKey} 
              onChange={e => setSortKey(e.target.value)}
              style={{ padding: '0.65rem 1rem', borderRadius: 'var(--radius-md)', border: '1px solid var(--border-medium)', background: 'white', cursor: 'pointer', outline: 'none' }}
            >
              <option value="zaman">Sort by Time</option>
              <option value="metin">Sort by Text</option>
            </select>
            <button 
              onClick={() => setSortOrder(o => o === 'asc' ? 'desc' : 'asc')}
              style={{ padding: '0.65rem 1rem', borderRadius: 'var(--radius-md)', border: '1px solid var(--border-medium)', background: 'var(--bg-hover)', cursor: 'pointer', fontWeight: '500' }}
            >
              {sortOrder === 'desc' ? 'Descending ⬇' : 'Ascending ⬆'}
            </button>
          </div>

          <div className="table-container">
            <table>
              <thead>
                <tr>
                  <th>Text</th>
                  <th>Components</th>
                  <th>Raw Output (JSON)</th>
                  <th>Time</th>
                </tr>
              </thead>
              <tbody>
                {sorted.length === 0 ? (
                  <tr>
                    <td colSpan="4" style={{ textAlign: 'center', padding: '2rem', color: 'var(--text-muted)' }}>
                      No results found matching your criteria.
                    </td>
                  </tr>
                ) : (
                  sorted.map((s) => (
                    <tr key={s.id}>
                      <td className="metin-col">
                        <ExpandableText text={s.metin} max={120} />
                      </td>
                      <td>
                        <div className="bilesen-list">
                          {(s.bilesenler || []).map((b, i) => (
                            <div key={i} className="bilesen-item" style={{ 
                              display: 'flex', flexDirection: 'column', gap: '0.4rem', 
                              paddingBottom: i < s.bilesenler.length - 1 ? '0.75rem' : '0', 
                              borderBottom: i < s.bilesenler.length - 1 ? '1px dashed var(--border-light)' : 'none', 
                              marginBottom: i < s.bilesenler.length - 1 ? '0.75rem' : '0' 
                            }}>
                              <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', flexWrap: 'wrap' }}>
                                <span style={{ fontWeight: 600, fontSize: '0.85rem', color: 'var(--text-primary)' }}>{b.hedef.replace(/_/g, ' ')}</span>
                                <span className={`badge ${DUYGU_RENK[b.duygu] || 'badge-notr'}`}>
                                  {DUYGU_LABEL[b.duygu] || b.duygu}
                                </span>
                              </div>
                              {b.neden && (
                                <div style={{ fontSize: '0.8rem', color: 'var(--text-secondary)', lineHeight: 1.5 }}>
                                  <span style={{ opacity: 0.5, marginRight: '0.3rem' }}>↳</span> 
                                  <span title={b.neden}>{kisalt(b.neden, 90)}</span>
                                </div>
                              )}
                            </div>
                          ))}
                        </div>
                      </td>
                      <td>
                        {s.llmCikti ? (
                          <details className="raw-json-details">
                            <summary>Show JSON</summary>
                            <pre className="raw-json-pre">{formatJson(s.llmCikti)}</pre>
                          </details>
                        ) : (
                          <span className="text-muted">—</span>
                        )}
                      </td>
                      <td className="zaman-col">
                        <div style={{ display: 'flex', flexDirection: 'column', gap: '0.25rem', alignItems: 'flex-end' }}>
                          <span>{zamanFormat(s.olusturmaZamani)}</span>
                          <span className="badge" style={{ fontSize: '0.7rem', padding: '0.1rem 0.4rem', background: 'var(--bg-hover)', color: 'var(--text-secondary)', border: '1px solid var(--border-light)' }}>
                            {s.kaynak || 'Web Form'}
                          </span>
                        </div>
                      </td>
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
            <h2>Live Results</h2>
            <p className="card-subtitle"><span className="pulse-dot"></span> Updates every 3 sec</p>
          </div>
          <div className="header-badge">0 records</div>
        </div>
        <div className="empty-state">
          <div className="empty-icon">📭</div>
          <p>No analysis results yet.</p>
          <p className="text-muted">Submit feedback from the form.</p>
        </div>
      </section>
    );
  }

  const groupedByNiyet = {};
  sonuclar.forEach((s) => {
    const niyetlerList = s.niyetler && s.niyetler.length > 0 ? s.niyetler : ['Unspecified'];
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

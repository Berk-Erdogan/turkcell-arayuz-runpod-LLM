import { useState } from 'react';
import {
  PieChart, Pie, Cell, Tooltip, ResponsiveContainer,
  BarChart, Bar, XAxis, YAxis, CartesianGrid,
  LineChart, Line,
} from 'recharts';

const NIYET_RENKLERI = ['#6366f1', '#f43f5e', '#f59e0b', '#10b981'];

const DUYGU_RENKLERI = {
  'Negatif': '#ef4444',
  'Notr': '#9ca3af',
  'Pozitif': '#10b981',
};

const DUYGU_SIRA = ['Negatif', 'Notr', 'Pozitif'];

const HEDEF_RENKLERI = ['#8b5cf6', '#06b6d4', '#f97316', '#ec4899', '#14b8a6', '#eab308', '#6366f1', '#64748b'];

function mapToArray(obj) {
  if (!obj) return [];
  return Object.entries(obj).map(([name, value]) => ({
    name: name.replace(/_/g, ' '),
    value,
  }));
}

const TOOLTIP_STYLE = {
  background: '#fff',
  border: '1px solid #e5e7eb',
  borderRadius: '8px',
  color: '#111827',
  fontSize: '0.8rem',
  boxShadow: '0 4px 12px rgba(0,0,0,0.08)',
};

function ChartBox({ title, isWide, children }) {
  const [isOpen, setIsOpen] = useState(true);
  return (
    <div className={`chart-box ${isWide ? 'chart-wide' : ''}`}>
      <div 
        style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', cursor: 'pointer', userSelect: 'none' }} 
        onClick={() => setIsOpen(!isOpen)}
      >
        <h3 style={{ margin: 0 }}>{title}</h3>
        <button 
          style={{ background: 'var(--bg-hover)', border: '1px solid var(--border-light)', borderRadius: '4px', cursor: 'pointer', fontSize: '0.75rem', padding: '0.2rem 0.5rem', color: 'var(--text-secondary)' }}
          onClick={(e) => { e.stopPropagation(); setIsOpen(!isOpen); }}
        >
          {isOpen ? 'Hide ▲' : 'Show ▼'}
        </button>
      </div>
      {isOpen && <div style={{ marginTop: '1rem', width: '100%', animation: 'fadeIn 0.3s ease-out' }}>{children}</div>}
    </div>
  );
}

export default function Raporlama({ istatistik, grafikGoster, setGrafikGoster }) {
  if (!istatistik) {
    return (
      <section className="card" id="raporlama">
        <div className="card-header">
          <div className="card-icon">📈</div>
          <h2>Raporlama</h2>
        </div>
        <div className="loading-state">
          <div className="spinner large"></div>
          <p>Loading...</p>
        </div>
      </section>
    );
  }

  const niyetData = mapToArray(istatistik.niyetDagilimi);

  // Merge Guclu_Negatif into Negatif
  let rawDuygu = { ...(istatistik.duyguDagilimi || {}) };
  if (rawDuygu['Guclu_Negatif']) {
    rawDuygu['Negatif'] = (rawDuygu['Negatif'] || 0) + rawDuygu['Guclu_Negatif'];
    delete rawDuygu['Guclu_Negatif'];
  }
  if (rawDuygu['Guclu Negatif']) {
    rawDuygu['Negatif'] = (rawDuygu['Negatif'] || 0) + rawDuygu['Guclu Negatif'];
    delete rawDuygu['Guclu Negatif'];
  }

  const duyguRaw = mapToArray(rawDuygu);
  const duyguData = DUYGU_SIRA
    .map(name => duyguRaw.find(d => d.name === name))
    .filter(Boolean)
    .map(d => ({ ...d, fill: DUYGU_RENKLERI[d.name] || '#9ca3af' }));
  // Sırada olmayanları da ekle
  duyguRaw.forEach(d => {
    if (!duyguData.find(x => x.name === d.name)) {
      duyguData.push({ ...d, fill: DUYGU_RENKLERI[d.name] || '#9ca3af' });
    }
  });

  const hedefData = mapToArray(istatistik.hedefDagilimi).sort((a, b) => b.value - a.value);
  const trendData = (istatistik.zamanTrendi || []).map(t => ({ name: t.tarih, adet: t.adet }));
  const hasData = niyetData.length > 0 || duyguData.length > 0;

  if (!hasData) {
    return (
      <section className="card" id="raporlama">
        <div className="card-header">
          <div className="card-icon">📈</div>
          <h2>Raporlama</h2>
        </div>
        <div className="empty-state">
          <div className="empty-icon">📊</div>
          <p>No data yet.</p>
        </div>
      </section>
    );
  }

  return (
    <section className="card" id="raporlama">
      <div className="card-header" style={{ marginBottom: grafikGoster ? '1.5rem' : '0' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
          <div className="card-icon">📈</div>
          <div>
            <h2>Graphical Reporting</h2>
            <p className="card-subtitle"><span className="pulse-dot"></span> Updates automatically</p>
          </div>
        </div>
        <button 
          className="header-btn"
          style={{ marginLeft: 'auto' }}
          onClick={() => setGrafikGoster(!grafikGoster)} 
        >
          {grafikGoster ? '📊 Hide Charts' : '📊 Show Charts'}
        </button>
      </div>
      {grafikGoster && (
        <div className="charts-grid" style={{ animation: 'fadeIn 0.3s ease-out' }}>
        {/* Niyet - Pie */}
        <ChartBox title="Intent Distribution">
          <ResponsiveContainer width="100%" height={260}>
            <PieChart>
              <Pie data={niyetData} cx="50%" cy="50%" innerRadius={55} outerRadius={95} paddingAngle={3} dataKey="value"
                label={({ name, percent }) => `${name} (${(percent * 100).toFixed(0)}%)`} labelLine>
                {niyetData.map((_, i) => <Cell key={i} fill={NIYET_RENKLERI[i % NIYET_RENKLERI.length]} />)}
              </Pie>
              <Tooltip contentStyle={TOOLTIP_STYLE} />
            </PieChart>
          </ResponsiveContainer>
        </ChartBox>

        {/* Duygu - Bar */}
        <ChartBox title="Sentiment Distribution">
          <ResponsiveContainer width="100%" height={260}>
            <BarChart data={duyguData} barSize={44}>
              <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" />
              <XAxis dataKey="name" tick={{ fill: '#6b7280', fontSize: 11 }} />
              <YAxis tick={{ fill: '#6b7280' }} allowDecimals={false} />
              <Tooltip contentStyle={TOOLTIP_STYLE} />
              <Bar dataKey="value" name="Count" radius={[6, 6, 0, 0]}>
                {duyguData.map((e, i) => <Cell key={i} fill={e.fill} />)}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </ChartBox>

        {/* Hedef - Yatay Bar */}
        <ChartBox title="Target / Service Component Distribution" isWide={true}>
          <ResponsiveContainer width="100%" height={Math.max(250, hedefData.length * 42)}>
            <BarChart data={hedefData} layout="vertical" barSize={22}>
              <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" />
              <XAxis type="number" tick={{ fill: '#6b7280' }} allowDecimals={false} />
              <YAxis type="category" dataKey="name" tick={{ fill: '#6b7280', fontSize: 12 }} width={150} />
              <Tooltip contentStyle={TOOLTIP_STYLE} />
              <Bar dataKey="value" name="Count" radius={[0, 6, 6, 0]}>
                {hedefData.map((_, i) => <Cell key={i} fill={HEDEF_RENKLERI[i % HEDEF_RENKLERI.length]} />)}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </ChartBox>

        {/* Zaman Trendi */}
        {trendData.length > 0 && (
          <ChartBox title="Feedback Trend Over Time" isWide={true}>
            <ResponsiveContainer width="100%" height={260}>
              <LineChart data={trendData}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" />
                <XAxis dataKey="name" tick={{ fill: '#6b7280', fontSize: 11 }} />
                <YAxis tick={{ fill: '#6b7280' }} allowDecimals={false} />
                <Tooltip contentStyle={TOOLTIP_STYLE} />
                <Line type="monotone" dataKey="adet" name="Feedback" stroke="#6366f1" strokeWidth={2.5}
                  dot={{ fill: '#6366f1', r: 4 }} activeDot={{ r: 6, fill: '#818cf8' }} />
              </LineChart>
            </ResponsiveContainer>
          </ChartBox>
        )}
      </div>
      )}
    </section>
  );
}

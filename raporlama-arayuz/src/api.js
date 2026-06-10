const INGESTION_URL = import.meta.env.VITE_INGESTION_URL || 'http://localhost:8080';
const WORKER_URL = import.meta.env.VITE_WORKER_URL || 'http://localhost:8081';

export async function geriBildirimGonder(metin) {
  const response = await fetch(`${INGESTION_URL}/api/geri-bildirim`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ metin }),
  });

  if (!response.ok) {
    const errorBody = await response.text();
    throw new Error(`Hata (${response.status}): ${errorBody}`);
  }

  return response.json();
}

export async function sonuclariGetir(limit = 50) {
  const response = await fetch(`${WORKER_URL}/api/sonuclar?limit=${limit}`);
  if (!response.ok) {
    throw new Error(`Sonuçlar alınamadı (${response.status})`);
  }
  return response.json();
}

export async function istatistikGetir() {
  const response = await fetch(`${WORKER_URL}/api/istatistik`);
  if (!response.ok) {
    throw new Error(`İstatistik alınamadı (${response.status})`);
  }
  return response.json();
}

export async function hariciVeriCek(kaynakTipi, adet) {
  // kaynakTipi: 'csv', 'script' veya 'x'
  const response = await fetch(`${INGESTION_URL}/api/harici/${kaynakTipi}?adet=${adet}`, {
    method: 'POST'
  });
  
  if (!response.ok) {
    const errorBody = await response.text();
    throw new Error(`Hata (${response.status}): ${errorBody}`);
  }

  return response.json();
}

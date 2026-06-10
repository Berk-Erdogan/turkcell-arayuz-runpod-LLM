# =============================================================
# RUNPOD ENDPOINT TEST ISTEMCISI
# Kullanim:
#   python test_client.py https://POD_ID-8000.proxy.runpod.net [API_KEY]
# (yerelde: python test_client.py http://localhost:8000)
# =============================================================
import sys, json, requests

BASE   = sys.argv[1].rstrip("/") if len(sys.argv) > 1 else "http://localhost:8000"
APIKEY = sys.argv[2] if len(sys.argv) > 2 else None
HEAD   = {"Content-Type": "application/json"}
if APIKEY:
    HEAD["x-api-key"] = APIKEY

ORNEKLER = [
    "Turkcell faturama fazla ucret yansidi, musteri hizmetlerini aradim ilgilenmediler.",
    "Internet hizim cok dusuk, 100 Mbps aldim ama 5 Mbps cikiyor.",
    "Bu kadar sorun yasayinca baska operatore gecmeyi dusunuyorum.",
    "Avukatima danistim, BTK'ya sikayet edecegim, hukuki surec baslatacagim.",
    "Musteri hizmetleri cok yardimci oldu, sorunum hemen cozuldu tesekkurler!",
]

print(">> /health")
try:
    r = requests.get(f"{BASE}/health", timeout=30)
    print("  ", r.status_code, r.json())
except Exception as e:
    print("  HATA:", e); sys.exit(1)

for m in ORNEKLER:
    print("\n" + "=" * 60 + f"\nMETIN: {m}")
    try:
        r = requests.post(f"{BASE}/analiz", headers=HEAD, data=json.dumps({"text": m}), timeout=90)
        d = r.json()
        if d.get("hata"):
            print("  ! GECERSIZ JSON:", d.get("ham", "")[:150]); continue
        print("  Niyet :", ", ".join(d.get("niyetler", [])) or "-")
        for b in d.get("bilesenler", []):
            print(f"     - {b.get('hedef'):24s} | {b.get('duygu'):12s} | {b.get('neden','')}")
    except Exception as e:
        print("  HATA:", e)

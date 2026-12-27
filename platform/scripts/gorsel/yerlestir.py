"""Yeni görünüm 2. tur: gen.py çıktısını public/img altına yerleştirir.

Kullanım (platform/ içinden): python3 scripts/gorsel/yerlestir.py
gen.py tasarım dosyasından (avatar, seviye, rozet, menü çizimleri) olduğu gibi alınmıştır.
Kilitli rozet = aynı çizim, gri (saturate 0) ve %50 saydam + eski rozetlerdeki kilit işareti.
"""
import os, re, shutil, subprocess, sys, tempfile

BURASI = os.path.dirname(os.path.abspath(__file__))
IMG = os.path.join(BURASI, "..", "..", "public", "img")
ROZETLER = ["ilk-isik", "ilk-cicek", "gunun-buketi", "ilk-damlalar", "yagmur-haftasi", "yedi-gunluk-hasat",
            "bereketli-ay", "akan-nehir", "bitmeyen-kaynak", "yeniden-filizlen", "ilk-buket", "cicek-tarhi", "butun-bahce",
            "kurucu-bahcivan"]
# Eski 120'lik rozetlerdeki kilit (translate 92 86) → 200'lük kutuda aynı yer ve oran.
KILIT = ('<g transform="translate(153.3 143.3) scale(1.667)"><circle r="13" fill="#2f6f7d" stroke="#fff" stroke-width="2.5"/>'
         '<rect x="-5.5" y="-2" width="11" height="9" rx="2" fill="#fff"/>'
         '<path d="M-3.4 -2v-3a3.4 3.4 0 0 1 6.8 0v3" stroke="#fff" stroke-width="2" fill="none"/></g>')

def kilitli(svg: str, ad: str) -> str:
    bas = svg.index(">") + 1
    son = svg.rindex("</svg>")
    filtre = f'<defs><filter id="kl-{ad}"><feColorMatrix type="saturate" values="0"/></filter></defs>'
    return svg[:bas] + filtre + f'<g filter="url(#kl-{ad})" opacity=".5">' + svg[bas:son] + "</g>" + KILIT + "</svg>"

def yaz(yol, metin):
    os.makedirs(os.path.dirname(yol), exist_ok=True)
    with open(yol, "w", encoding="utf-8") as f:
        f.write(metin)

with tempfile.TemporaryDirectory() as gecici:
    subprocess.run([sys.executable, "-I", os.path.join(BURASI, "gen.py"), gecici], check=True, cwd=gecici)
    oku = lambda ad: open(os.path.join(gecici, ad), encoding="utf-8").read()
    for ad in sorted(os.listdir(gecici)):
        if ad.startswith("avatar-"):
            yaz(os.path.join(IMG, "avatar", ad[len("avatar-"):]), oku(ad))
        elif ad.startswith("seviye-"):
            yaz(os.path.join(IMG, "seviye", ad[len("seviye-"):]), oku(ad))
        elif ad.startswith("menu-") and ad != "menu-bahce.svg":
            yaz(os.path.join(IMG, "menu", ad[len("menu-"):]), oku(ad))
    # Bahçe menü simgesi: seviyelerdeki yapraklı çiçek, çiçeğe yakın kırpılmış.
    cicek = oku("seviye-cicek.svg")
    cicek = re.sub(r'viewBox="[^"]*" width="\d+" height="\d+"', 'viewBox="22 14 156 176" width="64" height="72"', cicek, count=1)
    yaz(os.path.join(IMG, "menu", "bahce.svg"), cicek)
    for r in ROZETLER:
        s = oku(f"rozet-{r}.svg")
        yaz(os.path.join(IMG, "rozet", f"{r}.svg"), s)
        yaz(os.path.join(IMG, "rozet", f"{r}-kilitli.svg"), kilitli(s, r))
print("tamam")

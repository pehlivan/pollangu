# Ana sayfa "Keşfet / Öğren / Yarat" çizimleri (yeni görünüm).
# gen.py'nin çizim parçalarını (yapraklı çiçek, yaprak, parıltı...) kullanır; çıktı public/img/koy/.
# Kullanım (platform/ içinden): python3 scripts/gorsel/koy.py
import math, os, sys, tempfile

sys.dont_write_bytecode = True  # gen.py içe aktarılırken __pycache__ bırakmasın

BURASI = os.path.dirname(os.path.abspath(__file__))
HEDEF = os.path.join(BURASI, "..", "..", "public", "img", "koy")

# gen.py yüklenirken kendi çizimlerini yazar: onları geçici klasöre düşür.
_gecici = tempfile.mkdtemp()
sys.argv = [sys.argv[0], _gecici]
sys.path.insert(0, BURASI)
from gen import INK, defs, flower, gloss, leaf, mini, sparkle, tree, mound, note  # noqa: E402

MUREKKEP = "#173F4A"


def svg(govde, w=300, h=300):
    return f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {w} {h}" width="{w}" height="{h}">{defs()}{govde}</svg>'


def tam_cicek(cx, bas_y, s, sap):
    """Pollangu çiçeğinin tam hali: gülen yüz + 8 yaprak + sap + iki yaprak."""
    alt = bas_y + sap
    govde = (
        f'<path d="M{cx} {bas_y + 40 * s:.1f} C{cx - 4 * s:.1f} {bas_y + sap * 0.45:.1f} {cx + 5 * s:.1f} {bas_y + sap * 0.75:.1f} {cx} {alt}" '
        f'stroke="#12B3AE" stroke-width="{max(5, 11 * s):.1f}" fill="none" stroke-linecap="round"/>'
    )
    ly = bas_y + sap * 0.62
    govde += leaf(round(cx + 30 * s, 1), round(ly, 1), round(34 * s, 1), round(15 * s, 1), -28)
    govde += leaf(round(cx - 28 * s, 1), round(ly + 16 * s, 1), round(30 * s, 1), round(13 * s, 1), 30, True)
    return govde + flower(cx, bas_y, s)


def zemin(cx=150, cy=262, rx=128, ry=22):
    return (
        f'<ellipse cx="{cx}" cy="{cy + 5}" rx="{rx}" ry="{ry}" fill="#12B3AE" fill-opacity="0.18"/>'
        f'<ellipse cx="{cx}" cy="{cy}" rx="{rx}" ry="{ry}" fill="url(#tl)"/>'
        f'<ellipse cx="{cx - rx * 0.32:.0f}" cy="{cy - ry * 0.45:.0f}" rx="{rx * 0.34:.0f}" ry="{ry * 0.22:.0f}" fill="#FFFFFF" fill-opacity="0.5"/>'
    )


def balon(cx, cy, r, renk, ic):
    """Yuvarlak düşünce balonu ve içinde simge."""
    return (
        f'<circle cx="{cx}" cy="{cy + 3}" r="{r}" fill="{MUREKKEP}" fill-opacity="0.08"/>'
        f'<circle cx="{cx}" cy="{cy}" r="{r}" fill="url(#{renk})"/>' + gloss(cx, cy, r, 0.5) + ic
    )


# ---------------------------------------------------------------- KEŞFET
# Tohumdan ormana: tohum, filiz, öndeki tam çiçek ve arkada ağaç.
kesfet = (
    '<circle cx="150" cy="140" r="118" fill="#FFE9EF"/>'
    + '<circle cx="150" cy="140" r="96" fill="#FFF6E0"/>'
    + tree(240, 258, 132, 84)
    + mini(226, 150, 8, "h")
    + mini(254, 168, 7)
    + zemin()
    # tohum
    + '<ellipse cx="58" cy="250" rx="15" ry="11" transform="rotate(-18 58 250)" fill="url(#seed)"/>'
    + '<path d="M50 243 Q57 239 63 241" stroke="#FFFFFF" stroke-opacity="0.55" stroke-width="3" fill="none" stroke-linecap="round"/>'
    # filiz
    + '<path d="M92 258 C92 246 91 236 93 224" stroke="#12B3AE" stroke-width="4.5" fill="none" stroke-linecap="round"/>'
    + leaf(106, 218, 15, 7, -30)
    + leaf(80, 225, 13, 6, 28, True)
    + tam_cicek(138, 116, 0.62, 140)
    + sparkle(62, 92, 11, "#FFD23F")
    + sparkle(238, 60, 8, "#F498B6")
    + sparkle(70, 150, 6, "#27D6CE")
    + sparkle(262, 214, 6, "#FFD23F")
)

# ---------------------------------------------------------------- ÖĞREN
def yildiz(cx, cy, r):
    nok = []
    for i in range(10):
        a = math.radians(-90 + i * 36)
        q = r if i % 2 == 0 else r * 0.45
        nok.append(f"{cx + q * math.cos(a):.1f} {cy + q * math.sin(a):.1f}")
    return "M" + " L".join(nok) + " Z"


# Telefonda ders: tam çiçek, cümle kartları, ilerleme çubuğu; yanında doğru işareti ve yıldızlar.
ogren = (
    '<circle cx="150" cy="146" r="118" fill="#E4FAF6"/>'
    + zemin(150, 270, 104, 16)
    + f'<rect x="88" y="28" width="124" height="240" rx="24" fill="{MUREKKEP}"/>'
    + '<defs><linearGradient id="ekran" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#FFE3A6"/><stop offset="0.45" stop-color="#FFE9EF"/><stop offset="1" stop-color="#C6F1E9"/></linearGradient></defs>'
    + '<rect x="97" y="40" width="106" height="216" rx="16" fill="url(#ekran)"/>'
    + f'<rect x="133" y="45" width="34" height="6" rx="3" fill="{MUREKKEP}"/>'
    + '<rect x="108" y="62" width="84" height="9" rx="4.5" fill="#FFFFFF"/>'
    + '<rect x="108" y="62" width="56" height="9" rx="4.5" fill="#EB668E"/>'
    + '<rect x="112" y="63.5" width="30" height="2.6" rx="1.3" fill="#FFFFFF" fill-opacity="0.6"/>'
    + tam_cicek(150, 122, 0.4, 72)
    + '<rect x="108" y="204" width="84" height="16" rx="8" fill="#FFFFFF"/>'
    + '<rect x="118" y="209.5" width="48" height="5" rx="2.5" fill="#46636C" fill-opacity="0.55"/>'
    + '<rect x="108" y="226" width="84" height="20" rx="10" fill="url(#hd)"/>'
    + f'<rect x="128" y="233.5" width="44" height="5" rx="2.5" fill="{MUREKKEP}" fill-opacity="0.75"/>'
    + balon(
        240,
        96,
        24,
        "td",
        '<path d="M229 96 L237 104 L252 88" stroke="#FFFFFF" stroke-width="6" fill="none" stroke-linecap="round" stroke-linejoin="round"/>',
    )
    + '<rect x="14" y="62" width="66" height="30" rx="15" fill="#FFFFFF"/><path d="M62 90 L74 104 L54 91 Z" fill="#FFFFFF"/>'
    + "".join(f'<path d="{yildiz(x, 77, 8)}" fill="#FFD23F" stroke="#F3AA25" stroke-width="1"/>' for x in (30, 47, 64))
    + mini(42, 200, 13)
    + mini(258, 190, 10, "h")
    + sparkle(266, 44, 9, "#FFD23F")
    + sparkle(36, 140, 7, "#F498B6")
)

# ---------------------------------------------------------------- YARAT
# Tam çiçek; çevresinde yazma (kalem), dinleme (kulaklık) ve konuşma (mikrofon) balonları.
KALEM = (
    '<g transform="rotate(45 62 104)"><rect x="56" y="84" width="12" height="32" rx="2" fill="#FFFFFF"/>'
    '<path d="M56 116 L62 128 L68 116 Z" fill="#FFF1DC"/><path d="M60 124 L62 128 L64 124 Z" fill="#173F4A"/>'
    '<rect x="56" y="80" width="12" height="6" rx="2" fill="#FFD23F"/></g>'
)
KULAKLIK = (
    '<path d="M226 74 C226 54 254 54 254 74" stroke="#FFFFFF" stroke-width="5" fill="none" stroke-linecap="round"/>'
    '<rect x="220" y="70" width="11" height="18" rx="5" fill="#FFFFFF"/><rect x="249" y="70" width="11" height="18" rx="5" fill="#FFFFFF"/>'
)
MIKROFON = (
    '<rect x="243" y="172" width="16" height="26" rx="8" fill="#FFFFFF"/>'
    '<path d="M237 188 C237 202 265 202 265 188" stroke="#FFFFFF" stroke-width="4" fill="none" stroke-linecap="round"/>'
    '<path d="M251 201 V210 M244 210 H258" stroke="#FFFFFF" stroke-width="4" stroke-linecap="round"/>'
)
yarat = (
    '<circle cx="150" cy="140" r="118" fill="#FFF3D6"/>'
    + '<circle cx="150" cy="140" r="92" fill="#FFE9EF"/>'
    + zemin()
    + tam_cicek(150, 110, 0.66, 150)
    + balon(62, 104, 30, "pd", KALEM)
    + balon(240, 76, 30, "td", KULAKLIK)
    + balon(251, 190, 30, "hd", MIKROFON.replace("#FFFFFF", MUREKKEP))
    + note(44, 200, "#27D6CE")
    + note(214, 30, "#EB668E")
    + sparkle(96, 42, 9, "#FFD23F")
    + sparkle(30, 160, 7, "#F498B6")
    + sparkle(206, 246, 6, "#FFD23F")
)

os.makedirs(HEDEF, exist_ok=True)
for ad, govde in (("kesfet", kesfet), ("ogren", ogren), ("yarat", yarat)):
    with open(os.path.join(HEDEF, f"{ad}.svg"), "w", encoding="utf-8") as f:
        f.write(svg(govde))
print("tamam")

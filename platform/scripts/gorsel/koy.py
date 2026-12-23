# Ana sayfa "Keşfet / Öğren / Yarat" sahneleri (yeni görünüm).
# Karakter markanın tam çiçeği (gülen yüz, sekiz yaprak, sap); gen.py'nin çizim parçalarını kullanır.
# Keşfet: kaşif şapkalı, büyüteçli, göz kırpan çiçek; tepe, fide, ağaçlar, harita, pusula, kelebek, kuş.
# Öğren: gözlüklü, kepli, kitap okuyan çiçek; ampul, yıldızlı balon, A/1/3 küpleri, elma ve kitaplar, kalem, telefon.
# Yarat: kollarını açmış, fırça ve kalem tutan çiçek; gökkuşağı, notalar, balon, palet, bloklar, renk dalgaları.
# Tam çiçek (cicek-tam.svg): uygulamanın "Kendi yolunu seç" ekranında, kolları açık.
# Kullanım (platform/ içinden): python3 scripts/gorsel/koy.py  → public/img/koy/*.svg
import math, os, sys, tempfile

sys.dont_write_bytecode = True  # gen.py içe aktarılırken __pycache__ bırakmasın

BURASI = os.path.dirname(os.path.abspath(__file__))
HEDEF = os.path.join(BURASI, "..", "..", "public", "img", "koy")

# gen.py yüklenirken kendi çizimlerini yazar: onları geçici klasöre düşür.
_gecici = tempfile.mkdtemp()
sys.argv = [sys.argv[0], _gecici]
sys.path.insert(0, BURASI)
from gen import CENTER, INK, defs, gloss, leaf, mini, petals, sparkle, tree  # noqa: E402

MUREKKEP = "#173F4A"
YAZI = "Arial Rounded MT Bold, Arial, Helvetica, sans-serif"
EK = (
    '<linearGradient id="cimen" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#9BEBC4"/><stop offset="1" stop-color="#3FC79A"/></linearGradient>'
    '<linearGradient id="kagit" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#FFF6DF"/><stop offset="1" stop-color="#F7DDAE"/></linearGradient>'
    '<linearGradient id="sapka" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#F6DCA8"/><stop offset="1" stop-color="#D9A562"/></linearGradient>'
    '<linearGradient id="elma" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#FF8A8A"/><stop offset="1" stop-color="#E5465E"/></linearGradient>'
)


def svg(govde, w=300, h=300):
    d = defs(EK)
    return f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {w} {h}" width="{w}" height="{h}">{d}{govde}</svg>'


# ---------------------------------------------------------------- karakter
def yuz(goz_kirp=False, gozluk=False, agiz_acik=True):
    """100,100 merkezli yüz (gen.py FACE ile aynı ölçü), isteğe bağlı göz kırpma ve gözlük."""
    out = CENTER
    if goz_kirp:
        out += f'<path d="M67 96 Q79 85 91 96" stroke="{INK}" stroke-width="5" fill="none" stroke-linecap="round"/>'
    else:
        out += f'<ellipse cx="79" cy="94" rx="11" ry="12.5" fill="{INK}"/><circle cx="83" cy="89" r="4.4" fill="#FFFFFF"/><circle cx="75.5" cy="100" r="2" fill="#FFFFFF"/>'
    out += f'<ellipse cx="121" cy="94" rx="11" ry="12.5" fill="{INK}"/><circle cx="125" cy="89" r="4.4" fill="#FFFFFF"/><circle cx="117.5" cy="100" r="2" fill="#FFFFFF"/>'
    out += '<ellipse cx="63" cy="113" rx="12" ry="6.5" fill="#F58A6E" fill-opacity="0.55"/><ellipse cx="137" cy="113" rx="12" ry="6.5" fill="#F58A6E" fill-opacity="0.55"/>'
    if agiz_acik:
        out += (
            f'<path d="M84 115 Q100 121 116 115 Q113 131 100 131 Q87 131 84 115 Z" fill="{INK}"/>'
            '<path d="M92 127 Q100 122 108 127 Q105 131 100 131 Q95 131 92 127 Z" fill="#F2788C"/>'
        )
    else:
        out += f'<path d="M86 116 Q100 128 114 116" stroke="{INK}" stroke-width="5" fill="none" stroke-linecap="round"/>'
    if gozluk:
        out += (
            f'<circle cx="79" cy="95" r="17" fill="#FFFFFF" fill-opacity="0.18" stroke="{MUREKKEP}" stroke-width="4.5"/>'
            f'<circle cx="121" cy="95" r="17" fill="#FFFFFF" fill-opacity="0.18" stroke="{MUREKKEP}" stroke-width="4.5"/>'
            f'<path d="M95 93 Q100 88 105 93" stroke="{MUREKKEP}" stroke-width="4" fill="none"/>'
        )
    return out


def bas(cx, cy, s, **k):
    return f'<g transform="translate({cx - 100 * s:.2f} {cy - 100 * s:.2f}) scale({s})">{petals("p", True)}{yuz(**k)}</g>'


def sap(cx, ust, alt, s):
    return (
        f'<path d="M{cx} {ust} C{cx - 5} {ust + (alt - ust) * 0.4:.0f} {cx + 6} {ust + (alt - ust) * 0.75:.0f} {cx} {alt}" '
        f'stroke="#12B3AE" stroke-width="{11 * s:.1f}" fill="none" stroke-linecap="round"/>'
        + leaf(round(cx + 26 * s, 1), round(alt - 30 * s, 1), round(30 * s, 1), round(13 * s, 1), -28)
        + leaf(round(cx - 24 * s, 1), round(alt - 20 * s, 1), round(26 * s, 1), round(11 * s, 1), 30, True)
    )


def kol(x1, y1, x2, y2, bukum=0):
    """Saptan çıkan kol (ince sap) ve yaprak el."""
    mx, my = (x1 + x2) / 2, (y1 + y2) / 2 + bukum
    return (
        f'<path d="M{x1} {y1} Q{mx:.0f} {my:.0f} {x2} {y2}" stroke="#12B3AE" stroke-width="6" fill="none" stroke-linecap="round"/>'
        f'<circle cx="{x2}" cy="{y2}" r="7.5" fill="url(#td)"/><circle cx="{x2 - 2.5}" cy="{y2 - 2.5}" r="2.4" fill="#FFFFFF" fill-opacity="0.6"/>'
    )


# ---------------------------------------------------------------- süsler
def kelebek(x, y, renk1, renk2, aci=0):
    return (
        f'<g transform="rotate({aci} {x} {y})">'
        f'<ellipse cx="{x - 6}" cy="{y - 4}" rx="7" ry="9" transform="rotate(-25 {x - 6} {y - 4})" fill="{renk1}"/>'
        f'<ellipse cx="{x + 6}" cy="{y - 4}" rx="7" ry="9" transform="rotate(25 {x + 6} {y - 4})" fill="{renk1}"/>'
        f'<ellipse cx="{x - 5}" cy="{y + 6}" rx="5" ry="6" fill="{renk2}"/><ellipse cx="{x + 5}" cy="{y + 6}" rx="5" ry="6" fill="{renk2}"/>'
        f'<rect x="{x - 1.5}" y="{y - 9}" width="3" height="20" rx="1.5" fill="{MUREKKEP}"/>'
        f'<path d="M{x} {y - 9} Q{x - 4} {y - 16} {x - 7} {y - 15} M{x} {y - 9} Q{x + 4} {y - 16} {x + 7} {y - 15}" stroke="{MUREKKEP}" stroke-width="1.4" fill="none" stroke-linecap="round"/></g>'
    )


def kus(x, y, renk="#27D6CE"):
    return (
        f'<ellipse cx="{x}" cy="{y}" rx="9" ry="7" fill="{renk}"/><circle cx="{x + 7}" cy="{y - 4}" r="5" fill="{renk}"/>'
        f'<path d="M{x + 11} {y - 4} L{x + 16} {y - 2.5} L{x + 11} {y - 1} Z" fill="#F3AA25"/><circle cx="{x + 8.5}" cy="{y - 5}" r="1.3" fill="{INK}"/>'
        f'<path d="M{x - 4} {y - 2} Q{x - 2} {y - 12} {x + 3} {y - 4}" fill="#FFFFFF" fill-opacity="0.7"/>'
        f'<path d="M{x - 8} {y + 1} L{x - 15} {y - 3} L{x - 13} {y + 4} Z" fill="{renk}"/>'
    )


def balon_kutu(x, y, w, h, kuyruk_x, kuyruk_sol=True, renk="#FFFFFF"):
    k = -10 if kuyruk_sol else 10
    return (
        f'<rect x="{x}" y="{y + 2}" width="{w}" height="{h}" rx="{h / 2}" fill="{MUREKKEP}" fill-opacity="0.08"/>'
        f'<path d="M{kuyruk_x} {y + h - 2} L{kuyruk_x + k} {y + h + 11} L{kuyruk_x + k * 1.6:.0f} {y + h - 2} Z" fill="{renk}"/>'
        f'<rect x="{x}" y="{y}" width="{w}" height="{h}" rx="{h / 2}" fill="{renk}"/>'
    )


def yildiz(cx, cy, r, renk="#FFD23F", kenar="#F3AA25"):
    nok = []
    for i in range(10):
        a = math.radians(-90 + i * 36)
        q = r if i % 2 == 0 else r * 0.45
        nok.append(f"{cx + q * math.cos(a):.1f} {cy + q * math.sin(a):.1f}")
    return f'<path d="M{" L".join(nok)} Z" fill="{renk}" stroke="{kenar}" stroke-width="1" stroke-linejoin="round"/>'


def kup(x, y, a, harf, renk):
    return (
        f'<rect x="{x}" y="{y + 3}" width="{a}" height="{a}" rx="5" fill="{MUREKKEP}" fill-opacity="0.12"/>'
        f'<rect x="{x}" y="{y}" width="{a}" height="{a}" rx="5" fill="url(#{renk})"/>'
        f'<rect x="{x + 3}" y="{y + 3}" width="{a * 0.4:.0f}" height="4" rx="2" fill="#FFFFFF" fill-opacity="0.55"/>'
        f'<text x="{x + a / 2}" y="{y + a * 0.72:.1f}" text-anchor="middle" font-family="{YAZI}" font-weight="800" font-size="{a * 0.62:.0f}" fill="{MUREKKEP}">{harf}</text>'
    )


def kitap(x, y, w, h, renk):
    return (
        f'<rect x="{x}" y="{y}" width="{w}" height="{h}" rx="3" fill="{renk}"/>'
        f'<rect x="{x + 4}" y="{y + 2}" width="{w - 8}" height="{h - 4}" rx="1.5" fill="#FFFFFF" fill-opacity="0.85"/>'
        f'<rect x="{x}" y="{y}" width="{w}" height="{h * 0.45:.1f}" rx="3" fill="{renk}"/>'
    )


def nota(x, y, renk):
    return (
        f'<ellipse cx="{x}" cy="{y}" rx="5.5" ry="4.2" transform="rotate(-20 {x} {y})" fill="{renk}"/>'
        f'<path d="M{x + 5} {y - 1} V{y - 19} L{x + 13} {y - 15}" stroke="{renk}" stroke-width="2.6" fill="none" stroke-linecap="round" stroke-linejoin="round"/>'
    )


# ---------------------------------------------------------------- KEŞFET
def kesfet():
    cx, cy, s = 150, 108, 0.46
    out = '<circle cx="62" cy="58" r="20" fill="#FFE680" fill-opacity="0.9"/>'
    out += tree(46, 222, 108, 66) + tree(256, 218, 96, 58, "p")
    out += mini(40, 168, 7, "h") + mini(262, 176, 6)
    # çimenli tepe
    out += '<path d="M-10 300 L-10 236 Q70 196 150 206 Q232 196 310 232 L310 300 Z" fill="url(#cimen)"/>'
    out += '<path d="M30 226 Q90 206 150 210" stroke="#FFFFFF" stroke-opacity="0.5" stroke-width="5" fill="none" stroke-linecap="round"/>'
    # toprakta fide
    out += '<ellipse cx="226" cy="246" rx="22" ry="7" fill="#C98A5B"/><ellipse cx="226" cy="244" rx="20" ry="5.5" fill="url(#soil)"/>'
    out += '<path d="M226 244 C226 236 225 230 227 222" stroke="#12B3AE" stroke-width="3.5" fill="none" stroke-linecap="round"/>'
    out += leaf(237, 218, 11, 5, -30) + leaf(216, 222, 10, 4.5, 28, True)
    # çiçek: sap, kollar, baş, kaşif şapkası
    out += sap(cx, cy + 30, 238, s)
    out += kol(cx - 2, 178, 108, 168, -6)
    out += kol(cx + 2, 172, 196, 150, -10)
    # büyüteç (sağ elde)
    out += '<path d="M198 152 L210 136" stroke="#8A5A33" stroke-width="6" stroke-linecap="round"/>'
    out += f'<circle cx="220" cy="122" r="17" fill="#D8F7F3" fill-opacity="0.85" stroke="{MUREKKEP}" stroke-width="5"/>'
    out += '<path d="M211 114 Q215 108 222 108" stroke="#FFFFFF" stroke-width="3.5" fill="none" stroke-linecap="round"/>'
    out += bas(cx, cy, s, goz_kirp=True)
    out += (
        f'<g transform="rotate(-8 {cx} {cy - 32})">'
        f'<ellipse cx="{cx}" cy="{cy - 30}" rx="44" ry="9" fill="#C9954F"/>'
        f'<path d="M{cx - 30} {cy - 31} Q{cx - 30} {cy - 66} {cx} {cy - 66} Q{cx + 30} {cy - 66} {cx + 30} {cy - 31} Z" fill="url(#sapka)"/>'
        f'<rect x="{cx - 30}" y="{cy - 40}" width="60" height="8" fill="#EB668E"/>'
        f'<ellipse cx="{cx - 12}" cy="{cy - 56}" rx="9" ry="4" transform="rotate(-25 {cx - 12} {cy - 56})" fill="#FFFFFF" fill-opacity="0.55"/></g>'
    )
    # harita (sol altta)
    out += (
        '<g transform="rotate(-10 58 262)"><path d="M22 244 L46 238 L70 246 L94 240 L94 280 L70 286 L46 278 L22 284 Z" fill="url(#kagit)" stroke="#D9A562" stroke-width="1.5"/>'
        '<path d="M46 238 V278 M70 246 V286" stroke="#D9A562" stroke-width="1.2"/>'
        '<path d="M30 274 Q44 252 58 266 T86 252" stroke="#EB668E" stroke-width="2.4" stroke-dasharray="4 3" fill="none"/>'
        f'<path d="M82 248 L90 256 M90 248 L82 256" stroke="{MUREKKEP}" stroke-width="2.6" stroke-linecap="round"/></g>'
    )
    # pusula (sağ altta)
    out += (
        f'<circle cx="262" cy="270" r="19" fill="#F3AA25"/><circle cx="262" cy="270" r="15" fill="#FFFFFF"/>'
        f'<path d="M262 257 L266 270 L262 270 Z" fill="#EB668E"/><path d="M262 257 L258 270 L262 270 Z" fill="#D9507C"/>'
        f'<path d="M262 283 L266 270 L262 270 Z" fill="#46636C"/><path d="M262 283 L258 270 L262 270 Z" fill="{MUREKKEP}"/>'
        f'<circle cx="262" cy="270" r="2.6" fill="#FFD23F"/>'
    )
    out += kelebek(98, 86, "#F498B6", "#EB668E", -15) + kelebek(250, 92, "#FFE680", "#F3AA25", 12)
    out += kus(206, 50)
    out += sparkle(120, 40, 8, "#FFD23F") + sparkle(278, 140, 6, "#F498B6") + sparkle(20, 120, 6, "#27D6CE") + sparkle(184, 200, 5, "#FFD23F")
    return out


# ---------------------------------------------------------------- ÖĞREN
def ogren():
    cx, cy, s = 150, 118, 0.46
    out = ""
    # ampul (sol üst)
    out += (
        '<circle cx="54" cy="62" r="26" fill="#FFE680" fill-opacity="0.35"/>'
        '<path d="M54 42 C40 42 34 54 38 64 C41 71 46 73 46 80 H62 C62 73 67 71 70 64 C74 54 68 42 54 42 Z" fill="url(#hd)"/>'
        '<rect x="46" y="80" width="16" height="9" rx="3" fill="#46636C"/><rect x="48" y="89" width="12" height="4" rx="2" fill="#46636C"/>'
        '<path d="M46 52 Q50 47 56 47" stroke="#FFFFFF" stroke-width="3" fill="none" stroke-linecap="round"/>'
        '<path d="M54 30 V22 M30 48 L24 44 M78 48 L84 44" stroke="#F3AA25" stroke-width="3" stroke-linecap="round"/>'
    )
    # yıldızlı konuşma balonu (sağ üst)
    out += balon_kutu(200, 34, 76, 30, 216)
    out += yildiz(219, 49, 8) + yildiz(238, 49, 8) + yildiz(257, 49, 8)
    # çiçek
    out += sap(cx, cy + 30, 250, s)
    out += bas(cx, cy, s, gozluk=True, agiz_acik=False)
    # kep
    out += (
        f'<path d="M{cx - 24} {cy - 48} L{cx - 24} {cy - 38} Q{cx} {cy - 30} {cx + 24} {cy - 38} L{cx + 24} {cy - 48} Z" fill="{MUREKKEP}"/>'
        f'<path d="M{cx} {cy - 72} L{cx + 46} {cy - 56} L{cx} {cy - 42} L{cx - 46} {cy - 56} Z" fill="#24505C"/>'
        f'<path d="M{cx} {cy - 72} L{cx + 46} {cy - 56} L{cx} {cy - 60} Z" fill="#FFFFFF" fill-opacity="0.12"/>'
        f'<circle cx="{cx}" cy="{cy - 57}" r="3" fill="#FFD23F"/>'
        f'<path d="M{cx} {cy - 57} Q{cx + 30} {cy - 54} {cx + 34} {cy - 36}" stroke="#FFD23F" stroke-width="2.6" fill="none"/>'
        f'<path d="M{cx + 30} {cy - 38} L{cx + 38} {cy - 38} L{cx + 36} {cy - 26} L{cx + 32} {cy - 26} Z" fill="#FFD23F"/>'
    )
    # açık kitap (iki elde)
    out += kol(cx - 2, 190, 118, 182, 4) + kol(cx + 2, 190, 182, 182, 4)
    out += (
        f'<path d="M{cx} 178 Q{cx - 20} 168 {cx - 42} 172 L{cx - 42} 204 Q{cx - 20} 200 {cx} 210 Z" fill="#FFFFFF" stroke="#EB668E" stroke-width="3"/>'
        f'<path d="M{cx} 178 Q{cx + 20} 168 {cx + 42} 172 L{cx + 42} 204 Q{cx + 20} 200 {cx} 210 Z" fill="#FFF6E0" stroke="#EB668E" stroke-width="3"/>'
        f'<path d="M{cx - 34} 182 H{cx - 10} M{cx - 34} 190 H{cx - 10} M{cx - 34} 198 H{cx - 16} M{cx + 10} 182 H{cx + 34} M{cx + 10} 190 H{cx + 34} M{cx + 10} 198 H{cx + 28}" stroke="#46636C" stroke-opacity="0.45" stroke-width="2.4" stroke-linecap="round"/>'
    )
    # A / 1 / 3 küpleri (sol)
    out += kup(24, 204, 26, "A", "pl") + kup(54, 208, 22, "1", "tl") + kup(28, 178, 22, "3", "hl")
    # kitap yığını + elma (sol alt)
    out += kitap(26, 262, 70, 13, "#EB668E") + kitap(32, 249, 60, 13, "#27D6CE") + kitap(24, 236, 66, 13, "#FFD23F")
    out += '<circle cx="88" cy="225" r="11" fill="url(#elma)"/><path d="M88 215 Q90 209 94 207" stroke="#8A5A33" stroke-width="2.4" fill="none" stroke-linecap="round"/>'
    out += leaf(95, 211, 6, 3, -30) + '<ellipse cx="84" cy="220" rx="3.5" ry="2" fill="#FFFFFF" fill-opacity="0.6"/>'
    # kalem
    out += (
        '<g transform="rotate(-35 118 262)"><rect x="96" y="257" width="44" height="10" rx="2" fill="#FFD23F"/>'
        '<path d="M140 257 L152 262 L140 267 Z" fill="#FFF1DC"/><path d="M148 260.3 L152 262 L148 263.7 Z" fill="#173F4A"/>'
        '<rect x="90" y="257" width="8" height="10" rx="2" fill="#EB668E"/></g>'
    )
    # telefon ve küçük çiçek (sağ alt)
    out += (
        f'<g transform="rotate(10 246 238)"><rect x="222" y="196" width="48" height="84" rx="10" fill="{MUREKKEP}"/>'
        '<rect x="226" y="204" width="40" height="68" rx="6" fill="#FFE9EF"/>'
        '<rect x="232" y="258" width="28" height="8" rx="4" fill="url(#hd)"/>'
        f'<g transform="translate(246 228) scale(0.11) translate(-100 -100)">{petals("p", False)}{yuz()}</g></g>'
    )
    # tikli konuşma balonu
    out += (
        '<circle cx="230" cy="140" r="18" fill="url(#td)"/><path d="M220 152 L214 164 L228 156 Z" fill="#12B3AE"/>'
        '<path d="M221 140 L228 147 L240 133" stroke="#FFFFFF" stroke-width="4.5" fill="none" stroke-linecap="round" stroke-linejoin="round"/>'
    )
    out += sparkle(108, 36, 7, "#F498B6") + sparkle(280, 100, 6, "#FFD23F") + sparkle(196, 96, 5, "#27D6CE")
    return out


# ---------------------------------------------------------------- YARAT
def yarat():
    cx, cy, s = 150, 120, 0.46
    out = ""
    # gökkuşağı
    for r, renk in [(118, "#F498B6"), (104, "#FFD23F"), (90, "#7DEDE4"), (76, "#C9B6F2")]:
        out += f'<path d="M{150 - r} 170 A{r} {r} 0 0 1 {150 + r} 170" stroke="{renk}" stroke-width="13" fill="none" stroke-linecap="round" stroke-opacity="0.85"/>'
    # renk dalgaları (alt)
    out += '<path d="M-10 250 Q40 232 90 248 T190 246 T310 240 L310 300 L-10 300 Z" fill="#FBC3D6"/>'
    out += '<path d="M-10 266 Q50 250 110 264 T220 262 T310 258 L310 300 L-10 300 Z" fill="#C6F1E9"/>'
    out += '<path d="M-10 282 Q60 270 130 282 T250 280 T310 276 L310 300 L-10 300 Z" fill="#FFE3A6"/>'
    # çiçek
    out += sap(cx, cy + 30, 254, s)
    out += kol(cx - 3, 186, 86, 140, -18) + kol(cx + 3, 186, 214, 140, -18)
    out += bas(cx, cy, s)
    # fırça (sol el)
    out += (
        '<g transform="rotate(-30 84 128)"><rect x="81" y="104" width="7" height="34" rx="3" fill="#C98B57"/>'
        '<rect x="80" y="98" width="9" height="8" rx="1.5" fill="#AEB8BC"/>'
        '<path d="M80 98 Q84.5 80 89 98 Z" fill="#EB668E"/></g>'
    )
    # kalem (sağ el)
    out += (
        '<g transform="rotate(28 216 128)"><rect x="212" y="98" width="9" height="36" rx="2" fill="#27D6CE"/>'
        '<path d="M212 98 L216.5 86 L221 98 Z" fill="#FFF1DC"/><path d="M215 90 L216.5 86 L218 90 Z" fill="#173F4A"/>'
        '<rect x="212" y="134" width="9" height="6" rx="2" fill="#EB668E"/></g>'
    )
    # palet (sol alt)
    out += (
        '<path d="M24 232 C20 206 50 192 74 200 C96 207 98 226 84 230 C74 233 78 244 70 250 C56 260 28 252 24 232 Z" fill="url(#kagit)" stroke="#D9A562" stroke-width="1.5"/>'
        '<circle cx="42" cy="216" r="6" fill="#EB668E"/><circle cx="60" cy="208" r="6" fill="#FFD23F"/><circle cx="78" cy="214" r="6" fill="#27D6CE"/>'
        '<circle cx="40" cy="236" r="6" fill="#C9B6F2"/><ellipse cx="62" cy="238" rx="5" ry="4" fill="#FFFFFF" stroke="#D9A562" stroke-width="1.2"/>'
    )
    # renkli bloklar (sağ alt)
    out += (
        f'<rect x="226" y="222" width="30" height="30" rx="6" fill="url(#pd)"/><rect x="256" y="230" width="24" height="22" rx="5" fill="url(#hd)"/>'
        f'<rect x="238" y="198" width="26" height="24" rx="5" fill="url(#td)"/>'
        f'<rect x="230" y="226" width="12" height="4" rx="2" fill="#FFFFFF" fill-opacity="0.5"/><rect x="242" y="202" width="10" height="4" rx="2" fill="#FFFFFF" fill-opacity="0.5"/>'
    )
    # konuşma balonu (sağ üst) ve notalar
    out += balon_kutu(212, 30, 70, 30, 226)
    out += (
        '<circle cx="232" cy="45" r="4" fill="#EB668E"/><circle cx="247" cy="45" r="4" fill="#FFD23F"/><circle cx="262" cy="45" r="4" fill="#27D6CE"/>'
    )
    out += nota(40, 80, "#EB668E") + nota(70, 44, "#12B3AE") + nota(270, 112, "#F3AA25") + nota(118, 30, "#D9507C")
    out += sparkle(196, 90, 6, "#FFD23F") + sparkle(28, 150, 6, "#F498B6") + sparkle(284, 180, 5, "#27D6CE")
    return out


# ---------------------------------------------------------------- TAM ÇİÇEK (uygulama "Kendi yolunu seç")
def sivri_yaprak(x, y, uzun, gen, aci, acik=False, ayna=False):
    """Saptan (x, y) çıkan, ucu sivri yaprak; `aci` derece (0 = sağa, negatif = yukarı)."""
    renk = "#7DEDE4" if acik else "url(#lf)"
    return (
        f'<g transform="translate({x} {y}){" scale(-1 1)" if ayna else ""} rotate({aci})">'
        f'<path d="M0 0 Q{uzun * 0.45:.1f} {-gen:.1f} {uzun} 0 Q{uzun * 0.45:.1f} {gen:.1f} 0 0 Z" fill="{renk}"/>'
        f'<path d="M3 0 Q{uzun * 0.5:.1f} -1.5 {uzun - 6} 0" stroke="#12B3AE" stroke-opacity="0.55" stroke-width="2" fill="none" stroke-linecap="round"/>'
        f'<path d="M{uzun * 0.22:.1f} {-gen * 0.45:.1f} Q{uzun * 0.45:.1f} {-gen * 0.75:.1f} {uzun * 0.7:.1f} {-gen * 0.4:.1f}" stroke="#FFFFFF" stroke-opacity="0.6" stroke-width="3" fill="none" stroke-linecap="round"/></g>'
    )


def cicek_tam():
    cx, cy, s = 120, 86, 0.6
    out = '<ellipse cx="120" cy="222" rx="70" ry="12" fill="#45DBD1" fill-opacity="0.35"/>'
    out += '<path d="M62 222 Q120 198 178 222 Z" fill="url(#cimen)"/>'
    out += (
        f'<path d="M{cx} {cy + 38} C{cx - 4} 150 {cx + 5} 185 {cx} 216" stroke="#12B3AE" stroke-width="9" fill="none" stroke-linecap="round"/>'
    )
    # sapın iki yanında yukarı bakan iki büyük yaprak, altta iki küçük
    out += sivri_yaprak(cx + 2, 168, 58, 17, -32) + sivri_yaprak(cx - 2, 168, 58, 17, -32, True, True)
    out += sivri_yaprak(cx + 1, 200, 34, 10, -18, True) + sivri_yaprak(cx - 1, 204, 30, 9, -15, False, True)
    out += bas(cx, cy, s)
    out += sparkle(40, 60, 9, "#FFD23F") + sparkle(204, 46, 7, "#F498B6") + sparkle(210, 160, 6, "#27D6CE") + sparkle(30, 170, 6, "#F498B6")
    return out


os.makedirs(HEDEF, exist_ok=True)
with open(os.path.join(HEDEF, "cicek-tam.svg"), "w", encoding="utf-8") as f:
    f.write(svg(cicek_tam(), 240, 240))
for ad, govde in (("kesfet", kesfet()), ("ogren", ogren()), ("yarat", yarat())):
    with open(os.path.join(HEDEF, f"{ad}.svg"), "w", encoding="utf-8") as f:
        f.write(svg(govde))
print("tamam")

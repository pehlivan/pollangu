# Pollangu uygulama simgesi çizimleri. Kullanım (mobil/ içinde): python3 kaynak/uret.py kaynak
import math, sys, os
out = sys.argv[1]

DEFS = '''
    <linearGradient id="zemin" x1="0" y1="0" x2="0.35" y2="1">
      <stop offset="0" stop-color="#fde68a"/>
      <stop offset="0.38" stop-color="#fcc7a1"/>
      <stop offset="0.68" stop-color="#8fe3c6"/>
      <stop offset="1" stop-color="#19d4c6"/>
    </linearGradient>
    <radialGradient id="seftali" cx="0.95" cy="0.05" r="0.6">
      <stop offset="0" stop-color="#fba79a" stop-opacity="0.85"/>
      <stop offset="1" stop-color="#fba79a" stop-opacity="0"/>
    </radialGradient>
    <radialGradient id="camgobegi" cx="0.02" cy="1" r="0.55">
      <stop offset="0" stop-color="#22d3ee" stop-opacity="0.9"/>
      <stop offset="1" stop-color="#22d3ee" stop-opacity="0"/>
    </radialGradient>
    <radialGradient id="koyu" cx="0.5" cy="0.15" r="0.95">
      <stop offset="0" stop-color="#e2557f"/>
      <stop offset="0.65" stop-color="#f06f97"/>
      <stop offset="1" stop-color="#f68fb0"/>
    </radialGradient>
    <radialGradient id="acik" cx="0.5" cy="0.15" r="0.95">
      <stop offset="0" stop-color="#ee86a8"/>
      <stop offset="0.65" stop-color="#f7a3be"/>
      <stop offset="1" stop-color="#fbbfd2"/>
    </radialGradient>
    <linearGradient id="parilti" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stop-color="#fff" stop-opacity="0.75"/>
      <stop offset="1" stop-color="#fff" stop-opacity="0"/>
    </linearGradient>
    <radialGradient id="yuz" cx="0.4" cy="0.32" r="0.75">
      <stop offset="0" stop-color="#fff27e"/>
      <stop offset="0.55" stop-color="#ffd43f"/>
      <stop offset="1" stop-color="#f4a321"/>
    </radialGradient>
    <filter id="golge" x="-30%" y="-30%" width="160%" height="160%">
      <feGaussianBlur stdDeviation="14"/>
    </filter>
    <filter id="yumusak" x="-30%" y="-30%" width="160%" height="160%">
      <feGaussianBlur stdDeviation="6"/>
    </filter>
    <clipPath id="agiz"><path d="M -96 88 C -66 160, 66 160, 96 88 C 42 108, -42 108, -96 88 Z"/></clipPath>
'''

def yaprak(aci, tur):
    g = "koyu" if tur == "k" else "acik"
    ic = "#ec6a92" if tur == "k" else "#f493b2"
    damar = "#d9497a" if tur == "k" else "#e8779c"
    r = math.radians(aci)
    # Işık sol üstten: parıltı yaprağın kendi sol üst köşesinde (döndürülmeden).
    cx, cy = 372 * math.sin(r), -372 * math.cos(r)
    return f'''
      <g>
        <g transform="rotate({aci})">
          <ellipse cx="0" cy="-372" rx="168" ry="182" fill="url(#{g})"/>
          <ellipse cx="0" cy="-352" rx="138" ry="146" fill="{ic}" opacity="0.5"/>
          <line x1="0" y1="-292" x2="0" y2="-372" stroke="{damar}" stroke-width="9" stroke-linecap="round" opacity="0.75"/>
        </g>
        <ellipse cx="{cx-58:.0f}" cy="{cy-70:.0f}" rx="62" ry="34" transform="rotate(-35 {cx-58:.0f} {cy-70:.0f})" fill="url(#parilti)" opacity="0.8"/>
      </g>'''

def cicek():
    s = ''
    for a in (0, 90, 180, 270): s += yaprak(a, "k")
    for a in (45, 135, 225, 315): s += yaprak(a, "a")
    s += '''
      <circle cx="0" cy="16" r="298" fill="#c43c6a" opacity="0.35" filter="url(#golge)"/>
      <circle r="292" fill="url(#yuz)"/>
      <ellipse cx="-118" cy="-176" rx="118" ry="62" transform="rotate(-32 -118 -176)" fill="url(#parilti)"/>
      <circle cx="-210" cy="-80" r="16" fill="#fff" opacity="0.55"/>
      <ellipse cx="-104" cy="-28" rx="54" ry="64" fill="#2a2328"/>
      <ellipse cx="104" cy="-28" rx="54" ry="64" fill="#2a2328"/>
      <circle cx="-86" cy="-50" r="19" fill="#fff"/><circle cx="-122" cy="-4" r="8" fill="#fff"/>
      <circle cx="122" cy="-50" r="19" fill="#fff"/><circle cx="86" cy="-4" r="8" fill="#fff"/>
      <ellipse cx="-198" cy="66" rx="66" ry="40" fill="#f47c74" opacity="0.75" filter="url(#yumusak)"/>
      <ellipse cx="198" cy="66" rx="66" ry="40" fill="#f47c74" opacity="0.75" filter="url(#yumusak)"/>
      <path d="M -96 88 C -66 160, 66 160, 96 88 C 42 108, -42 108, -96 88 Z" fill="#2a2328"/>
      <g clip-path="url(#agiz)"><ellipse cx="0" cy="150" rx="52" ry="30" fill="#f2788c"/></g>'''
    return s

def yildiz(x, y, r, renk="#fff", op=0.9):
    k = r * 0.28
    return (f'<path d="M {x} {y-r} Q {x+k} {y-k} {x+r} {y} Q {x+k} {y+k} {x} {y+r} '
            f'Q {x-k} {y+k} {x-r} {y} Q {x-k} {y-k} {x} {y-r} Z" fill="{renk}" opacity="{op}"/>')

def zemin():
    s = '<rect width="1024" height="1024" fill="url(#zemin)"/>'
    s += '<rect width="1024" height="1024" fill="url(#seftali)"/><rect width="1024" height="1024" fill="url(#camgobegi)"/>'
    # ışık hüzmeleri
    for i in range(12):
        a = math.radians(i * 30 + 8)
        b = math.radians(i * 30 + 18)
        p = f"512,512 {512+900*math.cos(a):.0f},{512+900*math.sin(a):.0f} {512+900*math.cos(b):.0f},{512+900*math.sin(b):.0f}"
        s += f'<polygon points="{p}" fill="#fff" opacity="0.10"/>'
    s += yildiz(110, 150, 26) + yildiz(930, 330, 22, "#fff6be") + yildiz(70, 640, 18, "#fff6be") + yildiz(900, 900, 24)
    s += '<circle cx="190" cy="80" r="9" fill="#fff" opacity="0.8"/><circle cx="960" cy="610" r="8" fill="#fff" opacity="0.7"/>'
    s += '<circle cx="80" cy="880" r="10" fill="#fff" opacity="0.6"/><circle cx="840" cy="60" r="7" fill="#fff" opacity="0.8"/>'
    return s

def svg(govde, aciklama):
    return f'''<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1024 1024" width="1024" height="1024">
  <!-- {aciklama} (mobil/kaynak/referans-magaza-simgesi.jpg tarzında) -->
  <defs>{DEFS}  </defs>
{govde}
</svg>
'''

kare = '<clipPath id="kare"><rect width="1024" height="1024"/></clipPath>'
tam = svg(zemin() + f'<g transform="translate(512 512)">{cicek()}</g>', "Pollangu uygulama simgesi: kareyi dolduran parlak gülen çiçek yüzü")
onplan = svg(f'<g transform="translate(512 512) scale(0.6)">{cicek()}</g>', "Uyarlanabilir simge ön planı: yalnız çiçek")
zem = svg(zemin(), "Uyarlanabilir simge zemini: sarıdan turkuaza geçiş, ışıltılar")
for ad, icerik in (("simge.svg", tam), ("simge-onplan.svg", onplan), ("simge-zemin.svg", zem)):
    open(os.path.join(out, ad), "w").write(icerik)

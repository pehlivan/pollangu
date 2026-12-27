# Pollangu yeni görünüm 2: avatar, seviye, rozet, menü ve Vızı SVG üreticisi
import math, os, sys
OUT = sys.argv[1] if len(sys.argv) > 1 else 'svg'
os.makedirs(OUT, exist_ok=True)

INK = '#2A2328'
NAVY = '#2E3A59'

GRAD = {
 'pd': ('#F68BAD', '#EB668E', '#D9507C'),  # pembe koyu yaprak
 'pl': ('#FBC3D6', '#F498B6', '#EA7FA2'),  # pembe açık yaprak
 'td': ('#8EF0E8', '#27D6CE', '#12B3AE'),  # turkuaz
 'tl': ('#C9FAF5', '#7DEDE4', '#3ADDD4'),
 'hd': ('#FFE680', '#FFD23F', '#F3AA25'),  # bal
 'hl': ('#FFF3B8', '#FFE680', '#FFD23F'),
 'gd': ('#E4E8EA', '#C9D0D3', '#AEB8BC'),  # gri (kilitli)
 'gl': ('#F2F4F5', '#DDE2E4', '#C6CDD0'),
}
def defs(extra=''):
    g = ''.join(f'<radialGradient id="{k}" cx="0.38" cy="0.32" r="0.75"><stop offset="0" stop-color="{a}"/><stop offset="0.6" stop-color="{b}"/><stop offset="1" stop-color="{c}"/></radialGradient>' for k, (a, b, c) in GRAD.items())
    g += '<radialGradient id="fc" cx="0.4" cy="0.3" r="0.8"><stop offset="0" stop-color="#FFF3A6"/><stop offset="0.45" stop-color="#FFDE52"/><stop offset="0.85" stop-color="#FCC53A"/><stop offset="1" stop-color="#F3AA25"/></radialGradient>'
    g += '<linearGradient id="lf" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#7DEDE4"/><stop offset="1" stop-color="#12B3AE"/></linearGradient>'
    g += '<linearGradient id="soil" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#F3C7A0"/><stop offset="1" stop-color="#D99A6C"/></linearGradient>'
    g += '<linearGradient id="seed" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#D79A62"/><stop offset="1" stop-color="#9C5E33"/></linearGradient>'
    g += '<linearGradient id="trunk" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#C98B57"/><stop offset="1" stop-color="#A5683C"/></linearGradient>'
    g += '<linearGradient id="orange" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#FFB25E"/><stop offset="1" stop-color="#F57E2E"/></linearGradient>'
    g += '<linearGradient id="disc" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#FFFFFF"/><stop offset="1" stop-color="#FFF1DC"/></linearGradient>'
    return f'<defs>{g}{extra}</defs>'

def svg(body, vb='0 0 200 200', w=200, h=200, extra=''):
    return f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="{vb}" width="{w}" height="{h}">{defs(extra)}{body}</svg>'

def gloss(cx, cy, r, op=0.55):
    gx, gy = cx - r * 0.38, cy - r * 0.42
    return f'<ellipse cx="{gx:.1f}" cy="{gy:.1f}" rx="{r*0.36:.1f}" ry="{r*0.17:.1f}" transform="rotate(-35 {gx:.1f} {gy:.1f})" fill="#FFFFFF" fill-opacity="{op}"/>'

def petals(col='p', veins=True):
    """Logodaki 8 yapraklı çiçek, merkez 100,100 koordinatlarında."""
    out = []
    for a in [0, 90, 180, 270, 45, 135, 225, 315]:
        dark = a % 90 == 0
        r = 35 if dark else 33
        d = 68 if dark else 64
        cx = 100 + d * math.sin(math.radians(a)); cy = 100 - d * math.cos(math.radians(a))
        out.append(f'<circle cx="{cx:.1f}" cy="{cy:.1f}" r="{r}" fill="url(#{col}{"d" if dark else "l"})"/>')
        out.append(gloss(cx, cy, r))
    if veins:
        vc = {'p': '#D9487A', 't': '#0C8E8C', 'h': '#DB8F12', 'g': '#8A979C'}[col]
        for a in range(0, 360, 45):
            x1 = 100 + 54 * math.sin(math.radians(a)); y1 = 100 - 54 * math.cos(math.radians(a))
            x2 = 100 + 82 * math.sin(math.radians(a)); y2 = 100 - 82 * math.cos(math.radians(a))
            out.append(f'<line x1="{x1:.1f}" y1="{y1:.1f}" x2="{x2:.1f}" y2="{y2:.1f}" stroke="{vc}" stroke-opacity="0.3" stroke-width="1.6" stroke-linecap="round"/>')
    return ''.join(out)

CENTER = ('<circle cx="100" cy="100" r="58" fill="#E59A1F" fill-opacity="0.25"/><circle cx="100" cy="98" r="57" fill="url(#fc)"/>'
          '<ellipse cx="78" cy="64" rx="22" ry="10" transform="rotate(-25 78 64)" fill="#FFFFFF" fill-opacity="0.6"/>')
FACE = CENTER + (
 f'<ellipse cx="79" cy="94" rx="11" ry="12.5" fill="{INK}"/><ellipse cx="121" cy="94" rx="11" ry="12.5" fill="{INK}"/>'
 '<circle cx="83" cy="89" r="4.4" fill="#FFFFFF"/><circle cx="75.5" cy="100" r="2" fill="#FFFFFF"/>'
 '<circle cx="125" cy="89" r="4.4" fill="#FFFFFF"/><circle cx="117.5" cy="100" r="2" fill="#FFFFFF"/>'
 '<ellipse cx="63" cy="113" rx="12" ry="6.5" fill="#F58A6E" fill-opacity="0.55"/><ellipse cx="137" cy="113" rx="12" ry="6.5" fill="#F58A6E" fill-opacity="0.55"/>'
 f'<path d="M84 115 Q100 121 116 115 Q113 131 100 131 Q87 131 84 115 Z" fill="{INK}"/>'
 '<path d="M92 127 Q100 122 108 127 Q105 131 100 131 Q95 131 92 127 Z" fill="#F2788C"/>')

def flower(cx, cy, s, face=True, col='p', veins=True):
    return f'<g transform="translate({cx-100*s:.2f} {cy-100*s:.2f}) scale({s})">{petals(col, veins)}{FACE if face else CENTER}</g>'

def mini(cx, cy, r, col='p', centre='#FFD23F'):
    """Küçük 8 yapraklı çiçek (rozet ve süs için)."""
    out = []
    for a in range(0, 360, 45):
        dark = (a // 45) % 2 == 0
        px = cx + r * 0.62 * math.sin(math.radians(a)); py = cy - r * 0.62 * math.cos(math.radians(a))
        out.append(f'<circle cx="{px:.1f}" cy="{py:.1f}" r="{r*0.38:.1f}" fill="url(#{col}{"d" if dark else "l"})"/>')
    out.append(f'<circle cx="{cx}" cy="{cy}" r="{r*0.42:.1f}" fill="url(#fc)"/>')
    out.append(f'<circle cx="{cx-r*0.14:.1f}" cy="{cy-r*0.16:.1f}" r="{r*0.12:.1f}" fill="#FFFFFF" fill-opacity="0.7"/>')
    return ''.join(out)

def leaf(cx, cy, rx, ry, rot, light=False):
    g = '#7DEDE4' if light else 'url(#lf)'
    return (f'<ellipse cx="{cx}" cy="{cy}" rx="{rx}" ry="{ry}" transform="rotate({rot} {cx} {cy})" fill="{g}"/>'
            f'<ellipse cx="{cx-rx*0.25:.1f}" cy="{cy-ry*0.35:.1f}" rx="{rx*0.4:.1f}" ry="{ry*0.22:.1f}" transform="rotate({rot} {cx} {cy})" fill="#FFFFFF" fill-opacity="0.45"/>')

# ------------------------------------------------------------------ AVATARLAR
HX, HY, HS = 100, 84, 0.46     # baş merkezi ve ölçek
EYE_L, EYE_R, EYE_Y = 90.3, 109.7, 81.2

def stem():
    return ('<path d="M100 118 C100 140 98 160 100 200" stroke="#12B3AE" stroke-width="8" fill="none" stroke-linecap="round"/>'
            + leaf(118, 160, 17, 8, -28) + leaf(83, 172, 15, 7, 30, True))

def glasses(col=NAVY, round_=True):
    return (f'<circle cx="{EYE_L}" cy="{EYE_Y}" r="8.6" fill="#FFFFFF" fill-opacity="0.1" stroke="{col}" stroke-width="2.4"/>'
            f'<circle cx="{EYE_R}" cy="{EYE_Y}" r="8.6" fill="#FFFFFF" fill-opacity="0.1" stroke="{col}" stroke-width="2.4"/>'
            f'<path d="M98.2 80 Q100 77.5 101.8 80" stroke="{col}" stroke-width="2.2" fill="none"/>')

def headphones(band='#12B3AE', cup=NAVY, pad='#7DEDE4'):
    return (f'<path d="M68 86 C66 46 134 46 132 86" stroke="{band}" stroke-width="6" fill="none" stroke-linecap="round"/>'
            f'<rect x="60" y="76" width="15" height="24" rx="7" fill="{cup}"/><rect x="125" y="76" width="15" height="24" rx="7" fill="{cup}"/>'
            f'<rect x="64" y="80" width="5" height="16" rx="2.5" fill="{pad}"/><rect x="131" y="80" width="5" height="16" rx="2.5" fill="{pad}"/>')

def sparkle(x, y, r, col='#FFD23F'):
    return f'<path d="M{x} {y-r} Q{x+r*0.18} {y-r*0.18} {x+r} {y} Q{x+r*0.18} {y+r*0.18} {x} {y+r} Q{x-r*0.18} {y+r*0.18} {x-r} {y} Q{x-r*0.18} {y-r*0.18} {x} {y-r} Z" fill="{col}"/>'

def note(x, y, col):
    return (f'<ellipse cx="{x}" cy="{y}" rx="5" ry="4" transform="rotate(-20 {x} {y})" fill="{col}"/>'
            f'<path d="M{x+4.5} {y-1} V{y-17} L{x+12} {y-13}" stroke="{col}" stroke-width="2.4" fill="none" stroke-linecap="round" stroke-linejoin="round"/>')

ACC = {}
ACC['pollangu'] = ('', '')
ACC['tomurcuk'] = ('', '<path d="M100 40 Q99 30 100 22" stroke="#12B3AE" stroke-width="3.5" fill="none" stroke-linecap="round"/>'
                   + leaf(92, 22, 8, 4.2, -30) + leaf(108, 20, 8, 4.2, 25, True))
ACC['filiz'] = ('', headphones() + sparkle(146, 44, 8) + sparkle(56, 40, 5, '#FFFFFF'))
ACC['bilge'] = ('<path d="M150 196 V132 Q150 122 141 122 Q134 122 134 129" stroke="#A5683C" stroke-width="6" fill="none" stroke-linecap="round"/>',
                glasses('#A5683C') + '<path d="M83 68 Q90 64 96 68" stroke="#FFFFFF" stroke-width="3" fill="none" stroke-linecap="round"/><path d="M104 68 Q110 64 117 68" stroke="#FFFFFF" stroke-width="3" fill="none" stroke-linecap="round"/>')
ACC['ogrenci'] = ('', f'<path d="M100 47 L72 41 L72 33 L100 39 L128 33 L128 41 Z" fill="#22324F"/>'
                  f'<polygon points="64,34 100,20 136,34 100,46" fill="{NAVY}"/><polygon points="74,32 100,22 112,26 86,36" fill="#FFFFFF" fill-opacity="0.18"/>'
                  '<path d="M100 33 L127 38 L127 54" stroke="#FFD23F" stroke-width="2.6" fill="none" stroke-linecap="round"/><circle cx="127" cy="57" r="4" fill="#FFD23F"/>')
ACC['ogretmen'] = ('<rect x="116" y="134" width="34" height="26" rx="4" fill="#12B3AE"/><rect x="119" y="137" width="28" height="20" rx="2" fill="#FFFFFF"/>'
                   '<path d="M133 137 V157" stroke="#7DEDE4" stroke-width="2"/><path d="M122 142 H130 M122 147 H130 M136 142 H144 M136 147 H144" stroke="#C6CDD0" stroke-width="1.8" stroke-linecap="round"/>',
                   glasses())
ACC['doktor'] = ('<path d="M86 122 Q80 150 100 152 Q120 150 114 122" stroke="#46636C" stroke-width="3.2" fill="none"/><circle cx="100" cy="156" r="6" fill="#DDE2E4" stroke="#46636C" stroke-width="2.5"/>',
                 '<path d="M66 60 C70 24 130 24 134 60" stroke="#46636C" stroke-width="4" fill="none" stroke-linecap="round"/>'
                 '<circle cx="100" cy="33" r="11" fill="#DDE2E4" stroke="#8A979C" stroke-width="2"/><circle cx="100" cy="33" r="6" fill="#FFFFFF"/><circle cx="97" cy="30" r="2" fill="#FFFFFF"/>')
ACC['asci'] = ('', '<rect x="78" y="30" width="44" height="17" rx="5" fill="#FFFFFF" stroke="#E6E1DA" stroke-width="1.6"/>'
               '<circle cx="84" cy="26" r="12" fill="#FFFFFF" stroke="#E6E1DA" stroke-width="1.6"/><circle cx="116" cy="26" r="12" fill="#FFFFFF" stroke="#E6E1DA" stroke-width="1.6"/>'
               '<circle cx="100" cy="19" r="15" fill="#FFFFFF" stroke="#E6E1DA" stroke-width="1.6"/><rect x="74" y="27" width="52" height="8" fill="#FFFFFF"/>'
               '<path d="M80 38 H120" stroke="#F498B6" stroke-width="3" stroke-linecap="round"/>')
ACC['muhendis'] = ('', '<path d="M68 46 Q68 16 100 16 Q132 16 132 46 Z" fill="url(#orange)"/><rect x="61" y="43" width="78" height="9" rx="4.5" fill="#F57E2E"/>'
                   '<path d="M100 17 V44" stroke="#FFFFFF" stroke-opacity="0.55" stroke-width="5"/><ellipse cx="84" cy="27" rx="7" ry="3.5" transform="rotate(-30 84 27)" fill="#FFFFFF" fill-opacity="0.5"/>')
ACC['yazilimci'] = ('<rect x="116" y="130" width="42" height="28" rx="4" fill="#2E3A59"/><rect x="119" y="133" width="36" height="22" rx="2" fill="#1F2A44"/>'
                    '<path d="M123 139 H135 M123 144 H143 M123 149 H131" stroke="#3ADDD4" stroke-width="2.2" stroke-linecap="round"/><path d="M139 139 H148" stroke="#F498B6" stroke-width="2.2" stroke-linecap="round"/>'
                    '<path d="M110 158 H164 L160 165 H114 Z" fill="#8A979C"/>', glasses())
ACC['sanatci'] = ('<path d="M150 186 L132 136" stroke="#F3AA25" stroke-width="5" stroke-linecap="round"/><path d="M132 136 L127 122 Q133 120 136 133 Z" fill="#EB668E"/>'
                  '<ellipse cx="56" cy="150" rx="16" ry="12" fill="#FFF1DC" stroke="#E9C9A3" stroke-width="1.5"/><circle cx="50" cy="146" r="3" fill="#EB668E"/><circle cx="58" cy="143" r="3" fill="#27D6CE"/><circle cx="62" cy="152" r="3" fill="#FFD23F"/>',
                  f'<path d="M70 44 Q72 20 104 20 Q134 22 130 40 Q118 48 96 47 Q78 47 70 44 Z" fill="{NAVY}"/><circle cx="104" cy="19" r="4" fill="{NAVY}"/>'
                  '<ellipse cx="90" cy="28" rx="9" ry="3.5" transform="rotate(-12 90 28)" fill="#FFFFFF" fill-opacity="0.22"/>')
ACC['muzisyen'] = ('', headphones('#EB668E', '#D9507C', '#FBC3D6') + note(46, 52, '#12B3AE') + note(148, 42, '#EB668E'))
ACC['sporcu'] = ('<circle cx="150" cy="168" r="14" fill="#FFFFFF" stroke="#2E3A59" stroke-width="2"/><path d="M137 165 Q150 160 163 165 M140 176 Q150 171 160 176 M150 154 V182" stroke="#2E3A59" stroke-width="1.6" fill="none"/>',
                 '<path d="M74 66 Q100 58 126 66 L126 73 Q100 65 74 73 Z" fill="#27D6CE"/><path d="M75 69 Q100 61.5 125 69" stroke="#FFFFFF" stroke-width="1.6" fill="none"/>'
                 '<path d="M126 69 L138 62 L136 74 Z" fill="#12B3AE"/>')
ACC['bahcivan'] = ('<path d="M120 146 H146 L144 168 H122 Z" fill="#27D6CE"/><path d="M146 150 L164 138" stroke="#12B3AE" stroke-width="4" stroke-linecap="round"/>'
                   '<path d="M124 146 Q133 132 142 146" stroke="#12B3AE" stroke-width="3.5" fill="none"/><ellipse cx="128" cy="152" rx="3" ry="6" fill="#FFFFFF" fill-opacity="0.45"/>'
                   '<circle cx="168" cy="140" r="2" fill="#7DEDE4"/><circle cx="171" cy="147" r="1.6" fill="#7DEDE4"/>',
                   '<path d="M78 40 Q80 14 100 14 Q120 14 122 40 Z" fill="#F2C46D"/><path d="M79 34 Q100 28 121 34 L122 40 Q100 34 78 40 Z" fill="#12B3AE"/>'
                   '<ellipse cx="100" cy="42" rx="44" ry="9" fill="#F7D488"/><ellipse cx="100" cy="41" rx="44" ry="9" fill="none" stroke="#E0A94A" stroke-width="1.6"/>'
                   '<ellipse cx="90" cy="22" rx="6" ry="3" transform="rotate(-25 90 22)" fill="#FFFFFF" fill-opacity="0.5"/>')
ACC['pilot'] = ('', f'<path d="M70 42 Q72 18 100 16 Q128 18 130 42 Z" fill="{NAVY}"/><path d="M68 42 H132 Q130 50 100 50 Q70 50 68 42 Z" fill="#1F2A44"/>'
                '<path d="M72 34 H128" stroke="#FFD23F" stroke-width="2.4"/><circle cx="100" cy="28" r="5.5" fill="#FFD23F"/><path d="M92 28 H86 M108 28 H114" stroke="#FFD23F" stroke-width="2.4" stroke-linecap="round"/>')
ACC['astronot'] = ('', '<circle cx="100" cy="84" r="56" fill="#FFFFFF" fill-opacity="0.16" stroke="#FFFFFF" stroke-width="3.5"/>'
                   '<path d="M62 64 A44 44 0 0 1 92 36" stroke="#FFFFFF" stroke-width="5" fill="none" stroke-linecap="round" stroke-opacity="0.85"/>'
                   '<path d="M100 28 V16" stroke="#FFFFFF" stroke-width="3"/><circle cx="100" cy="13" r="5" fill="#EB668E"/>'
                   + sparkle(40, 140, 6, '#FFFFFF') + sparkle(160, 120, 4, '#FFFFFF'))

AVATARS = [  # anahtar, ad, zemin
 ('pollangu', 'Pollangu', '#FFE3EC'), ('tomurcuk', 'Tomurcuk', '#FFF3C4'), ('filiz', 'Filiz', '#D8F7F3'), ('bilge', 'Bilge Çiçek', '#EFE6FF'),
 ('ogrenci', 'Öğrenci', '#DDEBFF'), ('ogretmen', 'Öğretmen', '#FFE9D6'), ('doktor', 'Doktor', '#D8F7F3'), ('asci', 'Aşçı', '#FFF3C4'),
 ('muhendis', 'Mühendis', '#FFEBD2'), ('yazilimci', 'Yazılımcı', '#E3E9FF'), ('sanatci', 'Sanatçı', '#FFE3EC'), ('muzisyen', 'Müzisyen', '#EFE6FF'),
 ('sporcu', 'Sporcu', '#D8F7F3'), ('bahcivan', 'Bahçıvan', '#EAF7D9'), ('pilot', 'Pilot', '#DDEBFF'), ('astronot', 'Astronot', '#3B3F78'),
]

def avatar(key, bg):
    back, front = ACC[key]
    clip = '<clipPath id="c"><circle cx="100" cy="100" r="100"/></clipPath>'
    body = (f'<g clip-path="url(#c)"><circle cx="100" cy="100" r="100" fill="{bg}"/>'
            '<ellipse cx="70" cy="40" rx="46" ry="22" fill="#FFFFFF" fill-opacity="0.35"/>'
            + '<g transform="translate(6 10) scale(0.94)">' + stem() + back + flower(HX, HY, HS) + front + '</g></g>')
    return svg(body, extra=clip)

for key, name, bg in AVATARS:
    open(f'{OUT}/avatar-{key}.svg', 'w').write(avatar(key, bg))

# ------------------------------------------------------------------ SEVİYELER
def mound(cx=100, cy=172, rx=74, ry=17):
    return (f'<ellipse cx="{cx}" cy="{cy+4}" rx="{rx}" ry="{ry}" fill="#C98A5B" fill-opacity="0.25"/>'
            f'<ellipse cx="{cx}" cy="{cy}" rx="{rx}" ry="{ry}" fill="url(#soil)"/>'
            f'<ellipse cx="{cx-rx*0.3:.0f}" cy="{cy-ry*0.45:.0f}" rx="{rx*0.35:.0f}" ry="{ry*0.22:.0f}" fill="#FFFFFF" fill-opacity="0.35"/>')

def tree(cx, base, h, w, col='t'):
    r = w / 2
    cy = base - h + r
    out = f'<path d="M{cx-5} {base} L{cx-3.5} {cy+r*0.4} H{cx+3.5} L{cx+5} {base} Z" fill="url(#trunk)"/>'
    for dx, dy, rr in [(-0.42, 0.25, 0.62), (0.42, 0.25, 0.62), (0, -0.15, 0.78)]:
        x, y, q = cx + dx * r, cy + dy * r, rr * r
        out += f'<circle cx="{x:.1f}" cy="{y:.1f}" r="{q:.1f}" fill="url(#{col}d)"/>' + gloss(x, y, q, 0.5)
    return out

LEVELS = {}
LEVELS['tohum'] = (mound(cy=150, rx=70, ry=20)
    + '<ellipse cx="100" cy="122" rx="38" ry="30" transform="rotate(-18 100 122)" fill="url(#seed)"/>'
    + '<path d="M82 102 Q96 94 110 98" stroke="#FFFFFF" stroke-opacity="0.55" stroke-width="7" fill="none" stroke-linecap="round"/>'
    + f'<path d="M84 124 Q89 128 94 124" stroke="{INK}" stroke-width="3" fill="none" stroke-linecap="round"/><path d="M106 120 Q111 124 116 120" stroke="{INK}" stroke-width="3" fill="none" stroke-linecap="round"/>'
    + '<ellipse cx="80" cy="134" rx="6" ry="3.5" fill="#F58A6E" fill-opacity="0.55"/><ellipse cx="122" cy="129" rx="6" ry="3.5" fill="#F58A6E" fill-opacity="0.55"/>'
    + f'<path d="M97 134 Q101 137 105 133" stroke="{INK}" stroke-width="2.6" fill="none" stroke-linecap="round"/>'
    + sparkle(150, 70, 9, '#FFD23F') + sparkle(58, 78, 6, '#F498B6'))
LEVELS['filiz'] = (mound()
    + '<path d="M100 172 C100 150 98 128 102 104" stroke="#12B3AE" stroke-width="7" fill="none" stroke-linecap="round"/>'
    + leaf(128, 92, 30, 15, -30) + leaf(74, 104, 26, 12, 28, True)
    + '<path d="M60 70 Q62 76 60 80 Q57 76 60 70 Z" fill="#7DEDE4"/>' + sparkle(150, 54, 8, '#FFD23F'))
LEVELS['cicek'] = (mound()
    + '<path d="M100 172 C100 150 99 130 100 110" stroke="#12B3AE" stroke-width="7" fill="none" stroke-linecap="round"/>'
    + leaf(122, 150, 20, 9, -28) + leaf(78, 156, 18, 8, 30, True) + flower(100, 74, 0.5))
LEVELS['agac'] = (mound() + tree(100, 172, 150, 112)
    + mini(78, 66, 11) + mini(124, 76, 9, 'h') + mini(104, 46, 8) + mini(86, 100, 7, 'h'))
LEVELS['orman'] = (mound(rx=86) + tree(62, 170, 104, 70) + tree(142, 170, 116, 76, 'p') + tree(102, 174, 150, 92)
    + mini(70, 172, 8) + mini(134, 176, 7, 'h'))
for k, b in LEVELS.items():
    open(f'{OUT}/seviye-{k}.svg', 'w').write(svg(b))

# ------------------------------------------------------------------ ROZETLER
def chip(text):
    w = 16 + 11 * len(text)
    return (f'<rect x="{100-w/2}" y="144" width="{w}" height="24" rx="12" fill="#2E3A59"/>'
            f'<text x="100" y="161.5" text-anchor="middle" font-family="Arial Rounded MT Bold, Arial, Helvetica, sans-serif" font-weight="800" font-size="17" fill="#FFD23F">{text}</text>')

def drop(cx, cy, s=1.0, col='td'):
    return (f'<path d="M{cx} {cy-30*s} C{cx+6*s} {cy-18*s} {cx+22*s} {cy-4*s} {cx+22*s} {cy+10*s} A{22*s} {22*s} 0 0 1 {cx-22*s} {cy+10*s} C{cx-22*s} {cy-4*s} {cx-6*s} {cy-18*s} {cx} {cy-30*s} Z" fill="url(#{col})"/>'
            f'<ellipse cx="{cx-8*s:.1f}" cy="{cy+4*s:.1f}" rx="{4*s:.1f}" ry="{8*s:.1f}" transform="rotate(20 {cx-8*s:.1f} {cy+4*s:.1f})" fill="#FFFFFF" fill-opacity="0.6"/>')

def cloud(cx, cy):
    return (f'<g fill="#BFE6F5"><circle cx="{cx-18}" cy="{cy}" r="13"/><circle cx="{cx}" cy="{cy-8}" r="17"/><circle cx="{cx+18}" cy="{cy}" r="13"/><rect x="{cx-30}" y="{cy}" width="60" height="13" rx="6.5"/></g>'
            f'<ellipse cx="{cx-6}" cy="{cy-14}" rx="8" ry="4" transform="rotate(-20 {cx-6} {cy-14})" fill="#FFFFFF" fill-opacity="0.75"/>')

def stem_line(x1, y1, x2, y2):
    return f'<path d="M{x1} {y1} Q{(x1+x2)/2+3} {(y1+y2)/2} {x2} {y2}" stroke="#12B3AE" stroke-width="3.2" fill="none" stroke-linecap="round"/>'

BADGE_ICON = {}
BADGE_ICON['ilk-isik'] = ('p', '<clipPath id="d"><circle cx="100" cy="100" r="50"/></clipPath><g clip-path="url(#d)">'
    + ''.join(f'<path d="M100 104 L{100+60*math.cos(math.radians(a)):.0f} {104-60*math.sin(math.radians(a)):.0f}" stroke="#FFD23F" stroke-width="5" stroke-linecap="round" stroke-opacity="0.75"/>' for a in range(20, 170, 25))
    + '<circle cx="100" cy="104" r="22" fill="url(#fc)"/><ellipse cx="93" cy="96" rx="8" ry="4" transform="rotate(-25 93 96)" fill="#FFFFFF" fill-opacity="0.6"/>'
    + '<path d="M40 122 Q100 96 160 122 V160 H40 Z" fill="url(#lf)"/><path d="M58 118 Q80 108 100 108" stroke="#FFFFFF" stroke-opacity="0.45" stroke-width="4" fill="none" stroke-linecap="round"/>'
    + '<path d="M128 112 V100" stroke="#12B3AE" stroke-width="3" stroke-linecap="round"/>' + leaf(123, 98, 6, 3, -30) + leaf(133, 97, 6, 3, 30, True) + '</g>', '')
BADGE_ICON['ilk-cicek'] = ('p', stem_line(100, 150, 100, 120) + leaf(112, 136, 9, 4.5, -25) + flower(100, 96, 0.36), '')
BADGE_ICON['gunun-buketi'] = ('p', stem_line(88, 130, 80, 96) + stem_line(100, 130, 100, 86) + stem_line(112, 130, 120, 96)
    + mini(80, 94, 18, 'h') + mini(120, 94, 18, 't') + mini(100, 80, 20)
    + '<path d="M78 120 H122 L116 150 H84 Z" fill="url(#td)"/><rect x="74" y="116" width="52" height="9" rx="4.5" fill="#12B3AE"/><ellipse cx="88" cy="132" rx="3" ry="8" fill="#FFFFFF" fill-opacity="0.45"/>', '')
BADGE_ICON['ilk-damlalar'] = ('t', drop(100, 98, 1.25), '3')
BADGE_ICON['yagmur-haftasi'] = ('t', cloud(100, 82) + drop(82, 122, 0.42) + drop(100, 128, 0.42) + drop(118, 122, 0.42), '7')
BADGE_ICON['yedi-gunluk-hasat'] = ('t', mini(84, 92, 17) + mini(116, 92, 17, 'h') + mini(100, 82, 15, 't')
    + '<path d="M66 100 H134 L124 136 H76 Z" fill="#E9B55A"/><path d="M70 112 H130 M73 124 H127" stroke="#C98B3A" stroke-width="2.4"/><path d="M84 100 L88 136 M100 100 V136 M116 100 L112 136" stroke="#C98B3A" stroke-width="2"/>'
    + '<path d="M72 100 Q100 52 128 100" stroke="#C98B3A" stroke-width="4" fill="none"/>', '7')
BADGE_ICON['bereketli-ay'] = ('t', '<path d="M112 62 A34 34 0 1 0 128 118 A28 28 0 1 1 112 62 Z" fill="url(#hd)"/><ellipse cx="80" cy="84" rx="6" ry="11" transform="rotate(25 80 84)" fill="#FFFFFF" fill-opacity="0.5"/>'
    + drop(122, 102, 0.55) + sparkle(134, 66, 6, '#FFD23F'), '30')
BADGE_ICON['akan-nehir'] = ('t', '<clipPath id="d"><circle cx="100" cy="100" r="50"/></clipPath><g clip-path="url(#d)">'
    + '<path d="M40 70 Q70 60 100 72 T160 70 V160 H40 Z" fill="#C9FAF5"/>'
    + '<path d="M40 88 Q70 76 100 90 T160 88 V160 H40 Z" fill="url(#tl)"/><path d="M40 108 Q70 96 100 110 T160 108 V160 H40 Z" fill="url(#td)"/>'
    + '<path d="M58 92 Q72 86 86 92" stroke="#FFFFFF" stroke-width="3.4" fill="none" stroke-linecap="round"/><path d="M104 112 Q118 106 132 112" stroke="#FFFFFF" stroke-width="3.4" fill="none" stroke-linecap="round"/></g>', '100')
BADGE_ICON['bitmeyen-kaynak'] = ('t', '<path d="M60 120 A40 40 0 0 1 140 120" stroke="#EB668E" stroke-width="7" fill="none"/><path d="M68 120 A32 32 0 0 1 132 120" stroke="#FFD23F" stroke-width="7" fill="none"/><path d="M76 120 A24 24 0 0 1 124 120" stroke="#27D6CE" stroke-width="7" fill="none"/>'
    + drop(100, 106, 0.6) + '<path d="M66 124 H134" stroke="#12B3AE" stroke-width="5" stroke-linecap="round"/>', '365')
BADGE_ICON['yeniden-filizlen'] = ('t', '<path d="M64 96 A36 36 0 1 1 82 130" stroke="#27D6CE" stroke-width="6" fill="none" stroke-linecap="round"/><path d="M56 88 L64 100 L74 90" stroke="#27D6CE" stroke-width="6" fill="none" stroke-linecap="round" stroke-linejoin="round"/>'
    + '<path d="M100 120 V96" stroke="#12B3AE" stroke-width="4" stroke-linecap="round"/>' + leaf(89, 92, 12, 6, -30) + leaf(112, 88, 13, 6.5, 28, True)
    + '<path d="M84 118 H116 L112 140 H88 Z" fill="url(#pd)"/><rect x="81" y="114" width="38" height="8" rx="4" fill="#D9507C"/>', '')
BADGE_ICON['ilk-buket'] = ('h', stem_line(92, 140, 84, 98) + stem_line(100, 140, 100, 90) + stem_line(108, 140, 116, 98)
    + mini(84, 96, 17) + mini(116, 96, 17, 't') + mini(100, 84, 18)
    + '<path d="M84 112 L100 140 L116 112 Z" fill="#FFFFFF" stroke="#F498B6" stroke-width="2.5" stroke-linejoin="round"/><path d="M92 128 Q100 122 108 128" stroke="#EB668E" stroke-width="4" fill="none" stroke-linecap="round"/>', '10')
BADGE_ICON['cicek-tarhi'] = ('h', '<path d="M54 122 Q100 108 146 122 V140 H54 Z" fill="url(#soil)"/>'
    + ''.join(stem_line(x, 124, x, 104) + mini(x, 100, 15, c) for x, c in [(66, 'p'), (88, 'h'), (112, 't'), (134, 'p')])
    + mini(77, 84, 12, 't') + mini(123, 84, 12, 'h') + mini(100, 76, 13), '100')
BADGE_ICON['butun-bahce'] = ('h', '<clipPath id="d"><circle cx="100" cy="100" r="50"/></clipPath><g clip-path="url(#d)">'
    + '<path d="M40 118 Q100 100 160 118 V160 H40 Z" fill="#B9F1C9"/>' + tree(78, 120, 64, 46) + tree(124, 122, 54, 38, 'p')
    + '<path d="M50 132 H150 M58 124 V140 M74 124 V140 M90 124 V140 M106 124 V140 M122 124 V140 M138 124 V140" stroke="#FFFFFF" stroke-width="3" stroke-linecap="round"/>'
    + mini(98, 118, 9) + mini(150, 116, 8, 'h') + '</g>', '450')

def star5(cx, cy, r, col='url(#hd)'):
    pts = []
    for i in range(10):
        rr = r if i % 2 == 0 else r * 0.45
        a = math.radians(-90 + 36 * i)
        pts.append(f'{cx + rr*math.cos(a):.1f},{cy + rr*math.sin(a):.1f}')
    return f'<polygon points="{" ".join(pts)}" fill="{col}" stroke="#F3AA25" stroke-width="1.4" stroke-linejoin="round"/>'

def laurel(side):
    """Rozetin altında yay boyunca altın defne dalı; side=-1 sol, 1 sağ."""
    x0, y0, xc, yc, x1, y1 = 100+side*34, 186, 100+side*96, 182, 100+side*90, 104
    out = [f'<path d="M{x0} {y0} Q{xc} {yc} {x1} {y1}" stroke="#E9A21F" stroke-width="3" fill="none" stroke-linecap="round"/>']
    for i in range(7):
        t = i / 6
        x = (1-t)**2*x0 + 2*(1-t)*t*xc + t*t*x1
        y = (1-t)**2*y0 + 2*(1-t)*t*yc + t*t*y1
        rot = -side * (20 + 60 * t)
        out.append(f'<ellipse cx="{x+side*6:.1f}" cy="{y-2:.1f}" rx="7.5" ry="3.6" transform="rotate({rot+side*-30:.0f} {x+side*6:.1f} {y-2:.1f})" fill="url(#hd)"/>')
        out.append(f'<ellipse cx="{x-side*5:.1f}" cy="{y+3:.1f}" rx="7" ry="3.3" transform="rotate({rot+side*40:.0f} {x-side*5:.1f} {y+3:.1f})" fill="url(#hl)"/>')
    return ''.join(out)

def badge_kurucu():
    """Kurucu Bahçıvan: taçlı, altın halkalı, defneli, kurdeleli özel rozet."""
    crown = ('<path d="M70 34 L76 12 L88 26 L100 6 L112 26 L124 12 L130 34 Z" fill="url(#hd)" stroke="#E39A1C" stroke-width="2" stroke-linejoin="round"/>'
             '<rect x="68" y="30" width="64" height="11" rx="5" fill="url(#hd)" stroke="#E39A1C" stroke-width="2"/>'
             '<circle cx="76" cy="11" r="4" fill="url(#hl)" stroke="#E39A1C" stroke-width="1.5"/><circle cx="100" cy="5" r="4.5" fill="url(#hl)" stroke="#E39A1C" stroke-width="1.5"/><circle cx="124" cy="11" r="4" fill="url(#hl)" stroke="#E39A1C" stroke-width="1.5"/>'
             + mini(100, 35, 9) + '<circle cx="82" cy="35.5" r="3" fill="#27D6CE"/><circle cx="118" cy="35.5" r="3" fill="#27D6CE"/>'
             '<path d="M78 20 L82 28" stroke="#FFFFFF" stroke-opacity="0.6" stroke-width="2.5" stroke-linecap="round"/>')
    ribbon = ('<path d="M30 150 L46 146 L46 172 L30 176 L38 163 Z" fill="#F4B6C9"/><path d="M170 150 L154 146 L154 172 L170 176 L162 163 Z" fill="#F4B6C9"/>'
              '<path d="M46 146 L46 172 L54 168 Z M154 146 L154 172 L146 168 Z" fill="#D9507C" fill-opacity="0.45"/>'
              '<path d="M44 144 Q100 132 156 144 L156 170 Q100 158 44 170 Z" fill="#FFF3F6" stroke="#F3AA25" stroke-width="2.5" stroke-linejoin="round"/>'
              '<text x="100" y="163" text-anchor="middle" font-family="Arial Rounded MT Bold, Arial, Helvetica, sans-serif" font-weight="800" font-size="17" letter-spacing="1.2" fill="#D9507C">KURUCU</text>'
              + sparkle(52, 157, 3, '#F3AA25') + sparkle(148, 157, 3, '#F3AA25'))
    inner = ('<circle cx="100" cy="100" r="53" fill="url(#hd)"/><circle cx="100" cy="100" r="53" fill="none" stroke="#E39A1C" stroke-width="2"/>'
             '<circle cx="100" cy="100" r="45" fill="url(#kd)"/>'
             + ''.join(f'<path d="M{100+15*math.cos(math.radians(a)):.1f} {70+15*math.sin(math.radians(a)):.1f} L{100+21*math.cos(math.radians(a)):.1f} {70+21*math.sin(math.radians(a)):.1f}" stroke="#F3AA25" stroke-width="2" stroke-linecap="round"/>' for a in (195, 235, 305, 345))
             + star5(100, 70, 11)
             + '<path d="M100 112 V96" stroke="#E9A21F" stroke-width="3" stroke-linecap="round"/>'
             '<ellipse cx="90" cy="95" rx="10" ry="5.5" transform="rotate(-28 90 95)" fill="url(#hd)" stroke="#E39A1C" stroke-width="1.2"/>'
             '<ellipse cx="110" cy="93" rx="11" ry="6" transform="rotate(26 110 93)" fill="url(#hl)" stroke="#E39A1C" stroke-width="1.2"/>'
             '<path d="M80 110 H120 L115 136 H85 Z" fill="url(#hd)" stroke="#E39A1C" stroke-width="1.8" stroke-linejoin="round"/>'
             '<rect x="77" y="106" width="46" height="9" rx="4.5" fill="url(#hl)" stroke="#E39A1C" stroke-width="1.8"/>'
             '<ellipse cx="100" cy="110" rx="18" ry="2.5" fill="#9C5E33"/>'
             '<ellipse cx="88" cy="122" rx="3" ry="8" fill="#FFFFFF" fill-opacity="0.55"/>'
             + sparkle(72, 88, 4, '#FFD23F') + sparkle(128, 80, 4.5, '#FFD23F') + sparkle(126, 116, 3, '#F498B6')
             + '<ellipse cx="75" cy="106" rx="2.5" ry="4.5" transform="rotate(-30 75 106)" fill="#F498B6" fill-opacity="0.8"/>'
             + '<ellipse cx="129" cy="98" rx="2.5" ry="4.5" transform="rotate(35 129 98)" fill="#F498B6" fill-opacity="0.8"/>'
             + '<path d="M64 80 A42 42 0 0 1 90 58" stroke="#FFFFFF" stroke-width="4" fill="none" stroke-linecap="round" stroke-opacity="0.7"/>')
    body = ('<ellipse cx="100" cy="194" rx="56" ry="5" fill="#173F4A" fill-opacity="0.12"/>'
            + laurel(-1) + laurel(1)
            + f'<g transform="translate(17 19) scale(0.83)">{petals("p")}</g>'
            + inner + ribbon + crown
            + sparkle(28, 60, 6) + sparkle(172, 54, 5) + sparkle(178, 104, 3.5) + sparkle(24, 108, 3.5))
    kd = '<radialGradient id="kd" cx="0.5" cy="0.4" r="0.7"><stop offset="0" stop-color="#FFFFFF"/><stop offset="0.7" stop-color="#FFEFF3"/><stop offset="1" stop-color="#FBD3DF"/></radialGradient>'
    return svg(body, extra=kd)

BADGES = [  # anahtar, ad, bölüm
 ('ilk-isik', 'İlk Işık', 'İlk gün'), ('ilk-cicek', 'İlk Çiçek', 'İlk gün'), ('gunun-buketi', 'Günün Buketi', 'İlk gün'),
 ('ilk-damlalar', 'İlk Damlalar', 'Sulama serisi'), ('yagmur-haftasi', 'Yağmur Haftası', 'Sulama serisi'), ('yedi-gunluk-hasat', 'Yedi Günlük Hasat', 'Sulama serisi'),
 ('bereketli-ay', 'Bereketli Ay', 'Sulama serisi'), ('akan-nehir', 'Akan Nehir', 'Sulama serisi'), ('bitmeyen-kaynak', 'Bitmeyen Kaynak', 'Sulama serisi'),
 ('yeniden-filizlen', 'Yeniden Filizlen', 'Sulama serisi'),
 ('ilk-buket', 'İlk Buket', 'Açılan çiçek'), ('cicek-tarhi', 'Çiçek Tarhı', 'Açılan çiçek'), ('butun-bahce', 'Bütün Bahçe', 'Açılan çiçek'),
 ('kurucu-bahcivan', 'Kurucu Bahçıvan', 'Kurucular'),
]
def badge(key):
    col, icon, num = BADGE_ICON[key]
    clipdef = ''
    if '<clipPath' in icon:
        i0 = icon.index('<clipPath'); i1 = icon.index('</clipPath>') + len('</clipPath>')
        clipdef, icon = icon[i0:i1], icon[:i0] + icon[i1:]
    body = ('<ellipse cx="100" cy="194" rx="56" ry="5" fill="#173F4A" fill-opacity="0.12"/>'
            f'<g transform="translate(6 6) scale(0.94)">{petals(col)}</g>'
            '<circle cx="100" cy="100" r="58" fill="#FFFFFF"/><circle cx="100" cy="100" r="52" fill="url(#disc)"/>'
            + icon + (chip(num) if num else '')
            + '<path d="M62 74 A44 44 0 0 1 92 50" stroke="#FFFFFF" stroke-width="5" fill="none" stroke-linecap="round" stroke-opacity="0.7"/>')
    return svg(body, extra=clipdef)
for key, name, sec in BADGES:
    open(f'{OUT}/rozet-{key}.svg', 'w').write(badge_kurucu() if key == 'kurucu-bahcivan' else badge(key))

# ------------------------------------------------------------------ MENÜ SİMGELERİ (64x64)
NAV = {}
NAV['kovan'] = ('<ellipse cx="32" cy="58" rx="20" ry="3" fill="#173F4A" fill-opacity="0.12"/>'
    '<path d="M14 54 Q12 36 18 26 Q24 12 32 12 Q40 12 46 26 Q52 36 50 54 Z" fill="url(#hd)"/>'
    '<path d="M17 25 H47 M14 34 H50 M13 44 H51" stroke="#DB8F12" stroke-width="2.4" stroke-linecap="round"/>'
    '<path d="M26 54 V48 A6 6 0 0 1 38 48 V54 Z" fill="#7A4A12"/><ellipse cx="24" cy="19" rx="5" ry="2.5" transform="rotate(-30 24 19)" fill="#FFFFFF" fill-opacity="0.6"/>')
NAV['bugun'] = ('<ellipse cx="32" cy="59" rx="20" ry="3" fill="#173F4A" fill-opacity="0.12"/>'
    '<rect x="9" y="12" width="46" height="44" rx="11" fill="#FFFFFF" stroke="#C6EFEA" stroke-width="2"/>'
    '<path d="M9 23 Q9 12 20 12 H44 Q55 12 55 23 V26 H9 Z" fill="url(#td)"/>'
    '<rect x="19" y="6" width="5" height="12" rx="2.5" fill="#2E3A59"/><rect x="40" y="6" width="5" height="12" rx="2.5" fill="#2E3A59"/>'
    + mini(32, 41, 15) + '<ellipse cx="18" cy="16" rx="5" ry="2" transform="rotate(-20 18 16)" fill="#FFFFFF" fill-opacity="0.55"/>')
NAV['bahce'] = flower(32, 32, 0.29)
NAV['lig'] = ('<ellipse cx="32" cy="58" rx="24" ry="3" fill="#173F4A" fill-opacity="0.12"/>'
    '<path d="M4 56 L26 18 Q32 9 38 18 L60 56 Z" fill="url(#td)"/><path d="M20 28 L26 18 Q32 9 38 18 L44 28 L38 25 L32 30 L26 25 Z" fill="#FFFFFF"/>'
    '<path d="M32 14 V-2" stroke="#2E3A59" stroke-width="2.6" stroke-linecap="round" transform="translate(0 2)"/><path d="M33 1 L46 6 L33 11 Z" fill="#EB668E"/>'
    '<path d="M14 50 L24 34" stroke="#FFFFFF" stroke-opacity="0.4" stroke-width="3" stroke-linecap="round"/>')
NAV['profil'] = ('<circle cx="32" cy="32" r="28" fill="url(#td)"/><ellipse cx="22" cy="17" rx="9" ry="4" transform="rotate(-30 22 17)" fill="#FFFFFF" fill-opacity="0.5"/>'
    '<clipPath id="pc"><circle cx="32" cy="32" r="28"/></clipPath><g clip-path="url(#pc)"><circle cx="32" cy="26" r="9.5" fill="#FFFFFF"/><path d="M13 58 Q14 39 32 39 Q50 39 51 58 Z" fill="#FFFFFF"/></g>'
    + mini(50, 14, 11))
for k, b in NAV.items():
    open(f'{OUT}/menu-{k}.svg', 'w').write(svg(b, vb='0 0 64 64', w=64, h=64))

# ------------------------------------------------------------------ VIZI (arı)
VIZI = ('<ellipse cx="60" cy="112" rx="24" ry="4" fill="#173F4A" fill-opacity="0.15"/>'
    '<ellipse cx="38" cy="50" rx="20" ry="13" transform="rotate(-30 38 50)" fill="#E8FBFF" fill-opacity="0.92" stroke="#8FD9E8" stroke-width="2"/>'
    '<ellipse cx="82" cy="50" rx="20" ry="13" transform="rotate(30 82 50)" fill="#E8FBFF" fill-opacity="0.92" stroke="#8FD9E8" stroke-width="2"/>'
    '<ellipse cx="60" cy="80" rx="22" ry="25" fill="url(#hd)" stroke="#7A4A12" stroke-width="2.2"/>'
    '<path d="M40 74 Q60 80 80 74 L81 82 Q60 88 39 82 Z M41 92 Q60 98 79 92 L76 99 Q60 104 44 99 Z" fill="#2E3A59"/>'
    '<path d="M60 104 L56 110 H64 Z" fill="#2E3A59"/>'
    '<circle cx="60" cy="46" r="20" fill="url(#fc)" stroke="#7A4A12" stroke-width="2.2"/>'
    '<path d="M52 28 Q48 16 42 12 M68 28 Q72 16 78 12" stroke="#2E3A59" stroke-width="2.6" fill="none" stroke-linecap="round"/><circle cx="42" cy="12" r="3.6" fill="#2E3A59"/><circle cx="78" cy="12" r="3.6" fill="#2E3A59"/>'
    f'<ellipse cx="52.5" cy="46" rx="3.6" ry="4.2" fill="{INK}"/><ellipse cx="67.5" cy="46" rx="3.6" ry="4.2" fill="{INK}"/><circle cx="54" cy="44.4" r="1.4" fill="#FFFFFF"/><circle cx="69" cy="44.4" r="1.4" fill="#FFFFFF"/>'
    '<ellipse cx="46" cy="53" rx="4" ry="2.4" fill="#F58A6E" fill-opacity="0.7"/><ellipse cx="74" cy="53" rx="4" ry="2.4" fill="#F58A6E" fill-opacity="0.7"/>'
    f'<path d="M55 54 Q60 58 65 54" stroke="{INK}" stroke-width="2.2" fill="none" stroke-linecap="round"/>'
    '<ellipse cx="52" cy="35" rx="6" ry="3" transform="rotate(-25 52 35)" fill="#FFFFFF" fill-opacity="0.6"/>')
open(f'{OUT}/vizi.svg', 'w').write(svg(VIZI, vb='0 0 120 120', w=120, h=120))
print('ok', len(os.listdir(OUT)))

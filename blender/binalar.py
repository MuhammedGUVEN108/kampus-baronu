"""Kampüs Baronu — mülk binaları, ev ve otel.

Çalıştır:  blender --background --factory-startup --python blender/binalar.py -- [--render]
Çıktı:     public/models/bina-<kare>.glb, ev.glb, otel.glb (+ --render ile blender/onizleme/binalar.png)

Ölçü: oyun birimi. Bina ön yüzü y≈0'da, -Y'ye (oyunda kareye) bakar; arkaya doğru +Y'de uzanır.
Genişlik x: ±1.65, derinlik y: 0..5, yükseklik ≤ 6.5. "tabela" boş düğümü oyunun ad tabelası yeridir.
Gerçeğe dayananlar docs/kampus-referanslari/README.md ve Commons fotoğraflarından; kalanlar temsili.
"""
import bpy, math, os, sys
sys.path.insert(0, os.path.dirname(__file__))
from kit import (reset, mat, box, block, cyl, sphere, dome, prism, hip, text, root, marker, merge, export_glb)
from mathutils import Vector

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..'))
OUT = os.path.join(ROOT, 'public', 'models')
PREVIEW = os.path.join(ROOT, 'blender', 'onizleme')
ARGS = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else []
R90 = math.radians(90)

def M():
    return dict(
        stone=mat('Bej Tas', '#d6c6a4', 0.85), cream=mat('Krem Siva', '#e6d8bb', 0.85),
        white=mat('Beyaz Silme', '#f6f3ec', 0.7), concrete=mat('Beton', '#b8b6b0', 0.9),
        darkcon=mat('Koyu Beton', '#8d8b86', 0.9), glass=mat('Cam', '#22384a', 0.12, 0.35),
        glass2=mat('Acik Cam', '#5f8fa8', 0.1, 0.3), roof=mat('Cati Gri', '#7d8288', 0.8),
        tile=mat('Kiremit', '#a5432f', 0.8), brick=mat('Tugla', '#b0603f', 0.9),
        red=mat('Yemekhane Kirmizi', '#a93a2c', 0.8), darkred=mat('Koyu Kirmizi', '#5e1f1a', 0.85),
        pink=mat('Cukursaray Pembe', '#e7b3ae', 0.85), metal=mat('Metal', '#9aa3a9', 0.35, 0.8),
        dark=mat('Koyu', '#2b3036', 0.7), wood=mat('Ahsap', '#8a5a3a', 0.8),
        brown=mat('Kahve', '#5b3b2b', 0.8), green=mat('Yesil', '#3f7d4e', 0.8),
        navy=mat('Lacivert', '#1d3a8c', 0.6), yellow=mat('YTU Sari', '#ffcc33', 0.5),
        orange=mat('Turuncu', '#e8741e', 0.6), blue=mat('Mavi', '#3e7fd6', 0.6),
        led=mat('Camgobegi Isik', '#3ee6ff', 0.3, emit='#3ee6ff', strength=3),
        lamp=mat('Sicak Isik', '#fff1c9', 0.3, emit='#ffd98a', strength=2),
        palm=mat('Palmiye', '#3f8a4a', 0.8), trunk=mat('Govde', '#7a5634', 0.9),
    )

# ------------------------------------------------------------------ cephe yardımcıları
def wins(p, m, face, plane, center, span, z0, floors, fh, n, ww, wh, sill=None, arch=False):
    """Pencere ızgarası. face: f (ön, -Y), b (arka), l (sol, -X), r (sağ, +X)."""
    out = {'f': -1, 'b': 1, 'l': -1, 'r': 1}[face]
    for f in range(floors):
        zc = z0 + f * fh + fh * 0.5
        for i in range(n):
            a = center - span / 2 + (i + 0.5) * span / n
            if face in 'fb':
                box(p, m, (ww, 0.04, wh), (a, plane + out * 0.01, zc))
                if arch:
                    cyl(p, m, ww / 2, 0.04, (a, plane + out * 0.01, zc + wh / 2), rot=(R90, 0, 0), verts=12, smooth=False)
                if sill:
                    box(p, sill, (ww + 0.08, 0.08, 0.04), (a, plane + out * 0.03, zc - wh / 2 - 0.02))
            else:
                box(p, m, (0.04, ww, wh), (plane + out * 0.01, a, zc))
                if arch:
                    cyl(p, m, ww / 2, 0.04, (plane + out * 0.01, a, zc + wh / 2), rot=(0, R90, 0), verts=12, smooth=False)
                if sill:
                    box(p, sill, (0.08, ww + 0.08, 0.04), (plane + out * 0.03, a, zc - wh / 2 - 0.02))

def all_sides(p, m, x0, x1, y0, y1, z0, floors, fh, nf, ns, ww, wh, sill=None, arch=False, back=False):
    wins(p, m, 'f', y0, (x0 + x1) / 2, x1 - x0, z0, floors, fh, nf, ww, wh, sill, arch)
    wins(p, m, 'l', x0, (y0 + y1) / 2, y1 - y0, z0, floors, fh, ns, ww, wh, sill, arch)
    wins(p, m, 'r', x1, (y0 + y1) / 2, y1 - y0, z0, floors, fh, ns, ww, wh, sill, arch)
    if back:
        wins(p, m, 'b', y1, (x0 + x1) / 2, x1 - x0, z0, floors, fh, nf, ww, wh, sill, arch)

def cornice(p, m, x, y, w, d, z, t=0.12, o=0.06):
    block(p, m, x, y - o, z, w + 2 * o, d + 2 * o, t)

def entrance(p, k, x, y, w=1.0, h=1.15, canopy=True):
    box(p, k['glass2'], (w, 0.05, h), (x, y - 0.02, h / 2 + 0.02))
    box(p, k['metal'], (0.03, 0.06, h), (x, y - 0.03, h / 2 + 0.02))
    if canopy:
        box(p, k['white'], (w + 0.4, 0.7, 0.07), (x, y - 0.33, h + 0.12))

def rooftop(p, k, x, y, z, n=2):
    for i in range(n):
        box(p, k['metal'], (0.38, 0.3, 0.22), (x - 0.3 + i * 0.6, y, z + 0.11))

def palm(p, k, x, y, h=1.6):
    cyl(p, k['trunk'], 0.05, h, (x, y, h / 2), verts=6, r2=0.035)
    for a in range(6):
        ang = a * math.pi / 3
        box(p, k['palm'], (0.55, 0.12, 0.03), (x + math.cos(ang) * 0.25, y + math.sin(ang) * 0.25, h - 0.05),
            rot=(0, math.radians(-18), ang))

def tree(p, k, x, y, s=1.0):
    cyl(p, k['trunk'], 0.05 * s, 0.6 * s, (x, y, 0.3 * s), verts=6)
    sphere(p, k['green'], 0.42 * s, (x, y, 0.85 * s), seg=8, scale=(1, 1, 0.9))

# ------------------------------------------------------------------ binalar
def dorm(p, k, wall, band):
    """Yurt: 6 katlı blok, balkon şeritleri, girişte saçak, çatıda su deposu."""
    W, D, H = 3.0, 3.3, 5.6
    block(p, wall, 0, 0.35, 0, W, D, H, 0.02)
    for f in range(1, 6):
        box(p, band, (W + 0.04, 0.12, 0.08), (0, 0.33, f * 0.92 + 0.08))
    all_sides(p, k['glass'], -W / 2, W / 2, 0.35, 0.35 + D, 0.12, 6, 0.92, 5, 4, 0.34, 0.5)
    cornice(p, band, 0, 0.35, W, D, H, 0.18)
    entrance(p, k, 0, 0.33)
    cyl(p, k['metal'], 0.32, 0.6, (0.7, 2.6, H + 0.48), verts=12)
    box(p, k['metal'], (0.04, 0.04, 0.3), (0.7, 2.6, H + 0.15))
    marker(p, 'tabela', (0, 0.25, 1.62), 2.2)

def neoclassic(p, k, wall, floors=2, arcade=False, pediment=True, W=3.2, D=3.6):
    """Neoklasik yapı (Taş Bina/Kışla, Yıldız): silmeler, plastırlar, kemerli pencereler, kırma çatı."""
    fh = 1.25
    H = floors * fh + 0.35
    block(p, wall, 0, 0.4, 0, W, D, H, 0.02)
    block(p, k['white'], 0, 0.36, 0, W + 0.06, D + 0.08, 0.35)           # kaide
    for f in range(1, floors + 1):
        cornice(p, k['white'], 0, 0.4, W, D, 0.35 + f * fh - 0.08, 0.08, 0.04)
    for x in (-W / 2 + 0.08, -0.55, 0.55, W / 2 - 0.08):                  # plastırlar
        box(p, k['white'], (0.16, 0.06, H - 0.35), (x, 0.37, 0.35 + (H - 0.35) / 2))
    for x in (-W / 2, W / 2):
        box(p, k['white'], (0.06, D, H - 0.35), (x, 0.4 + D / 2, 0.35 + (H - 0.35) / 2))
    z0 = 0.35
    if arcade:
        for x in (-0.55 + 0.55 * i for i in range(3)):
            box(p, k['dark'], (0.42, 0.05, 0.7), (x, 0.38, z0 + 0.36))
            cyl(p, k['dark'], 0.21, 0.05, (x, 0.38, z0 + 0.71), rot=(R90, 0, 0), verts=12, smooth=False)
        wins(p, k['glass'], 'f', 0.4, -1.15, 0.6, z0, 1, fh, 1, 0.3, 0.55, k['white'], True)
        wins(p, k['glass'], 'f', 0.4, 1.15, 0.6, z0, 1, fh, 1, 0.3, 0.55, k['white'], True)
        z1 = z0 + fh
        wins(p, k['glass'], 'f', 0.4, 0, W - 0.3, z1, floors - 1, fh, 5, 0.3, 0.6, k['white'], True)
    else:
        wins(p, k['glass'], 'f', 0.4, 0, W - 0.3, z0, floors, fh, 5, 0.3, 0.6, k['white'], True)
        box(p, k['wood'], (0.5, 0.05, 0.85), (0, 0.37, z0 + 0.42))
    wins(p, k['glass'], 'l', -W / 2, 0.4 + D / 2, D - 0.4, z0, floors, fh, 3, 0.3, 0.6, k['white'], True)
    wins(p, k['glass'], 'r', W / 2, 0.4 + D / 2, D - 0.4, z0, floors, fh, 3, 0.3, 0.6, k['white'], True)
    cornice(p, k['white'], 0, 0.4, W, D, H, 0.16, 0.1)
    if pediment:
        prism(p, k['white'], 1.4, 0.2, 0.45, (0, 0.37, H + 0.16), 'y')
    hip(p, k['roof'], W + 0.1, D + 0.1, 0.8, (0, 0.4 + D / 2, H + 0.16))
    marker(p, 'tabela', (0, 0.28, H - 0.25), 2.0)
    return H

def modern_faculty(p, k, wall, floors=4, W=3.2, D=4.0, atrium=True):
    """Davutpaşa fakülte binası tipi: bej taş kaplama, düzenli pencere, camlı giriş kulesi."""
    fh = 0.95
    H = floors * fh + 0.2
    block(p, wall, 0, 0.5, 0, W, D, H, 0.015)
    all_sides(p, k['glass'], -W / 2, W / 2, 0.5, 0.5 + D, 0.1, floors, fh, 6, 5, 0.3, 0.52, k['white'])
    cornice(p, k['white'], 0, 0.5, W, D, H, 0.1, 0.04)
    if atrium:
        block(p, k['glass2'], 0, 0.3, 0, 0.9, 0.35, H + 0.3)
        for z in (0.95 * i for i in range(1, floors + 1)):
            box(p, k['metal'], (0.92, 0.37, 0.03), (0, 0.475, z))
        box(p, k['white'], (1.1, 0.5, 0.1), (0, 0.45, H + 0.35))
    rooftop(p, k, 0.6, 0.5 + D * 0.6, H + 0.1)
    marker(p, 'tabela', (0, 0.22, 1.25), 2.2)
    return H

def b_mimarlik(p, k):
    neoclassic(p, k, k['cream'], floors=2)

def b_sanat(p, k):
    # Taş Bina / Davutpaşa Kışlası cephesi: alt katta üç kemerli giriş
    neoclassic(p, k, mat('Tas Bina Krem', '#ece2cb', 0.85), floors=2, arcade=True, pediment=False)

def b_iibf(p, k):
    modern_faculty(p, k, k['stone'], floors=4)
    palm(p, k, -1.3, 0.05, 1.5)

def b_21co(p, k):
    block(p, k['brown'], 0, 1.0, 0, 2.6, 2.2, 2.1, 0.02)
    box(p, k['glass2'], (2.0, 0.05, 1.3), (0, 0.97, 0.85))
    for x in (-0.66, 0, 0.66):
        box(p, k['brown'], (0.05, 0.07, 1.3), (x, 0.96, 0.85))
    box(p, k['dark'], (2.9, 1.1, 0.12), (0, 0.5, 2.1))                  # saçak
    for i in range(7):
        box(p, k['white'] if i % 2 else mat('21co Bordo', '#7c2d23', 0.7), (0.4, 0.55, 0.04), (-1.2 + i * 0.4, 0.2, 1.95), rot=(math.radians(-18), 0, 0))
    for x in (-0.9, 0.9):
        cyl(p, k['metal'], 0.02, 1.3, (x, -0.35, 0.65), verts=6)
        cyl(p, mat('Semsiye', '#e9dcc4', 0.7), 0.55, 0.25, (x, -0.35, 1.38), verts=10, r2=0.02, smooth=False)
        cyl(p, k['wood'], 0.28, 0.04, (x, -0.35, 0.55), verts=12)
    marker(p, 'tabela', (0, 0.9, 2.45), 1.8)

def b_buyukev(p, k):
    block(p, mat('Buyuk Ev Krem', '#f2e6cf', 0.85), 0, 0.8, 0, 2.8, 2.8, 2.4, 0.02)
    wins(p, k['glass'], 'f', 0.8, 0, 2.4, 0.15, 2, 1.1, 4, 0.32, 0.55, k['white'])
    wins(p, k['glass'], 'l', -1.4, 2.2, 2.2, 0.15, 2, 1.1, 3, 0.32, 0.55, k['white'])
    wins(p, k['glass'], 'r', 1.4, 2.2, 2.2, 0.15, 2, 1.1, 3, 0.32, 0.55, k['white'])
    prism(p, k['tile'], 3.1, 3.1, 1.2, (0, 2.2, 2.4), 'x')
    box(p, k['brick'], (0.3, 0.3, 0.7), (0.8, 2.6, 3.2))                 # baca
    block(p, k['wood'], 0, 0.1, 0, 1.6, 0.7, 0.1)                       # veranda
    for x in (-0.7, 0.7):
        cyl(p, k['white'], 0.05, 1.0, (x, 0.2, 0.6), verts=8)
    box(p, k['tile'], (1.8, 0.85, 0.08), (0, 0.42, 1.12), rot=(math.radians(10), 0, 0))
    marker(p, 'tabela', (0, 0.05, 1.45), 1.6)

def b_hokka(p, k):
    block(p, mat('Hokka Beyaz', '#f0ebe1', 0.8), 0, 1.0, 0, 2.4, 1.8, 2.0, 0.03)
    box(p, k['glass2'], (1.7, 0.05, 1.0), (0, 0.97, 0.95))
    for i in range(6):
        box(p, k['navy'] if i % 2 == 0 else k['white'], (0.43, 0.7, 0.04), (-1.08 + i * 0.43, 0.65, 1.8), rot=(math.radians(-20), 0, 0))
    block(p, k['wood'], 0, 0.2, 0, 2.0, 0.35, 0.9)                     # tezgah
    marker(p, 'tabela', (0, 0.95, 2.3), 1.6)

def b_yemekhane(p, k):
    # Kaynak notu: dikdörtgen kütle, kırmızı cephe, koyu kırmızı çatı
    block(p, k['concrete'], 0, 0.3, 0, 3.5, 4.6, 0.3)
    block(p, k['red'], 0, 0.4, 0.3, 3.3, 4.4, 2.6, 0.02)
    wins(p, k['glass'], 'f', 0.4, 0, 3.0, 0.45, 2, 1.15, 6, 0.3, 0.7, k['white'])
    wins(p, k['glass'], 'l', -1.65, 2.6, 4.0, 0.45, 2, 1.15, 6, 0.3, 0.7, k['white'])
    wins(p, k['glass'], 'r', 1.65, 2.6, 4.0, 0.45, 2, 1.15, 6, 0.3, 0.7, k['white'])
    cornice(p, k['darkred'], 0, 0.4, 3.3, 4.4, 2.9, 0.12)
    prism(p, k['darkred'], 3.5, 4.6, 0.9, (0, 2.6, 3.02), 'y')
    entrance(p, k, 0, 0.38, 1.1, 1.2)
    marker(p, 'tabela', (0, 0.26, 2.6), 2.4)

def b_kulupler(p, k):
    cols = ['#e4572e', '#3e7fd6', '#f2b134', '#76b041']
    for i, c in enumerate(cols):
        x = -1.2 + i * 0.8
        block(p, mat('Kulup %d' % i, c, 0.6), x, 1.2, 0, 0.72, 1.6, 1.5, 0.02)
        box(p, k['glass2'], (0.4, 0.04, 0.8), (x, 1.18, 0.6))
        box(p, k['dark'], (0.76, 1.64, 0.06), (x, 2.0, 1.53))
    for x in (-1.5, 1.5):                                               # pergola
        cyl(p, k['wood'], 0.05, 1.9, (x, 0.3, 0.95), verts=6)
    for i in range(7):
        box(p, k['wood'], (0.06, 0.9, 0.06), (-1.5 + i * 0.5, 0.65, 1.9))
    box(p, k['wood'], (3.1, 0.06, 0.08), (0, 0.3, 1.9))
    marker(p, 'tabela', (0, 0.25, 2.2), 2.2)

def b_festival(p, k):
    block(p, k['dark'], 0, 1.4, 0, 3.0, 2.0, 0.45)                     # sahne
    for x in (-1.45, 1.45):
        box(p, k['metal'], (0.12, 0.12, 2.6), (x, 1.5, 1.75))
        box(p, k['dark'], (0.45, 0.4, 0.8), (x * 0.92, 0.95, 0.85))     # hoparlör
    box(p, k['metal'], (3.0, 0.12, 0.12), (0, 1.5, 3.0))
    box(p, mat('Festival Afis', '#ff4f9a', 0.5, emit='#ff4f9a', strength=0.6), (2.4, 0.04, 0.9), (0, 2.3, 1.7))
    for i in range(5):
        cyl(p, k['lamp'], 0.08, 0.12, (-1.1 + i * 0.55, 1.45, 2.88), verts=8)
    marker(p, 'tabela', (0, 1.45, 3.35), 2.2)

def b_kutuphane(p, k):
    # Şehit Prof. Dr. İlhan Varank Merkez Kütüphanesi (Commons): gri, 3 kat, önde yüksek sütunlar ve saçak
    W, D, H = 3.2, 3.8, 3.4
    grey = mat('Kutuphane Gri', '#c9cac6', 0.8)
    block(p, grey, 0, 0.9, 0, W, D, H, 0.015)
    wins(p, k['glass'], 'f', 0.9, 0, W - 0.3, 0.1, 3, 1.1, 6, 0.32, 0.7)
    wins(p, k['glass'], 'l', -W / 2, 0.9 + D / 2, D - 0.3, 0.1, 3, 1.1, 5, 0.32, 0.7)
    wins(p, k['glass'], 'r', W / 2, 0.9 + D / 2, D - 0.3, 0.1, 3, 1.1, 5, 0.32, 0.7)
    box(p, grey, (W + 0.3, 1.0, 0.16), (0, 0.45, H + 0.02))             # saçak
    for x in (-1.05, -0.35, 0.35, 1.05):
        box(p, k['white'], (0.2, 0.2, H), (x, 0.1, H / 2))
    block(p, k['concrete'], 0, -0.1, 0, 2.6, 0.5, 0.12)
    cornice(p, grey, 0, 0.9, W, D, H, 0.12)
    palm(p, k, -1.45, -0.15, 1.7)
    palm(p, k, 1.45, -0.15, 1.5)
    marker(p, 'tabela', (0, 0.0, H - 0.15), 2.3)

def b_hamam(p, k):
    stone = mat('Hamam Tasi', '#d8c8a8', 0.9)
    block(p, stone, 0, 0.8, 0, 3.0, 3.4, 1.9, 0.02)
    for z in (0.6, 1.2):
        box(p, k['brick'], (3.02, 3.42, 0.06), (0, 2.5, z))            # tuğla hatıllar
    block(p, k['concrete'], 0, 0.75, 1.9, 3.1, 3.5, 0.12)
    dome(p, k['roof'], 0.95, (0, 2.6, 2.02), seg=16)
    cyl(p, k['roof'], 0.12, 0.25, (0, 2.6, 3.0), verts=8)
    for x, y in ((-1.0, 1.4), (1.0, 1.4), (-1.0, 3.6), (1.0, 3.6)):
        dome(p, k['roof'], 0.38, (x, y, 2.02), seg=12)
    for x, y in ((-0.3, 2.3), (0.3, 2.3), (0, 2.9), (-0.4, 2.85), (0.4, 2.85)):
        sphere(p, k['glass2'], 0.05, (x, y, 2.75), seg=6)               # kubbe ışıklıkları
    box(p, k['wood'], (0.6, 0.05, 1.0), (0, 0.77, 0.5))
    cyl(p, k['wood'], 0.3, 0.05, (0, 0.77, 1.0), rot=(R90, 0, 0), verts=12, smooth=False)
    wins(p, k['glass'], 'f', 0.8, 0, 2.6, 0.5, 1, 1.2, 4, 0.22, 0.4, None, True)
    marker(p, 'tabela', (0, 0.7, 1.62), 1.9)

def b_kongre(p, k):
    W, D = 3.3, 4.2
    block(p, k['concrete'], 0, 0.6, 0, W, D, 3.0, 0.02)
    block(p, k['glass2'], 0, 0.35, 0, W - 0.2, 0.3, 2.4)
    for x in (-1.2 + 0.6 * i for i in range(5)):
        box(p, k['metal'], (0.04, 0.32, 2.4), (x, 0.5, 1.2))
    box(p, k['white'], (W + 0.4, 1.3, 0.14), (0, 0.4, 2.55), rot=(math.radians(-6), 0, 0))   # eğik saçak
    cyl(p, k['darkcon'], 1.5, D - 0.6, (0, 0.6 + D / 2, 3.0), rot=(R90, 0, 0), verts=24)      # tonoz çatı
    block(p, k['concrete'], 0, -0.2, 0, 3.0, 0.4, 0.1)
    marker(p, 'tabela', (0, 0.3, 2.85), 2.4)

def b_eef(p, k):
    # Kaynak notu: önden cephe ve iki blok arasında camlı bağlantı köprüsü
    fh = 0.95
    for x in (-1.05, 1.05):
        block(p, k['stone'], x, 0.5, 0, 1.25, 4.0, 4 * fh + 0.2, 0.015)
        wins(p, k['glass'], 'f', 0.5, x, 1.1, 0.1, 4, fh, 3, 0.26, 0.52, k['white'])
        wins(p, k['glass'], 'l' if x < 0 else 'r', x - 0.625 if x < 0 else x + 0.625, 2.5, 3.8, 0.1, 4, fh, 5, 0.26, 0.52, k['white'])
        cornice(p, k['white'], x, 0.5, 1.25, 4.0, 4 * fh + 0.2, 0.1, 0.04)
    block(p, k['glass2'], 0, 1.4, 1.95, 0.9, 1.0, 1.7)                  # cam köprü
    for z in (1.95, 2.85, 3.65):
        box(p, k['metal'], (0.9, 1.02, 0.04), (0, 1.9, z))
    entrance(p, k, 0, 1.4, 0.8, 1.2)
    marker(p, 'tabela', (0, 1.28, 1.6), 1.2)

def b_makine(p, k):
    modern_faculty(p, k, mat('Makine Tas', '#d9d2c2', 0.85), floors=3, D=2.4, atrium=False)
    entrance(p, k, 0, 0.48)
    # arkada atölye: testere dişi çatı
    block(p, k['darkcon'], 0, 2.9, 0, 3.2, 2.0, 1.8)
    for i in range(4):
        prism(p, k['metal'], 0.8, 2.0, 0.55, (-1.2 + i * 0.8, 3.9, 1.8), 'y')
        box(p, k['glass2'], (0.04, 2.0, 0.45), (-1.2 + i * 0.8 + 0.36, 3.9, 2.05))
    cyl(p, k['metal'], 0.14, 1.6, (1.3, 4.5, 2.6), verts=10)          # baca
    marker(p, 'tabela', (0, 0.22, 1.25), 2.2)

def b_insaat(p, k):
    # Kaynak notu: çok bloklu, beyaz çatı, gri/kahverengi cephe
    greyb = mat('Insaat Gri', '#9a9690', 0.85)
    brownb = mat('Insaat Kahve', '#8b6a52', 0.85)
    for x, y, w, d, fl, m in ((-1.0, 0.5, 1.3, 3.2, 4, greyb), (0.75, 0.9, 1.6, 2.2, 3, brownb), (0.2, 3.2, 3.0, 1.4, 2, greyb)):
        H = fl * 0.95 + 0.15
        block(p, m, x, y, 0, w, d, H, 0.015)
        wins(p, k['glass'], 'f', y, x, w - 0.2, 0.1, fl, 0.95, max(2, int(w / 0.42)), 0.26, 0.5)
        wins(p, k['glass'], 'l', x - w / 2, y + d / 2, d - 0.2, 0.1, fl, 0.95, max(2, int(d / 0.5)), 0.26, 0.5)
        wins(p, k['glass'], 'r', x + w / 2, y + d / 2, d - 0.2, 0.1, fl, 0.95, max(2, int(d / 0.5)), 0.26, 0.5)
        cornice(p, k['white'], x, y, w, d, H, 0.14, 0.05)               # beyaz çatı
    entrance(p, k, 0.75, 0.88, 0.8, 1.1)
    marker(p, 'tabela', (-1.0, 0.4, 1.4), 1.3)

def b_kimya(p, k):
    H = modern_faculty(p, k, mat('Kimya Tas', '#dfd5c0', 0.85), floors=4)
    for i, x in enumerate((-1.1, -0.6, 0.9)):                          # laboratuvar bacaları
        cyl(p, k['metal'], 0.11, 0.9, (x, 3.8, H + 0.45), verts=10)
        cyl(p, k['dark'], 0.14, 0.08, (x, 3.8, H + 0.92), verts=10)

def b_gemi(p, k):
    H = modern_faculty(p, k, mat('Gemi Tas', '#e0d8c6', 0.85), floors=3, D=2.6)
    box(p, k['navy'], (3.22, 2.62, 0.18), (0, 0.5 + 1.3, H - 0.25))
    block(p, k['concrete'], 0, 3.25, 0, 3.0, 1.6, 1.3)                  # deney havuzu binası
    cyl(p, k['roof'], 0.8, 3.0, (0, 4.05, 1.3), rot=(0, R90, 0), verts=16)
    # önde çapa anıtı
    cyl(p, k['dark'], 0.05, 0.9, (1.35, 0.0, 0.45), verts=8)
    box(p, k['dark'], (0.5, 0.06, 0.06), (1.35, 0.0, 0.75))
    for s in (-1, 1):
        box(p, k['dark'], (0.06, 0.06, 0.3), (1.35 + s * 0.22, 0.0, 0.15), rot=(0, s * math.radians(35), 0))

def b_bilgisayar(p, k):
    W, D, H = 3.0, 3.6, 3.8
    block(p, k['dark'], 0, 0.7, 0, W, D, H, 0.02)
    block(p, k['glass2'], 0, 0.66, 0.15, W - 0.2, D + 0.08, H - 0.3)
    for z in (1.0, 1.95, 2.9):
        box(p, k['dark'], (W + 0.02, D + 0.1, 0.06), (0, 0.7 + D / 2, z))
    for x in (-1.0, 0, 1.0):
        box(p, k['dark'], (0.05, 0.1, H - 0.3), (x, 0.63, H / 2))
    box(p, k['led'], (W + 0.04, 0.04, 0.05), (0, 0.62, H - 0.08))
    for i in range(3):
        box(p, k['metal'], (0.5, 0.35, 0.4), (-0.8 + i * 0.8, 2.6, H + 0.2))
    cyl(p, k['metal'], 0.03, 1.2, (1.2, 1.4, H + 0.6), verts=6)
    sphere(p, k['led'], 0.06, (1.2, 1.4, H + 1.22), seg=8)
    entrance(p, k, 0, 0.62, 0.9, 1.0)
    marker(p, 'tabela', (0, 0.5, H - 0.4), 2.2)

def b_teknopark(p, k):
    for x, h in ((-0.8, 6.0), (0.85, 4.6)):
        block(p, k['glass'], x, 0.8, 0, 1.4, 3.2, h, 0.02)
        for z in (0.75 * i for i in range(1, int(h / 0.75) + 1)):
            box(p, k['white'], (1.42, 3.22, 0.05), (x, 2.4, z))
        for xx in (x - 0.35, x + 0.35):
            box(p, k['white'], (0.04, 0.05, h), (xx, 0.78, h / 2))
        cornice(p, k['white'], x, 0.8, 1.4, 3.2, h, 0.12, 0.03)
    block(p, k['glass2'], 0.05, 1.5, 0, 0.5, 1.6, 2.2)
    box(p, k['led'], (1.42, 0.04, 0.06), (-0.8, 0.76, 5.9))
    marker(p, 'tabela', (0.85, 0.7, 4.3), 1.3)

def b_cukursaray(p, k):
    # Çukursaray (Yıldız, Commons PD fotoğraf): pembe cephe, beyaz plastır ve silmeler, kemerli pencereler
    neoclassic(p, k, k['pink'], floors=3, W=3.2, D=3.4)
    block(p, k['white'], 0, 0.0, 0, 1.3, 0.45, 0.3)                    # giriş merdiveni
    tree(p, k, -1.4, -0.1, 0.9)

PROPS = {1: lambda p, k: dorm(p, k, k['cream'], mat('FSM Bant', '#8b5a3c', 0.7)),
         3: lambda p, k: dorm(p, k, mat('Gulbahar Siva', '#ead2c0', 0.85), mat('Gulbahar Bant', '#6f8f7a', 0.7)),
         6: b_mimarlik, 8: b_sanat, 9: b_iibf, 11: b_21co, 13: b_buyukev, 14: b_hokka,
         16: b_yemekhane, 18: b_kulupler, 19: b_festival, 21: b_kutuphane, 23: b_hamam, 24: b_kongre,
         26: b_eef, 27: b_makine, 29: b_insaat, 31: b_kimya, 32: b_gemi, 34: b_bilgisayar,
         37: b_teknopark}
# 39 Çukursaray: kullanıcı oyundaki eski (prosedürel) pembe köşkü daha sevimli buldu; Blender modeli kullanılmıyor.

# ------------------------------------------------------------------ ev ve otel
def house(p, k):
    """Ev: 0.42 x 0.38 tabanlı, yeşil, beşik çatılı (oyunda y=0 kareye oturur)."""
    g = mat('Ev Yesil', '#2e8a4f', 0.6)
    gr = mat('Ev Cati', '#1f5f37', 0.6)
    block(p, g, 0, -0.19, 0, 0.42, 0.38, 0.3, 0.01)
    prism(p, gr, 0.48, 0.44, 0.2, (0, 0, 0.3), 'x')
    box(p, mat('Ev Kapi', '#f4efe2', 0.6), (0.09, 0.02, 0.15), (0, -0.2, 0.075))
    for x in (-0.13, 0.13):
        box(p, mat('Ev Pencere', '#fff3c4', 0.4, emit='#ffd98a', strength=0.6), (0.07, 0.02, 0.07), (x, -0.2, 0.18))
    box(p, gr, (0.06, 0.06, 0.14), (0.12, 0.05, 0.45))

def hotel(p, k):
    """Otel: 1.5 x 0.5 tabanlı, kırmızı, üç kat, çatı tabelası."""
    r = mat('Otel Kirmizi', '#c8342b', 0.55)
    block(p, r, 0, -0.25, 0, 1.5, 0.5, 0.62, 0.015)
    for z in (0.16, 0.36, 0.54):
        for i in range(6):
            box(p, mat('Otel Pencere', '#fff3c4', 0.4, emit='#ffd98a', strength=0.8), (0.12, 0.02, 0.1), (-0.6 + i * 0.24, -0.26, z))
    box(p, mat('Otel Kapi', '#2b3036', 0.5), (0.22, 0.02, 0.22), (0, -0.26, 0.11))
    prism(p, mat('Otel Cati', '#8f211b', 0.6), 1.56, 0.56, 0.22, (0, 0, 0.62), 'x')
    box(p, mat('Otel Tabela', '#ffcc33', 0.4, emit='#ffcc33', strength=1.2), (0.5, 0.03, 0.12), (0, -0.27, 0.73))

# ------------------------------------------------------------------ önizleme
def showcase(roots, cols=6):
    sc = bpy.context.scene
    for n, p in enumerate(roots):
        p.location = ((n % cols) * 4.6 - (cols - 1) * 2.3, (n // cols) * 7.0, 0)
    bpy.ops.mesh.primitive_plane_add(size=200, location=(0, 0, -0.01))
    bpy.context.object.data.materials.append(mat('Zemin', '#cfc7b4', 0.9))
    w = bpy.data.worlds.new('dunya')
    w.use_nodes = True
    w.node_tree.nodes['Background'].inputs['Color'].default_value = (0.55, 0.62, 0.72, 1)
    w.node_tree.nodes['Background'].inputs['Strength'].default_value = 0.8
    sc.world = w
    sun = bpy.data.objects.new('gunes', bpy.data.lights.new('gunes', 'SUN'))
    sun.data.energy = 3.5
    sun.rotation_euler = (math.radians(50), math.radians(10), math.radians(-35))
    sc.collection.objects.link(sun)
    cam = bpy.data.objects.new('kamera', bpy.data.cameras.new('kamera'))
    sc.collection.objects.link(cam)
    cam.data.lens = 32
    rows = (len(roots) + cols - 1) // cols
    cam.location = (0, -16, 22)
    target = Vector((0, rows * 3.2 - 2, 1.5))
    cam.rotation_euler = (target - cam.location).to_track_quat('-Z', 'Y').to_euler()
    sc.camera = cam
    sc.render.engine = 'BLENDER_EEVEE'
    sc.render.resolution_x, sc.render.resolution_y = 2000, 1400
    sc.view_settings.view_transform = 'AgX'
    os.makedirs(PREVIEW, exist_ok=True)
    sc.render.filepath = os.path.join(PREVIEW, 'binalar.png')
    bpy.ops.render.render(write_still=True)
    print('RENDER', sc.render.filepath)

def main():
    reset()
    k = M()
    os.makedirs(OUT, exist_ok=True)
    roots = []
    only = [int(a) for a in ARGS if a.isdigit()]
    for i, build in PROPS.items():
        if only and i not in only:
            continue
        p = root('bina-%d' % i)
        build(p, k)
        merge(p)
        export_glb(p, os.path.join(OUT, 'bina-%d.glb' % i))
        roots.append(p)
    for name, build in (('ev', house), ('otel', hotel)):
        p = root(name)
        build(p, k)
        merge(p)
        export_glb(p, os.path.join(OUT, name + '.glb'))
        for o in [p, *p.children_recursive]:
            o.hide_render = True
    if '--render' in ARGS:
        showcase(roots)

main()

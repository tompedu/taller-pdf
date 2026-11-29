import re, os, shutil, sys
# Uso: python3 build/build_ionos.py [carpeta_salida]   (por defecto dist/taller-pdf)
ROOT = os.path.abspath(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..'))
OUT = sys.argv[1] if len(sys.argv) > 1 else os.path.join(ROOT, 'dist', 'taller-pdf')
NM = os.path.join(ROOT, 'node_modules')
src = open(os.path.join(ROOT, 'src', 'taller-pdf.html'), encoding='utf-8').read()
if os.path.exists(OUT): shutil.rmtree(OUT)
for d in ['assets', 'vendor', 'fonts']: os.makedirs(os.path.join(OUT, d))

title = re.search(r'<title>(.*?)</title>', src).group(1)
css = re.search(r'<style>(.*?)</style>', src, re.S).group(1)
scripts = re.findall(r'<script>(.*?)</script>', src, re.S); assert len(scripts) == 1
arranque = re.search(r'<script data-arranque>(.*?)</script>', src, re.S).group(1)
js = scripts[0]
body = src
body = re.sub(r'<title>.*?</title>\n', '', body)
body = re.sub(r'<link rel="preconnect"[^>]*>\n', '', body)
body = re.sub(r'<link rel="stylesheet" href="https://fonts.googleapis.com[^>]*>\n', '', body)
body = re.sub(r'<style>.*?</style>\n', '', body, flags=re.S)
body = re.sub(r'<script>.*?</script>\n?', '', body, flags=re.S)
body = re.sub(r'<script data-arranque>.*?</script>\n?', '', body, flags=re.S)
cdn = {
 'https://cdn.jsdelivr.net/npm/@cantoo/pdf-lib@2.11.1/dist/pdf-lib.min.js': 'vendor/pdf-lib.min.js',
 'https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.min.js': 'vendor/pdf.min.js',
 'https://cdnjs.cloudflare.com/ajax/libs/Sortable/1.15.2/Sortable.min.js': 'vendor/Sortable.min.js',
}
for a, b in cdn.items():
    assert a in body, a; body = body.replace(a, b)
assert 'https://' not in re.sub(r'<a [^>]*>', '', body), 'external URL left in markup'
body = body.strip() + '\n<script src="vendor/autoscript.js"></script>\n<script src="assets/app.js"></script>\n'

reset = """/* Base: márgenes, zonas seguras del móvil y tamaño de letra */
:root{color-scheme:light;padding-top:env(safe-area-inset-top,0px);padding-bottom:env(safe-area-inset-bottom,0px)}
body{margin:0;font-size:14px}
img{max-width:100%}
"""
open(os.path.join(OUT, 'assets/app.css'), 'w', encoding='utf-8').write(reset + css.strip() + '\n')
cfg = "/* Taller PDF: configuración de alojamiento propio */\nwindow.TALLER_WORKER = 'vendor/pdf.worker.min.js';\nwindow.TALLER_STD_FONTS = 'vendor/standard_fonts/';\nwindow.TALLER_PWA = true;\n"
open(os.path.join(OUT, 'assets/app.js'), 'w', encoding='utf-8').write(cfg + js.strip() + '\n')

# fuentes
fonts = {'plus-jakarta-sans': ['400', '500', '600', '700', '800'], 'ibm-plex-mono': ['400', '500'], 'caveat': ['600'], 'dancing-script': ['600'], 'allura': ['400']}
fcss = '/* Fuentes alojadas en el propio servidor (sin Google Fonts) */\n'
for fam, ws in fonts.items():
    for w in ws:
        c = open(os.path.join(NM, '@fontsource', fam, w + '.css'), encoding='utf-8').read()
        for block in re.findall(r'/\* [^*]+ \*/\n@font-face \{.*?\}\n?', c, re.S):
            m = re.search(r'url\(\./files/([^)]+?\.woff2)\)', block)
            if not m or not re.search(r'-(latin|latin-ext)-\d+-normal', m.group(1)): continue
            block = re.sub(r"src: [^;]+;", "src: url(../fonts/%s) format('woff2');" % m.group(1), block)
            fcss += block.rstrip() + '\n\n'
            shutil.copy(os.path.join(NM, '@fontsource', fam, 'files', m.group(1)), os.path.join(OUT, 'fonts', m.group(1)))
open(os.path.join(OUT, 'assets/fonts.css'), 'w', encoding='utf-8').write(fcss)

# librerías
shutil.copy(os.path.join(NM, '@cantoo/pdf-lib/dist/pdf-lib.min.js'), os.path.join(OUT, 'vendor/pdf-lib.min.js'))
shutil.copy(os.path.join(NM, 'pdfjs-dist/build/pdf.min.js'), os.path.join(OUT, 'vendor/pdf.min.js'))
shutil.copy(os.path.join(NM, 'pdfjs-dist/build/pdf.worker.min.js'), os.path.join(OUT, 'vendor/pdf.worker.min.js'))
shutil.copy(os.path.join(NM, 'sortablejs/Sortable.min.js'), os.path.join(OUT, 'vendor/Sortable.min.js'))
shutil.copy(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'afirma', 'autoscript.js'), os.path.join(OUT, 'vendor/autoscript.js'))
shutil.copytree(os.path.join(NM, 'pdfjs-dist/standard_fonts'), os.path.join(OUT, 'vendor/standard_fonts'))
licdir = os.path.join(OUT, 'vendor/LICENCIAS'); os.makedirs(licdir)
for name, path in [('pdf-lib (MIT)', '@cantoo/pdf-lib/LICENSE.md'), ('pdf.js (Apache-2.0)', 'pdfjs-dist/LICENSE'), ('SortableJS (MIT)', 'sortablejs/LICENSE')]:
    p = os.path.join(NM, path)
    if not os.path.exists(p):
        alt = [f for f in os.listdir(os.path.dirname(p)) if f.upper().startswith('LICENSE')]
        p = os.path.join(os.path.dirname(p), alt[0]) if alt else None
    if p: shutil.copy(p, os.path.join(licdir, name.split(' ')[0] + '.txt'))

index = """<!doctype html>
<html lang="es">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">
<title>%s</title>
<meta name="description" content="Edita, firma, une, separa y protege PDF desde el navegador. Los archivos no salen de tu equipo.">
<meta name="theme-color" content="#FFFFFF" media="(prefers-color-scheme: light)">
<meta name="theme-color" content="#161C28" media="(prefers-color-scheme: dark)">
<meta name="application-name" content="Taller PDF">
<meta name="apple-mobile-web-app-capable" content="yes">
<meta name="mobile-web-app-capable" content="yes">
<meta name="apple-mobile-web-app-title" content="Taller PDF">
<meta name="apple-mobile-web-app-status-bar-style" content="default">
<meta name="format-detection" content="telephone=no">
<link rel="manifest" href="manifest.webmanifest">
<link rel="apple-touch-icon" href="icons/apple-touch-icon.png">
<meta name="referrer" content="no-referrer">
<link rel="icon" href="favicon.svg" type="image/svg+xml">
<link rel="stylesheet" href="assets/fonts.css">
<link rel="stylesheet" href="assets/app.css">
<script src="assets/arranque.js"></script>
</head>
<body>
%s</body>
</html>
""" % (title, body)
open(os.path.join(OUT, 'index.html'), 'w', encoding='utf-8').write(index)
open(os.path.join(OUT, 'favicon.svg'), 'w').write('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 32"><rect width="32" height="32" rx="8" fill="#141B2D"/><g fill="none" stroke="#fff" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M18.5 7H11a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V11.5z"/><path d="M18.5 7v4.5H23"/><path d="M13 20.5l4.5-4.5 2 2-4.5 4.5H13z"/></g></svg>\n')
import datetime
v = datetime.datetime.now().strftime('%Y%m%d%H%M')
idx = os.path.join(OUT, 'index.html'); h = open(idx, encoding='utf-8').read()
open(os.path.join(OUT, 'assets', 'arranque.js'), 'w', encoding='utf-8').write(arranque.strip() + '\n')
h = h.replace('assets/arranque.js"', 'assets/arranque.js?v=' + v + '"').replace('assets/app.js"', 'assets/app.js?v=' + v + '"').replace('assets/app.css"', 'assets/app.css?v=' + v + '"').replace('assets/fonts.css"', 'assets/fonts.css?v=' + v + '"')
open(idx, 'w', encoding='utf-8').write(h)
here = os.path.dirname(os.path.abspath(__file__))
shutil.copy(os.path.join(here, 'htaccess.txt'), os.path.join(OUT, '.htaccess'))
shutil.copy(os.path.join(here, 'robots.txt'), os.path.join(OUT, 'robots.txt'))
shutil.copy(os.path.join(here, 'LEEME.txt'), os.path.join(OUT, 'LEEME.txt'))
open(os.path.join(OUT, 'vendor/LICENCIAS/autoscript.txt'), 'w', encoding='utf-8').write('autoscript.js (Cliente @firma / AutoFirma)\nCopyright Gobierno de España. Licencia dual GPL 2+ / EUPL 1.1.\nFuente: https://github.com/ctt-gob-es/clienteafirma\n')
# ---- app instalable (PWA): iconos, manifiesto y service worker
import json, hashlib
os.makedirs(os.path.join(OUT, 'icons'))
for n in ['icon-192.png', 'icon-512.png', 'maskable-512.png', 'apple-touch-icon.png', 'sc-escanear.png', 'sc-firmar.png', 'sc-unir.png', 'sc-editar.png', 'archivo-pdf-32.png', 'archivo-pdf-48.png', 'archivo-pdf-256.png']: shutil.copy(os.path.join(here, 'icons', n), os.path.join(OUT, 'icons', n))
manifest = {
  "id": "./", "name": "Taller PDF", "short_name": "Taller PDF", "lang": "es", "dir": "ltr",
  "description": "Edita, firma, une, separa, escanea y protege PDF. Los archivos no salen de tu dispositivo.",
  "start_url": "./", "scope": "./", "display": "standalone",
  "background_color": "#F5F7FB", "theme_color": "#FFFFFF", "categories": ["productivity", "utilities", "education"],
  "icons": [
    {"src": "icons/icon-192.png", "sizes": "192x192", "type": "image/png", "purpose": "any"},
    {"src": "icons/icon-512.png", "sizes": "512x512", "type": "image/png", "purpose": "any"},
    {"src": "icons/maskable-512.png", "sizes": "512x512", "type": "image/png", "purpose": "maskable"}
  ],
  "shortcuts": [
    {"name": "Escanear documento", "short_name": "Escanear", "description": "Haz una foto a un documento y conviértelo en PDF", "url": "./?accion=escanear", "icons": [{"src": "icons/sc-escanear.png", "sizes": "192x192", "type": "image/png"}]},
    {"name": "Firmar un PDF", "short_name": "Firmar", "description": "Firma un PDF a mano", "url": "./?accion=firmar", "icons": [{"src": "icons/sc-firmar.png", "sizes": "192x192", "type": "image/png"}]},
    {"name": "Unir varios PDF", "short_name": "Unir PDF", "description": "Junta varios PDF en uno", "url": "./?accion=unir", "icons": [{"src": "icons/sc-unir.png", "sizes": "192x192", "type": "image/png"}]},
    {"name": "Editar un PDF", "short_name": "Editar", "description": "Cambia el texto o escribe encima de un PDF", "url": "./?accion=editar", "icons": [{"src": "icons/sc-editar.png", "sizes": "192x192", "type": "image/png"}]}
  ],
  "share_target": {"action": "./compartir", "method": "POST", "enctype": "multipart/form-data",
    "params": {"title": "title", "text": "text", "files": [{"name": "files", "accept": ["application/pdf", ".pdf", "image/jpeg", "image/png", "image/webp", "image/*"]}]}},
  "file_handlers": [{"action": "./?abrir", "accept": {"application/pdf": [".pdf"]},
    "icons": [{"src": "icons/archivo-pdf-%s.png" % n, "sizes": "%sx%s" % (n, n), "type": "image/png"} for n in (32, 48, 256)]}]
}
open(os.path.join(OUT, 'manifest.webmanifest'), 'w', encoding='utf-8').write(json.dumps(manifest, ensure_ascii=False, indent=2) + '\n')
h = open(idx, encoding='utf-8').read()
pre = ['./'] + re.findall(r'(?:href|src)="((?:assets|vendor)/[^"]+)"', h)
for root, _, files in os.walk(OUT):
    for f in files:
        rel = os.path.relpath(os.path.join(root, f), OUT).replace(os.sep, '/')
        if rel.startswith(('fonts/', 'vendor/standard_fonts/', 'icons/')) or rel in ('vendor/pdf.worker.min.js', 'favicon.svg', 'manifest.webmanifest'): pre.append(rel)
pre = sorted(set(pre), key=pre.index)
dig = hashlib.sha256()
for rel in pre:
    fp = os.path.join(OUT, 'index.html' if rel == './' else rel.split('?')[0]); dig.update(open(fp, 'rb').read())
ver = v + '-' + dig.hexdigest()[:8]
sw = open(os.path.join(here, 'sw.template.js'), encoding='utf-8').read().replace('__VERSION__', ver).replace('__ASSETS__', json.dumps(pre, indent=1))
open(os.path.join(OUT, 'sw.js'), 'w', encoding='utf-8').write(sw)
print('built', OUT, 'sw', ver, len(pre), 'files')

from pathlib import Path
from datetime import datetime,date,timedelta
from zoneinfo import ZoneInfo
import argparse,json,re,shutil,html,hashlib

def build(source,output,day,site_url=None):
    import importlib.util
    spec=importlib.util.spec_from_file_location("private_calendar",source/"weekly_calendar.py")
    module=importlib.util.module_from_spec(spec); spec.loader.exec_module(module)
    calendar=json.loads((source/'calendar.json').read_text(encoding='utf-8'))
    prelaunch=day<date.fromisoformat(calendar['start'])
    if prelaunch:
        # Verify the authenticated checkout is usable, without publishing its contents.
        first=module.select_week(source,date.fromisoformat(calendar['start']))
        first_dir=source/'private-previews'/first['poem_id']
        for required in (source/'master-poems.json',first_dir/'index.html',first_dir/(first['poem_id']+'.webp')):
            if not required.is_file(): raise FileNotFoundError('Private source incomplete')
        w={'start':calendar['start'],'end':calendar['start'],'poem_id':'prelaunch'}
    else:
        w=module.select_week(source,day)
    slug=w['poem_id']
    if not re.fullmatch(r'[a-z0-9-]+',slug): raise ValueError('Invalid poem identifier')
    src=Path(__file__).resolve().parent/'prelaunch' if prelaunch else source/'private-previews'/slug
    text=(src/'index.html').read_text(encoding='utf-8')
    def replace(pattern,value):
        nonlocal text
        text,n=re.subn(pattern,lambda m:value,text,count=1,flags=re.S)
        if n!=1: raise ValueError('Expected preview element missing')
    start=date.fromisoformat(w['start']); end=date.fromisoformat(w['end'])
    label=f'{start:%B} {start.day}, {start.year} – {end:%B} {end.day}, {end.year}'
    replace(r'<div class="preview">.*?</div>','')
    replace(r'<meta name="robots" content="noindex,nofollow">','<meta name="robots" content="index,follow">')
    replace(r'<title>.*?</title>','<title>Poetry by William Pease — Weekly Poem</title>')
    replace(r'<p class="date">.*?</p>',f'<p class="date">{html.escape(label)}</p>')
    replace(r'<p>Installation and offline access will be enabled.*?</p>','<p>Install for quick access. No registration required.</p><button id="install-app" hidden>Install App</button><p id="install-status" role="status"></p><details><summary>Phone or tablet instructions</summary><p>Android Chrome: menu → Add to Home screen or Install app. iPhone or iPad Safari: Share → Add to Home Screen.</p></details><details><summary>Desktop instructions</summary><p>Chrome or Edge: use the browser’s install option if available. Windows: download the shortcut below and move it to your desktop.</p><button class="secondary" id="desktop-shortcut">Download Windows Desktop Shortcut</button><p>The shortcut opens the website; it is not a standalone installer. You may change its icon in Windows shortcut properties.</p></details>' )
    replace(r'<p>This preview requires no registration.*?</p>','<p>This website requires no registration and includes no analytics or tracking scripts. External links are governed by their providers’ privacy policies.</p>')
    text=text.replace('</head>', '<link rel="manifest" href="manifest.webmanifest"><meta name="theme-color" content="#123c28"><link rel="apple-touch-icon" href="icon-180.png"><link rel="icon" href="icon.ico"><style>[hidden]{display:none!important}</style></head>')
    text=text.replace('<main>', '<p id="offline-status" hidden role="status" style="text-align:center;padding:8px">Offline — showing the last downloaded poem. Reconnect for the current weekly publication.</p><main>')
    text=text.replace('</body>', '<script src="install.js" defer></script></body>')
    # Publish stable homepage metadata, never future content.
    title=html.unescape(re.search(r'<h2 id="poem-title">(.*?)</h2>',text,re.S).group(1))
    description='Discover a new featured poem every Monday. Words of faith, life, honor and remembrance. Always free.'
    def meta(name,value): return f'<meta property="{name}" content="{html.escape(value,quote=True)}">'
    tags='<meta name="description" content="'+html.escape(description,quote=True)+'">'+meta('og:type','website')+meta('og:title','Poetry by William Pease')+meta('og:description',description)+meta('og:site_name','Poetry by William Pease')
    if site_url:
        from urllib.parse import urlsplit
        u=urlsplit(site_url)
        if u.scheme!='https' or not u.netloc or u.query or u.fragment: raise ValueError('Use a valid HTTPS site URL')
        home=site_url.rstrip('/')+'/'
        tags+=f'<link rel="canonical" href="{html.escape(home,quote=True)}">'+meta('og:url',home)+meta('og:image',home+'social-preview.jpg')+meta('og:image:type','image/jpeg')+meta('og:image:width','1200')+meta('og:image:height','630')+meta('og:image:alt','Poetry by William Pease. A new poem every Monday. Always free.')
    text=text.replace('</head>',tags+'</head>')
    replace(r'<script>const share=.*?</script>','<script src="share.js" defer></script>')
    text=text.replace('<div id="status"','<button class="secondary" id="invite">Invite a Friend</button><div id="status"',1)
    text=text.replace('Explore William Pease’s published books and connect with the author.','Enjoy the poetry? Explore William Pease’s published books and connect with the author.')
    text=text.replace('<p>Poetry by William Pease · Published with author permission</p>','<p><a href="https://www.amazon.com/stores/author/B08PL5P38T/allbooks" target="_blank" rel="noopener noreferrer">Books by William Pease</a> · <a href="https://www.facebook.com/william.pease.3" target="_blank" rel="noopener noreferrer">Facebook</a></p><p>Poetry by William Pease · Published with author permission</p>')
    # Accessible reading controls and accurate, local-storage-aware privacy disclosure.
    text=text.replace('</head>', '<link rel="stylesheet" href="accessibility.css"></head>')
    text=text.replace('<h2 id="poem-title">','<h2 id="poem-title" tabindex="-1">')
    text=text.replace('<div class="verses">','<fieldset class="reading-tools"><legend>Reading text size</legend><div class="reading-buttons"><button type="button" class="secondary" id="reading-smaller" aria-label="Decrease poem text size">Smaller</button><button type="button" class="secondary" id="reading-larger" aria-label="Increase poem text size">Larger</button><button type="button" class="secondary" id="reading-reset" aria-label="Reset poem text size to default">Reset</button></div><p id="reading-status" role="status">Poem text size: 100%</p></fieldset><div class="verses">',1)
    text=text.replace('<aside class="actions">','<aside class="actions" aria-label="Sharing, installation and author information">')
    text=text.replace('<p>This website requires no registration and includes no analytics or tracking scripts. External links are governed by their providers’ privacy policies.</p>','<p>No account, subscription or personal information is required. This website does not include analytics, advertising or tracking scripts.</p><p>Your reading text size is stored only in this browser on your device. The optional offline feature stores website files and the most recently downloaded weekly poem on your device. Use Reset in Reading text size to clear that preference; use your browser’s site-data settings to remove cached files.</p><p>GitHub Pages hosts this website and may process technical information, including IP addresses, under its own <a href="https://docs.github.com/en/site-policy/privacy-policies/github-general-privacy-statement" target="_blank" rel="noopener noreferrer">privacy statement</a>.</p><p>Amazon, Facebook and any sharing destination are external services with their own privacy practices. Copying or sharing is initiated by you.</p>')
    text=text.replace('<p>Poetry by William Pease · Published with author permission</p>','<p>Poetry © William Pease. Published with author permission.</p><p>Original AI-generated illustrations created for this project.</p>')
    text=text.replace('</body>','<script src="reading.js" defer></script></body>')
    if prelaunch:
        text=text.replace('<meta name="robots" content="index,follow">','<meta name="robots" content="noindex,nofollow">')
        text=text.replace('<body>','<body data-prelaunch="true">')
        text=text.replace('<p class="date">'+html.escape(label)+'</p>','<p class="date">Official launch: December 7, 2026</p>')
        text=text.replace('Read Website Preview by William Pease. A new original poem every Monday. Always free.','Temporary website test. First featured poem December 7, 2026.')
        text=text.replace('Poetry © William Pease. Published with author permission.','Website test only. No original poem is published on this page.')
        text=text.replace('Original AI-generated illustrations created for this project.','Decorative placeholder for testing.')
    # Shared footer for every publication; privacy remains accessible without JavaScript.
    replace(r'<footer><details id="privacy"[^>]*><summary[^>]*>Privacy</summary>(.*?)</details>(<p><a href="https://www.amazon.com/.*?</p>)(.*?)</footer>',
        re.sub(r'<footer><details id="privacy"[^>]*><summary[^>]*>Privacy</summary>(.*?)</details><p>(<a href="https://www.amazon.com/.*?</a> · <a href="https://www.facebook.com/.*?</a>)</p>(.*?)</footer>',
        lambda m: '<footer><div class="footer-links" aria-label="Footer links"><a href="#privacy">Privacy</a><span aria-hidden="true">·</span>'+m[2].replace(' · ', '<span aria-hidden="true">·</span>')+'</div><section id="privacy" aria-label="Privacy information" tabindex="-1">'+m[1]+'</section><div class="footer-notes">'+m[3]+'</div></footer>',
        re.search(r'<footer>.*?</footer>',text,re.S).group(0),flags=re.S))
    if '<div class="footer-links"' not in text: raise ValueError('Footer conversion failed')
    if output.exists(): raise SystemExit('Output must not already exist; choose an empty new path.')
    for name in ('author.jpg',slug+'.webp'):
        if not (src/name).is_file(): raise FileNotFoundError('Required image missing')
    output.mkdir(parents=True)
    (output/'index.html').write_text(text,encoding='utf-8')
    for name in ('author.jpg',slug+'.webp'): shutil.copyfile(src/name,output/name)
    assets=Path(__file__).resolve().parent/'pwa'
    for name in ('manifest.webmanifest','install.js','share.js','reading.js','accessibility.css','icon-192.png','icon-512.png','icon-180.png','icon.ico','social-preview.jpg'): shutil.copyfile(assets/name,output/name)
    files=['index.html','author.jpg',slug+'.webp','manifest.webmanifest','install.js','share.js','reading.js','accessibility.css','icon-192.png','icon-512.png','icon-180.png','icon.ico','social-preview.jpg']
    version=hashlib.sha256(b''.join((output/name).read_bytes() for name in files)+(assets/'sw-template.js').read_bytes()).hexdigest()[:16]
    text=text.replace('</head>',f'<meta name="pease-release" content="{version}"></head>')
    (output/'index.html').write_text(text,encoding='utf-8')
    (output/'release.json').write_text(json.dumps({'version':version,'week':start.isoformat()}),encoding='utf-8')
    files.append('release.json')
    sw=(assets/'sw-template.js').read_text().replace('__VERSION__',version).replace('__FILES__',json.dumps(files))
    (output/'sw.js').write_text(sw)
    print(f'Current publication built successfully ({len(files)+1} files; release {version}).')

if __name__=='__main__':
    p=argparse.ArgumentParser(); p.add_argument('--source',type=Path,required=True); p.add_argument('--output',type=Path,required=True); p.add_argument('--test-date',type=date.fromisoformat)
    p.add_argument('--site-url'); a=p.parse_args(); build(a.source,a.output,a.test_date or datetime.now(ZoneInfo('America/Indiana/Indianapolis')).date(),a.site_url)

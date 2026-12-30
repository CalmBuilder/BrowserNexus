from http.client import HTTPConnection
from pathlib import Path
import re
import subprocess
import sys
import tempfile

chrome = sys.argv[1] if len(sys.argv) > 1 else '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'
subprocess.run([chrome, '--use-mock-keychain', '--version'], check=True, timeout=15)
forms = ['purchase', 'expense', 'payment', 'funding', 'travel']
pages = {'/': 'pages/index.html', **{f'/{k}.html': f'pages/{k}.html' for k in forms}}
assets = {'/guard.js': 'pages/guard.js', '/BrowserNexus-Logo.png': 'brand/BrowserNexus-Logo.png',
          '/icon-32.png': 'brand/icons/icon-32.png'}


def request(path, expected, method='GET', headers=None):
    conn = HTTPConnection('127.0.0.1', 18765, timeout=5)
    try:
        conn.request(method, path, headers=headers or {})
        res = conn.getresponse()
        assert res.status == expected, (method, path, res.status)
        assert "form-action 'none'" in res.getheader('Content-Security-Policy')
        assert res.getheader('Cache-Control') == 'no-store'
        return res.read()
    finally:
        conn.close()


for path, file in {**pages, **assets}.items():
    assert request(path, 200) == Path(file).read_bytes(), path
print('PASS HTTP exact bytes for 6 pages and 3 assets, CSP and no-store')
request('/', 403, headers={'Host': 'example.invalid'})
request('/', 405, method='POST')
for path in ['/serve.mjs', '/manage-macos.sh', '/unknown']:
    request(path, 404)
print('PASS denied wrong host, POST and unlisted paths')
with tempfile.TemporaryDirectory() as profile:
    for path, file in pages.items():
        title = re.search(r'<title>(.*?)</title>', Path(file).read_text(encoding='utf-8')).group(1)
        proc = subprocess.run([chrome, '--use-mock-keychain', '--headless=new', '--no-first-run',
                               '--no-default-browser-check', '--disable-background-networking',
                               '--user-data-dir=' + profile, '--dump-dom', 'http://127.0.0.1:18765' + path],
                              capture_output=True, encoding='utf-8', timeout=40, check=True)
        dom = proc.stdout
        assert f'<title>{title}</title>' in dom, path
        if path == '/':
            assert all(f'href="/{k}.html"' in dom for k in forms)
        else:
            assert re.search(r'<form\b[^>]*autocomplete="off"', dom), path
            assert '<b id="demoCount">0</b>' in dom and '<input' in dom and '<select' in dom, path
        print('PASS Chrome', path, title)

"""Serve the APK's own web assets to Chromium at the app's virtual origin.

Models the Java asset allowlist, content types and worker policy. This does not run Android.
"""
import argparse
import os
from pathlib import Path
import re
from zipfile import ZipFile

from playwright.sync_api import expect, sync_playwright

parser = argparse.ArgumentParser()
parser.add_argument('apk', type=Path)
args = parser.parse_args()
source = Path(__file__).resolve().parents[1] / 'app/src/main'
java = (source/'java/com/ndicthub/app/MainActivity.java').read_text()
allow = set(re.findall(r'case "([^"]+)":', java))
origin = 'https://appassets.androidplatform.net/assets/www/'
mime = {'html': 'text/html', 'js': 'application/javascript', 'svg': 'image/svg+xml',
        'jpg': 'image/jpeg', 'css': 'text/css'}
headers = {'Cache-Control':'no-store', 'X-Content-Type-Options':'nosniff'}
unsupported, used, errors = [], set(), []
with ZipFile(args.apk) as z, sync_playwright() as pw:
    def serve(route):
        request = route.request
        name = request.url.removeprefix(origin)
        if request.method != 'GET' or name not in allow or not request.url.startswith(origin):
            if request.url != 'https://appassets.androidplatform.net/favicon.ico':
                unsupported.append(request.url)
            return route.fulfill(status=404, body='')
        used.add(name)
        h = dict(headers)
        if name == 'js/sql-runner.js':
            h['Content-Security-Policy'] = "default-src 'none'; script-src 'self' 'wasm-unsafe-eval'"
        route.fulfill(status=200, headers=h, content_type=mime[name.rsplit('.',1)[-1]],
                      body=z.read('assets/www/'+name))

    browser = pw.chromium.launch(executable_path=os.getenv('CHROMIUM'))
    context = browser.new_context(viewport={'width':360, 'height':700}, is_mobile=True, has_touch=True)
    context.route('**/*', serve)
    page = context.new_page()
    page.on('pageerror', lambda err: errors.append(str(err)))
    page.goto(origin+'index.html')
    assert page.evaluate('window.__ndReady === true')
    page.fill('#username-input','Nimal')
    page.click('#username-form button')
    page.click('[data-open-lab="sql"]')
    assert 'js/sql-wasm-inline.js' not in used
    page.click('#lab-run-btn')
    expect(page.locator('.sql-scroll tbody tr')).to_have_count(3)
    expect(page.locator('.sql-scroll tr').nth(1)).to_contain_text('Nethmi')
    page.click('#samples-bar [data-index="3"]')
    page.click('#lab-run-btn')
    expect(page.locator('#console-output')).to_contain_text('Learning SQL')
    page.click('[data-nav="python"]')
    page.click('#lab-run-btn')
    expect(page.locator('#console-output')).to_contain_text('Practical Python')
    assert not unsupported and not errors, (unsupported,errors)
    assert {f'assets/logos/{lab}.svg' for lab in ('python','html','css','php','pascal','sql')} <= used
    assert {'js/sql-wasm-inline.js', 'js/sql-runner.js', 'js/engines.js'} <= used
    print(browser.version, 'APK assets passed: virtual HTTPS origin, allowlist, logos, SQL SELECT + CREATE/INSERT, Python')
    print('No nonlocal requests. All responses served from the supplied APK.')
    browser.close()

"""Exercise the packaged web UI locally using Chromium. No external site or Android SDK needed."""
import os, threading, functools
from http.server import ThreadingHTTPServer, SimpleHTTPRequestHandler
from pathlib import Path
from playwright.sync_api import sync_playwright, expect

ROOT = Path(__file__).resolve().parents[1] / 'app/src/main/assets/www'

class Handler(SimpleHTTPRequestHandler):
    def end_headers(self):
        if self.path.endswith('sql-runner.js'):
            self.send_header('Content-Security-Policy', "default-src 'none'; script-src 'self' 'wasm-unsafe-eval'")
        self.send_header('X-Content-Type-Options', 'nosniff')
        super().end_headers()

    def log_message(self, *args):
        pass

def test_workspace():
    with ThreadingHTTPServer(('127.0.0.1', 0), functools.partial(Handler, directory=str(ROOT))) as server, sync_playwright() as pw:
        threading.Thread(target=server.serve_forever, daemon=True).start()
        browser = pw.chromium.launch(executable_path=os.getenv('CHROMIUM'))
        url = f'http://127.0.0.1:{server.server_port}/index.html'
        errors = []
        for profile, width in [('low', 320), ('mid', 384), ('high', 432)]:
            page = browser.new_page(viewport={'width': width, 'height': 700}, is_mobile=True, has_touch=True)
            page.set_default_timeout(9000)
            page.on("pageerror", lambda error: errors.append(str(error)))
            page.on("console", lambda msg: errors.append(msg.text) if msg.type == "error" and "404" not in msg.text else None)
            page.add_init_script("""document.addEventListener('DOMContentLoaded', function(){
                document.documentElement.setAttribute('data-profile','%s');
            },true);""" % profile)
            page.goto(url)
            find = page.locator
            click = page.click
            def nav(lab):
                click('[data-nav="%s"]' % lab)
                expect(find('.dock-item.active')).to_have_attribute('data-nav',lab)
            def run(text):
                click('#lab-run-btn')
                expect(find('#console-output')).to_contain_text(text, timeout=10000)
            def frame():
                page.evaluate("() => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)))")
            expect(find('#onboarding-screen')).to_be_visible()
            expect(find('html')).to_have_class('profile-'+profile)
            click('#username-form button')
            expect(find('#username-error')).not_to_be_empty()
            click('#onboard-lang-toggle')
            expect(find('html')).to_have_attribute('lang','si')
            page.fill('#username-input', 'Nimal')
            click('#username-form button')
            expect(find('#greeting-main-text')).to_contain_text('Nimal')
            click('#main-lang-toggle')
            expect(find('html')).to_have_attribute('lang','en')
            click('#edit-user-btn')
            page.fill('#edit-name-field', 'Maya')
            click('#edit-name-save')
            expect(find('#greeting-main-text')).to_contain_text('Maya')
            expect(find('.lab-icon-box img')).to_have_count(6)
            expect(find('.dock-item img')).to_have_count(6)
            assert page.evaluate('Array.from(document.querySelectorAll(".lab-logo")).every(i=>i.complete && i.naturalWidth>0)')
            assert page.evaluate('Array.from(document.querySelectorAll(".dock-item")).every(x=>x.getBoundingClientRect().right <= innerWidth)')
            click('[data-open-lab="python"]')
            run('Practical Python 2026')
            click('#samples-bar [data-index="3"]')
            click('#lab-run-btn')
            page.fill('#input-modal-field','7')
            click('#input-modal-submit')
            expect(find('#console-output')).to_contain_text('Square of 7 is 49')
            code = 'print("saved")'
            page.fill('#code-editor',code)
            run('saved')
            page.eval_on_selector('#code-editor','e=>e.setSelectionRange(2,6)')
            nav('php')
            run('Active learners: 120')
            nav('pascal')
            run('Pascal Practical Lab')
            nav('python')
            frame()
            expect(find('#code-editor')).to_have_value(code)
            assert page.eval_on_selector('#code-editor','e=>[e.selectionStart,e.selectionEnd]') == [2,6]
            expect(find('#console-output')).to_have_text('saved')
            nav('python')
            expect(find('#console-output')).to_have_text('saved')
            nav('php')
            expect(find('#console-output')).to_contain_text('Active learners')
            nav('html')
            html = page.frame_locator('#preview-iframe')
            expect(html.locator('body')).to_contain_text('ND ICT HUB')
            page.fill('#code-editor','<p>School</p><script>document.body.setAttribute("data-ok",typeof AndroidBridge)</script>')
            click('#lab-run-btn')
            expect(html.locator('body')).to_have_attribute('data-ok','undefined')
            expect(html.locator('p')).to_have_text('School')
            nav('css')
            css = page.frame_locator('#css-frame')
            expect(css.locator('.card')).to_be_visible()
            page.fill('#code-editor','h1 { color: red; }')
            click('[data-css-tab=html]')
            page.fill('#code-editor','<h1>Ready</h1>')
            click('#lab-run-btn')
            expect(css.locator('h1')).to_have_css('color','rgb(255, 0, 0)')
            css.locator('h1').evaluate("node=>node.title='cached'")
            nav('html')
            expect(html.locator('p')).to_have_text('School')
            nav('css')
            expect(css.locator('h1')).to_have_attribute('title','cached')
            expect(find('#code-editor')).to_have_value('<h1>Ready</h1>')
            click('[data-css-tab=css]')
            expect(find('#code-editor')).to_have_value('h1 { color: red; }')
            assert page.evaluate("window.__handleAndroidBack()")
            expect(find('#view-home')).to_be_visible()
            assert not page.evaluate("window.__handleAndroidBack()")
            click('[data-open-lab="sql"]')
            expect(find('#editor-filename')).to_have_text('query.sql')
            expect(find('#lab-workspace-badge')).to_have_attribute('src','assets/logos/sql.svg')
            click('#sql-schema-btn')
            expect(find('#sql-schema')).to_contain_text('class_id')
            click('#sql-schema-btn')
            expect(find('#sql-schema')).to_be_hidden()
            run('Nethmi')
            expect(find('#console-output tbody tr')).to_have_count(3)
            expect(find('#console-output tbody tr').first.locator('td')).to_have_text(['Nethmi','94'])
            click('#main-lang-toggle')
            expect(find('#console-output')).to_contain_text('පේළි: 3')
            expect(find('#output-title')).to_have_text('විමසුම් ප්‍රතිඵල')
            click('#main-lang-toggle')
            for idx, expected in enumerate(['12B','76.5','Learning SQL','Rows changed: 2','mean'], 1):
                click(f'#samples-bar [data-index="{idx}"]')
                run(expected)
            expect(find('#console-output table')).to_have_count(2)
            click('#sql-seed')
            page.fill('#code-editor','SELECT name FROM students')
            run('no such table')
            click('#sql-seed')
            run('Nethmi')
            page.fill('#code-editor','SELECT * FROM students WHERE 1=0')
            run('Rows: 0')
            page.fill('#code-editor','not valid SQL')
            run('syntax error')
            click('#lab-clear-btn')
            expect(find('#code-editor')).to_have_value('')
            run('Enter a SQL statement')
            click('#lab-reset-btn')
            expect(find('#code-editor')).to_have_value(page.evaluate('ND_LAB_SAMPLES.sql[5].code'))
            page.fill('#code-editor','WITH RECURSIVE n(x) AS (SELECT 1 UNION ALL SELECT x+1 FROM n) SELECT sum(x) FROM n')
            click('#lab-run-btn')
            nav('pascal')
            run('Pascal Practical Lab')
            nav('sql')
            sql_code = """SELECT '<b>plain</b>' AS "<i>name</i>", 'පාසල' AS school;"""
            page.fill('#code-editor',sql_code)
            run('පාසල')
            expect(find('#console-output td').first).to_have_text('<b>plain</b>')
            expect(find('#console-output b, #console-output i')).to_have_count(0)
            nav('python')
            page.fill('#code-editor','print(len(range(900000000)))')
            run('Workspace limit')
            page.fill('#code-editor',code)
            run('saved')
            page.evaluate("""() => {
              const buttons = Array.from(document.querySelectorAll('[data-nav]'));
              for (let i=0; i<126; ++i) buttons[i%buttons.length].click();
            }""")
            frame()
            expect(find('#lab-workspace-badge')).to_have_attribute('src','assets/logos/sql.svg')
            expect(find('#console-output')).to_contain_text('පාසල')
            for _ in range(30):
                if page.evaluate("localStorage.getItem('nd.draft.python')") == code:
                    break
                page.wait_for_timeout(100)
            assert page.evaluate("localStorage.getItem('nd.draft.python')") == code
            page.reload()
            expect(find('#main-app')).to_be_visible()
            expect(find('#greeting-main-text')).to_contain_text('Maya')
            nav('sql')
            expect(find('#code-editor')).to_have_value(sql_code)
            nav('python')
            expect(find('#code-editor')).to_have_value(code)
            click('#lab-clear-btn')
            expect(find('#code-editor')).to_have_value('')
            click('#lab-reset-btn')
            expect(find('#code-editor')).to_have_value(page.evaluate('ND_LAB_SAMPLES.python[3].code'))
            click('#lab-run-btn')
            expect(find('#input-modal')).to_be_visible()
            assert page.evaluate("window.__handleAndroidBack()")
            expect(find('#input-modal')).to_be_hidden()
            print(profile, width, 'passed: onboarding, home, languages, edit name, 6 labs, logos, SQL, worker input, previews, drafts, cursor, back, 126 quick taps')
            page.close()
        assert not errors, errors
        browser.close()
        server.shutdown()

if __name__ == '__main__':
    test_workspace()

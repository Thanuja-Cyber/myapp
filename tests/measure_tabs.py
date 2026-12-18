"""Repeatable browser-only workload. Pass a path to another www directory to compare it."""
from test_ui import Handler, ROOT
from http.server import ThreadingHTTPServer
from pathlib import Path
from playwright.sync_api import sync_playwright
import functools, json, os, sys, threading

def run(path):
    with ThreadingHTTPServer(('127.0.0.1', 0), functools.partial(Handler, directory=str(path))) as server, sync_playwright() as pw:
        threading.Thread(target=server.serve_forever,daemon=True).start()
        browser = pw.chromium.launch(executable_path=os.getenv('CHROMIUM'))
        page = browser.new_page(viewport={'width':384, 'height':700}, is_mobile=True, has_touch=True)
        page.add_init_script("""localStorage.setItem('nd_ict_hub_username', 'Tester');
            document.addEventListener('DOMContentLoaded',function(){
              document.documentElement.setAttribute('data-profile','mid');
            },true);
            window.AndroidBridge={getPerformanceProfile: function(){return 'mid';}};
        """)
        client = page.context.new_cdp_session(page)
        client.send('Performance.enable')
        def measure():
            return {item['name']: item['value'] for item in client.send('Performance.getMetrics')['metrics']}
        page.goto(f'http://127.0.0.1:{server.server_port}/index.html')
        page.wait_for_selector('#main-app.active')
        page.wait_for_timeout(650)
        page.request_gc()
        start = measure()
        page.evaluate("""async () => {
          const buttons=Array.from(document.querySelectorAll('[data-nav]'));
          for(let i=1;i<=60;i++) {
            buttons[i%buttons.length].click();
            await new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r)));
          }
        }""")
        page.wait_for_timeout(650)
        end = measure()
        page.request_gc()
        after = measure()
        row = {'chromium':browser.version, 'switches':60,
               'heap_before_bytes':int(start['JSHeapUsedSize']),
               'heap_after_bytes':int(after['JSHeapUsedSize'])}
        for key in ['TaskDuration','ScriptDuration','LayoutDuration','RecalcStyleDuration']:
            row[key+'_ms'] = round((end[key]-start[key])*1000,1)
        for key in ['LayoutCount','RecalcStyleCount']:
            row[key] = int(end[key]-start[key])
        print(json.dumps(row))
        browser.close()
        server.shutdown()

if __name__=='__main__':
    run(Path(sys.argv[1]) if len(sys.argv)>1 else ROOT)

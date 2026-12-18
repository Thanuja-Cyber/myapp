"""Check a signed APK against the source tree using Python and Android Build Tools."""
from pathlib import Path
from zipfile import ZipFile
import argparse
import hashlib
import subprocess

parser = argparse.ArgumentParser()
parser.add_argument('apk', type=Path)
parser.add_argument('--preview', action='store_true')
args = parser.parse_args()
source = Path(__file__).resolve().parents[1] / 'app/src/main'
apk = args.apk.resolve()
def tool(*cmd):
    return subprocess.check_output([*cmd, str(apk)], text=True)

tool('zipalign', '-c', '4')
verified = tool('apksigner', 'verify', '--verbose', '--print-certs')
for scheme in ('v1','v2','v3'):
    assert any(('using ' + scheme + ' scheme') in line and line.endswith('true') for line in verified.splitlines())
meta = tool('aapt', 'dump', 'badging')
package = "com.ndicthub.app.preview" if args.preview else "com.ndicthub.app"
version = "1.2.0-preview" if args.preview else "1.2.0"
assert f"package: name='{package}' versionCode='3' versionName='{version}'" in meta
assert "sdkVersion:'21'" in meta and "targetSdkVersion:'34'" in meta
assert "launchable-activity: name='com.ndicthub.app.MainActivity'" in meta
assert 'application-debuggable' not in meta
assert 'uses-permission' not in tool('aapt', 'dump', 'permissions')
with ZipFile(apk) as z:
    assert z.testzip() is None
    names = set(z.namelist())
    assert len(names) == len(z.namelist())
    assert {'AndroidManifest.xml', 'classes.dex', 'resources.arsc'}.issubset(names)
    assert not any(n.startswith('lib/') or n.endswith('.so') for n in names)
    paths = {p.relative_to(source).as_posix() for p in (source/'assets').rglob('*') if p.is_file()}
    assert {n for n in names if n.startswith('assets/')} == paths
    java = (source/'java/com/ndicthub/app/MainActivity.java').read_text()
    for path in paths:
        if path.startswith('assets/www/'):
            assert 'case "' + path[len('assets/www/'):] + '":' in java, path
    for name in paths:
        assert z.read(name) == (source/name).read_bytes(), name
print(verified)
print('Package, alignment, signatures, ZIP, assets and manifest checks passed')
print(hashlib.sha256(apk.read_bytes()).hexdigest(), apk.name)

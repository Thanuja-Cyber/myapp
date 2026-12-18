# ND ICT HUB 1.2.0

This Android app runs six practical labs offline. Python, PHP and Pascal support teaching subsets. HTML and CSS use sandboxed WebView previews. SQL uses SQLite 3.54.1 through the packaged sql.js 1.17.0 builds. The main interface supports English and Sinhala.

## Use the SQL lab

Select SQL in the bottom bar and tap Run. The first query lists the three students who scored at least 75, highest first. Try changing 75 to 80 and run again.

SQL විමසුම වෙනස් කර ධාවනය කරන්න. **තීරු බලන්න** තේරුවාම ආදර්ශ වගු දෙකේ තීරු පෙන්වයි. ඔබේම වගු සඳහා **ආදර්ශ වගු** ඉවත් කර CREATE TABLE, INSERT සහ SELECT එකම කේතයේ ලියන්න. ධාවනය කරන සෑම වාරයකම දත්ත ගබඩාව මුල සිට සැකසේ. ලියූ SQL කේතය උපාංගයේ සුරැකේ.

- **Sample tables** loads students(id, name, class_id, marks) and classes(id, name). The class_id column refers to classes.id. Use View columns to see the schema.
- Turn sample tables off for an empty database. Each Run starts fresh, so put all related statements in one script. This keeps examples repeatable. The editor remembers your draft and sample data preference. Choosing a sample or using Reset replaces the draft.
- Swipe the examples strip for SELECT, JOIN, GROUP BY with HAVING, CREATE with INSERT, UPDATE with DELETE, and a subquery. Swipe a wide result table horizontally. SQLite syntax applies. For example, CREATE DATABASE and USE are MySQL commands.
- The SQL worker loads only on Run and closes after each job. It has an eight-second deadline, a 12 MiB SQLite hard heap limit and bounded output. Display limits include 100 rows per table, 2,000 cells per script and 32 columns. Large scripts and results can return an error. Additional memory is used by the WebView and workers.
- The page and images are bundled. No Internet or storage permission is required. Use an up-to-date Android System WebView. The app supports installation starting at API 21, but the SQL engine requires modern JavaScript features. A JavaScript fallback is included for devices without WebAssembly.

## Preview and release

The separate preview build has the name **ND ICT HUB Preview** and the package ID com.ndicthub.app.preview. It uses its own local data and a temporary test certificate. Existing app data stays in the original application. Use the preview for testing and keep copies of important code elsewhere.

The production build keeps com.ndicthub.app with version code 3. To update an existing installation, use the corresponding original release signing key or your configured Play signing process. Keep signing keys and passwords outside this repository. The source archive contains no private key. Do not uninstall a previous copy to fix a signing mismatch, since uninstalling can delete its drafts.

## Build

Use JDK 17, Android SDK platform 34, Android Build Tools 34.0.0, Gradle 8.5 and Android Gradle Plugin 8.2.2. Set ANDROID_HOME or use local.properties to set sdk.dir. The first build needs access to the dependency repositories. Use gradlew.bat on Windows.

```sh
chmod +x gradlew
./gradlew clean assembleDebug assemblePreview assembleRelease bundleRelease lintRelease
```

| Variant | Output under app/build/outputs |
| --- | --- |
| Debug, signed for development | apk/debug/app-debug.apk |
| Preview, unsigned | apk/preview/app-preview-unsigned.apk |
| Production, unsigned | apk/release/app-release-unsigned.apk |
| Production bundle, unsigned | bundle/release/app-release.aab |

Use **Build → Generate Signed Bundle / APK** in Android Studio with the correct signing key for your release. For a command-line APK build, put the SDK build tools on PATH and sign the unsigned release file. Replace the sample keystore path with your own private path. The tool prompts for the password.

```sh
zipalign -f 4 app/build/outputs/apk/release/app-release-unsigned.apk aligned.apk
apksigner sign --ks /private/path/release.p12 --v1-signing-enabled true --v2-signing-enabled true --v3-signing-enabled true --out release.apk aligned.apk
python3 tests/check_apk.py release.apk
```

For Play publication check the current target API and signing requirements first. The GitHub workflow builds a debug APK and an unsigned release APK and runs the Node tests. Include the hidden .github folder when uploading a project.

## Tests and source files

```sh
node tests/test_engines.js
node tests/test_samples.js
node tests/test_sql.js
python3 -m pip install playwright
python3 -m playwright install chromium
python3 tests/test_ui.py
```

Use Node 24 or compatible. Set CHROMIUM to an installed Chromium executable if needed. To check a signed preview run `python3 tests/check_apk.py --preview path/to/preview.apk`.

The web interface lives under app/src/main/assets/www. Edit js/i18n.js for samples and labels, js/app.js for the editor and result tables, and js/sql-runner.js for SQL execution. Keep MainActivity.java's list of allowed asset paths in sync. See VALIDATION.md for this version and THIRD_PARTY.md for artwork and library sources. The earlier version's previews and test records are archived in docs/1.1.0.

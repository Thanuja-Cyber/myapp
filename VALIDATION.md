# ND ICT HUB 1.2.0 verification

## What was checked

| Check | Outcome |
| --- | --- |
| Android | Clean Gradle build of the preview APK, release APK, release bundle and release lint completed with JDK 17, Gradle 8.5 and Android SDK 34. |
| Preview | com.ndicthub.app.preview, 1.2.0-preview, version code 3, 1,308,981 bytes. The production source retains com.ndicthub.app. |
| Signed APK | Signature schemes v1, v2 and v3 verified. ZIP integrity, alignment, package ID, launch activity, minimum SDK 21, target SDK 34, non-debuggable status, zero requested Android permissions and all source asset bytes passed tests/check_apk.py. |
| Offline code | All eleven original console samples and the six SQL samples passed. Both sql.js builds passed the same SQL tests including foreign keys, independent runs, Unicode, empty results, invalid SQL, integer precision and output limits. |
| Interface | Chromium 158 tested low, mid and high profiles at widths of 320, 384 and 432 CSS pixels. Each pass covered 126 rapid tab selections, all six labs, bilingual output, SQL editing and result tables, reset, saved drafts, sandboxed previews and Back handling. |
| Packaged resources | Chromium loaded the actual preview APK assets at the simulated virtual origin. All six logos, SQL queries and Python ran with the local resource allowlist. A separate test simulated a worker without WebAssembly and verified the JavaScript fallback. |

**Preview APK SHA-256**

`4048fe0b259de7a5fdeb3813bfd1b17d9a03840f896d14a019a101d7da01589c`

## Results and limits

Android lint reported zero errors and 11 warnings. These cover API-specific manifest attributes, the legacy backup rules recommendation, a storage estimate, the supplied square launcher images and missing monochrome launcher artwork. The build retains the user's original launcher graphics and the backup restriction. The legacy JAR verifier also warns about the default Gradle metadata entry under META-INF. All three signature checks passed. The build retains the standard Gradle metadata. See the full logs in verification/.

No Android device, Android emulator or Google Play Protect verdict was available for this build. Chromium tests exercise the actual packaged HTML, CSS, JavaScript and SVGs, but do not test Android's installer or device-specific System WebView behavior. Old WebViews may require an update. The earlier 1.1.0 records in docs/1.1.0 describe different binaries.

## Play Protect

Play Protect controls its own warnings. The project keeps Android security checks enabled. The existing app has no declared Android permissions. The WebView blocks network, file and content-provider access. The Java host now serves only the additional named SVG and SQL resources, sets nosniff on bundled responses and restricts the SQL worker to packaged scripts and WebAssembly. A program runs in a disposable worker using a temporary SQLite database. No upload to Google or any external scanner was made.

The warning text and the original APK are needed to identify an earlier warning. A scan recommendation and a harmful-app block have different meanings. For a harmful-app block, pause installation and review the exact APK and its source. If a classification appears mistaken after review, use the official developer process for that specific binary. The preview hash above applies only to the preview build. It cannot identify the original APK.

- [Google's guidance for developers](https://developers.google.com/android/play-protect/warning-dev-guidance)
- [Play Protect appeals form](https://support.google.com/googleplay/android-developer/contact/protectappeals)

## Repeat the packaged browser check

Use the Playwright setup described in README.md and run the command below with a signed preview or release APK.

```sh
python3 tests/test_packaged_web.py path/to/app.apk
```

# ND ICT HUB 1.1.0 · Release notes and verification

## What changed

- Kept the supplied single-activity Java and WebView project, package ID, founder portrait, launcher artwork, bilingual interface and five labs. Consolidated identical launcher resources and removed an unused portrait resource. All six packaged launcher images match the decoded source pixels. The founder JPEG is unchanged.
- Replaced the 320 ms welcome timer and delayed screen activation with a handoff after a first paint. A native launcher image covers the initial WebView startup. The app checks the page initialization signal, offers a visible retry screen when startup fails, and limits automatic retries after a renderer failure.
- Reduced repeated dashboard work. Only the visible home screen schedules time updates. The app reuses unchanged greeting artwork and sample buttons. Repeat selections of the current tab do nothing. Editor selections and scrolling are restored after the tap completes. Each lab retains its latest result until the page closes.
- Code drafts, chosen samples, language, username and the selected CSS file persist in WebView local storage. Writes are debounced and flushed on page hide. The app reads the two legacy preferences on a compatible upgrade. The current tab can reopen during activity recreation. A normal relaunch opens Home. Unsaved keystrokes can still be lost if the process dies abruptly.
- HTML and CSS previews use separate sandboxed frames. Static documents are reused when possible. The app discards identified scripted or media previews on exit and reduces the cached document size on the low profile. Run deliberately refreshes a preview. A preview does not have a JavaScript interface to Android. User scripts can still be expensive inside their own frame.
- The Python, PHP and Pascal teaching engines load on demand in a local worker. The app cancels unfinished runs when leaving a lab, editing or hiding the app. It limits worker lifetime and adds an 8-second timeout plus limits for large ranges, output, string operations and Pascal arrays. These safeguards have limits. The teaching engines do not provide a general-purpose runtime or a hard memory quota.
- The Android host intercepts a fixed list of local files at a virtual HTTPS origin, denies network loads, disables file and content-provider access, and uses no Android permissions. A main-frame channel provides haptic feedback on API 23 and later. Older versions accept only a fixed haptic prompt. No remote code, service, tracker or native library was added.
- The low, mid and high profiles consider public memory and processor information, API, density, pixel count, available space and 64-bit support. Only the selected profile is passed to the UI. Lower profiles reduce blur, animations and worker retention. The design respects reduced motion.
- Added a complete Gradle wrapper with a distribution checksum, a separate debug package ID, tests and build instructions. The release keeps R8 and resource shrinking. The workflow builds unsigned release artifacts. Signing credentials are excluded from this source archive.

## APK checks

| Property | Verified result |
| --- | --- |
| Application | ND ICT HUB · com.ndicthub.app |
| Release | 1.1.0 · version code 2 · debug disabled |
| Entry point | com.ndicthub.app.MainActivity |
| SDK | Minimum 21, target and compile 34 |
| Size | 357,681 bytes, about 349.3 KiB |
| Permissions | None in packaged manifest |
| Native code | No native libraries or ABI splits. Single classes.dex plus web assets |
| Signing | One 3072-bit RSA signer, v1, v2 and v3 verified by apksigner |
| APK SHA-256 | dc5d70d3c727d7fef73872f566f79a97372471cd769295c45c46366fd8176a8f |
| Signing certificate SHA-256 | 59a37470e03fc0da5819621cdb37b63c84dd7a49e01cffa00ab17a0fadd99006 |

A clean Gradle build produced the debug APK, release APK and release bundle. Lint reported 0 errors and 11 warnings. Three cover SDK-specific attributes. One recommends older full-backup rules, while the manifest already disables backup and explicitly excludes data from Android 12 and later transfers. One suggests an alternative space query for large file allocations. This app only estimates free space for the profile. Five concern the supplied square legacy logo, and one concerns the lack of a monochrome adaptive image. These are documented in verification/lint-release.txt. The build also reported use of deprecated APIs retained for compatibility.

APK Analyzer, aapt, apksigner, zipalign and ZIP integrity checks were run on the signed APK. All seven packaged web assets match the corresponding source bytes. The payload includes 295,091 compressed image bytes, 38,039 web-code bytes, 7,462 DEX bytes, 7,043 metadata and resource bytes, and 10,046 bytes of other overhead. No padding or extra runtime was added to reach a size target.

## Automated tests

- JavaScript syntax checks, the original interpreter suite, six additional range, array and output checks, and all eleven bundled console examples passed.
- In Chromium 151, automated mobile viewport checks passed for low, mid and high profiles at 320, 384 and 432 CSS pixels wide. Each included 120 rapid selections, first launch, invalid-name rejection, home after onboarding, relaunch, English and Sinhala switching, name editing, all five labs, worker input, error handling, selection and result restoration, CSS file switching, preview rendering and caching, storage, reset, clear and Back handling. These checks use the same web assets as the package and simulate the selected profile. They do not measure Android frame rates.
- Gradle found no Android JUnit test sources. The browser and Node tests are separate. No physical ARM device was connected.

## Tab-switching comparison

The following values are medians of three alternating Chromium runs with the original and updated web assets. Each run used the mid profile with a 384 × 700 mobile viewport, a saved user and 60 programmatic dock selections, allowing two animation frames per selection. The test waited 650 ms for settling at both ends. Times come from Chromium performance counters. The heap was sampled after requesting garbage collection. The test does not include Android startup, a system WebView renderer process measurement or interpreted student programs.

| Measurement per run | Original | Update |
| --- | ---: | ---: |
| Browser task time | 623.2 ms | 404.3 ms |
| Script time | 38.3 ms | 38.9 ms |
| Layout time | 52.1 ms | 80.2 ms |
| Style recalculation time | 85.2 ms | 57.3 ms |
| Layout count | 90 | 120 |
| JS heap before | 2,289,804 B | 2,277,572 B |
| JS heap after | 2,349,136 B | 2,731,936 B |

Overall browser task time was about 35% lower in this workload. The update spent more time on layout and retained about 374 KiB more JS heap after switching. It keeps per-lab state and two static previews and removes inactive panes from display. The benchmark does not establish a particular cause for each difference. Three short browser runs cannot establish long-term memory behavior or predict smoothness on a phone.

To repeat the workload, use the Python and Playwright setup in README.md. Run `python tests/measure_tabs.py` from the project root. Pass a path to the original www folder as the first argument to run the same workload against the supplied project. The individual observations are in verification/tabs-original.jsonl and verification/tabs-release.jsonl.

## Android device checks

Both tests used the same signed APK in the standard Android package manager through adb. The workspace lacked hardware virtualization, so the emulators ran with software CPU and graphics emulation. Several Android services timed out or restarted. These timings are recorded to make the limitations clear and should not be used as phone benchmarks.

### Android 9, API 28, 32-bit x86, system WebView 66

- The signed release installed successfully. The activity start command reported success and 11,202 ms. A System UI timeout dialog appeared after the emulator booted. After choosing Wait, the release showed the name gate and then Home.
- Confirmed a personalized greeting, Python execution with the expected welcome output, the HTML preview, system Back to Home, and reopening Python with the previous output intact. Android 9 logged an informational class-resolution warning for the Android 13 Back callback. Its registration is API-gated and the older Back path worked. Chromium also logged a developer-tools server warning. The app does not depend on this server.
- App-process proportional set size (PSS) was 36,003 KiB near onboarding, 37,286 KiB after the Python sample, 39,026 KiB after further navigation and 37,558 KiB on returning to Python. All four captures reported one WebView. This excludes the separate renderer and cannot rule out a leak. The Android 9 CPU report covered a stale interval and was excluded.
- The earlier debug trial also installed, opened its name gate, reached Home and ran the Python example. The first Android 9 emulator instance stopped during a separate build. The signed release was installed after restarting the emulator.

### Android 14, API 34, 64-bit x86, system WebView 113

- Early setup attempts encountered unready system services, including an installer error while the Android package manager was restarting. Once available, the package manager successfully installed the signed release and reported version 1.1.0.
- The initial start command timed out after 26,847 ms. A later ActivityTaskManager event reported the activity displayed after 49,341 ms. The logo was visible. A system process then restarted with a lost-network-stack error. The captured logs also included unrelated launcher and system service timeouts. The app does not request internet access.
- One 16.7-second CPU sample during startup reported 4.5% for the app and 6.5% for the WebView sandbox process. The memory service timed out. These measurements are affected by unstable system services and are not an estimate of normal usage.
- After the system restarted, launching while the Android startup screen was visible failed to resolve the activity. The package manager subsequently listed the installed app and another launch displayed MainActivity after 57,897 ms. The emulator reported skipped frames and a system ANR. These conditions prevent reliable Android 14 performance conclusions.
- The system splash advanced to the in-app logo. Chromium logged a renderer crash (code 5). The activity initiated recovery and Android started a replacement renderer, but the latest screenshot still showed the logo. The username screen and navigation on Android 14 could not be confirmed. Treat Android 14 startup as unresolved until the APK is checked on a stable device. An emulator problem and an app compatibility issue cannot be distinguished conclusively with these observations.

## Remaining validation

The APK has no ABI-specific executable files, which avoids packaging a different APK per CPU. The 32-bit and 64-bit emulator installations do not by themselves verify ARM devices. No physical armeabi-v7a or arm64-v8a phone, Android 5–8, API 35+, long-running memory study, forced renderer loss or update from an older signing key was tested. System WebView version and device firmware can affect behavior. The APK declares API 21 as its minimum. Older preinstalled WebViews may behave differently. A real-device test remains important before broad distribution.

The files in verification include the signature tool output, decoded manifest, package inspection, lint findings, recorded installation observations and browser/engine results. The files in previews came from the uploaded source archive. They are design references, not new proof of installation. No signing secrets are included.

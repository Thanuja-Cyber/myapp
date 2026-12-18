# ND ICT HUB for Android · 1.1.0

This is an update to the supplied ICT_ND-main project. The Java activity hosts the original English and Sinhala coding interface, time-based greetings, profile name, founder image and five offline labs. The Python, PHP and Pascal interpreters implement teaching subsets of these languages. HTML and CSS use Android System WebView.

## Installing the APK

Open the signed APK on Android and follow the Android package installer. Keep security checks enabled. The project sets a minimum of API 21 and targets API 34. It needs a working, updated system WebView. See VALIDATION.md for tested versions.

The release keeps the package name com.ndicthub.app. If a previous copy has a different signing certificate, Android will reject an in-place update. To update that copy without clearing its data, rebuild from this project using its original signing key and a higher version code. Save your work before removing any app. Removing an app deletes its local data.

This build uses a new release key. Keep its PKCS12 backup and password private, store them separately, and never commit them to a repository. The alias is ndhub. The key is only needed for future signed builds. The installer never needs a password. If publishing independently, create a key in your own secure environment before distribution and maintain the same signing identity for updates.

## Building from the source folder

Use JDK 17 and Android SDK platform 34 with build-tools 34.0.0. Set ANDROID_HOME to your SDK directory or set sdk.dir in local.properties. The included Gradle 8.5 wrapper verifies its distribution checksum. The Android Gradle plugin is 8.2.2. The first build needs internet access to download build dependencies. The installed app works offline.

With Android Studio, open the folder containing settings.gradle. Let Gradle sync, then use **Build → Generate Signed Bundle / APK**. Choose APK for direct installation or Android App Bundle for a store submission. Select the release keystore, its alias and the release build type.

On macOS or Linux, run these commands in the project directory. On Windows, replace ./gradlew with gradlew.bat.

```sh
./gradlew clean assembleDebug
node tests/test_engines.js
node tests/test_samples.js
./gradlew test assembleRelease bundleRelease lintRelease
```

| Output | Location |
| --- | --- |
| Debug APK, separate package ending in .debug | app/build/outputs/apk/debug/app-debug.apk |
| Unsigned release APK | app/build/outputs/apk/release/app-release-unsigned.apk |
| Unsigned Android App Bundle | app/build/outputs/bundle/release/app-release.aab |

### Signing from the command line

Put the Android build-tools directory and JDK bin directory on PATH. Replace the path to the private keystore below. The commands prompt for passwords. Use a new filename for each release. This release omitted the optional Android Gradle Plugin metadata entry before signing, so even the older v1 verifier has no unsigned build metadata to flag. To follow the same packaging steps use Info-ZIP and Android build-tools on a copy of the unsigned APK.

```sh
cp app/build/outputs/apk/release/app-release-unsigned.apk staging.apk
zip -d staging.apk META-INF/com/android/build/gradle/app-metadata.properties
zipalign -f 4 staging.apk aligned.apk
apksigner sign --ks /private/path/ND-ICT-HUB-release.p12 --ks-key-alias ndhub --v1-signing-enabled true --v2-signing-enabled true --v3-signing-enabled true --v4-signing-enabled false --out release.apk aligned.apk
apksigner verify --verbose --print-certs release.apk
zipalign -c 4 release.apk
python tests/check_apk.py release.apk
```

An AAB is a store delivery format. To sign it using the appropriate upload key, use Android Studio or the JDK commands below. Replace the path and alias for your own upload key if needed.

```sh
jarsigner -keystore /private/path/ND-ICT-HUB-release.p12 -signedjar release.aab app/build/outputs/bundle/release/app-release.aab ndhub
jarsigner -verify release.aab
```

Before a public store submission, review current target-SDK and signing requirements. This build is intended for direct installation.

## Development and tests

- Edit the Java host in app/src/main/java/com/ndicthub/app/MainActivity.java. Keep its exact path list in sync with packaged web files.
- The web app lives in app/src/main/assets/www. The sample programs and translations are in js/i18n.js. The runner and interpreters are in js/runner.js and js/engines.js.
- Run node tests/test_engines.js for interpreter and resource-limit checks. Run node tests/test_samples.js for all 11 console samples. The supplied Java project contains no JUnit or instrumentation test classes.
- For the browser checks install Python 3 and Playwright, then run the following. Set CHROMIUM to a local Chromium executable to use an existing installation. The test starts a temporary loopback server, uses a fresh browser context per profile and makes no changes to an Android device.

```sh
python -m pip install playwright
python -m playwright install chromium
python tests/test_ui.py
```

For installed-app testing, use a disposable emulator or test phone. Try the name gate, all tabs, both languages, editor scrolling, program input, HTML and CSS previews, system Back, rotation, relaunch, and pause/resume. Check logs and app-process memory and look separately at the system WebView renderer. Validate real-device performance before making performance or compatibility claims.

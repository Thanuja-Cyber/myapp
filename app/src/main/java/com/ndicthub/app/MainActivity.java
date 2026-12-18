package com.ndicthub.app;

import android.annotation.SuppressLint;
import android.app.Activity;
import android.app.ActivityManager;
import android.content.Context;
import android.content.SharedPreferences;
import android.content.res.AssetManager;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.os.SystemClock;
import android.text.TextUtils;
import android.util.DisplayMetrics;
import android.util.Log;
import android.view.Gravity;
import android.view.HapticFeedbackConstants;
import android.view.View;
import android.view.ViewGroup;
import android.webkit.JsPromptResult;
import android.webkit.RenderProcessGoneDetail;
import android.webkit.WebChromeClient;
import android.webkit.WebMessage;
import android.webkit.WebMessagePort;
import android.webkit.WebResourceRequest;
import android.webkit.WebResourceResponse;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.widget.Button;
import android.widget.FrameLayout;
import android.widget.ImageView;
import android.window.OnBackInvokedDispatcher;

import java.io.ByteArrayInputStream;
import java.io.ByteArrayOutputStream;
import java.io.IOException;
import java.io.InputStream;
import java.nio.charset.StandardCharsets;
import java.util.Collections;
import java.util.HashMap;
import java.util.Map;

/** One WebView, one local origin, no network or general JS-to-Java bridge. */
public final class MainActivity extends Activity {
    private static final String TAG = "NDICTHub";
    private static final String ORIGIN = "https://appassets.androidplatform.net";
    private static final String ROOT = ORIGIN + "/assets/www/";
    private static final String START = ROOT + "index.html";
    private WebView web;
    private ImageView loadingIcon;
    private boolean backPending;
    private long lastRecovery;
    private long lastTap;
    private Runnable closePort;

    @Override protected void onCreate(Bundle state) {
        super.onCreate(state);
        if (Build.VERSION.SDK_INT >= 33) {
            getOnBackInvokedDispatcher().registerOnBackInvokedCallback(
                    OnBackInvokedDispatcher.PRIORITY_DEFAULT, this::handleBack);
        }
        openWorkspace(state != null);
    }

    @SuppressLint("SetJavaScriptEnabled")
    private void openWorkspace(boolean restore) {
        if (isFinishing() || isDestroyed()) return;
        dispose();
        try {
            WebView view = new WebView(this);
            web = view;
            view.setBackgroundColor(0xff04070d);
            view.setOverScrollMode(View.OVER_SCROLL_NEVER);
            view.setVerticalScrollBarEnabled(false);
            view.setHorizontalScrollBarEnabled(false);
            WebSettings s = view.getSettings();
            s.setJavaScriptEnabled(true);
            s.setDomStorageEnabled(true);
            s.setAllowFileAccess(false);
            s.setAllowContentAccess(false);
            s.setAllowFileAccessFromFileURLs(false);
            s.setAllowUniversalAccessFromFileURLs(false);
            s.setMixedContentMode(WebSettings.MIXED_CONTENT_NEVER_ALLOW);
            s.setBlockNetworkLoads(true);
            s.setUseWideViewPort(true);
            s.setSupportZoom(false);
            s.setSupportMultipleWindows(false);
            if (Build.VERSION.SDK_INT >= 26) s.setSafeBrowsingEnabled(true);
            view.setWebViewClient(new OfflineClient(getApplicationContext(), restore));
            view.setWebChromeClient(new WebChromeClient() {
                // Android 5 has no WebMessagePort. Only accept a fixed haptic signal.
                @Override public boolean onJsPrompt(WebView v, String url, String message,
                        String value, JsPromptResult result) {
                    if (Build.VERSION.SDK_INT < 23 && START.equals(url) && "nd.tap".equals(message)) {
                        tap(v);
                        result.confirm("");
                    } else result.cancel();
                    return true;
                }
            });
            // Keep a branded surface while the system WebView prepares its first frame.
            FrameLayout host = new FrameLayout(this);
            host.addView(view);
            loadingIcon = new ImageView(this);
            loadingIcon.setImageResource(R.mipmap.ic_launcher);
            int size = Math.round(72 * getResources().getDisplayMetrics().density);
            host.addView(loadingIcon, new FrameLayout.LayoutParams(size, size, Gravity.CENTER));
            setContentView(host);
            view.loadUrl(START);
        } catch (RuntimeException failure) {
            Log.e(TAG, "WebView unavailable", failure);
            showRetry();
        }
    }

    private void tap(WebView v) {
        long time = SystemClock.uptimeMillis();
        if (v == web && time - lastTap >= 60) {
            lastTap = time;
            v.performHapticFeedback(HapticFeedbackConstants.VIRTUAL_KEY);
        }
    }

    @android.annotation.TargetApi(23)
    private void connectHaptics(WebView v) {
        if (closePort != null) closePort.run();
        WebMessagePort[] pair = v.createWebMessageChannel();
        WebMessagePort local = pair[0];
        closePort = local::close;
        local.setWebMessageCallback(new WebMessagePort.WebMessageCallback() {
            @Override public void onMessage(WebMessagePort port, WebMessage msg) {
                if ("tap".equals(msg.getData())) tap(v);
            }
        });
        v.postWebMessage(new WebMessage("nd.haptics", new WebMessagePort[]{pair[1]}),
                Uri.parse(ORIGIN));
    }

    private final class OfflineClient extends WebViewClient {
        private final Context context;
        private final boolean restore;

        OfflineClient(Context context, boolean restore) {
            this.context = context;
            this.restore = restore;
        }

        // App-initiated loadUrl is the only top-level navigation. srcdoc stays sandboxed.
        @Override public boolean shouldOverrideUrlLoading(WebView v, String url) {
            return !"about:srcdoc".equals(url) && !"about:blank".equals(url);
        }
        @Override public boolean shouldOverrideUrlLoading(WebView v, WebResourceRequest req) {
            return req.isForMainFrame() || shouldOverrideUrlLoading(v, req.getUrl().toString());
        }

        // WebView calls this on an IO thread. Serve only exact, packaged paths.
        @Override public WebResourceResponse shouldInterceptRequest(WebView view, WebResourceRequest req) {
            String url = req.getUrl().toString();
            if (!url.startsWith(ROOT) || !"GET".equals(req.getMethod())) return blocked();
            String path = url.substring(ROOT.length());
            String mime;
            switch (path) {
                case "index.html":
                    if (!req.isForMainFrame()) return blocked();
                    mime = "text/html"; break;
                case "js/sql-runner.js": case "js/sql-wasm-inline.js": case "js/sql-asm.js":
                case "js/app.js": case "js/runner.js": case "js/engines.js": case "js/i18n.js":
                    mime = "application/javascript"; break;
                case "css/style.css": mime = "text/css"; break;
                case "assets/logos/python.svg": case "assets/logos/html.svg":
                case "assets/logos/css.svg": case "assets/logos/php.svg":
                case "assets/logos/pascal.svg": case "assets/logos/sql.svg":
                    mime = "image/svg+xml"; break;
                case "assets/founder.jpg": mime = "image/jpeg"; break;
                default: return blocked();
            }
            try {
                InputStream data = context.getAssets().open("www/" + path, AssetManager.ACCESS_STREAMING);
                if (path.equals("index.html")) data = preparePage(data, context, restore);
                Map<String, String> headers = new HashMap<>();
                headers.put("Cache-Control", "no-store");
                headers.put("X-Content-Type-Options", "nosniff");
                if (path.equals("js/sql-runner.js")) {
                    headers.put("Content-Security-Policy",
                            "default-src 'none'; script-src 'self' 'wasm-unsafe-eval'");
                }
                return new WebResourceResponse(mime, mime.equals("image/jpeg") ? null : "UTF-8",
                        200, "OK", headers, data);
            } catch (IOException error) {
                Log.e(TAG, "Missing bundled resource " + path, error);
                view.post(() -> { if (web == view) showRetry(); });
                return blocked();
            }
        }

        @Override public void onPageFinished(WebView view, String url) {
            if (view != web || !START.equals(url)) return;
            if (Build.VERSION.SDK_INT >= 23) {
                try { connectHaptics(view); }
                catch (RuntimeException e) { Log.w(TAG, "Haptics unavailable", e); }
            }
            view.evaluateJavascript("window.__ndReady === true", result -> {
                if (web != view) return;
                if (!"true".equals(result)) { showRetry(); return; }
                if (loadingIcon != null) {
                    ((ViewGroup) loadingIcon.getParent()).removeView(loadingIcon);
                    loadingIcon = null;
                }
            });
        }

        @Override public boolean onRenderProcessGone(WebView view, RenderProcessGoneDetail detail) {
            if (view != web) return true;
            long now = SystemClock.elapsedRealtime();
            boolean repeat = lastRecovery != 0 && now - lastRecovery < 30000;
            lastRecovery = now;
            Log.w(TAG, "WebView renderer stopped");
            dispose();
            if (repeat) showRetry();
            else openWorkspace(true);
            return true;
        }
    }

    private static WebResourceResponse blocked() {
        return new WebResourceResponse("text/plain", "UTF-8", 404, "Not Found",
                Collections.emptyMap(), new ByteArrayInputStream(new byte[0]));
    }

    // Only the main document receives migration data. No access to arbitrary preferences.
    private static InputStream preparePage(InputStream source, Context context, boolean restore)
            throws IOException {
        ByteArrayOutputStream bytes = new ByteArrayOutputStream(16384);
        try (InputStream in = source) {
            byte[] buf = new byte[4096];
            for (int n; (n = in.read(buf)) != -1;) bytes.write(buf, 0, n);
        }
        String profile = "mid", name = "", lang = "";
        try {
            profile = deviceProfile(context);
            SharedPreferences old = context.getSharedPreferences("nd_ict_hub_prefs", MODE_PRIVATE);
            name = old.getString("nd_ict_hub_username", "");
            lang = old.getString("nd_ict_hub_lang", "");
        } catch (RuntimeException e) { Log.w(TAG, "Using local defaults", e); }
        String attrs = " data-profile=\"" + profile + "\" data-restore=\"" + restore +
                "\" data-legacy-user=\"" + TextUtils.htmlEncode(name) +
                "\" data-legacy-lang=\"" + ("si".equals(lang) ? "si" : "en") +
                "\" data-legacy-tap=\"" + (Build.VERSION.SDK_INT < 23) + "\"";
        String page = bytes.toString("UTF-8").replace("<html lang=\"en\">", "<html lang=\"en\"" + attrs + ">");
        return new ByteArrayInputStream(page.getBytes(StandardCharsets.UTF_8));
    }

    static String deviceProfile(Context c) {
        ActivityManager manager = (ActivityManager) c.getSystemService(ACTIVITY_SERVICE);
        if (manager == null) return "mid";
        ActivityManager.MemoryInfo info = new ActivityManager.MemoryInfo();
        manager.getMemoryInfo(info);
        int cores = Runtime.getRuntime().availableProcessors();
        int heap = manager.getMemoryClass();
        int api = Build.VERSION.SDK_INT;
        DisplayMetrics metrics = c.getResources().getDisplayMetrics();
        long pixels = (long) metrics.widthPixels * metrics.heightPixels;
        long mib = 1024L * 1024L;
        boolean has64 = Build.SUPPORTED_64_BIT_ABIS.length > 0;
        long free = c.getFilesDir().getUsableSpace();
        if (manager.isLowRamDevice() || info.lowMemory || heap <= 128 || cores <= 4 ||
                info.totalMem <= 2048 * mib || info.availMem < 384 * mib || api < 24 ||
                (free > 0 && free < 128 * mib)) return "low";
        boolean dense = metrics.densityDpi >= 560 || pixels > 3200000L;
        if (has64 && api >= 28 && cores >= 8 && heap >= 256 &&
                info.totalMem >= (dense ? 5600 : 3600) * mib && info.availMem >= 1024 * mib)
            return "high";
        return "mid";
    }

    private void showRetry() {
        if (isFinishing() || isDestroyed()) return;
        dispose();
        Button button = new Button(this);
        button.setAllCaps(false);
        button.setText(R.string.webview_retry);
        button.setOnClickListener(v -> openWorkspace(true));
        setContentView(button);
    }

    @Override public void onBackPressed() { handleBack(); }
    private void handleBack() {
        if (backPending) return;
        WebView view = web;
        if (view == null) { finish(); return; }
        backPending = true;
        view.evaluateJavascript("!!(window.__handleAndroidBack && window.__handleAndroidBack())",
                result -> {
                    if (web != view) return;
                    backPending = false;
                    if (!"true".equals(result) && !isFinishing()) moveTaskToBack(true);
                });
    }

    @Override protected void onResume() {
        super.onResume();
        if (web != null) web.onResume();
    }
    @Override protected void onPause() {
        if (web != null) web.onPause();
        super.onPause();
    }

    private void dispose() {
        WebView old = web;
        web = null;
        loadingIcon = null;
        backPending = false;
        if (closePort != null) {
            try { closePort.run(); } catch (RuntimeException ignored) { /* renderer gone */ }
            closePort = null;
        }
        if (old != null) {
            if (old.getParent() instanceof ViewGroup) ((ViewGroup) old.getParent()).removeView(old);
            old.destroy();
        }
    }

    @Override protected void onDestroy() {
        dispose();
        super.onDestroy();
    }
}

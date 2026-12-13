package vn.bevuihoc.app;

import android.annotation.SuppressLint;
import android.app.Activity;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.view.View;
import android.view.Window;
import android.view.WindowManager;
import android.webkit.CookieManager;
import android.webkit.RenderProcessGoneDetail;
import android.webkit.ValueCallback;
import android.webkit.WebChromeClient;
import android.webkit.WebResourceError;
import android.webkit.WebResourceRequest;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;

/** Khung app: mở trang Bé Vui Học trên GitHub Pages. Nội dung tự cập nhật theo trang web. */
public class MainActivity extends Activity {
    static final String HOME = "https://dzungvox3.github.io/be-vui-hoc/";
    static final String HOST = "dzungvox3.github.io";
    static final String PATH = "/be-vui-hoc";
    static final String OFFLINE = "file:///android_asset/offline.html";
    // Nút Quay lại của máy: bấm nút quay lại đang hiện trên trang (nếu có)
    static final String BACK_JS = "(function(){var b=[].slice.call(document.querySelectorAll("
            + "'[data-back],#toMap')).filter(function(e){return e.offsetParent!==null});"
            + "if(b.length){b[0].click();return 'ok'}return 'none'})()";
    private WebView web;

    @SuppressLint("SetJavaScriptEnabled")
    @Override
    protected void onCreate(Bundle state) {
        super.onCreate(state);
        requestWindowFeature(Window.FEATURE_NO_TITLE);
        getWindow().addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
        if (Build.VERSION.SDK_INT >= 28) {
            getWindow().getAttributes().layoutInDisplayCutoutMode =
                    WindowManager.LayoutParams.LAYOUT_IN_DISPLAY_CUTOUT_MODE_SHORT_EDGES;
        }
        web = new WebView(this);
        web.setBackgroundColor(0xffeaf6ff);
        setContentView(web);

        WebSettings s = web.getSettings();
        s.setJavaScriptEnabled(true);
        s.setDomStorageEnabled(true);          // localStorage: bevuihoc.v1, bevuihoc.bin
        s.setDatabaseEnabled(true);
        s.setMediaPlaybackRequiresUserGesture(false);
        s.setCacheMode(WebSettings.LOAD_DEFAULT);
        s.setLoadWithOverviewMode(true);
        s.setUseWideViewPort(true);
        s.setSupportZoom(false);
        s.setBuiltInZoomControls(false);
        s.setDisplayZoomControls(false);
        s.setTextZoom(100);                    // không để cỡ chữ hệ thống làm vỡ bố cục
        s.setAllowFileAccess(false);
        CookieManager.getInstance().setAcceptCookie(true);

        web.setWebChromeClient(new WebChromeClient());
        web.setWebViewClient(new WebViewClient() {
            @Override
            public boolean shouldOverrideUrlLoading(WebView v, WebResourceRequest r) {
                return !isOurs(r.getUrl());      // chỉ mở trang của app, chặn link ra ngoài
            }

            @SuppressWarnings("deprecation")
            @Override
            public boolean shouldOverrideUrlLoading(WebView v, String url) {
                return !isOurs(Uri.parse(url));
            }

            @Override
            public void onReceivedError(WebView v, WebResourceRequest r, WebResourceError e) {
                if (r.isForMainFrame()) v.loadUrl(OFFLINE);
            }

            @Override
            public void onPageFinished(WebView v, String url) {
                // Trang báo mất mạng: xoá lịch sử để nút Quay lại không kẹt
                if (OFFLINE.equals(url)) v.clearHistory();
            }

            @Override
            public boolean onRenderProcessGone(WebView v, RenderProcessGoneDetail d) {
                // Máy yếu hết bộ nhớ: mở lại app thay vì bị văng
                if (web == v) { ((android.view.ViewGroup) v.getParent()).removeView(v); v.destroy(); web = null; }
                recreate();
                return true;
            }
        });

        if (state == null || web.restoreState(state) == null) web.loadUrl(HOME);
    }

    static boolean isOurs(Uri u) {
        if (u == null) return false;
        String sch = u.getScheme();
        if ("file".equals(sch)) return OFFLINE.equals(u.toString());
        return "https".equals(sch) && HOST.equals(u.getHost())
                && u.getPath() != null && (u.getPath().equals(PATH) || u.getPath().startsWith(PATH + "/"));
    }

    private void hideBars() {
        if (web == null) return;
        web.setSystemUiVisibility(View.SYSTEM_UI_FLAG_IMMERSIVE_STICKY
                | View.SYSTEM_UI_FLAG_FULLSCREEN
                | View.SYSTEM_UI_FLAG_HIDE_NAVIGATION
                | View.SYSTEM_UI_FLAG_LAYOUT_STABLE
                | View.SYSTEM_UI_FLAG_LAYOUT_HIDE_NAVIGATION
                | View.SYSTEM_UI_FLAG_LAYOUT_FULLSCREEN);
    }

    @Override
    public void onWindowFocusChanged(boolean hasFocus) {
        super.onWindowFocusChanged(hasFocus);
        if (hasFocus) hideBars();
    }

    @Override protected void onResume() { super.onResume(); if (web != null) { web.onResume(); hideBars(); } }
    @Override protected void onPause() { if (web != null) web.onPause(); CookieManager.getInstance().flush(); super.onPause(); }
    @Override protected void onSaveInstanceState(Bundle out) { super.onSaveInstanceState(out); if (web != null) web.saveState(out); }

    @SuppressWarnings("deprecation")
    @Override
    public void onBackPressed() {
        if (web == null || OFFLINE.equals(web.getUrl())) { finish(); return; }
        web.evaluateJavascript(BACK_JS, new ValueCallback<String>() {
            @Override public void onReceiveValue(String r) {
                if (r == null || !r.contains("ok")) finish();   // đang ở trang đầu: thoát app
            }
        });
    }

    @Override
    protected void onDestroy() {
        if (web != null) { web.destroy(); web = null; }
        super.onDestroy();
    }
}

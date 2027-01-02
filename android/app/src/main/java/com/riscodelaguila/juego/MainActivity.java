package com.riscodelaguila.juego;

import android.annotation.SuppressLint;
import android.app.Activity;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.view.KeyEvent;
import android.view.View;
import android.view.WindowInsets;
import android.view.WindowInsetsController;
import android.view.WindowManager;
import android.webkit.RenderProcessGoneDetail;
import android.webkit.WebResourceRequest;
import android.webkit.WebResourceResponse;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import java.io.IOException;
import java.util.Map;

/** Pantalla única: muestra el juego, que viaja dentro del APK. El contenido es /game o /colonia, según la variante. */
public class MainActivity extends Activity {
    // Dominio reservado por Google para contenido local: nunca sale a la red, y así se guardan las partidas.
    private static final String HOST = "appassets.androidplatform.net";
    private static final Map<String, String> TIPOS = Map.of(
            "html", "text/html", "js", "text/javascript", "css", "text/css", "json", "application/json",
            "webp", "image/webp", "woff2", "font/woff2", "txt", "text/plain");
    private WebView web;

    @Override
    protected void onCreate(Bundle estado) {
        super.onCreate(estado);
        getWindow().addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
        if (Build.VERSION.SDK_INT >= 28) {
            getWindow().getAttributes().layoutInDisplayCutoutMode = Build.VERSION.SDK_INT >= 30
                    ? WindowManager.LayoutParams.LAYOUT_IN_DISPLAY_CUTOUT_MODE_ALWAYS
                    : WindowManager.LayoutParams.LAYOUT_IN_DISPLAY_CUTOUT_MODE_SHORT_EDGES;
        }
        if (Build.VERSION.SDK_INT >= 33) {
            getOnBackInvokedDispatcher().registerOnBackInvokedCallback(0, this::atras);
        }
        abrir();
    }

    private void abrir() {
        web = new WebView(this);
        web.setBackgroundColor(getColor(R.color.fondo));
        web.setOverScrollMode(View.OVER_SCROLL_NEVER);
        web.setLongClickable(false);
        web.setHapticFeedbackEnabled(false);
        WebSettings s = web.getSettings();
        s.setJavaScriptEnabled(true);
        s.setDomStorageEnabled(true);
        s.setMediaPlaybackRequiresUserGesture(false);
        s.setAllowFileAccess(false);
        s.setAllowContentAccess(false);
        s.setTextZoom(100);
        web.setWebViewClient(new Cliente());
        setContentView(web);
        web.requestFocus();
        web.loadUrl("https://" + HOST + "/index.html");
    }

    private class Cliente extends WebViewClient {
        @Override
        public WebResourceResponse shouldInterceptRequest(WebView v, WebResourceRequest r) {
            Uri u = r.getUrl();
            String ruta = u.getPath() == null ? "" : u.getPath().replaceFirst("^/", "");
            if (HOST.equals(u.getHost())) try {
                String tipo = TIPOS.getOrDefault(ruta.substring(ruta.lastIndexOf('.') + 1), "application/octet-stream");
                return new WebResourceResponse(tipo, tipo.startsWith("text/") ? "utf-8" : null, getAssets().open(ruta));
            } catch (IOException noExiste) { /* se responde 404 abajo */ }
            return new WebResourceResponse("text/plain", "utf-8", 404, "Not Found", Map.of(), null);
        }

        @Override
        public boolean shouldOverrideUrlLoading(WebView v, WebResourceRequest r) {
            return !HOST.equals(r.getUrl().getHost());
        }

        // Si Android mata el motor web por falta de memoria, se recarga en vez de cerrar la app.
        @Override
        public boolean onRenderProcessGone(WebView v, RenderProcessGoneDetail d) {
            v.destroy();
            abrir();
            return true;
        }
    }

    /** Atrás: cierra menú, mapa o pausa dentro del juego; en la portada, sale. */
    private void atras() {
        web.evaluateJavascript("window.riscoBack ? riscoBack() : false", r -> {
            if (!"true".equals(r)) moveTaskToBack(true);
        });
    }

    @SuppressLint("GestureBackNavigation") // solo Android 12 y anteriores; desde el 13 lo hace el callback de onCreate
    @Override
    public boolean onKeyUp(int codigo, KeyEvent e) {
        if (codigo == KeyEvent.KEYCODE_BACK) {
            atras();
            return true;
        }
        return super.onKeyUp(codigo, e);
    }

    @Override
    public void onWindowFocusChanged(boolean foco) {
        super.onWindowFocusChanged(foco);
        if (!foco) return;
        if (Build.VERSION.SDK_INT >= 30) {
            getWindow().setDecorFitsSystemWindows(false);
            WindowInsetsController c = getWindow().getInsetsController();
            c.hide(WindowInsets.Type.systemBars());
            c.setSystemBarsBehavior(WindowInsetsController.BEHAVIOR_SHOW_TRANSIENT_BARS_BY_SWIPE);
        } else {
            web.setSystemUiVisibility(View.SYSTEM_UI_FLAG_IMMERSIVE_STICKY | View.SYSTEM_UI_FLAG_FULLSCREEN
                    | View.SYSTEM_UI_FLAG_HIDE_NAVIGATION | View.SYSTEM_UI_FLAG_LAYOUT_STABLE
                    | View.SYSTEM_UI_FLAG_LAYOUT_FULLSCREEN | View.SYSTEM_UI_FLAG_LAYOUT_HIDE_NAVIGATION);
        }
    }

    @Override
    protected void onPause() {
        web.onPause();
        super.onPause();
    }

    @Override
    protected void onResume() {
        super.onResume();
        web.onResume();
    }

    @Override
    protected void onDestroy() {
        web.destroy();
        super.onDestroy();
    }
}

package br.com.seulogbook.app;

import android.os.Bundle;
import android.view.View;
import android.webkit.WebView;
import androidx.activity.EdgeToEdge;
import androidx.core.graphics.Insets;
import androidx.core.view.ViewCompat;
import androidx.core.view.WindowInsetsCompat;
import com.getcapacitor.BridgeActivity;
import com.getcapacitor.WebViewListener;

public class MainActivity extends BridgeActivity {

    @Override
    protected void onCreate(Bundle savedInstanceState) {
        registerPlugin(LojaPlugin.class); /* assinatura pelo Google Play */
        super.onCreate(savedInstanceState);
        EdgeToEdge.enable(this);
        AvisoService.criarCanal(this);
        /* barra de tarefas do tablet e barra de navegação: a página recebe a altura em --sl-inf (px) para nada ficar por baixo */
        bridge.addWebViewListener(new WebViewListener() {
            @Override
            public void onPageLoaded(WebView webView) { informarBarras(); }
        });
        View raiz = getWindow().getDecorView();
        raiz.addOnLayoutChangeListener((v, l, t, r, b, ol, ot, or, ob) -> { if (b - t != ob - ot || r - l != or - ol) informarBarras(); });
    }

    @Override
    public void onResume() {
        super.onResume();
        informarBarras();
    }

    private void informarBarras() {
        if (bridge == null || bridge.getWebView() == null) return;
        View raiz = getWindow().getDecorView();
        WindowInsetsCompat w = ViewCompat.getRootWindowInsets(raiz);
        int px = 0;
        if (w != null) {
            Insets i = w.getInsets(WindowInsetsCompat.Type.navigationBars() | WindowInsetsCompat.Type.tappableElement());
            px = i.bottom;
        }
        /* se o Android já afastou a página da barra, não soma de novo */
        if (raiz.getPaddingBottom() > 0) px = 0;
        float dp = px / getResources().getDisplayMetrics().density;
        final String js = "document.documentElement.style.setProperty('--sl-inf','" + Math.round(dp) + "px')";
        bridge.getWebView().post(() -> bridge.getWebView().evaluateJavascript(js, null));
    }
}

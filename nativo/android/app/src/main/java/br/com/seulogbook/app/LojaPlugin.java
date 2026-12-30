package br.com.seulogbook.app;

import android.content.Intent;
import android.net.Uri;
import com.android.billingclient.api.BillingClient;
import com.android.billingclient.api.BillingClientStateListener;
import com.android.billingclient.api.BillingFlowParams;
import com.android.billingclient.api.BillingResult;
import com.android.billingclient.api.PendingPurchasesParams;
import com.android.billingclient.api.ProductDetails;
import com.android.billingclient.api.Purchase;
import com.android.billingclient.api.PurchasesUpdatedListener;
import com.android.billingclient.api.QueryProductDetailsParams;
import com.android.billingclient.api.QueryPurchasesParams;
import com.getcapacitor.JSArray;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;
import java.util.ArrayList;
import java.util.Collections;
import java.util.List;
import java.util.Map;
import java.util.concurrent.ConcurrentHashMap;
import org.json.JSONException;

/**
 * Assinatura do profissional pelo Google Play (a página da conta usa pela ponte window.SL_LOJA, em nativo/web/nativo.js).
 * O app só compra e entrega o código da compra; quem confere com o Google, libera o plano e dá baixa é o servidor (função "lojas").
 * Uma compra sem baixa em 3 dias é devolvida pelo Google, então nada é liberado sem o servidor confirmar.
 */
@CapacitorPlugin(name = "SLLoja")
public class LojaPlugin extends Plugin implements PurchasesUpdatedListener {

    private static final String UUID = "^[0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{12}$";
    private BillingClient loja;
    private final Map<String, ProductDetails> detalhes = new ConcurrentHashMap<>();
    private PluginCall compra;
    private String compraId = "";

    @Override
    public void load() {
        loja = BillingClient.newBuilder(getContext())
            .setListener(this)
            .enablePendingPurchases(PendingPurchasesParams.newBuilder().enableOneTimeProducts().build())
            .enableAutoServiceReconnection()
            .build();
    }

    private interface Falha { void em(String motivo); }

    /** Liga com o Google Play, se ainda não estiver ligado, e segue. */
    private void ligar(Runnable segue, Falha falha) {
        if (loja == null) { falha.em("sem-loja"); return; }
        if (loja.isReady()) { segue.run(); return; }
        try {
            loja.startConnection(new BillingClientStateListener() {
                private boolean respondeu = false;
                @Override
                public void onBillingSetupFinished(BillingResult r) {
                    if (respondeu) return;
                    respondeu = true;
                    if (r.getResponseCode() == BillingClient.BillingResponseCode.OK) segue.run(); else falha.em("loja-" + r.getResponseCode());
                }
                @Override
                public void onBillingServiceDisconnected() { }
            });
        } catch (Exception e) { falha.em("loja-fora"); }
    }

    /** A oferta que vale: o plano base (sem promoção); o preço mostrado é o da cobrança que se repete. */
    private static ProductDetails.SubscriptionOfferDetails oferta(ProductDetails p) {
        List<ProductDetails.SubscriptionOfferDetails> L = p.getSubscriptionOfferDetails();
        if (L == null || L.isEmpty()) return null;
        for (ProductDetails.SubscriptionOfferDetails o : L) if (o.getOfferId() == null) return o;
        return L.get(0);
    }

    private static String preco(ProductDetails.SubscriptionOfferDetails o) {
        List<ProductDetails.PricingPhase> F = o.getPricingPhases().getPricingPhaseList();
        return F.isEmpty() ? "" : F.get(F.size() - 1).getFormattedPrice();
    }

    private interface ComProdutos { void em(List<ProductDetails> lista); }

    private void buscar(List<String> ids, ComProdutos ok, Falha falha) {
        List<QueryProductDetailsParams.Product> pedido = new ArrayList<>();
        for (String id : ids) pedido.add(QueryProductDetailsParams.Product.newBuilder().setProductId(id).setProductType(BillingClient.ProductType.SUBS).build());
        if (pedido.isEmpty()) { ok.em(Collections.emptyList()); return; }
        ligar(() -> loja.queryProductDetailsAsync(QueryProductDetailsParams.newBuilder().setProductList(pedido).build(), (r, res) -> {
            if (r.getResponseCode() != BillingClient.BillingResponseCode.OK) { falha.em("loja-" + r.getResponseCode()); return; }
            List<ProductDetails> lista = res.getProductDetailsList();
            for (ProductDetails p : lista) detalhes.put(p.getProductId(), p);
            ok.em(lista);
        }), falha);
    }

    private interface ComCompras { void em(List<Purchase> lista); }

    private void compras(ComCompras ok, Falha falha) {
        ligar(() -> loja.queryPurchasesAsync(QueryPurchasesParams.newBuilder().setProductType(BillingClient.ProductType.SUBS).build(), (r, lista) -> {
            if (r.getResponseCode() != BillingClient.BillingResponseCode.OK) { falha.em("loja-" + r.getResponseCode()); return; }
            ok.em(lista);
        }), falha);
    }

    private static JSObject nao(String erro) {
        JSObject o = new JSObject();
        o.put("ok", false);
        o.put("erro", erro);
        return o;
    }

    /** Preços dos planos, já no formato e na moeda da loja. Sem produtos cadastrados, a lista vem vazia. */
    @PluginMethod
    public void lojaProdutos(PluginCall call) {
        List<String> ids = new ArrayList<>();
        try { JSArray a = call.getArray("ids"); if (a != null) ids = a.toList(); } catch (JSONException e) { ids = new ArrayList<>(); }
        buscar(ids, lista -> {
            JSArray saida = new JSArray();
            for (ProductDetails p : lista) {
                ProductDetails.SubscriptionOfferDetails o = oferta(p);
                if (o == null) continue;
                JSObject x = new JSObject();
                x.put("id", p.getProductId());
                x.put("preco", preco(o));
                saida.put(x);
            }
            JSObject r = new JSObject();
            r.put("produtos", saida);
            call.resolve(r);
        }, motivo -> call.reject("loja indisponível"));
    }

    /** Compra de um plano. "conta" é o identificador da consultoria: vai junto com a compra, para o servidor saber de quem é. */
    @PluginMethod
    public void lojaComprar(PluginCall call) {
        final String id = call.getString("id", "");
        final String conta = call.getString("conta", "");
        if (id == null || id.isEmpty()) { call.resolve(nao("produto")); return; }
        if (compra != null) { call.resolve(nao("ocupado")); return; }
        compras(lista -> {
            /* já tem este plano: devolve a compra que existe. Tem outro: a compra nova entra no lugar dele (troca de plano) */
            String antiga = null;
            for (Purchase c : lista) {
                if (c.getPurchaseState() != Purchase.PurchaseState.PURCHASED) continue;
                if (c.getProducts().contains(id)) { call.resolve(feita(c)); return; }
                antiga = c.getPurchaseToken();
            }
            final String troca = antiga;
            ProductDetails pronto = detalhes.get(id);
            if (pronto != null) abrir(call, pronto, id, conta, troca);
            else buscar(Collections.singletonList(id), L -> {
                if (L.isEmpty()) call.resolve(nao("produto")); else abrir(call, L.get(0), id, conta, troca);
            }, motivo -> call.resolve(nao(motivo)));
        }, motivo -> call.resolve(nao(motivo)));
    }

    private void abrir(PluginCall call, ProductDetails p, String id, String conta, String antiga) {
        ProductDetails.SubscriptionOfferDetails o = oferta(p);
        if (o == null) { call.resolve(nao("produto")); return; }
        List<BillingFlowParams.ProductDetailsParams> itens = new ArrayList<>();
        itens.add(BillingFlowParams.ProductDetailsParams.newBuilder().setProductDetails(p).setOfferToken(o.getOfferToken()).build());
        BillingFlowParams.Builder b = BillingFlowParams.newBuilder().setProductDetailsParamsList(itens);
        if (conta != null && conta.matches(UUID)) b.setObfuscatedAccountId(conta.toLowerCase());
        if (antiga != null) b.setSubscriptionUpdateParams(BillingFlowParams.SubscriptionUpdateParams.newBuilder()
            .setOldPurchaseToken(antiga)
            .setSubscriptionReplacementMode(BillingFlowParams.SubscriptionUpdateParams.ReplacementMode.WITH_TIME_PRORATION)
            .build());
        final BillingFlowParams params = b.build();
        if (getActivity() == null) { call.resolve(nao("sem-tela")); return; }
        getActivity().runOnUiThread(() -> {
            if (compra != null) { call.resolve(nao("ocupado")); return; }
            call.setKeepAlive(true);
            compra = call;
            compraId = id;
            BillingResult r = loja.launchBillingFlow(getActivity(), params);
            if (r.getResponseCode() != BillingClient.BillingResponseCode.OK) responder(nao("loja-" + r.getResponseCode()));
        });
    }

    private static JSObject feita(Purchase c) {
        JSObject o = new JSObject();
        o.put("ok", true);
        o.put("recibo", c.getPurchaseToken());
        o.put("produto", c.getProducts().isEmpty() ? "" : c.getProducts().get(0));
        return o;
    }

    private synchronized void responder(JSObject o) {
        PluginCall c = compra;
        compra = null;
        compraId = "";
        if (c == null) return;
        c.setKeepAlive(false);
        c.resolve(o);
    }

    /** Resultado da tela de compra do Google Play. Renovações e cancelamentos chegam ao servidor pelos avisos do Google, não por aqui. */
    @Override
    public void onPurchasesUpdated(BillingResult r, List<Purchase> lista) {
        if (compra == null) return;
        int codigo = r.getResponseCode();
        if (codigo == BillingClient.BillingResponseCode.USER_CANCELED) {
            JSObject o = new JSObject();
            o.put("ok", false);
            o.put("cancelado", true);
            responder(o);
            return;
        }
        if (codigo != BillingClient.BillingResponseCode.OK || lista == null || lista.isEmpty()) { responder(nao("loja-" + codigo)); return; }
        Purchase achada = lista.get(0);
        for (Purchase c : lista) if (c.getProducts().contains(compraId)) achada = c;
        if (achada.getPurchaseState() == Purchase.PurchaseState.PURCHASED) { responder(feita(achada)); return; }
        JSObject o = new JSObject();
        o.put("ok", false);
        o.put("pendente", true); /* pagamento esperando aprovação: quando sair, a página da conta confirma sozinha (lojaAtuais) */
        responder(o);
    }

    private void recibos(PluginCall call) {
        compras(lista -> {
            JSArray tokens = new JSArray();
            for (Purchase c : lista) if (c.getPurchaseState() == Purchase.PurchaseState.PURCHASED) tokens.put(c.getPurchaseToken());
            JSObject o = new JSObject();
            o.put("ok", true);
            o.put("recibos", tokens);
            call.resolve(o);
        }, motivo -> call.resolve(nao(motivo)));
    }

    /** "Restaurar compra": as assinaturas em vigor nesta conta do Google Play. */
    @PluginMethod
    public void lojaRestaurar(PluginCall call) { recibos(call); }

    /** O mesmo, usado sem a pessoa pedir, para confirmar uma compra paga que o servidor ainda não conhece. */
    @PluginMethod
    public void lojaAtuais(PluginCall call) { recibos(call); }

    /** Abre as assinaturas do Google Play, onde a pessoa cancela ou troca a forma de pagamento. */
    @PluginMethod
    public void lojaGerenciar(PluginCall call) {
        try {
            Intent i = new Intent(Intent.ACTION_VIEW, Uri.parse("https://play.google.com/store/account/subscriptions?package=" + getContext().getPackageName()));
            i.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
            getContext().startActivity(i);
        } catch (Exception e) { /* sem Play Store neste aparelho */ }
        call.resolve();
    }

    @Override
    protected void handleOnDestroy() {
        try { if (loja != null) loja.endConnection(); } catch (Exception e) { }
        super.handleOnDestroy();
    }
}

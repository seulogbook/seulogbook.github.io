import UIKit
import StoreKit
import Capacitor

/// Ponte própria do Seu Logbook com o iPhone.
/// - imprimir: abre a folha de impressão do sistema com a página atual (de onde também se salva o PDF).
/// - loja…: assinatura pela App Store (StoreKit 2). O app só compra e entrega o recibo assinado pela Apple;
///   quem confere o recibo e libera a conta é o servidor.
@objc(SLNativoPlugin)
public class SLNativoPlugin: CAPPlugin, CAPBridgedPlugin {
    public let identifier = "SLNativoPlugin"
    public let jsName = "SLNativo"
    public let pluginMethods: [CAPPluginMethod] = [
        CAPPluginMethod(name: "imprimir", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "lojaProdutos", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "lojaComprar", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "lojaRestaurar", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "lojaAtuais", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "lojaGerenciar", returnType: CAPPluginReturnPromise)
    ]
    private var ouvinteLoja: Task<Void, Never>?

    /// Renovações e compras aprovadas fora do app (por exemplo, pelo responsável) chegam por aqui: basta dar baixa.
    override public func load() {
        ouvinteLoja = Task.detached {
            for await r in Transaction.updates {
                if case .verified(let t) = r { await t.finish() }
            }
        }
    }

    /// Preços dos planos, já no formato e na moeda da loja.
    @objc func lojaProdutos(_ call: CAPPluginCall) {
        let ids = call.getArray("ids", String.self) ?? []
        Task {
            do {
                let lista = try await Product.products(for: ids)
                let saida: [[String: String]] = lista.map { ["id": $0.id, "preco": $0.displayPrice] }
                call.resolve(["produtos": saida])
            } catch {
                call.reject("loja indisponível")
            }
        }
    }

    /// Compra de um plano. "conta" é o identificador da consultoria: vai dentro do recibo, para o servidor saber de quem é.
    @objc func lojaComprar(_ call: CAPPluginCall) {
        guard let id = call.getString("id"), !id.isEmpty else { call.reject("sem produto"); return }
        let conta = UUID(uuidString: call.getString("conta") ?? "")
        Task {
            do {
                guard let produto = try await Product.products(for: [id]).first else {
                    call.resolve(["ok": false, "erro": "produto"]); return
                }
                var opcoes: Set<Product.PurchaseOption> = []
                if let conta = conta { opcoes.insert(.appAccountToken(conta)) }
                let r = try await produto.purchase(options: opcoes)
                switch r {
                case .success(let v):
                    switch v {
                    case .verified(let t):
                        await t.finish()
                        call.resolve(["ok": true, "recibo": v.jwsRepresentation, "produto": t.productID])
                    case .unverified:
                        call.resolve(["ok": false, "erro": "nao-verificada"])
                    }
                case .userCancelled:
                    call.resolve(["ok": false, "cancelado": true])
                case .pending:
                    call.resolve(["ok": false, "pendente": true])
                @unknown default:
                    call.resolve(["ok": false, "erro": "desconhecido"])
                }
            } catch {
                call.resolve(["ok": false, "erro": "falhou"])
            }
        }
    }

    /// "Restaurar compra": confere com a App Store e devolve os recibos das assinaturas em vigor nesta conta da Apple.
    @objc func lojaRestaurar(_ call: CAPPluginCall) {
        Task {
            try? await AppStore.sync()
            var recibos: [String] = []
            for await r in Transaction.currentEntitlements {
                if case .verified = r { recibos.append(r.jwsRepresentation) }
            }
            call.resolve(["ok": true, "recibos": recibos])
        }
    }

    /// Recibos das assinaturas em vigor que este aparelho já conhece, sem falar com a loja nem pedir senha. Serve para
    /// liberar sozinho uma compra que foi paga e o servidor não conseguiu confirmar na hora.
    @objc func lojaAtuais(_ call: CAPPluginCall) {
        Task {
            var recibos: [String] = []
            for await r in Transaction.currentEntitlements {
                if case .verified = r { recibos.append(r.jwsRepresentation) }
            }
            call.resolve(["ok": true, "recibos": recibos])
        }
    }

    /// Abre a tela de assinaturas da App Store (trocar de plano ou cancelar).
    @objc func lojaGerenciar(_ call: CAPPluginCall) {
        DispatchQueue.main.async {
            guard let cena = self.bridge?.webView?.window?.windowScene else { call.reject("sem tela"); return }
            Task { @MainActor in
                try? await AppStore.showManageSubscriptions(in: cena)
                call.resolve()
            }
        }
    }

    @objc func imprimir(_ call: CAPPluginCall) {
        DispatchQueue.main.async {
            guard let tela = self.bridge?.webView else { call.reject("sem tela"); return }
            let info = UIPrintInfo(dictionary: nil)
            info.outputType = .general
            info.jobName = call.getString("titulo") ?? "Seu Logbook"
            let folha = UIPrintInteractionController.shared
            folha.printInfo = info
            folha.printFormatter = tela.viewPrintFormatter()
            let fim: UIPrintInteractionController.CompletionHandler = { _, feito, _ in call.resolve(["feito": feito]) }
            if UIDevice.current.userInterfaceIdiom == .pad {
                folha.present(from: CGRect(x: tela.bounds.midX, y: tela.bounds.midY, width: 1, height: 1), in: tela, animated: true, completionHandler: fim)
            } else {
                folha.present(animated: true, completionHandler: fim)
            }
        }
    }
}

/// Tela do app: a mesma do Capacitor, com a ponte própria registrada.
class SLViewController: CAPBridgeViewController {
    override func capacitorDidLoad() {
        bridge?.registerPluginInstance(SLNativoPlugin())
    }

    override func viewDidAppear(_ animated: Bool) {
        super.viewDidAppear(animated)
        #if DEBUG
        // só nas montagens de teste: abre direto numa tela (xcrun simctl launch … -SLInicio /caminho) para as capturas automáticas
        if let caminho = UserDefaults.standard.string(forKey: "SLInicio"), caminho.hasPrefix("/"),
           let dado = try? JSONSerialization.data(withJSONObject: [caminho]), let lista = String(data: dado, encoding: .utf8) {
            slAbrir(lista, 0)
        }
        #endif
    }

    #if DEBUG
    /// Espera a primeira página terminar de carregar (em máquina lenta demora bem mais que 2 s) e só então troca de endereço.
    private func slAbrir(_ lista: String, _ vez: Int) {
        DispatchQueue.main.asyncAfter(deadline: .now() + 1.0) { [weak self] in
            guard let self = self, let tela = self.webView else { return }
            tela.evaluateJavaScript("document.readyState + '|' + location.protocol") { resposta, _ in
                let estado = (resposta as? String) ?? ""
                if estado.hasPrefix("complete|") && !estado.hasSuffix("|about:") {
                    tela.evaluateJavaScript("location.href = \(lista)[0]", completionHandler: nil)
                } else if vez < 90 {
                    self.slAbrir(lista, vez + 1)
                }
            }
        }
    }
    #endif
}

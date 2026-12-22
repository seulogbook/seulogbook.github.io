import UIKit
import Capacitor

/// Ponte própria do Seu Logbook com o iPhone.
/// - imprimir: abre a folha de impressão do sistema com a página atual (de onde também se salva o PDF).
@objc(SLNativoPlugin)
public class SLNativoPlugin: CAPPlugin, CAPBridgedPlugin {
    public let identifier = "SLNativoPlugin"
    public let jsName = "SLNativo"
    public let pluginMethods: [CAPPluginMethod] = [
        CAPPluginMethod(name: "imprimir", returnType: CAPPluginReturnPromise)
    ]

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
            DispatchQueue.main.asyncAfter(deadline: .now() + 2.5) { [weak self] in
                self?.webView?.evaluateJavaScript("location.href = \(lista)[0]", completionHandler: nil)
            }
        }
        #endif
    }
}

# Seu Logbook · app nativo (Capacitor)

O app das lojas é o mesmo site (`../app` e `../anamnese`), copiado para dentro do app na hora de montar.
Nada é editado aqui: mude o site e a montagem leva junto.

- `web/index.html`: primeira tela do app (Sou profissional / Sou aluno) e o roteador de endereços que terminam em `/`.
- `web/nativo.js`: ponte com o celular (sem service worker, links externos fora do app, voltar do Android, abrir links do aluno).
- `scripts/montar-web.mjs`: monta a pasta `www`.
- `assets/`: ícone e abertura (gerados com `npx capacitor-assets generate`).
- Identificador: `br.com.seulogbook.app` (pode mudar até a primeira publicação na loja).

Montagem de teste: o GitHub monta sozinho a cada mudança (`.github/workflows/android.yml`) e publica
o APK em Releases › android-teste.

Local (precisa de Node 24, JDK 21 e Android SDK):
```
npm ci && npm run web && npx cap sync android && cd android && ./gradlew assembleDebug
```

## iPhone

- `ios/`: projeto do Xcode (Capacitor, pacotes pelo Swift Package Manager). `ios/App/App/SLNativo.swift` é a ponte própria (impressão pelo sistema).
- `teste/`: página de conferência e dados de exemplo; entram só na montagem de teste, nunca na da loja.
- Conferência automática: `.github/workflows/ios.yml` compila num Mac do GitHub, abre o app num iPhone e num iPad simulados,
  roda `teste/_teste.html` e guarda as capturas (Actions › App iPhone (teste) › Artifacts › iphone-capturas).
- Loja: `.github/workflows/ios-loja.yml` (monta, assina e envia ao TestFlight quando os segredos da conta Apple existirem).

Local (precisa de um Mac com Xcode 26 ou mais novo e Node 24):
```
npm ci && npm run web && npx cap sync ios && npx cap open ios
```

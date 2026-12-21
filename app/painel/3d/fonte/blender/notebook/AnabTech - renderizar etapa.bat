@echo off
chcp 65001 >nul
title AnabTech - videos de execucao
cd /d "%~dp0"
set LOG=%~dp0preparar_log.txt
set PATH=%ProgramFiles%\nodejs;%LOCALAPPDATA%\Microsoft\WinGet\Links;%PATH%
echo ==== %date% %time% ==== >> "%LOG%"
echo.
echo  AnabTech - renderizar uma etapa dos videos no notebook
echo  (a quantidade de videos desta etapa esta em etapa.txt)
echo.

rem ---------- 1. programas necessarios (so instala na primeira vez) ----------
set NODE=%ProgramFiles%\nodejs\node.exe
if not exist "%NODE%" (
  echo  Instalando o Node.js ^(o Windows pode pedir sua permissao^)...
  winget install -e --id OpenJS.NodeJS.LTS --accept-source-agreements --accept-package-agreements >> "%LOG%" 2>&1
)
if not exist "%NODE%" ( echo  ERRO: o Node.js nao foi instalado. Veja preparar_log.txt & echo ERRO node >> "%LOG%" & pause & exit /b 1 )
set FF=%LOCALAPPDATA%\Microsoft\WinGet\Links\ffmpeg.exe
if not exist "%FF%" (
  echo  Instalando o ffmpeg...
  winget install -e --id Gyan.FFmpeg --accept-source-agreements --accept-package-agreements >> "%LOG%" 2>&1
)
if not exist "%FF%" ( echo  AVISO: nao achei o ffmpeg no lugar padrao; o lote procura em outros lugares. & echo aviso ffmpeg >> "%LOG%" )

rem ---------- 2. copia atual do app (as correcoes mais recentes dos exercicios) ----------
echo  Baixando a versao atual do app...
powershell -NoProfile -ExecutionPolicy Bypass -Command "$ErrorActionPreference='Stop'; $ProgressPreference='SilentlyContinue'; Invoke-WebRequest 'https://github.com/anabtech/anabtech.github.io/archive/refs/heads/main.zip' -OutFile site.zip; if (Test-Path site_novo) { Remove-Item site_novo -Recurse -Force }; Expand-Archive site.zip site_novo; if (Test-Path site\app\3d\fonte\blender\node_modules) { Move-Item site\app\3d\fonte\blender\node_modules site_novo\anabtech.github.io-main\app\3d\fonte\blender\node_modules }; if (Test-Path site) { Remove-Item site -Recurse -Force }; Move-Item site_novo\anabtech.github.io-main site; Remove-Item site_novo -Recurse -Force; Remove-Item site.zip" >> "%LOG%" 2>&1
if not exist "site\app\3d\fonte\blender\exporta.js" ( echo  ERRO: nao consegui baixar o app. Veja preparar_log.txt & echo ERRO site >> "%LOG%" & pause & exit /b 1 )
copy /y "site\app\3d\fonte\blender\notebook\lote_nb.py" "%~dp0lote_nb.py" >nul
if not exist "%~dp0fila_slugs.txt" copy /y "site\app\3d\fonte\blender\notebook\fila_slugs.txt" "%~dp0fila_slugs.txt" >nul
if not exist "%~dp0etapa.txt" (echo 6)> "%~dp0etapa.txt"

rem ---------- 3. navegador usado para exportar as cenas (so na primeira vez) ----------
if not exist "site\app\3d\fonte\blender\node_modules\playwright" (
  echo  Preparando o exportador de cenas ^(uns minutos, so na primeira vez^)...
  pushd "site\app\3d\fonte\blender"
  call "%ProgramFiles%\nodejs\npm.cmd" install playwright@1.63.0 --no-fund --no-audit >> "%LOG%" 2>&1
  popd
)
dir /b "%LOCALAPPDATA%\ms-playwright\chromium_headless_shell-*" >nul 2>&1
if errorlevel 1 (
  echo  Baixando o navegador do exportador ^(uns minutos, so na primeira vez^)...
  pushd "site\app\3d\fonte\blender"
  call "%ProgramFiles%\nodejs\npx.cmd" -y playwright@1.63.0 install chromium >> "%LOG%" 2>&1
  popd
)
dir /b "%LOCALAPPDATA%\ms-playwright\chromium_headless_shell-*" >nul 2>&1
if errorlevel 1 ( echo  ERRO: o navegador do exportador nao foi baixado. Veja preparar_log.txt & echo ERRO chromium >> "%LOG%" & pause & exit /b 1 )
if not exist "site\app\3d\fonte\blender\node_modules\playwright" ( echo  ERRO: o exportador nao foi instalado. Veja preparar_log.txt & echo ERRO playwright >> "%LOG%" & pause & exit /b 1 )

rem ---------- 4. abre o Blender, que faz a etapa sozinho e fecha no fim ----------
if exist "%~dp0parar.txt" del "%~dp0parar.txt"
set BL=%LOCALAPPDATA%\Microsoft\WindowsApps\blender-launcher.exe
if not exist "%BL%" ( echo  ERRO: nao achei o Blender. & echo ERRO blender >> "%LOG%" & pause & exit /b 1 )
set PATH=%ProgramFiles%\nodejs;%LOCALAPPDATA%\Microsoft\WinGet\Links;%PATH%
echo inicio do Blender %time% >> "%LOG%"
start "" "%BL%" --python "%~dp0lote_nb.py"
echo.
echo  Pronto: o Blender abriu e esta fazendo os videos. NAO feche o Blender.
echo  Ele fecha sozinho quando a etapa terminar.
echo  Andamento: videos\log.txt      Videos prontos: videos\app
echo  Para parar depois do video atual: crie um arquivo parar.txt nesta pasta.
echo.
timeout /t 20 >nul

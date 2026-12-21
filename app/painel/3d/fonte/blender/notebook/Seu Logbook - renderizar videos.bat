@echo off
chcp 65001 >nul
title Seu Logbook - videos de execucao (estetica nova)
cd /d "%~dp0"
set LOG=%~dp0preparar_log.txt
set PATH=%ProgramFiles%\nodejs;%LOCALAPPDATA%\Microsoft\WinGet\Links;%PATH%
echo ==== SL %date% %time% ==== >> "%LOG%"
echo.
echo  Seu Logbook - renderizar videos de execucao com o boneco novo
echo  (quais videos: fila_sl.txt  /  quantos agora: etapa_sl.txt)
echo.
if not exist "%ProgramFiles%\nodejs\node.exe" ( echo  ERRO: falta o Node.js. Rode antes "AnabTech - renderizar etapa.bat" uma vez. & pause & exit /b 1 )
if not exist "site\app\3d\fonte\blender\node_modules\playwright" ( echo  ERRO: falta o exportador. Rode antes "AnabTech - renderizar etapa.bat" uma vez. & pause & exit /b 1 )

echo  Baixando o estudio do Seu Logbook...
powershell -NoProfile -ExecutionPolicy Bypass -Command "$ErrorActionPreference='Stop'; $ProgressPreference='SilentlyContinue'; Invoke-WebRequest 'https://github.com/seulogbook/seulogbook.github.io/releases/download/estudio-3d/estudio-3d.zip' -OutFile estudio_sl.zip; if (Test-Path estudio_sl) { Remove-Item estudio_sl -Recurse -Force }; Expand-Archive estudio_sl.zip estudio_sl; Remove-Item estudio_sl.zip" >> "%LOG%" 2>&1
if not exist "estudio_sl\3d\fonte\blender\exporta.js" ( echo  ERRO: nao consegui baixar o estudio. Veja preparar_log.txt & pause & exit /b 1 )
copy /y "estudio_sl\3d\fonte\blender\notebook\lote_sl.py" "%~dp0lote_sl.py" >nul
if not exist "%~dp0fila_sl.txt" copy /y "estudio_sl\3d\fonte\blender\notebook\fila_sl.txt" "%~dp0fila_sl.txt" >nul
if not exist "%~dp0etapa_sl.txt" (echo 1)> "%~dp0etapa_sl.txt"

if exist "%~dp0parar.txt" del "%~dp0parar.txt"
set BL=%LOCALAPPDATA%\Microsoft\WindowsApps\blender-launcher.exe
if not exist "%BL%" ( echo  ERRO: nao achei o Blender. & pause & exit /b 1 )
echo inicio do Blender SL %time% >> "%LOG%"
start "" "%BL%" --python "%~dp0lote_sl.py"
echo.
echo  Pronto: o Blender abriu e esta fazendo os videos. NAO feche o Blender.
echo  Ele fecha sozinho quando terminar.
echo  Andamento: videos_sl\log.txt      Videos prontos: videos_sl\limpo
echo.
timeout /t 20 >nul

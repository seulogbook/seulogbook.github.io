@echo off
rem AnabTech: teste de renderizacao dos videos de execucao no Blender (placa de video)
cd /d "%~dp0"
set R=%~dp0
set AL=%LOCALAPPDATA%\Microsoft\WindowsApps
set BL=%AL%\blender-launcher.exe
if not "%~1"=="" set BL=%~1
echo Blender: %BL% > log_render.txt
echo Pasta: %R% >> log_render.txt
call :roda r_cycles eng=CYCLES dev=GPU
call :roda r_eevee eng=EEVEE
echo FIM >> log_render.txt
goto :eof

:roda
if exist "%R%%1" rd /s /q "%R%%1"
echo === %1 inicio %time% === >> log_render.txt
start "" /wait /min "%BL%" --background --factory-startup --python "%R%estudio_bl.py" -- "dir=%R%agach30" "out=%R%%1" %2 %3 spp=64 i0=0 i1=9
set /a n=0
:espera
if exist "%R%%1\pronto.txt" goto fim_roda
set /a n+=1
if %n%==40 if not exist "%R%%1\log.txt" (echo %1 nao iniciou >> log_render.txt & goto fim_roda)
if %n% gtr 1800 goto fim_roda
ping -n 3 127.0.0.1 >nul
goto espera
:fim_roda
echo === %1 fim %time% === >> log_render.txt
goto :eof

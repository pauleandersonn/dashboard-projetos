@echo off
cd /d "%~dp0"
echo Atualizando dados.json...
set PYTHONIOENCODING=utf-8
python atualizar.py
if errorlevel 1 (
  echo.
  echo ERRO: atualizar.py falhou. Veja mensagens acima.
  pause
  exit /b 1
)
echo.
echo Abrindo dashboard no navegador...
start "" "%~dp0index.html"

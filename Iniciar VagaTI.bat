@echo off
title VagaTI
cd /d "%~dp0"
if not exist "node_modules\electron\dist\electron.exe" (
  echo Instalando dependencias pela primeira vez, aguarde...
  call npm install
)
start "" /min cmd /c "npm start"

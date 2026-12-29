@echo off
cd /d "%~dp0"
set NODE_EXE=C:\Users\PC\AppData\Local\Programs\@codebufffreebuff-desktop\resources\node\node.exe
if exist "%NODE_EXE%" (
  echo Lancement de FORGE 24 sur http://127.0.0.1:5173 ...
  "%NODE_EXE%" "node_modules\vite\bin\vite.js" --host 127.0.0.1 --port 5173
) else (
  npm run dev
)

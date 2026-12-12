@echo off
title BADGER - Management Financiar Personal
cd /d "%~dp0backend"

:: Pornim serverul folosind Node-ul instalat pe PC sau cel portabil din folder
start /b node server.js

:: Așteptăm pornirea serverului
timeout /t 2 /nobreak >nul

:: Deschidem interfața fără bare de navigare (fereastră curată de aplicație)
start msedge --app=http://localhost:5000 || start chrome --app=http://localhost:5000 || start http://localhost:5000
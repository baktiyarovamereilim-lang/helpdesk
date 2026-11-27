@echo off
chcp 65001 > nul
title ALIAS DESK — Запуск системы

echo ======================================================
echo   ALIAS DESK — IT Support Platform by Alias-Soft
echo ======================================================
echo.
echo [1/2] Запуск бэкенда (порт 5000)...
start "ALIAS DESK Backend" cmd /k "cd /d %~dp0 && npm.cmd run dev:backend"

timeout /t 2 /nobreak > nul

echo [2/2] Запуск интерфейса (порт 5173)...
start "ALIAS DESK Frontend" cmd /k "cd /d %~dp0 && npm.cmd run dev:frontend"

timeout /t 3 /nobreak > nul

echo Открытие браузера: http://localhost:5173
start http://localhost:5173

echo.
echo Платформа ALIAS DESK запущена!
echo Нажмите любую клавишу для закрытия этого окна...
pause > nul

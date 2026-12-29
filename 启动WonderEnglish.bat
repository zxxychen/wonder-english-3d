@echo off
chcp 65001 >nul
title WonderEnglish 3D — 塞尔达沉浸式英语学习世界
echo ==================================================================
echo   WonderEnglish 3D — 正在启动客厅沉浸式 3D 英语学习世界...
echo ==================================================================
cd /d "%~dp0"
start "" cmd /c "timeout /t 2 /nobreak >nul && start http://localhost:8080/tv"
py -u run.py
pause

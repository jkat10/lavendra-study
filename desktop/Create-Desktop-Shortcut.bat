@echo off
title Create Lavendra Desktop Shortcut
setlocal
set "APP_DIR=%~dp0"
set "TARGET=%APP_DIR%Launch-Lavendra.bat"
set "ICON=%APP_DIR%assets\lavendra.ico"
powershell -NoProfile -Command "$ws = New-Object -ComObject WScript.Shell; $sc = $ws.CreateShortcut([Environment]::GetFolderPath('Desktop') + '\Lavendra Study.lnk'); $sc.TargetPath = '%TARGET%'; $sc.WorkingDirectory = '%APP_DIR%'; $sc.IconLocation = '%ICON%'; $sc.WindowStyle = 7; $sc.Description = 'Lavendra Study Manager'; $sc.Save()"
echo.
echo Created "Lavendra Study" shortcut with lotus icon on your Desktop!
pause

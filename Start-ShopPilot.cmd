@echo off
setlocal
cd /d "%~dp0"
where docker >nul 2>&1
if errorlevel 1 (
  echo Docker Desktop is required. Windows may ask for administrator approval.
  where winget >nul 2>&1
  if errorlevel 1 (
    start "" "https://www.docker.com/products/docker-desktop/"
    goto install
  )
  winget install --exact --id Docker.DockerDesktop --source winget
  if errorlevel 1 start "" "https://www.docker.com/products/docker-desktop/"
  goto install
)
docker info >nul 2>&1
if errorlevel 1 (
  if exist "%ProgramFiles%\Docker\Docker\Docker Desktop.exe" start "" "%ProgramFiles%\Docker\Docker\Docker Desktop.exe"
  echo Waiting for Docker Desktop. Complete any first-run prompts.
  for /l %%i in (1,1,60) do (
    timeout /t 3 /nobreak >nul
    docker info >nul 2>&1 && goto ready
  )
  goto install
)
:ready
if exist ".env.demo" goto configured
(
  echo ADAPTION_API_KEY=
  echo ADAPTION_MODEL=stack/business-final-decision-maker
  echo CUSTOMER_MODEL=
  echo FINANCE_MODEL=
  echo SPECIALIST_CHAT_URL=
  echo SPECIALIST_API_KEY=
) > ".env.demo"
:configured
set "dc=docker compose -p shoppilot-demo --env-file .env.demo -f compose.demo.yaml"
if /i "%~1"=="trained" set "dc=%dc% -f compose.specialists.yaml"
echo Building ShopPilot. The first run may take several minutes.
%dc% up --build -d --wait --wait-timeout 2100
if errorlevel 1 goto failed
%dc% exec -T backend python -m scripts.seed_demo
if errorlevel 1 goto failed
start "" "http://127.0.0.1:3000/copilot"
echo ShopPilot is running. Use Stop-ShopPilot.cmd when finished.
pause
exit /b 0

:install
echo Finish installing or starting Docker Desktop, restart Windows if requested, then run this file again.
pause
exit /b 1

:failed
echo Check Docker Desktop, free disk space and ports 3000 and 8000.
%dc% ps
pause
exit /b 1

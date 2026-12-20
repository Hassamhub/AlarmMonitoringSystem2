@echo off
cd /d "%~dp0"
start "Backend" cmd /k node --env-file=.env.server server/index.mjs
start "Frontend" cmd /k npm run dev

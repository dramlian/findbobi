@echo off
cd /d "%~dp0"
start "" http://localhost:1980
node server.js

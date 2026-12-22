@echo off
echo Starting SmartCRM with public access...
echo.
echo ============================================
echo How to access from anywhere:
echo ============================================
echo.
echo 1. Open Cloudflare Tunnel link in browser
echo 2. The link will appear below after authentication
echo 3. Copy and share the link with your Android phone
echo.
echo ============================================
echo.
call npx cloudflared tunnel --url http://localhost:5000

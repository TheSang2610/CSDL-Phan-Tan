@echo off
REM ===========================================================================
REM  Mot web duy nhat tren may Mignon, DANG NHAP de chon kho:
REM    kho_a / kho_b / kho_c  -  mat khau 123
REM  KHO_A noi SQL Server may nay; KHO_B, KHO_C noi THANG sang Admin-PC va
REM  GiaBinh qua ZeroTier, nen du lieu van nam that tren 3 may.
REM  Mo 3 tab, moi tab dang nhap mot kho (moi tab giu phien rieng).
REM  Dong cua so den de tat web.
REM ===========================================================================
cd /d "%~dp0"

start "Phan mem tram - dang nhap 3 kho" cmd /k "chcp 65001>nul&& set DIACHI_KHO_B=10.91.229.252&& set DIACHI_KHO_C=10.91.229.121&& node server.js"

REM Cho server khoi dong roi mo 3 tab trinh duyet
timeout /t 3 /nobreak >nul
start "" http://localhost:3000
start "" http://localhost:3000
start "" http://localhost:3000

@echo off
chcp 65001 >nul
title ; Agent /¨h
powershell -NoProfile -ExecutionPolicy Bypass -File "%~dp0/¨;Agent.ps1"

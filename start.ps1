# Script de demarrage rapide pour The Bunker
# Usage: .\start.ps1

Write-Host "THE BUNKER - Demarrage" -ForegroundColor Cyan
Write-Host ""

# Verifier si Node.js est installe
$nodeVersion = node --version 2>$null
if (-not $nodeVersion) {
    Write-Host "Node.js n'est pas installe. Veuillez l'installer depuis https://nodejs.org/" -ForegroundColor Red
    exit 1
}

Write-Host "Node.js version: $nodeVersion" -ForegroundColor Green

# Verifier si MongoDB est en cours d'execution
$mongoRunning = Get-Service MongoDB -ErrorAction SilentlyContinue
if ($mongoRunning -and $mongoRunning.Status -eq "Running") {
    Write-Host "MongoDB est en cours d'execution" -ForegroundColor Green
} else {
    Write-Host "MongoDB ne semble pas demarre. Tentative de demarrage..." -ForegroundColor Yellow
    try {
        Start-Service MongoDB -ErrorAction Stop
        Write-Host "MongoDB demarre avec succes" -ForegroundColor Green
    } catch {
        Write-Host "Impossible de demarrer MongoDB automatiquement." -ForegroundColor Yellow
        Write-Host "Veuillez le demarrer manuellement ou utiliser MongoDB Atlas" -ForegroundColor Yellow
    }
}

Write-Host ""
Write-Host "Verification des dependances..." -ForegroundColor Cyan

# Backend
Write-Host ""
Write-Host "Backend..." -ForegroundColor Yellow
Set-Location "tournoi-backend"
if (-not (Test-Path "node_modules")) {
    Write-Host "Installation des dependances backend..." -ForegroundColor Yellow
    npm install
}

# Frontend
Write-Host ""
Write-Host "Frontend..." -ForegroundColor Yellow
Set-Location "..\tournoi-react"
if (-not (Test-Path "node_modules")) {
    Write-Host "Installation des dependances frontend..." -ForegroundColor Yellow
    npm install
}

Set-Location ".."

Write-Host ""
Write-Host "Toutes les dependances sont installees" -ForegroundColor Green
Write-Host ""
Write-Host "Demarrage de l application..." -ForegroundColor Cyan
Write-Host ""
Write-Host "Backend: http://localhost:5000" -ForegroundColor Green
Write-Host "Frontend: http://localhost:5173" -ForegroundColor Green
Write-Host ""
Write-Host "Appuyez sur Ctrl+C pour arreter les serveurs" -ForegroundColor Yellow
Write-Host ""

# Demarrer le backend en arriere-plan
$backendPath = Join-Path $PSScriptRoot "tournoi-backend"
Start-Process powershell -ArgumentList "-NoExit", "-Command", "Set-Location `"$backendPath`"; npm run dev"

# Attendre un peu
Start-Sleep -Seconds 2

# Demarrer le frontend en arriere-plan
$frontendPath = Join-Path $PSScriptRoot "tournoi-react"
Start-Process powershell -ArgumentList "-NoExit", "-Command", "Set-Location `"$frontendPath`"; npm run dev"

Write-Host ""
Write-Host "The Bunker est pret ! Consultez les fenetres PowerShell ouvertes." -ForegroundColor Cyan
Write-Host ""

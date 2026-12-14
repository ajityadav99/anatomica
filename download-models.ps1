# Anatomica - Download 3D Body Models
# Run this script in PowerShell from the Anatomica_new project root folder
# These are CC BY 4.0 licensed models from the HuBMAP Visible Human Project

Write-Host "Anatomica - Downloading 3D body models..." -ForegroundColor Cyan
Write-Host ""

# Create models directory
$modelsDir = "public\models"
if (!(Test-Path $modelsDir)) {
    New-Item -ItemType Directory -Path $modelsDir -Force | Out-Null
}

# Download Male Skin model
Write-Host "Downloading male body model (VH_M_Skin.glb)..." -ForegroundColor Yellow
$maleUrl = "https://github.com/hubmapconsortium/ccf-releases/raw/main/v1.2/models/VH_M_Skin.glb"
Invoke-WebRequest -Uri $maleUrl -OutFile "$modelsDir\VH_M_Skin.glb"
Write-Host "  Male model downloaded." -ForegroundColor Green

# Download Female Skin model
Write-Host "Downloading female body model (VH_F_Skin.glb)..." -ForegroundColor Yellow
$femaleUrl = "https://github.com/hubmapconsortium/ccf-releases/raw/main/v1.2/models/VH_F_Skin.glb"
Invoke-WebRequest -Uri $femaleUrl -OutFile "$modelsDir\VH_F_Skin.glb"
Write-Host "  Female model downloaded." -ForegroundColor Green

Write-Host ""
Write-Host "All models downloaded successfully!" -ForegroundColor Cyan
Write-Host "Models are from the HuBMAP Visible Human Project (CC BY 4.0 license)."
Write-Host "Source: https://hubmapconsortium.github.io/ccf/pages/ccf-3d-reference-library.html"
Write-Host ""
Write-Host "You can now run: npm run dev" -ForegroundColor Green

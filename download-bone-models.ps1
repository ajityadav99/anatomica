# ANATOMICA — Download Bone GLB Models from BodyParts3D
#
# This script downloads CC BY-SA licensed anatomical bone models
# from the BodyParts3D/Anatomography project (DBCLS).
#
# Source: https://lifesciencedb.jp/bp3d/
# License: CC BY-SA 2.1 JP
#
# Run this script on your machine (requires PowerShell):
#   .\download-bone-models.ps1
#
# Models will be saved to public/models/bones/
# Once downloaded, the SkeletalSystem component will automatically
# detect and use the GLB models instead of procedural geometries.

$modelsDir = Join-Path $PSScriptRoot "public\models\bones"

# Create directory if it doesn't exist
if (-not (Test-Path $modelsDir)) {
    New-Item -ItemType Directory -Path $modelsDir -Force | Out-Null
    Write-Host "Created directory: $modelsDir" -ForegroundColor Green
}

Write-Host ""
Write-Host "============================================" -ForegroundColor Cyan
Write-Host "  ANATOMICA — Bone Model Downloader" -ForegroundColor Cyan
Write-Host "============================================" -ForegroundColor Cyan
Write-Host ""
Write-Host "NOTE: BodyParts3D models require manual download." -ForegroundColor Yellow
Write-Host ""
Write-Host "Steps to get bone models:" -ForegroundColor White
Write-Host ""
Write-Host "1. Visit: https://lifesciencedb.jp/bp3d/" -ForegroundColor Green
Write-Host "   - Browse the 3D model database" -ForegroundColor Gray
Write-Host "   - Search for individual bones (e.g., 'femur', 'humerus')" -ForegroundColor Gray
Write-Host ""
Write-Host "2. Alternative: BodyParts3D OBJ files" -ForegroundColor Green
Write-Host "   Visit: https://dbarchive.biosciencedbc.jp/en/bodyparts3d/download.html" -ForegroundColor Gray
Write-Host "   - Download the OBJ model pack" -ForegroundColor Gray
Write-Host "   - Convert OBJ to GLB using Blender or gltf-pipeline:" -ForegroundColor Gray
Write-Host "     npm install -g gltf-pipeline" -ForegroundColor DarkGray
Write-Host "     gltf-pipeline -i bone.obj -o bone.glb" -ForegroundColor DarkGray
Write-Host ""
Write-Host "3. Alternative free sources:" -ForegroundColor Green
Write-Host "   - Sketchfab (filter by CC licenses):" -ForegroundColor Gray
Write-Host "     https://sketchfab.com/search?q=skeleton+anatomy&type=models&licenses=by" -ForegroundColor DarkGray
Write-Host "   - NIH 3D Print Exchange:" -ForegroundColor Gray
Write-Host "     https://3dprint.nih.gov/discover?field_model_category_tid=anatomy" -ForegroundColor DarkGray
Write-Host "   - Smithsonian 3D:" -ForegroundColor Gray
Write-Host "     https://3d.si.edu/explore?q=skeleton" -ForegroundColor DarkGray
Write-Host ""
Write-Host "4. Place downloaded .glb files in:" -ForegroundColor Green
Write-Host "   $modelsDir" -ForegroundColor White
Write-Host ""
Write-Host "   Expected naming convention:" -ForegroundColor Gray
Write-Host "   bone_{boneid}.glb  (e.g., bone_femur_l.glb, bone_humerus_r.glb)" -ForegroundColor DarkGray
Write-Host ""
Write-Host "The SkeletalSystem component will automatically detect" -ForegroundColor Cyan
Write-Host "and use GLB models when available, falling back to" -ForegroundColor Cyan
Write-Host "procedural geometries for bones without models." -ForegroundColor Cyan
Write-Host ""

# Also try to download the HuBMAP skin models if not present
$skinDir = Join-Path $PSScriptRoot "public\models"
$maleModel = Join-Path $skinDir "VH_M_Skin.glb"
$femaleModel = Join-Path $skinDir "VH_F_Skin.glb"

if (-not (Test-Path $maleModel) -or -not (Test-Path $femaleModel)) {
    Write-Host "============================================" -ForegroundColor Cyan
    Write-Host "  Downloading Body Silhouette Models..." -ForegroundColor Cyan
    Write-Host "============================================" -ForegroundColor Cyan
    Write-Host ""

    $baseUrl = "https://github.com/hubmapconsortium/ccf-releases/raw/main/v1.2/models"

    if (-not (Test-Path $maleModel)) {
        Write-Host "Downloading VH_M_Skin.glb..." -ForegroundColor Yellow
        try {
            Invoke-WebRequest -Uri "$baseUrl/VH_M_Skin.glb" -OutFile $maleModel
            Write-Host "  Done!" -ForegroundColor Green
        } catch {
            Write-Host "  Failed: $_" -ForegroundColor Red
        }
    }

    if (-not (Test-Path $femaleModel)) {
        Write-Host "Downloading VH_F_Skin.glb..." -ForegroundColor Yellow
        try {
            Invoke-WebRequest -Uri "$baseUrl/VH_F_Skin.glb" -OutFile $femaleModel
            Write-Host "  Done!" -ForegroundColor Green
        } catch {
            Write-Host "  Failed: $_" -ForegroundColor Red
        }
    }
}

Write-Host ""
Write-Host "Setup complete! Run 'npm run dev' to start Anatomica." -ForegroundColor Green

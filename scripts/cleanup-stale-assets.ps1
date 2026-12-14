# ─── Anatomica cleanup script ──────────────────────────────────────────
# Generated 2026-05-10 during the Phase 7 Track C polish pass.
#
# Removes ~128 MB of legacy assets and accumulated temporary scripts
# that are no longer referenced by any active code path:
#
#   • public/models/bones-bp3d-backup/                 (~127 MB) — BP3D rollback safety net from the Z-Anatomy skeleton migration
#   • public/models/regions/hand-bones.glb             (~190 KB) — legacy distal-bone set, retired with the skeleton migration
#   • public/models/regions/foot-bones.glb             (~530 KB) — legacy distal-bone set, retired with the skeleton migration
#   • tools/preprocess-distal-bones.mjs                (~16 KB)  — built the legacy hand-bones/foot-bones GLBs above
#   • tools/_tmp_*.mjs                                 (~55 files) — per-build inspection scripts accumulated across phases
#
# IMPORTANT — DO NOT DELETE:
#   • public/models/regions/hand.glb    (active muscle GLB, used by MuscularSystem.tsx)
#   • public/models/regions/foot.glb    (active muscle GLB, used by MuscularSystem.tsx)
#   • Anything else in public/models/regions/  (active region GLBs)
#
# Usage:  Open PowerShell in the project root and run:
#
#   .\scripts\cleanup-stale-assets.ps1
#
# Add  -WhatIf  to preview what would be deleted without actually deleting:
#
#   .\scripts\cleanup-stale-assets.ps1 -WhatIf

[CmdletBinding(SupportsShouldProcess)]
param()

$ErrorActionPreference = 'Stop'
$root = Split-Path $PSScriptRoot -Parent

Write-Host "`n=== Anatomica cleanup — project root: $root ===" -ForegroundColor Cyan

# 1. BP3D skeleton backup (largest single item)
$bp3d = Join-Path $root 'public\models\bones-bp3d-backup'
if (Test-Path $bp3d) {
    Write-Host "`n[1/5] Removing public/models/bones-bp3d-backup/ (~127 MB)..." -ForegroundColor Yellow
    Remove-Item -Path $bp3d -Recurse -Force
    Write-Host "   ✓ Removed" -ForegroundColor Green
} else {
    Write-Host "`n[1/5] public/models/bones-bp3d-backup/ — not present, skipping." -ForegroundColor DarkGray
}

# 2. Legacy hand/foot BONE GLBs (NOT the muscle ones)
$handBones = Join-Path $root 'public\models\regions\hand-bones.glb'
$footBones = Join-Path $root 'public\models\regions\foot-bones.glb'
Write-Host "`n[2/5] Removing legacy distal-bone GLBs..." -ForegroundColor Yellow
foreach ($f in @($handBones, $footBones)) {
    if (Test-Path $f) {
        Remove-Item -Path $f -Force
        Write-Host "   ✓ Removed $(Split-Path $f -Leaf)" -ForegroundColor Green
    } else {
        Write-Host "   - $(Split-Path $f -Leaf) — not present, skipping." -ForegroundColor DarkGray
    }
}

# 3. Dead preprocessor that built those legacy GLBs
$distalPreproc = Join-Path $root 'tools\preprocess-distal-bones.mjs'
Write-Host "`n[3/5] Removing tools/preprocess-distal-bones.mjs (dead code)..." -ForegroundColor Yellow
if (Test-Path $distalPreproc) {
    Remove-Item -Path $distalPreproc -Force
    Write-Host "   ✓ Removed" -ForegroundColor Green
} else {
    Write-Host "   - Not present, skipping." -ForegroundColor DarkGray
}

# 4. All accumulated _tmp_*.mjs inspection scripts
Write-Host "`n[4/5] Removing tools/_tmp_*.mjs (per-build inspection scripts)..." -ForegroundColor Yellow
$tmpScripts = Get-ChildItem -Path (Join-Path $root 'tools') -Filter '_tmp_*.mjs' -File -ErrorAction SilentlyContinue
if ($tmpScripts.Count -eq 0) {
    Write-Host "   - No _tmp_*.mjs files found." -ForegroundColor DarkGray
} else {
    foreach ($s in $tmpScripts) {
        Remove-Item -Path $s.FullName -Force
    }
    Write-Host "   ✓ Removed $($tmpScripts.Count) script(s)" -ForegroundColor Green
}

# 5. Summary
Write-Host "`n[5/5] Cleanup complete." -ForegroundColor Cyan
$remainingTmp = Get-ChildItem -Path (Join-Path $root 'tools') -Filter '_tmp_*.mjs' -File -ErrorAction SilentlyContinue
Write-Host "   Remaining _tmp_*.mjs files: $($remainingTmp.Count)"
Write-Host "   BP3D backup still present:  $([bool](Test-Path $bp3d))"
Write-Host ""
Write-Host "Run 'npx tsc --noEmit' to confirm no references are dangling." -ForegroundColor Cyan

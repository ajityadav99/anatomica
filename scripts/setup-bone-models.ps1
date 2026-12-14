# ═══════════════════════════════════════════════════════════════════════
# ANATOMICA — Bone Model Setup Script (Step-by-Step)
# ═══════════════════════════════════════════════════════════════════════
#
# This script automates:
#   1. Cloning BodyParts3D STL files from GitHub
#   2. Converting STL → GLB using Node.js
#   3. Renaming to match Anatomica bone IDs
#   4. Placing them in public/models/bones/
#
# PREREQUISITES (install these first):
#   - Git:     https://git-scm.com/download/win
#   - Node.js: https://nodejs.org (v18+)
#
# HOW TO RUN:
#   1. Open PowerShell
#   2. cd to your Anatomica_new folder
#   3. Run: .\scripts\setup-bone-models.ps1
#
# ═══════════════════════════════════════════════════════════════════════

param(
    [switch]$SkipClone,
    [switch]$SkipConvert,
    [string]$RepoPath = ""
)

$ErrorActionPreference = "Continue"

$projectRoot = Split-Path -Parent (Split-Path -Parent $MyInvocation.MyCommand.Path)
$outputDir = Join-Path $projectRoot "public\models\bones"
$tempDir = Join-Path $projectRoot "temp_bodyparts3d"

Write-Host ""
Write-Host "  ╔═══════════════════════════════════════════════╗" -ForegroundColor Cyan
Write-Host "  ║   ANATOMICA — Bone Model Setup               ║" -ForegroundColor Cyan
Write-Host "  ║   BodyParts3D (CC BY-SA 2.1 JP)              ║" -ForegroundColor Cyan
Write-Host "  ╚═══════════════════════════════════════════════╝" -ForegroundColor Cyan
Write-Host ""

# ─── FMA ID → Anatomica Bone ID Mapping ──────────────────────────────
# Source: Foundational Model of Anatomy ontology
# Repo: github.com/Kevin-Mattheus-Moerman/BodyParts3D (STL format)
# Each STL file is named FMA<number>.stl

$boneMapping = @{
    # ── SKULL ──────────────────────────────────────────────
    "FMA52734" = "frontal"              # Frontal bone
    "FMA9613"  = "parietal_l"           # Left parietal bone
    "FMA9614"  = "parietal_r"           # Right parietal bone
    "FMA52735" = "occipital"            # Occipital bone
    "FMA52737" = "temporal_l"           # Left temporal bone
    "FMA52738" = "temporal_r"           # Right temporal bone
    "FMA52736" = "sphenoid"             # Sphenoid bone
    "FMA52740" = "ethmoid"             # Ethmoid bone
    "FMA52748" = "mandible"             # Mandible
    "FMA9711"  = "maxilla_l"            # Left maxilla
    "FMA9712"  = "maxilla_r"            # Right maxilla
    "FMA9715"  = "zygomatic_l"          # Left zygomatic
    "FMA9716"  = "zygomatic_r"          # Right zygomatic
    "FMA9717"  = "nasal_l"              # Left nasal bone
    "FMA9718"  = "nasal_r"              # Right nasal bone
    "FMA9719"  = "lacrimal_l"           # Left lacrimal
    "FMA9720"  = "lacrimal_r"           # Right lacrimal
    "FMA9706"  = "vomer"                # Vomer
    "FMA9721"  = "palatine_l"           # Left palatine
    "FMA9722"  = "palatine_r"           # Right palatine
    "FMA9723"  = "inferior_concha_l"    # Left inferior nasal concha
    "FMA9724"  = "inferior_concha_r"    # Right inferior nasal concha
    "FMA52749" = "hyoid"                # Hyoid bone

    # ── VERTEBRAL COLUMN ──────────────────────────────────
    "FMA12519" = "c1_atlas"             # Atlas (C1)
    "FMA12520" = "c2_axis"              # Axis (C2)
    "FMA12521" = "c3"                   # C3
    "FMA12522" = "c4"                   # C4
    "FMA12523" = "c5"                   # C5
    "FMA12524" = "c6"                   # C6
    "FMA12525" = "c7"                   # C7
    "FMA9919"  = "t1"                   # T1
    "FMA9920"  = "t2"                   # T2
    "FMA9921"  = "t3"                   # T3
    "FMA9922"  = "t4"                   # T4
    "FMA9923"  = "t5"                   # T5
    "FMA9924"  = "t6"                   # T6
    "FMA9925"  = "t7"                   # T7
    "FMA9926"  = "t8"                   # T8
    "FMA9927"  = "t9"                   # T9
    "FMA9928"  = "t10"                  # T10
    "FMA9929"  = "t11"                  # T11
    "FMA9930"  = "t12"                  # T12
    "FMA9921"  = "l1"                   # L1
    "FMA13072" = "l2"                   # L2
    "FMA13073" = "l3"                   # L3
    "FMA13074" = "l4"                   # L4
    "FMA13075" = "l5"                   # L5
    "FMA16202" = "sacrum"               # Sacrum
    "FMA16204" = "coccyx"               # Coccyx

    # ── THORACIC CAGE ─────────────────────────────────────
    "FMA7485"  = "manubrium"            # Manubrium
    "FMA7486"  = "sternum_body"         # Body of sternum
    "FMA7488"  = "xiphoid"              # Xiphoid process
    # Ribs (right side)
    "FMA7574"  = "rib_1_r"             # Right 1st rib
    "FMA7576"  = "rib_2_r"             # Right 2nd rib
    "FMA7578"  = "rib_3_r"             # Right 3rd rib
    "FMA7580"  = "rib_4_r"             # Right 4th rib
    "FMA7582"  = "rib_5_r"             # Right 5th rib
    "FMA7584"  = "rib_6_r"             # Right 6th rib
    "FMA7586"  = "rib_7_r"             # Right 7th rib
    "FMA7588"  = "rib_8_r"             # Right 8th rib
    "FMA7590"  = "rib_9_r"             # Right 9th rib
    "FMA7592"  = "rib_10_r"            # Right 10th rib
    "FMA7594"  = "rib_11_r"            # Right 11th rib
    "FMA7596"  = "rib_12_r"            # Right 12th rib
    # Ribs (left side)
    "FMA7575"  = "rib_1_l"             # Left 1st rib
    "FMA7577"  = "rib_2_l"             # Left 2nd rib
    "FMA7579"  = "rib_3_l"             # Left 3rd rib
    "FMA7581"  = "rib_4_l"             # Left 4th rib
    "FMA7583"  = "rib_5_l"             # Left 5th rib
    "FMA7585"  = "rib_6_l"             # Left 6th rib
    "FMA7587"  = "rib_7_l"             # Left 7th rib
    "FMA7589"  = "rib_8_l"             # Left 8th rib
    "FMA7591"  = "rib_9_l"             # Left 9th rib
    "FMA7593"  = "rib_10_l"            # Left 10th rib
    "FMA7595"  = "rib_11_l"            # Left 11th rib
    "FMA7597"  = "rib_12_l"            # Left 12th rib

    # ── UPPER LIMBS ───────────────────────────────────────
    "FMA13321" = "clavicle_l"           # Left clavicle
    "FMA13322" = "clavicle_r"           # Right clavicle
    "FMA13394" = "scapula_l"            # Left scapula
    "FMA13395" = "scapula_r"            # Right scapula
    "FMA24474" = "humerus_l"            # Left humerus
    "FMA24475" = "humerus_r"            # Right humerus
    "FMA24293" = "radius_l"             # Left radius
    "FMA24294" = "radius_r"             # Right radius
    "FMA24295" = "ulna_l"               # Left ulna
    "FMA24296" = "ulna_r"               # Right ulna
    # Carpals (right)
    "FMA23709" = "scaphoid_r"           # Right scaphoid
    "FMA23710" = "lunate_r"             # Right lunate
    "FMA23711" = "triquetral_r"         # Right triquetral
    "FMA23712" = "pisiform_r"           # Right pisiform
    "FMA23713" = "trapezium_r"          # Right trapezium
    "FMA23714" = "trapezoid_r"          # Right trapezoid
    "FMA23715" = "capitate_r"           # Right capitate
    "FMA23716" = "hamate_r"             # Right hamate
    # Carpals (left)
    "FMA23717" = "scaphoid_l"           # Left scaphoid
    "FMA23718" = "lunate_l"             # Left lunate
    "FMA23719" = "triquetral_l"         # Left triquetral
    "FMA23720" = "pisiform_l"           # Left pisiform
    "FMA23721" = "trapezium_l"          # Left trapezium
    "FMA23722" = "trapezoid_l"          # Left trapezoid
    "FMA23723" = "capitate_l"           # Left capitate
    "FMA23724" = "hamate_l"             # Left hamate

    # ── LOWER LIMBS ───────────────────────────────────────
    "FMA24474" = "femur_l"              # Left femur
    "FMA24476" = "femur_r"              # Right femur
    "FMA24485" = "patella_l"            # Left patella
    "FMA24486" = "patella_r"            # Right patella
    "FMA24477" = "tibia_l"              # Left tibia
    "FMA24478" = "tibia_r"              # Right tibia
    "FMA24480" = "fibula_l"             # Left fibula
    "FMA24479" = "fibula_r"             # Right fibula
    "FMA24497" = "talus_l"              # Left talus
    "FMA24498" = "talus_r"              # Right talus
    "FMA24495" = "calcaneus_l"          # Left calcaneus
    "FMA24496" = "calcaneus_r"          # Right calcaneus

    # ── PELVIC GIRDLE ─────────────────────────────────────
    "FMA16586" = "hip_bone_l"           # Left hip bone
    "FMA16587" = "hip_bone_r"           # Right hip bone
}

# ═══════════════════════════════════════════════════════════════════════
# STEP 1: Clone the BodyParts3D repository
# ═══════════════════════════════════════════════════════════════════════

if (-not $SkipClone) {
    Write-Host "STEP 1: Cloning BodyParts3D repository..." -ForegroundColor Yellow
    Write-Host "  Source: github.com/Kevin-Mattheus-Moerman/BodyParts3D" -ForegroundColor Gray
    Write-Host "  This contains STL bone models licensed under CC BY-SA 2.1 JP" -ForegroundColor Gray
    Write-Host ""

    if ($RepoPath -and (Test-Path $RepoPath)) {
        $tempDir = $RepoPath
        Write-Host "  Using existing repo at: $RepoPath" -ForegroundColor Green
    } elseif (Test-Path $tempDir) {
        Write-Host "  Repository already cloned at: $tempDir" -ForegroundColor Green
        Write-Host "  (Use -SkipClone to skip, or delete the folder to re-clone)" -ForegroundColor Gray
    } else {
        Write-Host "  Cloning... (this may take a few minutes)" -ForegroundColor Cyan
        git clone --depth 1 https://github.com/Kevin-Mattheus-Moerman/BodyParts3D.git $tempDir
        if ($LASTEXITCODE -ne 0) {
            Write-Host "  ERROR: Failed to clone repository." -ForegroundColor Red
            Write-Host "  Make sure Git is installed: https://git-scm.com/download/win" -ForegroundColor Red
            exit 1
        }
        Write-Host "  Done!" -ForegroundColor Green
    }
} else {
    if (-not $RepoPath) {
        $tempDir = Join-Path $projectRoot "temp_bodyparts3d"
    } else {
        $tempDir = $RepoPath
    }
}

Write-Host ""

# ═══════════════════════════════════════════════════════════════════════
# STEP 2: Install the STL-to-GLB converter
# ═══════════════════════════════════════════════════════════════════════

if (-not $SkipConvert) {
    Write-Host "STEP 2: Setting up STL → GLB converter..." -ForegroundColor Yellow

    # Check if Node.js is available
    $nodeVersion = node --version 2>$null
    if (-not $nodeVersion) {
        Write-Host "  ERROR: Node.js is not installed!" -ForegroundColor Red
        Write-Host "  Download from: https://nodejs.org (v18+ required)" -ForegroundColor Red
        exit 1
    }
    Write-Host "  Node.js: $nodeVersion" -ForegroundColor Gray

    # Create a temporary converter script
    $converterDir = Join-Path $projectRoot "scripts\converter"
    if (-not (Test-Path $converterDir)) {
        New-Item -ItemType Directory -Path $converterDir -Force | Out-Null
    }

    # Install dependencies for conversion
    $converterPackage = Join-Path $converterDir "package.json"
    if (-not (Test-Path $converterPackage)) {
        Write-Host "  Installing converter dependencies..." -ForegroundColor Cyan
        Set-Location $converterDir
        npm init -y 2>$null | Out-Null
        npm install three@0.183.2 2>$null
        Set-Location $projectRoot
    }
    Write-Host "  Converter ready!" -ForegroundColor Green
}

Write-Host ""

# ═══════════════════════════════════════════════════════════════════════
# STEP 3: Create output directory
# ═══════════════════════════════════════════════════════════════════════

Write-Host "STEP 3: Creating output directory..." -ForegroundColor Yellow

if (-not (Test-Path $outputDir)) {
    New-Item -ItemType Directory -Path $outputDir -Force | Out-Null
}
Write-Host "  Output: $outputDir" -ForegroundColor Green
Write-Host ""

# ═══════════════════════════════════════════════════════════════════════
# STEP 4: Create the Node.js converter script
# ═══════════════════════════════════════════════════════════════════════

Write-Host "STEP 4: Creating conversion script..." -ForegroundColor Yellow

$converterScript = @'
// STL to GLB converter for Anatomica bone models
const fs = require('fs');
const path = require('path');

// Minimal STL binary parser
function parseSTLBinary(buffer) {
  const reader = new DataView(buffer.buffer, buffer.byteOffset, buffer.byteLength);
  // Skip 80-byte header
  const numTriangles = reader.getUint32(80, true);
  const positions = new Float32Array(numTriangles * 9);
  const normals = new Float32Array(numTriangles * 9);

  let offset = 84;
  for (let i = 0; i < numTriangles; i++) {
    // Normal
    const nx = reader.getFloat32(offset, true); offset += 4;
    const ny = reader.getFloat32(offset, true); offset += 4;
    const nz = reader.getFloat32(offset, true); offset += 4;

    // 3 vertices
    for (let v = 0; v < 3; v++) {
      const idx = i * 9 + v * 3;
      positions[idx]     = reader.getFloat32(offset, true); offset += 4;
      positions[idx + 1] = reader.getFloat32(offset, true); offset += 4;
      positions[idx + 2] = reader.getFloat32(offset, true); offset += 4;
      normals[idx]     = nx;
      normals[idx + 1] = ny;
      normals[idx + 2] = nz;
    }

    offset += 2; // attribute byte count
  }

  return { positions, normals, numTriangles };
}

// Minimal GLB writer
function createGLB(positions, normals) {
  // Build glTF JSON
  const posBuffer = Buffer.from(positions.buffer);
  const normBuffer = Buffer.from(normals.buffer);
  const totalBinLength = posBuffer.length + normBuffer.length;

  const gltf = {
    asset: { version: "2.0", generator: "Anatomica STL Converter" },
    scene: 0,
    scenes: [{ nodes: [0] }],
    nodes: [{ mesh: 0, name: "bone" }],
    meshes: [{
      primitives: [{
        attributes: { POSITION: 0, NORMAL: 1 },
        material: 0
      }]
    }],
    materials: [{
      pbrMetallicRoughness: {
        baseColorFactor: [0.96, 0.90, 0.83, 1.0],
        metallicFactor: 0.02,
        roughnessFactor: 0.65
      },
      name: "bone_material"
    }],
    accessors: [
      {
        bufferView: 0, componentType: 5126, count: positions.length / 3,
        type: "VEC3",
        max: getMax(positions, 3), min: getMin(positions, 3)
      },
      {
        bufferView: 1, componentType: 5126, count: normals.length / 3,
        type: "VEC3"
      }
    ],
    bufferViews: [
      { buffer: 0, byteOffset: 0, byteLength: posBuffer.length, target: 34962 },
      { buffer: 0, byteOffset: posBuffer.length, byteLength: normBuffer.length, target: 34962 }
    ],
    buffers: [{ byteLength: totalBinLength }]
  };

  const jsonStr = JSON.stringify(gltf);
  const jsonBuffer = Buffer.from(jsonStr);
  // Pad JSON to 4-byte alignment
  const jsonPadding = (4 - (jsonBuffer.length % 4)) % 4;
  const paddedJsonBuffer = Buffer.concat([jsonBuffer, Buffer.alloc(jsonPadding, 0x20)]);
  // Pad binary to 4-byte alignment
  const binPadding = (4 - (totalBinLength % 4)) % 4;
  const binBuffer = Buffer.concat([posBuffer, normBuffer, Buffer.alloc(binPadding, 0)]);

  // GLB header: magic + version + length
  const header = Buffer.alloc(12);
  header.writeUInt32LE(0x46546C67, 0); // "glTF"
  header.writeUInt32LE(2, 4);           // version 2
  const totalLength = 12 + 8 + paddedJsonBuffer.length + 8 + binBuffer.length;
  header.writeUInt32LE(totalLength, 8);

  // JSON chunk header
  const jsonChunkHeader = Buffer.alloc(8);
  jsonChunkHeader.writeUInt32LE(paddedJsonBuffer.length, 0);
  jsonChunkHeader.writeUInt32LE(0x4E4F534A, 4); // "JSON"

  // BIN chunk header
  const binChunkHeader = Buffer.alloc(8);
  binChunkHeader.writeUInt32LE(binBuffer.length, 0);
  binChunkHeader.writeUInt32LE(0x004E4942, 4); // "BIN\0"

  return Buffer.concat([header, jsonChunkHeader, paddedJsonBuffer, binChunkHeader, binBuffer]);
}

function getMax(arr, stride) {
  const max = [arr[0], arr[1], arr[2]];
  for (let i = stride; i < arr.length; i += stride) {
    for (let j = 0; j < stride; j++) {
      if (arr[i + j] > max[j]) max[j] = arr[i + j];
    }
  }
  return max;
}

function getMin(arr, stride) {
  const min = [arr[0], arr[1], arr[2]];
  for (let i = stride; i < arr.length; i += stride) {
    for (let j = 0; j < stride; j++) {
      if (arr[i + j] < min[j]) min[j] = arr[i + j];
    }
  }
  return min;
}

// Main conversion
const [,, inputPath, outputPath] = process.argv;

if (!inputPath || !outputPath) {
  console.error('Usage: node convert-stl-to-glb.js <input.stl> <output.glb>');
  process.exit(1);
}

try {
  const stlBuffer = fs.readFileSync(inputPath);
  const { positions, normals, numTriangles } = parseSTLBinary(stlBuffer);
  const glb = createGLB(positions, normals);
  fs.writeFileSync(outputPath, glb);
  console.log(`  Converted: ${numTriangles} triangles -> ${path.basename(outputPath)} (${(glb.length / 1024).toFixed(1)} KB)`);
} catch (err) {
  console.error(`  ERROR converting ${path.basename(inputPath)}: ${err.message}`);
  process.exit(1);
}
'@

$converterScriptPath = Join-Path $projectRoot "scripts\converter\convert-stl-to-glb.js"
Set-Content -Path $converterScriptPath -Value $converterScript -Encoding UTF8
Write-Host "  Created: scripts\converter\convert-stl-to-glb.js" -ForegroundColor Green
Write-Host ""

# ═══════════════════════════════════════════════════════════════════════
# STEP 5: Convert and rename all mapped bones
# ═══════════════════════════════════════════════════════════════════════

Write-Host "STEP 5: Converting STL bones → GLB..." -ForegroundColor Yellow
Write-Host ""

$stlDir = Join-Path $tempDir "src"
$found = 0
$converted = 0
$notFound = 0
$notFoundList = @()

foreach ($entry in $boneMapping.GetEnumerator()) {
    $fmaId = $entry.Key
    $boneId = $entry.Value
    $stlFile = Join-Path $stlDir "$fmaId.stl"
    $glbFile = Join-Path $outputDir "bone_$boneId.glb"

    if (Test-Path $stlFile) {
        $found++
        if (-not (Test-Path $glbFile) -or -not $SkipConvert) {
            node "$converterScriptPath" "$stlFile" "$glbFile" 2>&1
            if ($LASTEXITCODE -eq 0) {
                $converted++
            }
        } else {
            Write-Host "  Skipping (exists): bone_$boneId.glb" -ForegroundColor DarkGray
        }
    } else {
        $notFound++
        $notFoundList += "$fmaId → $boneId"
    }
}

Write-Host ""
Write-Host "═══════════════════════════════════════════════════" -ForegroundColor Cyan
Write-Host "  RESULTS" -ForegroundColor Cyan
Write-Host "═══════════════════════════════════════════════════" -ForegroundColor Cyan
Write-Host "  STL files found:    $found" -ForegroundColor Green
Write-Host "  Converted to GLB:   $converted" -ForegroundColor Green
Write-Host "  Not found in repo:  $notFound" -ForegroundColor $(if ($notFound -gt 0) { "Yellow" } else { "Green" })
Write-Host "  Output directory:   $outputDir" -ForegroundColor White
Write-Host ""

if ($notFound -gt 0) {
    Write-Host "  Missing FMA IDs (may need different IDs):" -ForegroundColor Yellow
    foreach ($item in $notFoundList) {
        Write-Host "    - $item" -ForegroundColor DarkYellow
    }
    Write-Host ""
    Write-Host "  TIP: Check the assets/FMA_id_name.txt file in the repo" -ForegroundColor Gray
    Write-Host "  to find the correct FMA IDs for these bones." -ForegroundColor Gray
    Write-Host ""
}

# ═══════════════════════════════════════════════════════════════════════
# STEP 6: List what's in the output directory
# ═══════════════════════════════════════════════════════════════════════

$glbFiles = Get-ChildItem -Path $outputDir -Filter "*.glb" -ErrorAction SilentlyContinue
if ($glbFiles) {
    $totalSizeMB = [math]::Round(($glbFiles | Measure-Object -Property Length -Sum).Sum / 1MB, 1)
    Write-Host "  GLB files ready: $($glbFiles.Count) files ($totalSizeMB MB total)" -ForegroundColor Green
    Write-Host ""
} else {
    Write-Host "  No GLB files generated yet." -ForegroundColor Yellow
    Write-Host ""
}

Write-Host "  NEXT: Run 'npm run dev' and the skeletal system" -ForegroundColor Cyan
Write-Host "  will automatically use the GLB models!" -ForegroundColor Cyan
Write-Host ""
Write-Host "  Bones without GLB models will show as procedural" -ForegroundColor Gray
Write-Host "  shapes until their models are added." -ForegroundColor Gray
Write-Host ""

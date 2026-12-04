# CTGC Batch 0 - Stability & Quality patch
# Run from the CTGC project root. Creates backups before changing anything.
# Does NOT push to GitHub, deploy to Netlify, or modify Supabase.

$ErrorActionPreference = 'Stop'
$root = (Get-Location).Path

$eslintPath = Join-Path $root 'eslint.config.mjs'
$proxyPath = Join-Path $root 'lib\supabase\proxy.ts'

if (!(Test-Path (Join-Path $root 'package.json'))) {
    throw 'Run this script from the CTGC project root (package.json not found).'
}
if (!(Test-Path $eslintPath)) { throw "Missing file: $eslintPath" }
if (!(Test-Path $proxyPath)) { throw "Missing file: $proxyPath" }

$eslint = [System.IO.File]::ReadAllText($eslintPath)
$proxy = [System.IO.File]::ReadAllText($proxyPath)

# Validate both targets before changing either file.
if ($eslint -notmatch 'const\s+eslintConfig\s*=\s*\[') {
    throw 'eslint.config.mjs does not match the audited version. No files were changed.'
}
if ($eslint -match '"\.next/\*\*"') {
    Write-Host 'ESLint generated-file ignores already appear to be installed.' -ForegroundColor Yellow
} 
if ($proxy -notmatch '(?s)const\s+publicRoutes\s*=\s*\[.*?\];') {
    throw 'lib/supabase/proxy.ts publicRoutes block was not found. No files were changed.'
}

$stamp = Get-Date -Format 'yyyyMMdd_HHmmss'
$backupDir = Join-Path $root ".ctgc-backups\batch-0-$stamp"
New-Item -ItemType Directory -Force -Path $backupDir | Out-Null
Copy-Item $eslintPath (Join-Path $backupDir 'eslint.config.mjs')
Copy-Item $proxyPath (Join-Path $backupDir 'supabase-proxy.ts')

# Add global ignores to ESLint flat config. This prevents generated Next.js
# build output from being linted as if it were handwritten application code.
if ($eslint -notmatch '"\.next/\*\*"') {
    $eslint = [regex]::Replace(
        $eslint,
        'const\s+eslintConfig\s*=\s*\[',
        @'
const eslintConfig = [
  {
    ignores: [
      ".next/**",
      "out/**",
      "build/**",
      "coverage/**",
      ".vercel/**",
      "next-env.d.ts",
    ],
  },
'@,
        1
    )
}

# Public pages remain public; account/member/protected areas remain behind auth.
$publicRoutes = @'
  const publicRoutes = [
    "/",
    "/about",
    "/academy",
    "/career",
    "/community-drops",
    "/contact",
    "/departments",
    "/donations",
    "/events",
    "/membership",
    "/partners",
    "/recruitment",
    "/media",
    "/auth",
    "/login",
  ];
'@

$proxy = [regex]::Replace(
    $proxy,
    '(?s)  const publicRoutes\s*=\s*\[.*?\];',
    $publicRoutes.TrimEnd(),
    1
)

# Write UTF-8 without BOM. Original files are preserved in the backup folder.
$utf8 = New-Object System.Text.UTF8Encoding($false)
[System.IO.File]::WriteAllText($eslintPath, $eslint, $utf8)
[System.IO.File]::WriteAllText($proxyPath, $proxy, $utf8)

Write-Host ''
Write-Host 'CTGC Batch 0 patch applied.' -ForegroundColor Green
Write-Host "Backups: $backupDir" -ForegroundColor Cyan
Write-Host 'Changed files: eslint.config.mjs, lib\supabase\proxy.ts'
Write-Host 'No Git commit, push, deployment, or database changes were made.'
Write-Host ''
Write-Host 'NEXT: Run the CTGC quality-check script again and share its report.'

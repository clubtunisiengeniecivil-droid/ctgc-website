# CTGC local quality gate. Run from the CTGC project root.
# This script does NOT push to GitHub, deploy to Netlify, or modify Supabase.
$ErrorActionPreference = 'Continue'
$root = (Get-Location).Path
if (!(Test-Path (Join-Path $root 'package.json'))) {
    throw 'Run this script from the CTGC project root (package.json not found).'
}

$stamp = Get-Date -Format 'yyyyMMdd_HHmmss'
$desktop = [Environment]::GetFolderPath('Desktop')
$reportPath = Join-Path $desktop "CTGC_QUALITY_CHECK_$stamp.txt"
$results = New-Object 'System.Collections.Generic.List[string]'

function Add-Check([string]$Name, [int]$ExitCode, $Output) {
    $status = if ($ExitCode -eq 0) { 'PASS' } else { 'FAIL' }
    $results.Add("`r`n===== $Name : $status (exit $ExitCode) =====")
    if ($null -ne $Output) { $results.Add(($Output | Out-String)) }
}

$results.Add('CTGC LOCAL QUALITY CHECK')
$results.Add("Date: $(Get-Date -Format 'yyyy-MM-dd HH:mm:ss')")
$results.Add("Project: $root")
$results.Add('No GitHub push, deployment, or database changes are performed.')

$results.Add("`r`n===== GIT STATUS BEFORE CHECKS =====")
$results.Add((git status --short --branch 2>&1 | Out-String))

if (!(Test-Path (Join-Path $root 'node_modules'))) {
    $results.Add("`r`n[SKIPPED] Dependencies folder node_modules was not found. No packages were downloaded.")
} else {
    $results.Add("`r`n===== ESLINT =====")
    $lintOutput = & npm run lint 2>&1
    $lintExit = $LASTEXITCODE
    Add-Check 'ESLint / npm run lint' $lintExit $lintOutput

    $tsc = Join-Path $root 'node_modules\.bin\tsc.cmd'
    $tscAlt = Join-Path $root 'node_modules\.bin\tsc'
    if (Test-Path $tsc) {
        $tscOutput = & $tsc --noEmit 2>&1
        $tscExit = $LASTEXITCODE
        Add-Check 'TypeScript / tsc --noEmit' $tscExit $tscOutput
    } elseif (Test-Path $tscAlt) {
        $tscOutput = & $tscAlt --noEmit 2>&1
        $tscExit = $LASTEXITCODE
        Add-Check 'TypeScript / tsc --noEmit' $tscExit $tscOutput
    } else {
        $results.Add("`r`n[SKIPPED] Local TypeScript compiler not found. No package download was attempted.")
    }

    $results.Add("`r`n===== NEXT.JS PRODUCTION BUILD =====")
    $buildOutput = & npm run build 2>&1
    $buildExit = $LASTEXITCODE
    Add-Check 'Next.js / npm run build' $buildExit $buildOutput
}

$results.Add("`r`n===== GIT STATUS AFTER CHECKS =====")
$results.Add((git status --short --branch 2>&1 | Out-String))
$results | Out-File -FilePath $reportPath -Encoding utf8
Write-Host "`nQuality check report: $reportPath" -ForegroundColor Cyan
Write-Host 'No GitHub push or deployment was performed.' -ForegroundColor Green

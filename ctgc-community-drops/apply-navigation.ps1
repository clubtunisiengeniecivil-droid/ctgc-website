$ErrorActionPreference = 'Stop'
$nl = "`r`n"

# Admin sidebar: insert a new navigation item without replacing the user's file.
$sidebarPath = Join-Path (Get-Location) 'components\admin-sidebar.tsx'
$sidebar = Get-Content $sidebarPath -Raw
if ($sidebar -notmatch '(?m)^\s*Package,?\s*$') {
  $sidebar = [regex]::Replace($sidebar, '(?m)^([ \t]*ShieldCheck,?\r?\n)', ('$1' + '  Package,' + $nl), 1)
}
if ($sidebar -notmatch '/protected/community-drops') {
  $item = '  {' + $nl + '    label: "Community Drops",' + $nl + '    href: "/protected/community-drops",' + $nl + '    icon: Package,' + $nl + '    match: (path: string) => path.startsWith("/protected/community-drops"),' + $nl + '  },' + $nl
  $sidebar = [regex]::Replace($sidebar, '(?m)^  \{\r?\n    label: "Applications",', [System.Text.RegularExpressions.MatchEvaluator]{ param($m) $item + $m.Value }, 1)
  if ($sidebar -notmatch '/protected/community-drops') { throw 'Could not locate Applications entry in components\admin-sidebar.tsx.' }
}
Set-Content -Path $sidebarPath -Value $sidebar -NoNewline

# Public mobile navigation and its FR/EN/AR labels.
$navPath = Join-Path (Get-Location) 'components\public\mobile-navigation.tsx'
$nav = Get-Content $navPath -Raw
if ($nav -notmatch 'href: "/community-drops"') {
  $nav = $nav.Replace('    recruitment: "Recrutement",', '    recruitment: "Recrutement",' + $nl + '    drops: "Community Drops",')
  $nav = $nav.Replace('    recruitment: "Recruitment",', '    recruitment: "Recruitment",' + $nl + '    drops: "Community Drops",')
  $nav = $nav.Replace('    recruitment: "الانتداب",', '    recruitment: "الانتداب",' + $nl + '    drops: "إصدارات المجتمع",')
  $nav = $nav.Replace('  { href: "/recruitment", key: "recruitment" },', '  { href: "/recruitment", key: "recruitment" },' + $nl + '  { href: "/community-drops", key: "drops" },')
  if ($nav -notmatch 'href: "/community-drops"') { throw 'Could not locate recruitment entry in components\public\mobile-navigation.tsx.' }
  Set-Content -Path $navPath -Value $nav -NoNewline
}

# Homepage desktop navigation and footer quick links.
$homePath = Join-Path (Get-Location) 'components\public\home-content.tsx'
if (Test-Path $homePath) {
  $homeContent = Get-Content $homePath -Raw
  if ($homeContent -notmatch 'href="/community-drops"') {
    $homeContent = [regex]::Replace($homeContent, '(<Link href="/membership" className="whitespace-nowrap transition hover:text\[#D6AD55\]">\s*\{content\.member\}\s*</Link>)', ('$1' + $nl + '            <Link href="/community-drops" className="whitespace-nowrap transition hover:text-[#D6AD55]">Community Drops</Link>'), 1)
    $homeContent = [regex]::Replace($homeContent, '(<Link href="/recruitment" className="hover:text\[#D6AD55\]">\s*\{content\.recruitmentFooter\}\s*</Link>)', ('$1' + $nl + '              <Link href="/community-drops" className="hover:text-[#D6AD55]">Community Drops</Link>'), 1)
    Set-Content -Path $homePath -Value $homeContent -NoNewline
  }
}
Write-Host 'Community Drops navigation links added.' -ForegroundColor Green

$ErrorActionPreference = 'Stop'
$src  = "docs/design/rosso-design-system.md"
$base = ".claude/skills/rosso-frontend/references"
$enc  = New-Object System.Text.UTF8Encoding($false)
$L    = [System.IO.File]::ReadAllLines($src, [System.Text.Encoding]::UTF8)

function Build($placeholder, $ranges, $outfile) {
  $list = New-Object System.Collections.Generic.List[string]
  $list.Add($placeholder)
  $list.Add("")
  foreach ($r in $ranges) {
    $a = $r[0]; $b = $r[1]
    $slice = $L[($a-1)..($b-1)]
    foreach ($ln in $slice) { $list.Add($ln) }
    $list.Add("")
  }
  [System.IO.File]::WriteAllLines((Join-Path $base $outfile), $list, $enc)
  Write-Output ("{0}: {1} satir" -f $outfile, $list.Count)
}

# shared-foundations.md
Build "%%HDR_SHARED%%" @(
  ,@(40,64)   # 0. Celiski cozumu & oncelik
  ,@(67,76)   # 1. Vibe & Konsept
  ,@(109,226) # 2. Renk sistemi (intro + 2.1..2.4)
  ,@(229,270) # 3. Tipografi + Tip Olcegi
  ,@(273,282) # 4 + 4.1 8pt grid
  ,@(328,340) # 5 Yuzeyler intro
  ,@(369,380) # 5.2 Frame & Separator
  ,@(385,399) # 6.0 Uppercase yasak
  ,@(400,433) # 6.1 Buton hiyerarsisi
  ,@(559,565) # 6.4 Source Attribution
  ,@(568,583) # 7 Erisilebilirlik
  ,@(586,629) # 8 intro + 8.1 + 8.1b
  ,@(640,666) # 8.2 Skeleton Shimmer
  ,@(682,691) # 8.4 Perpetual
  ,@(708,723) # 10 Forgiving UI
  ,@(726,743) # 11 Frontend mimarisi
  ,@(746,760) # Hizli Kontrol Listesi
) "shared-foundations.md"

# dashboard.md
Build "%%HDR_DASH%%" @(
  ,@(283,325) # 4.2 Bento + 4.3 Yogunluk modu
  ,@(341,368) # 5.1 Glassmorphism Navbar
  ,@(383,384) # 6. Bilesenler basligi
  ,@(434,558) # 6.2 Form + 6.3 Muzik + 6.3b Tab + 6.3c Sphere + 6.3d Entity Link
  ,@(694,706) # 9 Agentic UX
) "dashboard.md"

# recap-journey.md
Build "%%HDR_RJ%%" @(
  ,@(631,639) # 8.1c Progressive Blur
  ,@(667,681) # 8.3 Sayfa Reveal
) "recap-journey.md"

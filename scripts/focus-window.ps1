param(
  [string]$Action = 'focus',
  [string]$Target = '',
  [string]$AppFilter = '',
  [int]$ExcludePid = 0
)

$ErrorActionPreference = 'Stop'
. (Join-Path $PSScriptRoot 'native-loader.ps1')

function Bring-HandleToFront([IntPtr]$hwnd) {
  if ($hwnd -eq [IntPtr]::Zero) { return $false }
  try {
    [GanpatWinApi]::ForceForeground($hwnd)
    return $true
  } catch {
    return $false
  }
}

$act = ($Action + '').Trim().ToLowerInvariant()
$query = ($Target + '').Trim()
$filter = ($AppFilter + '').Trim().ToLowerInvariant()

if ($act -eq 'list') {
  $items = @()
  $procs = Get-Process -ErrorAction SilentlyContinue | Where-Object {
    $_.MainWindowHandle -ne [IntPtr]::Zero -and
    -not [string]::IsNullOrWhiteSpace($_.MainWindowTitle) -and
    ($ExcludePid -le 0 -or $_.Id -ne $ExcludePid)
  }
  foreach ($p in $procs) {
    $items += [PSCustomObject]@{
      process = $p.ProcessName
      title   = $p.MainWindowTitle
    }
  }
  try {
    $shellApp = New-Object -ComObject Shell.Application
    foreach ($w in $shellApp.Windows()) {
      if ($w -and $w.HWND -and $w.LocationName) {
        $items += [PSCustomObject]@{
          process = 'explorer'
          title   = [string]$w.LocationName
          path    = [string]$w.LocationURL
        }
      }
    }
  } catch {}
  $items | ConvertTo-Json -Compress
  exit 0
}

# 1. Check File Explorer COM windows (each open Explorer tab/window has LocationName + LocationURL)
if (-not $filter -or $filter -eq 'explorer' -or $filter -eq 'all') {
  try {
    $shellApp = New-Object -ComObject Shell.Application
    foreach ($w in $shellApp.Windows()) {
      if (-not $w -or -not $w.HWND) { continue }
      $locName = ([string]$w.LocationName).Trim()
      $locUrl = ([string]$w.LocationURL).Trim()
      $localPath = ''
      if ($locUrl -match '^file:///') {
        $localPath = [System.Uri]::UnescapeDataString(($locUrl -replace '^file:///', '')).Replace('/', '\')
      }
      $displayName = if ($localPath) { $localPath } else { $locName }
      if (-not $query) {
        if (Bring-HandleToFront ([IntPtr][long]$w.HWND)) {
          Write-Output ("FOCUSED:explorer:" + $displayName)
          exit 0
        }
      } elseif (
        ($locName -and $locName.IndexOf($query, [System.StringComparison]::OrdinalIgnoreCase) -ge 0) -or
        ($localPath -and $localPath.IndexOf($query, [System.StringComparison]::OrdinalIgnoreCase) -ge 0)
      ) {
        if (Bring-HandleToFront ([IntPtr][long]$w.HWND)) {
          Write-Output ("FOCUSED:explorer:" + $displayName)
          exit 0
        }
      }
    }
  } catch {}
}

# 2. Check running processes (VS Code or any desktop window) by process filter + window title
$candidates = Get-Process -ErrorAction SilentlyContinue | Where-Object {
  $_.MainWindowHandle -ne [IntPtr]::Zero -and
  -not [string]::IsNullOrWhiteSpace($_.MainWindowTitle) -and
  ($ExcludePid -le 0 -or $_.Id -ne $ExcludePid)
}

if ($filter -eq 'vscode' -or $filter -eq 'code') {
  $candidates = $candidates | Where-Object { $_.ProcessName -match '^Code' }
} elseif ($filter -eq 'explorer') {
  $candidates = $candidates | Where-Object { $_.ProcessName -match '^explorer$' }
}

if ($query) {
  $matched = $candidates | Where-Object {
    $_.MainWindowTitle.IndexOf($query, [System.StringComparison]::OrdinalIgnoreCase) -ge 0 -or
    $_.ProcessName.IndexOf($query, [System.StringComparison]::OrdinalIgnoreCase) -ge 0
  } | Select-Object -First 1

  if ($matched -and (Bring-HandleToFront $matched.MainWindowHandle)) {
    Write-Output ("FOCUSED:" + $matched.ProcessName + ":" + $matched.MainWindowTitle)
    exit 0
  }
} else {
  $first = $candidates | Select-Object -First 1
  if ($first -and (Bring-HandleToFront $first.MainWindowHandle)) {
    Write-Output ("FOCUSED:" + $first.ProcessName + ":" + $first.MainWindowTitle)
    exit 0
  }
}

Write-Output 'NOT_FOUND'

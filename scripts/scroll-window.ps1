param(
  [string]$Direction = 'down',
  [int]$Amount = 5,
  [string]$Target = '',
  [int]$ExcludePid = 0
)

$ErrorActionPreference = 'Stop'
Add-Type -AssemblyName System.Windows.Forms
. (Join-Path $PSScriptRoot 'native-loader.ps1')
[void][GanpatWinApi]::SetProcessDPIAware()

if ($Target -and $Target.Trim()) {
  $q = $Target.Trim()
  $matched = Get-Process -ErrorAction SilentlyContinue | Where-Object {
    $_.MainWindowHandle -ne [IntPtr]::Zero -and
    -not [string]::IsNullOrWhiteSpace($_.MainWindowTitle) -and
    ($ExcludePid -le 0 -or $_.Id -ne $ExcludePid) -and
    ($_.MainWindowTitle.IndexOf($q, [System.StringComparison]::OrdinalIgnoreCase) -ge 0 -or
     $_.ProcessName.IndexOf($q, [System.StringComparison]::OrdinalIgnoreCase) -ge 0)
  } | Select-Object -First 1
  if ($matched) {
    [GanpatWinApi]::ForceForeground($matched.MainWindowHandle)
    Start-Sleep -Milliseconds 120
  }
}

[GanpatWinApi]::EnsureUserWindowFocused($ExcludePid)
Start-Sleep -Milliseconds 70

$bounds = [System.Windows.Forms.Screen]::PrimaryScreen.Bounds
$winRect = [GanpatWinApi]::FindOpenWindowRect($ExcludePid, $bounds.Width, $bounds.Height, $bounds.X, $bounds.Y)
$cx = [int](($winRect.Left + $winRect.Right) / 2)
$cy = [int](($winRect.Top + $winRect.Bottom) / 2)
[void][GanpatWinApi]::SetCursorPos($cx, $cy)
Start-Sleep -Milliseconds 35

$dir = ($Direction + '').Trim().ToLowerInvariant()
$steps = [Math]::Max(1, [Math]::Min(25, $Amount))

switch ($dir) {
  'top' {
    [System.Windows.Forms.SendKeys]::SendWait('^{HOME}')
    Write-Output 'SCROLLED:top'
    exit 0
  }
  'bottom' {
    [System.Windows.Forms.SendKeys]::SendWait('^{END}')
    Write-Output 'SCROLLED:bottom'
    exit 0
  }
  'page_up' {
    for ($i = 0; $i -lt $steps; $i++) {
      [System.Windows.Forms.SendKeys]::SendWait('{PGUP}')
      Start-Sleep -Milliseconds 40
    }
    Write-Output "SCROLLED:page_up_$steps"
    exit 0
  }
  'page_down' {
    for ($i = 0; $i -lt $steps; $i++) {
      [System.Windows.Forms.SendKeys]::SendWait('{PGDN}')
      Start-Sleep -Milliseconds 40
    }
    Write-Output "SCROLLED:page_down_$steps"
    exit 0
  }
  'up' {
    for ($i = 0; $i -lt $steps; $i++) {
      [GanpatWinApi]::ScrollWheel($false, 2)
      Start-Sleep -Milliseconds 25
    }
    Write-Output "SCROLLED:up_$steps"
    exit 0
  }
  'down' {
    for ($i = 0; $i -lt $steps; $i++) {
      [GanpatWinApi]::ScrollWheel($false, -2)
      Start-Sleep -Milliseconds 25
    }
    Write-Output "SCROLLED:down_$steps"
    exit 0
  }
  'left' {
    for ($i = 0; $i -lt $steps; $i++) {
      [GanpatWinApi]::ScrollWheel($true, -2)
      Start-Sleep -Milliseconds 25
    }
    Write-Output "SCROLLED:left_$steps"
    exit 0
  }
  'right' {
    for ($i = 0; $i -lt $steps; $i++) {
      [GanpatWinApi]::ScrollWheel($true, 2)
      Start-Sleep -Milliseconds 25
    }
    Write-Output "SCROLLED:right_$steps"
    exit 0
  }
  default {
    for ($i = 0; $i -lt $steps; $i++) {
      [GanpatWinApi]::ScrollWheel($false, -2)
      Start-Sleep -Milliseconds 25
    }
    Write-Output "SCROLLED:down_$steps"
    exit 0
  }
}

param(
  [switch]$EnableAutoStart
)

$ErrorActionPreference = 'Stop'

$projectDir = 'D:\floating-ai-avatar'
$electronExe = Join-Path $projectDir 'node_modules\electron\dist\electron.exe'

if (-not (Test-Path $electronExe)) {
  throw "Electron executable not found at $electronExe"
}

$desktopDir = [Environment]::GetFolderPath('Desktop')
$startupDir = [Environment]::GetFolderPath('Startup')

$wsh = New-Object -ComObject WScript.Shell

function New-JarvisShortcut {
  param(
    [string]$LinkPath,
    [string]$Hotkey = ''
  )
  $sc = $wsh.CreateShortcut($LinkPath)
  $sc.TargetPath = $electronExe
  $sc.Arguments = '.'
  $sc.WorkingDirectory = $projectDir
  $sc.IconLocation = "$electronExe,0"
  $sc.Description = 'Launch J.A.R.V.I.S. 3D AI Desktop Companion'
  if ($Hotkey) {
    $sc.Hotkey = $Hotkey
  }
  $sc.Save()
}

$desktopLink = Join-Path $desktopDir 'J.A.R.V.I.S.lnk'
$startupLink = Join-Path $startupDir 'J.A.R.V.I.S.lnk'

New-JarvisShortcut -LinkPath $desktopLink -Hotkey 'CTRL+ALT+J'

if ($EnableAutoStart) {
  New-JarvisShortcut -LinkPath $startupLink
  Write-Output "STARTUP_SHORTCUT=$startupLink"
} else {
  if (Test-Path $startupLink) {
    Remove-Item -Force $startupLink
  }
  Write-Output "STARTUP_SHORTCUT=DISABLED"
}

Write-Output "DESKTOP_SHORTCUT=$desktopLink"

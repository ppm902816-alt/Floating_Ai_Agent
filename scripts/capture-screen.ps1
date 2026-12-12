param(
  [Parameter(Mandatory = $true)]
  [string]$OutFile
)

$ErrorActionPreference = 'Stop'

Add-Type -AssemblyName System.Drawing
Add-Type -AssemblyName System.Windows.Forms

. (Join-Path $PSScriptRoot 'native-loader.ps1')

[void][GanpatWinApi]::SetProcessDPIAware()

$left = [GanpatWinApi]::GetSystemMetrics(76)   # SM_XVIRTUALSCREEN
$top = [GanpatWinApi]::GetSystemMetrics(77)    # SM_YVIRTUALSCREEN
$width = [GanpatWinApi]::GetSystemMetrics(78)  # SM_CXVIRTUALSCREEN
$height = [GanpatWinApi]::GetSystemMetrics(79) # SM_CYVIRTUALSCREEN

if ($width -le 0 -or $height -le 0) {
  $bounds = [System.Windows.Forms.Screen]::PrimaryScreen.Bounds
  $left = $bounds.X
  $top = $bounds.Y
  $width = $bounds.Width
  $height = $bounds.Height
}

$dir = Split-Path -Parent $OutFile
if ($dir -and -not (Test-Path $dir)) {
  New-Item -ItemType Directory -Path $dir -Force | Out-Null
}

$bitmap = New-Object System.Drawing.Bitmap($width, $height)
$graphics = [System.Drawing.Graphics]::FromImage($bitmap)
try {
  $graphics.CopyFromScreen($left, $top, 0, 0, (New-Object System.Drawing.Size($width, $height)))
  $bitmap.Save($OutFile, [System.Drawing.Imaging.ImageFormat]::Png)
} finally {
  $graphics.Dispose()
  $bitmap.Dispose()
}

Write-Output "SCREENSHOT_OK"

param(
  [Parameter(Mandatory = $true)]
  [string]$OutFile
)

$ErrorActionPreference = 'Stop'

Add-Type -AssemblyName System.Drawing
Add-Type -AssemblyName System.Windows.Forms

Add-Type @"
using System;
using System.Runtime.InteropServices;

public static class ScreenDpiHelper {
  [DllImport("user32.dll")]
  public static extern bool SetProcessDPIAware();

  [DllImport("user32.dll")]
  public static extern int GetSystemMetrics(int nIndex);
}
"@

[void][ScreenDpiHelper]::SetProcessDPIAware()

$left = [ScreenDpiHelper]::GetSystemMetrics(76)   # SM_XVIRTUALSCREEN
$top = [ScreenDpiHelper]::GetSystemMetrics(77)    # SM_YVIRTUALSCREEN
$width = [ScreenDpiHelper]::GetSystemMetrics(78)  # SM_CXVIRTUALSCREEN
$height = [ScreenDpiHelper]::GetSystemMetrics(79) # SM_CYVIRTUALSCREEN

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

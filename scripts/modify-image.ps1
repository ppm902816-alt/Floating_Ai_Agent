param(
  [string]$TargetName = "",
  [string]$Effect = "auto_enhance",
  [double]$Brightness = 0,
  [double]$Contrast = 0,
  [int]$Rotate = 0,
  [string]$Flip = "none",
  [int]$ResizeWidth = 0,
  [switch]$CropSquare,
  [switch]$FromScreen,
  [switch]$Overwrite,
  [switch]$CaptureOnly,
  [switch]$NoOpen,
  [int]$ExcludePid = 0
)

$ErrorActionPreference = "Stop"
Add-Type -AssemblyName System.Drawing
Add-Type -AssemblyName System.Windows.Forms

Add-Type @"
using System;
using System.Text;
using System.Collections.Generic;
using System.Runtime.InteropServices;

public static class WinPhotoApi {
  [StructLayout(LayoutKind.Sequential)]
  public struct RECT {
    public int Left;
    public int Top;
    public int Right;
    public int Bottom;
  }

  public delegate bool EnumWindowsProc(IntPtr hWnd, IntPtr lParam);

  [DllImport("user32.dll")]
  public static extern IntPtr GetForegroundWindow();

  [DllImport("user32.dll")]
  public static extern bool GetWindowRect(IntPtr hWnd, out RECT rect);

  [DllImport("user32.dll")]
  public static extern uint GetWindowThreadProcessId(IntPtr hWnd, out uint lpdwProcessId);

  [DllImport("user32.dll")]
  public static extern bool IsWindowVisible(IntPtr hWnd);

  [DllImport("user32.dll")]
  public static extern bool IsIconic(IntPtr hWnd);

  [DllImport("user32.dll", CharSet = CharSet.Unicode)]
  public static extern int GetWindowText(IntPtr hWnd, StringBuilder lpString, int nMaxCount);

  [DllImport("user32.dll")]
  public static extern bool EnumWindows(EnumWindowsProc lpEnumFunc, IntPtr lParam);

  public static RECT FindOpenWindowRect(int excludePid, int screenW, int screenH, int fallbackX, int fallbackY) {
    RECT best = new RECT { Left = fallbackX, Top = fallbackY, Right = fallbackX + screenW, Bottom = fallbackY + screenH };
    IntPtr fg = GetForegroundWindow();
    if (fg != IntPtr.Zero) {
      uint fgPid = 0;
      GetWindowThreadProcessId(fg, out fgPid);
      if (fgPid != (uint)excludePid) {
        RECT r;
        if (GetWindowRect(fg, out r)) {
          int w = r.Right - r.Left;
          int h = r.Bottom - r.Top;
          if (w > 280 && h > 220) {
            return r;
          }
        }
      }
    }

    bool found = false;
    EnumWindows(delegate(IntPtr hWnd, IntPtr lParam) {
      if (!IsWindowVisible(hWnd) || IsIconic(hWnd)) return true;
      uint pid = 0;
      GetWindowThreadProcessId(hWnd, out pid);
      if (excludePid > 0 && pid == (uint)excludePid) return true;

      StringBuilder sb = new StringBuilder(256);
      GetWindowText(hWnd, sb, sb.Capacity);
      string title = sb.ToString().Trim();
      if (string.IsNullOrEmpty(title) || title == "J.A.R.V.I.S." || title == "Program Manager") return true;

      RECT r;
      if (GetWindowRect(hWnd, out r)) {
        int w = r.Right - r.Left;
        int h = r.Bottom - r.Top;
        if (w > 280 && h > 220 && r.Right > fallbackX && r.Bottom > fallbackY) {
          best = r;
          found = true;
          return false;
        }
      }
      return true;
    }, IntPtr.Zero);

    if (found) return best;
    return best;
  }
}
"@

function Get-CandidateFolders {
  $folders = New-Object System.Collections.Generic.List[string]
  $candidates = @(
    [Environment]::GetFolderPath('Desktop'),
    (Join-Path $env:USERPROFILE 'Desktop'),
    (Join-Path $env:USERPROFILE 'OneDrive\Desktop'),
    [Environment]::GetFolderPath('MyPictures'),
    (Join-Path ([Environment]::GetFolderPath('MyPictures')) 'Screenshots'),
    (Join-Path $env:USERPROFILE 'Downloads')
  )
  foreach ($c in $candidates) {
    if ($c -and (Test-Path -LiteralPath $c) -and -not $folders.Contains($c)) {
      $folders.Add($c) | Out-Null
    }
  }
  return $folders
}

$imgExts = @('.png', '.jpg', '.jpeg', '.bmp', '.webp', '.gif')
$folders = Get-CandidateFolders
$desktopFolder = $folders[0]
if (-not $desktopFolder) { $desktopFolder = [Environment]::GetFolderPath('Desktop') }

$sourcePath = $null
$usedScreenCapture = $false

# 1. Check if an image viewer window title mentions an open image file
$openTitles = Get-Process | Where-Object { $_.MainWindowTitle -ne "" } | Select-Object -ExpandProperty MainWindowTitle
$windowImageHint = ""
foreach ($title in $openTitles) {
  if ($title -match '([^\\/:*?"<>|]+\.(png|jpe?g|bmp|webp|gif))') {
    $windowImageHint = $matches[1]
    break
  }
}

$searchHint = if ($TargetName) { $TargetName.Trim() } elseif ($windowImageHint) { $windowImageHint } else { "" }

if (-not $FromScreen) {
  if ($searchHint -and (Test-Path -LiteralPath $searchHint)) {
    $sourcePath = $searchHint
  }

  if (-not $sourcePath -and $searchHint) {
    $needle = $searchHint.ToLowerInvariant()
    foreach ($dir in $folders) {
      $match = Get-ChildItem -LiteralPath $dir -File -ErrorAction SilentlyContinue |
        Where-Object {
          $imgExts -contains $_.Extension.ToLowerInvariant() -and
          $_.Name.ToLowerInvariant().Contains($needle)
        } |
        Sort-Object LastWriteTime -Descending |
        Select-Object -First 1
      if ($match) {
        $sourcePath = $match.FullName
        break
      }
    }
  }

  # Auto-pick the most recent image on Desktop first, otherwise Pictures/Downloads
  if (-not $sourcePath) {
    $desktopImages = @()
    foreach ($dir in $folders) {
      if ($dir -like "*Desktop*") {
        $items = Get-ChildItem -LiteralPath $dir -File -ErrorAction SilentlyContinue |
          Where-Object { $imgExts -contains $_.Extension.ToLowerInvariant() }
        if ($items) { $desktopImages += $items }
      }
    }
    if ($desktopImages.Count -gt 0) {
      $latest = $desktopImages | Sort-Object @{Expression={ $_.LastAccessTime }; Descending=$true}, @{Expression={ $_.LastWriteTime }; Descending=$true} | Select-Object -First 1
      if ($latest) { $sourcePath = $latest.FullName }
    }
  }

  if (-not $sourcePath) {
    $allImages = @()
    foreach ($dir in $folders) {
      $items = Get-ChildItem -LiteralPath $dir -File -ErrorAction SilentlyContinue |
        Where-Object { $imgExts -contains $_.Extension.ToLowerInvariant() }
      if ($items) { $allImages += $items }
    }
    if ($allImages.Count -gt 0) {
      $latest = $allImages | Sort-Object LastWriteTime -Descending | Select-Object -First 1
      if ($latest) { $sourcePath = $latest.FullName }
    }
  }
}

# Capture popped open window (excluding Jarvis window) or screen when requested or no file found
if (-not $sourcePath -or $FromScreen) {
  $usedScreenCapture = $true
  $bounds = [System.Windows.Forms.Screen]::PrimaryScreen.Bounds
  $rect = [WinPhotoApi]::FindOpenWindowRect($ExcludePid, $bounds.Width, $bounds.Height, $bounds.X, $bounds.Y)

  $left = [Math]::Max($bounds.X, $rect.Left)
  $top = [Math]::Max($bounds.Y, $rect.Top)
  $right = [Math]::Min($bounds.X + $bounds.Width, $rect.Right)
  $bottom = [Math]::Min($bounds.Y + $bounds.Height, $rect.Bottom)
  $rw = $right - $left
  $rh = $bottom - $top

  if ($rw -lt 200 -or $rh -lt 160) {
    $left = $bounds.X; $top = $bounds.Y; $rw = $bounds.Width; $rh = $bounds.Height
  }

  $bmpScreen = New-Object System.Drawing.Bitmap($rw, $rh)
  $gScreen = [System.Drawing.Graphics]::FromImage($bmpScreen)
  $gScreen.CopyFromScreen($left, $top, 0, 0, (New-Object System.Drawing.Size($rw, $rh)))
  $gScreen.Dispose()

  $srcStamp = Get-Date -Format "yyyyMMdd_HHmmss"
  $sourcePath = Join-Path $env:TEMP "jarvis_open_window_$srcStamp.png"
  $bmpScreen.Save($sourcePath, [System.Drawing.Imaging.ImageFormat]::Png)
  $bmpScreen.Dispose()
}

if ($CaptureOnly) {
  $capObj = @{
    ok = $true
    inputPath = $sourcePath
    usedScreenCapture = $usedScreenCapture
    desktopDir = $desktopFolder
  }
  $capObj | ConvertTo-Json -Compress
  exit 0
}

# Load bitmap cleanly into memory so file lock is released immediately
$bytes = [System.IO.File]::ReadAllBytes($sourcePath)
$ms = New-Object System.IO.MemoryStream(,$bytes)
$origImg = [System.Drawing.Image]::FromStream($ms)
$workBmp = New-Object System.Drawing.Bitmap($origImg.Width, $origImg.Height, [System.Drawing.Imaging.PixelFormat]::Format32bppArgb)
$gInit = [System.Drawing.Graphics]::FromImage($workBmp)
$gInit.DrawImage($origImg, 0, 0, $origImg.Width, $origImg.Height)
$gInit.Dispose()
$origImg.Dispose()
$ms.Dispose()

$applied = New-Object System.Collections.Generic.List[string]

# 1. Crop square if requested
if ($CropSquare) {
  $side = [Math]::Min($workBmp.Width, $workBmp.Height)
  $cx = [int](($workBmp.Width - $side) / 2)
  $cy = [int](($workBmp.Height - $side) / 2)
  $cropRect = New-Object System.Drawing.Rectangle($cx, $cy, $side, $side)
  $cropped = $workBmp.Clone($cropRect, $workBmp.PixelFormat)
  $workBmp.Dispose()
  $workBmp = $cropped
  $applied.Add("crop_square") | Out-Null
}

# 2. Resize if requested
if ($ResizeWidth -gt 16 -and $ResizeWidth -le 8000) {
  $ratio = $ResizeWidth / [double]$workBmp.Width
  $newH = [Math]::Max(1, [int][Math]::Round($workBmp.Height * $ratio))
  $resized = New-Object System.Drawing.Bitmap($ResizeWidth, $newH)
  $gRes = [System.Drawing.Graphics]::FromImage($resized)
  $gRes.InterpolationMode = [System.Drawing.Drawing2D.InterpolationMode]::HighQualityBicubic
  $gRes.SmoothingMode = [System.Drawing.Drawing2D.SmoothingMode]::HighQuality
  $gRes.DrawImage($workBmp, 0, 0, $ResizeWidth, $newH)
  $gRes.Dispose()
  $workBmp.Dispose()
  $workBmp = $resized
  $applied.Add("resize_${ResizeWidth}x${newH}") | Out-Null
}

# 3. Rotate & Flip
switch ($Rotate) {
  90  { $workBmp.RotateFlip([System.Drawing.RotateFlipType]::Rotate90FlipNone); $applied.Add("rotate_90") | Out-Null }
  180 { $workBmp.RotateFlip([System.Drawing.RotateFlipType]::Rotate180FlipNone); $applied.Add("rotate_180") | Out-Null }
  270 { $workBmp.RotateFlip([System.Drawing.RotateFlipType]::Rotate270FlipNone); $applied.Add("rotate_270") | Out-Null }
}

$flipNorm = ($Flip + "").Trim().ToLowerInvariant()
if ($flipNorm -eq "horizontal") {
  $workBmp.RotateFlip([System.Drawing.RotateFlipType]::RotateNoneFlipX)
  $applied.Add("flip_horizontal") | Out-Null
} elseif ($flipNorm -eq "vertical") {
  $workBmp.RotateFlip([System.Drawing.RotateFlipType]::RotateNoneFlipY)
  $applied.Add("flip_vertical") | Out-Null
}

# 4. Blur or ColorMatrix Effect / Brightness / Contrast
$effNorm = ($Effect + "").Trim().ToLowerInvariant()
if ($effNorm -eq "blur") {
  $smallW = [Math]::Max(8, [int]($workBmp.Width / 8))
  $smallH = [Math]::Max(8, [int]($workBmp.Height / 8))
  $tmp = New-Object System.Drawing.Bitmap($smallW, $smallH)
  $g1 = [System.Drawing.Graphics]::FromImage($tmp)
  $g1.InterpolationMode = [System.Drawing.Drawing2D.InterpolationMode]::HighQualityBilinear
  $g1.DrawImage($workBmp, 0, 0, $smallW, $smallH)
  $g1.Dispose()

  $blurred = New-Object System.Drawing.Bitmap($workBmp.Width, $workBmp.Height)
  $g2 = [System.Drawing.Graphics]::FromImage($blurred)
  $g2.InterpolationMode = [System.Drawing.Drawing2D.InterpolationMode]::HighQualityBilinear
  $g2.DrawImage($tmp, 0, 0, $workBmp.Width, $workBmp.Height)
  $g2.Dispose()
  $tmp.Dispose()
  $workBmp.Dispose()
  $workBmp = $blurred
  $applied.Add("blur") | Out-Null
} elseif ($effNorm -ne "none" -or $Brightness -ne 0 -or $Contrast -ne 0) {
  $bShift = [single]($Brightness / 100.0)
  $cScale = [single](1.0 + ($Contrast / 100.0))

  [single]$m00 = 1; [single]$m01 = 0; [single]$m02 = 0
  [single]$m10 = 0; [single]$m11 = 1; [single]$m12 = 0
  [single]$m20 = 0; [single]$m21 = 0; [single]$m22 = 1
  [single]$t40 = 0; [single]$t41 = 0; [single]$t42 = 0

  switch ($effNorm) {
    "auto_enhance" {
      $cScale = [single]($cScale * 1.14)
      $bShift = [single]($bShift + 0.04)
      $applied.Add("auto_enhance") | Out-Null
    }
    "brighter" {
      $bShift = [single]($bShift + 0.18)
      $applied.Add("brighter") | Out-Null
    }
    "darker" {
      $bShift = [single]($bShift - 0.18)
      $applied.Add("darker") | Out-Null
    }
    "high_contrast" {
      $cScale = [single]($cScale * 1.35)
      $applied.Add("high_contrast") | Out-Null
    }
    "grayscale" {
      $m00 = 0.299; $m01 = 0.299; $m02 = 0.299
      $m10 = 0.587; $m11 = 0.587; $m12 = 0.587
      $m20 = 0.114; $m21 = 0.114; $m22 = 0.114
      $applied.Add("grayscale") | Out-Null
    }
    "sepia" {
      $m00 = 0.393; $m01 = 0.349; $m02 = 0.272
      $m10 = 0.769; $m11 = 0.686; $m12 = 0.534
      $m20 = 0.189; $m21 = 0.168; $m22 = 0.131
      $applied.Add("sepia") | Out-Null
    }
    "warm" {
      $m00 = 1.12; $m11 = 1.03; $m22 = 0.88
      $applied.Add("warm") | Out-Null
    }
    "cool" {
      $m00 = 0.90; $m11 = 1.02; $m22 = 1.16
      $applied.Add("cool") | Out-Null
    }
    "invert" {
      $m00 = -1; $m11 = -1; $m22 = -1
      $t40 = 1;  $t41 = 1;  $t42 = 1
      $applied.Add("invert") | Out-Null
    }
    "vintage" {
      $m00 = 0.62; $m01 = 0.32; $m02 = 0.20
      $m10 = 0.30; $m11 = 0.64; $m12 = 0.26
      $m20 = 0.16; $m21 = 0.18; $m22 = 0.52
      $bShift = [single]($bShift + 0.04)
      $applied.Add("vintage") | Out-Null
    }
  }

  if ($cScale -ne 1.0 -or $bShift -ne 0.0) {
    $t = [single](0.5 * (1.0 - $cScale) + $bShift)
    $m00 *= $cScale; $m01 *= $cScale; $m02 *= $cScale
    $m10 *= $cScale; $m11 *= $cScale; $m12 *= $cScale
    $m20 *= $cScale; $m21 *= $cScale; $m22 *= $cScale
    $t40 += $t; $t41 += $t; $t42 += $t
    if ($Brightness -ne 0) { $applied.Add("brightness_$Brightness") | Out-Null }
    if ($Contrast -ne 0) { $applied.Add("contrast_$Contrast") | Out-Null }
  }

  $cm = [System.Drawing.Imaging.ColorMatrix]::new()
  $cm.Matrix00 = [single]$m00; $cm.Matrix01 = [single]$m01; $cm.Matrix02 = [single]$m02
  $cm.Matrix10 = [single]$m10; $cm.Matrix11 = [single]$m11; $cm.Matrix12 = [single]$m12
  $cm.Matrix20 = [single]$m20; $cm.Matrix21 = [single]$m21; $cm.Matrix22 = [single]$m22
  $cm.Matrix40 = [single]$t40; $cm.Matrix41 = [single]$t41; $cm.Matrix42 = [single]$t42

  $ia = New-Object System.Drawing.Imaging.ImageAttributes
  $ia.SetColorMatrix($cm)

  $colored = New-Object System.Drawing.Bitmap($workBmp.Width, $workBmp.Height)
  $gCol = [System.Drawing.Graphics]::FromImage($colored)
  $destRect = New-Object System.Drawing.Rectangle(0, 0, $workBmp.Width, $workBmp.Height)
  $gCol.DrawImage($workBmp, $destRect, 0, 0, $workBmp.Width, $workBmp.Height, [System.Drawing.GraphicsUnit]::Pixel, $ia)
  $gCol.Dispose()
  $ia.Dispose()
  $workBmp.Dispose()
  $workBmp = $colored
}

if ($applied.Count -eq 0) {
  $applied.Add("saved_copy") | Out-Null
}

if ($Overwrite -and -not $usedScreenCapture) {
  $outPath = $sourcePath
} else {
  $baseName = [System.IO.Path]::GetFileNameWithoutExtension($sourcePath)
  $outDir = if ($usedScreenCapture) { $desktopFolder } else { [System.IO.Path]::GetDirectoryName($sourcePath) }
  $stamp = Get-Date -Format "HHmmss"
  $outPath = Join-Path $outDir "${baseName}_modified_${stamp}.png"
}

$workBmp.Save($outPath, [System.Drawing.Imaging.ImageFormat]::Png)
$outW = $workBmp.Width
$outH = $workBmp.Height
$workBmp.Dispose()

if (-not $NoOpen) {
  Start-Process -FilePath $outPath
}

$resultObj = @{
  ok = $true
  inputPath = $sourcePath
  outputPath = $outPath
  width = $outW
  height = $outH
  usedScreenCapture = $usedScreenCapture
  effectsApplied = ($applied -join ", ")
}

$resultObj | ConvertTo-Json -Compress

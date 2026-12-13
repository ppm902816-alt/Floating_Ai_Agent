param(
  [int]$ExcludePid = 0
)

$ErrorActionPreference = 'Stop'

. (Join-Path $PSScriptRoot 'native-loader.ps1')
[void][GanpatWinApi]::SetProcessDPIAware()

Add-Type -AssemblyName System.Drawing
Add-Type -AssemblyName System.Windows.Forms
Add-Type -AssemblyName System.Runtime.WindowsRuntime

$fgTitle = [GanpatWinApi]::GetTopUserWindowTitle($ExcludePid)
if (-not $fgTitle) { $fgTitle = 'Desktop' }

$bounds = [System.Windows.Forms.Screen]::PrimaryScreen.Bounds
$left = $bounds.X
$top = $bounds.Y
$width = $bounds.Width
$height = $bounds.Height

$ms = New-Object System.IO.MemoryStream
$bitmap = New-Object System.Drawing.Bitmap($width, $height, [System.Drawing.Imaging.PixelFormat]::Format24bppRgb)
$graphics = [System.Drawing.Graphics]::FromImage($bitmap)
try {
  $graphics.CopyFromScreen($left, $top, 0, 0, (New-Object System.Drawing.Size($width, $height)))
  $bitmap.Save($ms, [System.Drawing.Imaging.ImageFormat]::Bmp)
} finally {
  $graphics.Dispose()
  $bitmap.Dispose()
}

$ocrLines = @()
$ocrError = ''
try {
  $null = [Windows.Graphics.Imaging.BitmapDecoder, Windows.Graphics.Imaging, ContentType=WindowsRuntime]
  $null = [Windows.Graphics.Imaging.SoftwareBitmap, Windows.Graphics.Imaging, ContentType=WindowsRuntime]
  $null = [Windows.Media.Ocr.OcrEngine, Windows.Foundation, ContentType=WindowsRuntime]
  $null = [Windows.Media.Ocr.OcrResult, Windows.Foundation, ContentType=WindowsRuntime]
  $null = [System.IO.WindowsRuntimeStreamExtensions]

  $asTaskGeneric = ([System.WindowsRuntimeSystemExtensions].GetMethods() | Where-Object {
    $_.Name -eq 'AsTask' -and $_.GetParameters().Count -eq 1 -and $_.GetParameters()[0].ParameterType.Name -eq 'IAsyncOperation`1'
  })[0]

  function Invoke-WinRtAsync($WinRtOp, [Type]$ResultType) {
    $netTask = $asTaskGeneric.MakeGenericMethod($ResultType).Invoke($null, @($WinRtOp))
    $netTask.Wait(-1) | Out-Null
    return $netTask.Result
  }

  $ms.Position = 0
  $ras = [System.IO.WindowsRuntimeStreamExtensions]::AsRandomAccessStream($ms)
  try {
    $decoder = Invoke-WinRtAsync ([Windows.Graphics.Imaging.BitmapDecoder]::CreateAsync($ras)) ([Windows.Graphics.Imaging.BitmapDecoder])
    $softwareBitmap = Invoke-WinRtAsync ($decoder.GetSoftwareBitmapAsync()) ([Windows.Graphics.Imaging.SoftwareBitmap])
  } finally {
    $ras.Dispose()
  }

  $engine = [Windows.Media.Ocr.OcrEngine]::TryCreateFromUserProfileLanguages()
  if (-not $engine) {
    $lang = New-Object Windows.Globalization.Language('en-US')
    $engine = [Windows.Media.Ocr.OcrEngine]::TryCreateFromLanguage($lang)
  }
  if ($engine) {
    $ocrResult = Invoke-WinRtAsync ($engine.RecognizeAsync($softwareBitmap)) ([Windows.Media.Ocr.OcrResult])
    if ($ocrResult -and $ocrResult.Lines) {
      foreach ($line in $ocrResult.Lines) {
        $t = $line.Text.Trim()
        if ($t) { $ocrLines += $t }
      }
    }
  }
} catch {
  $ocrError = $_.Exception.Message
} finally {
  $ms.Dispose()
}

$payload = @{
  ok = $true
  activeWindow = $fgTitle
  screenWidth = $width
  screenHeight = $height
  text = ($ocrLines -join "`n")
  ocrError = $ocrError
}

$payload | ConvertTo-Json -Depth 3 -Compress

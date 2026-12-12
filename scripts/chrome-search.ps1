param(
  [Parameter(Mandatory = $true)]
  [string]$Query,
  [string]$ChromeExe = ''
)

$ErrorActionPreference = 'Stop'

Add-Type -AssemblyName System.Windows.Forms

Add-Type @"
using System;
using System.Runtime.InteropServices;

public static class ChromeWin32 {
  [DllImport("user32.dll")]
  public static extern bool ShowWindow(IntPtr hWnd, int nCmdShow);

  [DllImport("user32.dll")]
  public static extern bool SetForegroundWindow(IntPtr hWnd);

  [DllImport("user32.dll")]
  public static extern void keybd_event(byte bVk, byte bScan, uint dwFlags, UIntPtr dwExtraInfo);

  public static void ForceForeground(IntPtr hWnd) {
    keybd_event(0x12, 0, 0, UIntPtr.Zero);
    keybd_event(0x12, 0, 2, UIntPtr.Zero);
    ShowWindow(hWnd, 9);
    SetForegroundWindow(hWnd);
  }
}
"@

function Get-ChromeWindowHandle {
  $procs = Get-Process -Name 'chrome' -ErrorAction SilentlyContinue | Where-Object { $_.MainWindowHandle -ne 0 }
  if ($procs) {
    return $procs[0].MainWindowHandle
  }
  return [IntPtr]::Zero
}

$hwnd = Get-ChromeWindowHandle
$launchedFresh = $false

if ($hwnd -eq [IntPtr]::Zero) {
  $launchedFresh = $true
  if ($ChromeExe -and (Test-Path $ChromeExe)) {
    Start-Process $ChromeExe
  } else {
    Start-Process 'cmd.exe' '/c start "" chrome' -WindowStyle Hidden
  }

  for ($i = 0; $i -lt 32; $i++) {
    Start-Sleep -Milliseconds 250
    $hwnd = Get-ChromeWindowHandle
    if ($hwnd -ne [IntPtr]::Zero) { break }
  }
}

if ($hwnd -eq [IntPtr]::Zero) {
  throw 'Google Chrome window did not appear.'
}

[ChromeWin32]::ForceForeground($hwnd)
Start-Sleep -Milliseconds $(if ($launchedFresh) { 650 } else { 300 })

if (-not $launchedFresh) {
  # Open a fresh tab cleanly without overwriting existing tab
  [System.Windows.Forms.SendKeys]::SendWait('^t')
  Start-Sleep -Milliseconds 250
}

# Focus Chrome omnibox / search bar
[System.Windows.Forms.SendKeys]::SendWait('^l')
Start-Sleep -Milliseconds 180

[System.Windows.Forms.Clipboard]::SetText($Query)
Start-Sleep -Milliseconds 70
[System.Windows.Forms.SendKeys]::SendWait('^v')
Start-Sleep -Milliseconds 120
[System.Windows.Forms.SendKeys]::SendWait('{ENTER}')

Write-Output 'CHROME_SEARCH_OK'

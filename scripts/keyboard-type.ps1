param(
  [string]$Action = 'write',
  [string]$Text = '',
  [string]$FindText = '',
  [string]$ReplaceText = '',
  [string]$Shortcut = '',
  [int]$Count = 1,
  [int]$ExcludePid = 0,
  [switch]$PressEnter
)

$ErrorActionPreference = 'Stop'
Add-Type -AssemblyName System.Windows.Forms

Add-Type @"
using System;
using System.Text;
using System.Runtime.InteropServices;

public static class FocusHelper {
  public delegate bool EnumWindowsProc(IntPtr hWnd, IntPtr lParam);

  [DllImport("user32.dll")]
  public static extern IntPtr GetForegroundWindow();

  [DllImport("user32.dll")]
  public static extern bool SetForegroundWindow(IntPtr hWnd);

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

  public static void EnsureUserWindowFocused(int excludePid) {
    if (excludePid <= 0) return;
    IntPtr fg = GetForegroundWindow();
    if (fg != IntPtr.Zero) {
      uint fgPid = 0;
      GetWindowThreadProcessId(fg, out fgPid);
      if (fgPid != (uint)excludePid) {
        return;
      }
    }

    EnumWindows(delegate(IntPtr hWnd, IntPtr lParam) {
      if (!IsWindowVisible(hWnd) || IsIconic(hWnd)) return true;
      uint pid = 0;
      GetWindowThreadProcessId(hWnd, out pid);
      if (pid == (uint)excludePid) return true;

      StringBuilder sb = new StringBuilder(256);
      GetWindowText(hWnd, sb, sb.Capacity);
      string title = sb.ToString().Trim();
      if (string.IsNullOrEmpty(title) || title == "G.A.N.P.A.T." || title == "J.A.R.V.I.S." || title == "Program Manager") {
        return true;
      }

      SetForegroundWindow(hWnd);
      return false;
    }, IntPtr.Zero);
  }
}
"@

[FocusHelper]::EnsureUserWindowFocused($ExcludePid)
Start-Sleep -Milliseconds 120

$act = ($Action + '').Trim().ToLowerInvariant()
$repeat = [Math]::Max(1, [Math]::Min(100, $Count))

if ($Shortcut -and $Shortcut.Trim().Length -gt 0) {
  $map = @{
    'enter'      = '{ENTER}'
    'tab'        = '{TAB}'
    'esc'        = '{ESC}'
    'escape'     = '{ESC}'
    'backspace'  = '{BACKSPACE}'
    'delete'     = '{DELETE}'
    'up'         = '{UP}'
    'down'       = '{DOWN}'
    'left'       = '{LEFT}'
    'right'      = '{RIGHT}'
    'home'       = '{HOME}'
    'end'        = '{END}'
    'space'      = ' '
    'ctrl+c'     = '^c'
    'ctrl+v'     = '^v'
    'ctrl+x'     = '^x'
    'ctrl+a'     = '^a'
    'ctrl+z'     = '^z'
    'ctrl+y'     = '^y'
    'ctrl+s'     = '^s'
    'ctrl+t'     = '^t'
    'ctrl+w'     = '^w'
    'ctrl+l'     = '^l'
    'ctrl+f'     = '^f'
    'alt+tab'    = '%{TAB}'
    'alt+f4'     = '%{F4}'
  }
  $key = $Shortcut.Trim().ToLowerInvariant()
  if ($map.ContainsKey($key)) {
    for ($i = 0; $i -lt $repeat; $i++) {
      [System.Windows.Forms.SendKeys]::SendWait($map[$key])
      Start-Sleep -Milliseconds 25
    }
  } else {
    throw "Unsupported shortcut: $Shortcut"
  }
}

switch ($act) {
  'delete_chars' {
    for ($i = 0; $i -lt $repeat; $i++) {
      [System.Windows.Forms.SendKeys]::SendWait('{BACKSPACE}')
      Start-Sleep -Milliseconds 20
    }
    Write-Output "KEYBOARD_OK:deleted_${repeat}_chars"
    exit 0
  }
  'delete_forward' {
    for ($i = 0; $i -lt $repeat; $i++) {
      [System.Windows.Forms.SendKeys]::SendWait('{DELETE}')
      Start-Sleep -Milliseconds 20
    }
    Write-Output "KEYBOARD_OK:deleted_${repeat}_forward"
    exit 0
  }
  'delete_words' {
    for ($i = 0; $i -lt $repeat; $i++) {
      [System.Windows.Forms.SendKeys]::SendWait('^{BACKSPACE}')
      Start-Sleep -Milliseconds 35
    }
    Write-Output "KEYBOARD_OK:deleted_${repeat}_words"
    exit 0
  }
  'delete_line' {
    [System.Windows.Forms.SendKeys]::SendWait('{HOME}+{END}{BACKSPACE}')
    Write-Output 'KEYBOARD_OK:deleted_line'
    exit 0
  }
  'clear_all' {
    [System.Windows.Forms.SendKeys]::SendWait('^a')
    Start-Sleep -Milliseconds 60
    [System.Windows.Forms.SendKeys]::SendWait('{BACKSPACE}')
    Write-Output 'KEYBOARD_OK:cleared_all'
    exit 0
  }
  'replace_all' {
    [System.Windows.Forms.SendKeys]::SendWait('^a')
    Start-Sleep -Milliseconds 70
    [System.Windows.Forms.Clipboard]::SetText($Text)
    Start-Sleep -Milliseconds 70
    [System.Windows.Forms.SendKeys]::SendWait('^v')
    if ($PressEnter) {
      Start-Sleep -Milliseconds 80
      [System.Windows.Forms.SendKeys]::SendWait('{ENTER}')
    }
    Write-Output 'KEYBOARD_OK:replaced_all'
    exit 0
  }
  'modify_words' {
    if (-not $FindText) {
      throw 'FindText is required for modify_words.'
    }
    $prevClip = ''
    try { $prevClip = [System.Windows.Forms.Clipboard]::GetText() } catch {}
    [System.Windows.Forms.Clipboard]::Clear()
    [System.Windows.Forms.SendKeys]::SendWait('^a')
    Start-Sleep -Milliseconds 80
    [System.Windows.Forms.SendKeys]::SendWait('^c')
    Start-Sleep -Milliseconds 140
    $currentText = [System.Windows.Forms.Clipboard]::GetText()
    if (-not $currentText) {
      throw 'Could not read text from the active app.'
    }
    $pattern = [System.Text.RegularExpressions.Regex]::Escape($FindText)
    $updatedText = [System.Text.RegularExpressions.Regex]::Replace(
      $currentText,
      $pattern,
      $ReplaceText,
      [System.Text.RegularExpressions.RegexOptions]::IgnoreCase
    )
    [System.Windows.Forms.Clipboard]::SetText($updatedText)
    Start-Sleep -Milliseconds 70
    [System.Windows.Forms.SendKeys]::SendWait('^a')
    Start-Sleep -Milliseconds 50
    [System.Windows.Forms.SendKeys]::SendWait('^v')
    Start-Sleep -Milliseconds 90
    if ($prevClip) {
      try { [System.Windows.Forms.Clipboard]::SetText($prevClip) } catch {}
    }
    Write-Output 'KEYBOARD_OK:modified_words'
    exit 0
  }
}

if ($Text -and $Text.Length -gt 0) {
  [System.Windows.Forms.Clipboard]::SetText($Text)
  Start-Sleep -Milliseconds 70
  [System.Windows.Forms.SendKeys]::SendWait('^v')
  if ($PressEnter) {
    Start-Sleep -Milliseconds 90
    [System.Windows.Forms.SendKeys]::SendWait('{ENTER}')
  }
} elseif ($PressEnter -and (-not $Shortcut)) {
  [System.Windows.Forms.SendKeys]::SendWait('{ENTER}')
}

Write-Output 'KEYBOARD_OK'

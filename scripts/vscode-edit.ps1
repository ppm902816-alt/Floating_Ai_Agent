param(
  [string]$Action = 'write',
  [int]$Line = 0,
  [int]$Count = 1,
  [string]$Text = '',
  [string]$FindText = '',
  [string]$ReplaceText = '',
  [int]$ExcludePid = 0,
  [switch]$Save,
  [switch]$After
)

$ErrorActionPreference = 'Stop'
Add-Type -AssemblyName System.Windows.Forms

. (Join-Path $PSScriptRoot 'native-loader.ps1')

# Bring Visual Studio Code cleanly to foreground
$vsProc = Get-Process -Name 'Code' -ErrorAction SilentlyContinue | Where-Object { $_.MainWindowHandle -ne [IntPtr]::Zero } | Select-Object -First 1
if ($vsProc) {
  [GanpatWinApi]::ForceForeground($vsProc.MainWindowHandle)
  Start-Sleep -Milliseconds 150
} else {
  [GanpatWinApi]::EnsureUserWindowFocused($ExcludePid)
  Start-Sleep -Milliseconds 120
}

function Set-ClipSafe([string]$value) {
  for ($attempt = 0; $attempt -lt 4; $attempt++) {
    try {
      [System.Windows.Forms.Clipboard]::SetText($value)
      return
    } catch {
      Start-Sleep -Milliseconds 35
    }
  }
}

function Get-ClipSafe() {
  for ($attempt = 0; $attempt -lt 4; $attempt++) {
    try {
      if ([System.Windows.Forms.Clipboard]::ContainsText()) {
        return [System.Windows.Forms.Clipboard]::GetText()
      }
      return ''
    } catch {
      Start-Sleep -Milliseconds 35
    }
  }
  return ''
}

function Go-ToLine([int]$lineNum) {
  if ($lineNum -le 0) { return }
  [System.Windows.Forms.SendKeys]::SendWait('^g')
  Start-Sleep -Milliseconds 120
  [System.Windows.Forms.SendKeys]::SendWait("$lineNum")
  Start-Sleep -Milliseconds 40
  [System.Windows.Forms.SendKeys]::SendWait('{ENTER}')
  Start-Sleep -Milliseconds 110
}

$act = ($Action + '').Trim().ToLowerInvariant()
$repeat = [Math]::Max(1, [Math]::Min(100, $Count))

switch ($act) {
  'go_to_line' {
    Go-ToLine $Line
    Write-Output "VSCODE_OK:goto_line_$Line"
    exit 0
  }

  'save' {
    [System.Windows.Forms.SendKeys]::SendWait('^s')
    Write-Output 'VSCODE_OK:saved'
    exit 0
  }

  'undo' {
    for ($i = 0; $i -lt $repeat; $i++) {
      [System.Windows.Forms.SendKeys]::SendWait('^z')
      Start-Sleep -Milliseconds 40
    }
    Write-Output "VSCODE_OK:undo_$repeat"
    exit 0
  }

  'redo' {
    for ($i = 0; $i -lt $repeat; $i++) {
      [System.Windows.Forms.SendKeys]::SendWait('^y')
      Start-Sleep -Milliseconds 40
    }
    Write-Output "VSCODE_OK:redo_$repeat"
    exit 0
  }

  'format' {
    [System.Windows.Forms.SendKeys]::SendWait('+%{F}')
    Start-Sleep -Milliseconds 100
    if ($Save) {
      [System.Windows.Forms.SendKeys]::SendWait('^s')
    }
    Write-Output 'VSCODE_OK:formatted'
    exit 0
  }

  'comment_line' {
    Go-ToLine $Line
    [System.Windows.Forms.SendKeys]::SendWait('^/')
    Start-Sleep -Milliseconds 60
    if ($Save) {
      [System.Windows.Forms.SendKeys]::SendWait('^s')
    }
    Write-Output 'VSCODE_OK:toggled_comment'
    exit 0
  }

  { $_ -eq 'delete_line' -or $_ -eq 'delete_lines' } {
    Go-ToLine $Line
    for ($i = 0; $i -lt $repeat; $i++) {
      [System.Windows.Forms.SendKeys]::SendWait('^+k')
      Start-Sleep -Milliseconds 45
    }
    if ($Save) {
      Start-Sleep -Milliseconds 60
      [System.Windows.Forms.SendKeys]::SendWait('^s')
    }
    Write-Output "VSCODE_OK:deleted_${repeat}_lines"
    exit 0
  }

  { $_ -eq 'insert_at_line' -or $_ -eq 'write_code' -or $_ -eq 'write' } {
    if ($Line -gt 0) {
      Go-ToLine $Line
      if ($After) {
        [System.Windows.Forms.SendKeys]::SendWait('{END}')
        Start-Sleep -Milliseconds 35
        [System.Windows.Forms.SendKeys]::SendWait('{ENTER}')
      } else {
        [System.Windows.Forms.SendKeys]::SendWait('{HOME}')
        Start-Sleep -Milliseconds 35
        [System.Windows.Forms.SendKeys]::SendWait('{ENTER}{UP}')
      }
      Start-Sleep -Milliseconds 50
    }
    $prevClip = Get-ClipSafe
    Set-ClipSafe $Text
    Start-Sleep -Milliseconds 70
    [System.Windows.Forms.SendKeys]::SendWait('^v')
    Start-Sleep -Milliseconds 100
    if ($Save) {
      [System.Windows.Forms.SendKeys]::SendWait('^s')
      Start-Sleep -Milliseconds 60
    }
    if ($prevClip) { Set-ClipSafe $prevClip }
    Write-Output 'VSCODE_OK:wrote_code'
    exit 0
  }

  { $_ -eq 'replace_line' -or $_ -eq 'replace_lines' } {
    Go-ToLine $Line
    for ($i = 0; $i -lt $repeat; $i++) {
      [System.Windows.Forms.SendKeys]::SendWait('^+k')
      Start-Sleep -Milliseconds 40
    }
    [System.Windows.Forms.SendKeys]::SendWait('{HOME}{ENTER}{UP}')
    Start-Sleep -Milliseconds 55
    $prevClip = Get-ClipSafe
    Set-ClipSafe $Text
    Start-Sleep -Milliseconds 70
    [System.Windows.Forms.SendKeys]::SendWait('^v')
    Start-Sleep -Milliseconds 100
    if ($Save) {
      [System.Windows.Forms.SendKeys]::SendWait('^s')
      Start-Sleep -Milliseconds 60
    }
    if ($prevClip) { Set-ClipSafe $prevClip }
    Write-Output 'VSCODE_OK:replaced_lines'
    exit 0
  }

  { $_ -eq 'modify_code' -or $_ -eq 'replace_text' } {
    if (-not $FindText) {
      throw 'FindText is required for modify_code.'
    }
    $prevClip = Get-ClipSafe
    try { [System.Windows.Forms.Clipboard]::Clear() } catch {}
    [System.Windows.Forms.SendKeys]::SendWait('^a')
    Start-Sleep -Milliseconds 90
    [System.Windows.Forms.SendKeys]::SendWait('^c')
    Start-Sleep -Milliseconds 160
    $currentCode = Get-ClipSafe
    if (-not $currentCode) {
      throw 'Could not read open VS Code editor content.'
    }
    $escaped = [System.Text.RegularExpressions.Regex]::Escape($FindText)
    $updatedCode = [System.Text.RegularExpressions.Regex]::Replace(
      $currentCode,
      $escaped,
      $ReplaceText
    )
    if ($updatedCode -eq $currentCode) {
      $updatedCode = [System.Text.RegularExpressions.Regex]::Replace(
        $currentCode,
        $escaped,
        $ReplaceText,
        [System.Text.RegularExpressions.RegexOptions]::IgnoreCase
      )
    }
    Set-ClipSafe $updatedCode
    Start-Sleep -Milliseconds 80
    [System.Windows.Forms.SendKeys]::SendWait('^a')
    Start-Sleep -Milliseconds 60
    [System.Windows.Forms.SendKeys]::SendWait('^v')
    Start-Sleep -Milliseconds 110
    if ($Save) {
      [System.Windows.Forms.SendKeys]::SendWait('^s')
      Start-Sleep -Milliseconds 60
    }
    if ($prevClip) { Set-ClipSafe $prevClip }
    Write-Output 'VSCODE_OK:modified_code'
    exit 0
  }

  'replace_all' {
    $prevClip = Get-ClipSafe
    Set-ClipSafe $Text
    Start-Sleep -Milliseconds 70
    [System.Windows.Forms.SendKeys]::SendWait('^a')
    Start-Sleep -Milliseconds 60
    [System.Windows.Forms.SendKeys]::SendWait('^v')
    Start-Sleep -Milliseconds 110
    if ($Save) {
      [System.Windows.Forms.SendKeys]::SendWait('^s')
      Start-Sleep -Milliseconds 60
    }
    if ($prevClip) { Set-ClipSafe $prevClip }
    Write-Output 'VSCODE_OK:replaced_all_code'
    exit 0
  }

  'run_terminal' {
    [System.Windows.Forms.SendKeys]::SendWait('^`')
    Start-Sleep -Milliseconds 260
    if ($Text) {
      $prevClip = Get-ClipSafe
      Set-ClipSafe $Text
      Start-Sleep -Milliseconds 70
      [System.Windows.Forms.SendKeys]::SendWait('^v')
      Start-Sleep -Milliseconds 80
      [System.Windows.Forms.SendKeys]::SendWait('{ENTER}')
      if ($prevClip) { Set-ClipSafe $prevClip }
    }
    Write-Output 'VSCODE_OK:ran_in_terminal'
    exit 0
  }

  default {
    throw "Unsupported VS Code action: $Action"
  }
}

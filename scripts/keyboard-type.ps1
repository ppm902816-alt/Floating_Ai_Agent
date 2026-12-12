param(
  [string]$Text = '',
  [string]$Shortcut = '',
  [switch]$PressEnter
)

$ErrorActionPreference = 'Stop'
Add-Type -AssemblyName System.Windows.Forms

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
    'space'      = ' '
    'ctrl+c'     = '^c'
    'ctrl+v'     = '^v'
    'ctrl+x'     = '^x'
    'ctrl+a'     = '^a'
    'ctrl+z'     = '^z'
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
    [System.Windows.Forms.SendKeys]::SendWait($map[$key])
  } else {
    throw "Unsupported shortcut: $Shortcut"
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

param(
  [Parameter(Mandatory = $true)]
  [string]$Contact,
  [string]$Message = ''
)

$ErrorActionPreference = 'Stop'

Add-Type -AssemblyName UIAutomationClient
Add-Type -AssemblyName UIAutomationTypes
Add-Type -AssemblyName System.Windows.Forms

. (Join-Path $PSScriptRoot 'native-loader.ps1')

function Get-WhatsAppWindowHandle {
  $procs = Get-Process -ErrorAction SilentlyContinue | Where-Object {
    ($_.ProcessName -like '*WhatsApp*' -or $_.MainWindowTitle -like '*WhatsApp*') -and $_.MainWindowHandle -ne 0
  }
  if ($procs) {
    return $procs[0].MainWindowHandle
  }
  return [IntPtr]::Zero
}

function Get-WhatsAppAutomationElement {
  $root = [System.Windows.Automation.AutomationElement]::RootElement
  $cond = New-Object System.Windows.Automation.PropertyCondition(
    [System.Windows.Automation.AutomationElement]::ControlTypeProperty,
    [System.Windows.Automation.ControlType]::Window
  )
  $windows = $root.FindAll([System.Windows.Automation.TreeScope]::Children, $cond)
  foreach ($w in $windows) {
    $name = $w.Current.Name
    if ($name -and $name -like '*WhatsApp*') {
      return $w
    }
  }
  return $null
}

# 1. Ensure WhatsApp Desktop is launched
$appId = '5319275A.WhatsAppDesktop_cv1g1gvanyjgm!App'
try {
  $startApp = Get-StartApps | Where-Object { $_.Name -like '*WhatsApp*' } | Select-Object -First 1
  if ($startApp -and $startApp.AppID) {
    $appId = $startApp.AppID
  }
} catch {}

$hwnd = Get-WhatsAppWindowHandle
if ($hwnd -eq [IntPtr]::Zero) {
  Start-Process 'explorer.exe' "shell:AppsFolder\$appId"
  for ($i = 0; $i -lt 32; $i++) {
    Start-Sleep -Milliseconds 250
    $hwnd = Get-WhatsAppWindowHandle
    if ($hwnd -ne [IntPtr]::Zero) { break }
  }
} else {
  Start-Process 'explorer.exe' "shell:AppsFolder\$appId"
  Start-Sleep -Milliseconds 250
}

if ($hwnd -eq [IntPtr]::Zero) {
  throw 'WhatsApp window did not appear.'
}

# 2. Focus WhatsApp window
[GanpatWinApi]::ForceForeground($hwnd)
Start-Sleep -Milliseconds 400

# 3. Focus Search box (Ctrl+F), clear it, and paste contact name
[System.Windows.Forms.SendKeys]::SendWait('^f')
Start-Sleep -Milliseconds 300
[System.Windows.Forms.SendKeys]::SendWait('^a{BACKSPACE}')
Start-Sleep -Milliseconds 120

[System.Windows.Forms.Clipboard]::SetText($Contact)
Start-Sleep -Milliseconds 80
[System.Windows.Forms.SendKeys]::SendWait('^v')
Start-Sleep -Milliseconds 950

# 4. Try clicking matching contact row via Windows UI Automation
$clicked = $false
try {
  $waWin = Get-WhatsAppAutomationElement
  if ($null -ne $waWin) {
    $listCond = New-Object System.Windows.Automation.PropertyCondition(
      [System.Windows.Automation.AutomationElement]::ControlTypeProperty,
      [System.Windows.Automation.ControlType]::ListItem
    )
    $items = $waWin.FindAll([System.Windows.Automation.TreeScope]::Descendants, $listCond)
    $targetLower = $Contact.ToLowerInvariant()

    $bestItem = $null
    foreach ($item in $items) {
      $itemName = $item.Current.Name
      if ($itemName -and $itemName.ToLowerInvariant().Contains($targetLower)) {
        $rect = $item.Current.BoundingRectangle
        if ($rect.Width -gt 20 -and $rect.Height -gt 15) {
          $bestItem = $item
          break
        }
      }
    }

    if ($null -ne $bestItem) {
      $rect = $bestItem.Current.BoundingRectangle
      $cx = [int]($rect.Left + ($rect.Width * 0.4))
      $cy = [int]($rect.Top + ($rect.Height * 0.5))
      [GanpatWinApi]::ClickAt($cx, $cy)
      $clicked = $true
    }
  }
} catch {}

if (-not $clicked) {
  [System.Windows.Forms.SendKeys]::SendWait('{DOWN}')
  Start-Sleep -Milliseconds 150
  [System.Windows.Forms.SendKeys]::SendWait('{ENTER}')
}

if ($Message -and $Message.Trim().Length -gt 0) {
  Start-Sleep -Milliseconds 350
  [System.Windows.Forms.Clipboard]::SetText($Message.Trim())
  Start-Sleep -Milliseconds 80
  [System.Windows.Forms.SendKeys]::SendWait('^v')
}

Write-Output "OPENED_WHATSAPP_CHAT"

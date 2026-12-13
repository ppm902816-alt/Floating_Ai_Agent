$nativeDll = Join-Path $env:TEMP 'ganpat_native_v2.dll'

if (-not ([System.Management.Automation.PSTypeName]'GanpatWinApi').Type) {
  if (-not (Test-Path -LiteralPath $nativeDll)) {
  $src = @"
using System;
using System.Text;
using System.Runtime.InteropServices;

public static class GanpatWinApi {
  [StructLayout(LayoutKind.Sequential)]
  public struct RECT {
    public int Left;
    public int Top;
    public int Right;
    public int Bottom;
  }

  public delegate bool EnumWindowsProc(IntPtr hWnd, IntPtr lParam);

  [DllImport("user32.dll")]
  public static extern bool SetProcessDPIAware();

  [DllImport("user32.dll")]
  public static extern int GetSystemMetrics(int nIndex);

  [DllImport("user32.dll")]
  public static extern bool ShowWindow(IntPtr hWnd, int nCmdShow);

  [DllImport("user32.dll")]
  public static extern IntPtr GetForegroundWindow();

  [DllImport("user32.dll")]
  public static extern bool SetForegroundWindow(IntPtr hWnd);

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

  [DllImport("user32.dll")]
  public static extern void keybd_event(byte bVk, byte bScan, uint dwFlags, UIntPtr dwExtraInfo);

  [DllImport("user32.dll")]
  public static extern bool SetCursorPos(int X, int Y);

  [DllImport("user32.dll")]
  public static extern void mouse_event(uint dwFlags, int dx, int dy, uint dwData, UIntPtr dwExtraInfo);

  public static void ForceForeground(IntPtr hWnd) {
    keybd_event(0x12, 0, 0, UIntPtr.Zero);
    keybd_event(0x12, 0, 2, UIntPtr.Zero);
    ShowWindow(hWnd, 9);
    SetForegroundWindow(hWnd);
  }

  public static void ClickAt(int x, int y) {
    SetCursorPos(x, y);
    System.Threading.Thread.Sleep(40);
    mouse_event(0x0002, 0, 0, 0, UIntPtr.Zero);
    mouse_event(0x0004, 0, 0, 0, UIntPtr.Zero);
  }

  public static void ScrollWheel(bool horizontal, int notches) {
    uint flag = horizontal ? 0x1000u : 0x0800u;
    int delta = notches * 120;
    mouse_event(flag, 0, 0, unchecked((uint)delta), UIntPtr.Zero);
  }

  public static string GetTopUserWindowTitle(int excludePid) {
    IntPtr fg = GetForegroundWindow();
    if (fg != IntPtr.Zero) {
      uint fgPid = 0;
      GetWindowThreadProcessId(fg, out fgPid);
      if (excludePid <= 0 || fgPid != (uint)excludePid) {
        StringBuilder sb = new StringBuilder(512);
        GetWindowText(fg, sb, sb.Capacity);
        string t = sb.ToString().Trim();
        if (!string.IsNullOrEmpty(t) && t != "G.A.N.P.A.T." && t != "J.A.R.V.I.S.") return t;
      }
    }
    string foundTitle = "";
    EnumWindows(delegate(IntPtr hWnd, IntPtr lParam) {
      if (!IsWindowVisible(hWnd) || IsIconic(hWnd)) return true;
      uint pid = 0;
      GetWindowThreadProcessId(hWnd, out pid);
      if (excludePid > 0 && pid == (uint)excludePid) return true;
      StringBuilder sb = new StringBuilder(512);
      GetWindowText(hWnd, sb, sb.Capacity);
      string t = sb.ToString().Trim();
      if (string.IsNullOrEmpty(t) || t == "G.A.N.P.A.T." || t == "J.A.R.V.I.S." || t == "Program Manager") return true;
      foundTitle = t;
      return false;
    }, IntPtr.Zero);
    return foundTitle;
  }

  public static void EnsureUserWindowFocused(int excludePid) {
    if (excludePid <= 0) return;
    IntPtr fg = GetForegroundWindow();
    if (fg != IntPtr.Zero) {
      uint fgPid = 0;
      GetWindowThreadProcessId(fg, out fgPid);
      if (fgPid != (uint)excludePid) return;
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
          if (w > 280 && h > 220) return r;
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
      if (string.IsNullOrEmpty(title) || title == "G.A.N.P.A.T." || title == "J.A.R.V.I.S." || title == "Program Manager") return true;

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
  try {
    Add-Type -TypeDefinition $src -OutputAssembly $nativeDll
  } catch {
    # Concurrent compile race or file lock fallback
  }
  }

  if (Test-Path -LiteralPath $nativeDll) {
    Add-Type -Path $nativeDll
  }
}

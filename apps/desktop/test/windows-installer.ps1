# Clicks through the Windows installer as a person does, and fails if it stops moving. A silent install would not show that.
param([Parameter(Mandatory)][string]$Installer, [int]$Seconds = 180)
$ErrorActionPreference = 'Stop'
Add-Type @'
using System;
using System.Collections.Generic;
using System.Runtime.InteropServices;
using System.Text;
public static class Window {
  delegate bool Visit(IntPtr window, IntPtr unused);
  [DllImport("user32.dll")] static extern bool EnumWindows(Visit visit, IntPtr unused);
  [DllImport("user32.dll")] static extern bool EnumChildWindows(IntPtr parent, Visit visit, IntPtr unused);
  [DllImport("user32.dll")] static extern uint GetWindowThreadProcessId(IntPtr window, out uint process);
  [DllImport("user32.dll")] static extern bool IsWindowVisible(IntPtr window);
  [DllImport("user32.dll")] static extern bool IsWindowEnabled(IntPtr window);
  [DllImport("user32.dll")] static extern IntPtr GetDlgItem(IntPtr window, int id);
  [DllImport("user32.dll", CharSet = CharSet.Unicode)] static extern int GetClassName(IntPtr window, StringBuilder text, int size);
  [DllImport("user32.dll", CharSet = CharSet.Unicode)] static extern int GetWindowText(IntPtr window, StringBuilder text, int size);
  [DllImport("user32.dll")] static extern IntPtr SendMessageTimeout(IntPtr window, uint message, IntPtr a, IntPtr b, uint flags, uint wait, out IntPtr result);
  [DllImport("user32.dll")] static extern bool PostMessage(IntPtr window, uint message, IntPtr a, IntPtr b);
  static string Class(IntPtr window) { var text = new StringBuilder(64); GetClassName(window, text, 64); return text.ToString(); }
  static string Text(IntPtr window) { var text = new StringBuilder(200); GetWindowText(window, text, 200); return text.ToString(); }
  // Every window of the process, because a message box would be a second one.
  public static IntPtr[] Of(int process) {
    var found = new List<IntPtr>();
    EnumWindows((window, _) => { uint owner; GetWindowThreadProcessId(window, out owner); if (owner == process && IsWindowVisible(window) && Class(window) == "#32770") found.Add(window); return true; }, IntPtr.Zero);
    return found.ToArray();
  }
  public static string Read(IntPtr window) {
    var parts = new List<string>();
    EnumChildWindows(window, (child, _) => {
      if (!IsWindowVisible(child)) return true;
      if (Class(child) == "msctls_progress32") { IntPtr at, top; SendMessageTimeout(child, 0x408, IntPtr.Zero, IntPtr.Zero, 2, 2000, out at); SendMessageTimeout(child, 0x407, IntPtr.Zero, IntPtr.Zero, 2, 2000, out top); parts.Add("progress " + at + " of " + top); }
      else if (Text(child) != "") parts.Add(Text(child));
      return true;
    }, IntPtr.Zero);
    return string.Join(" | ", parts);
  }
  // Button 1 is the one that goes forward on every page.
  public static string Forward(IntPtr window) { var button = GetDlgItem(window, 1); return button != IntPtr.Zero && IsWindowVisible(button) && IsWindowEnabled(button) ? Text(button) : null; }
  public static void Press(IntPtr window) { PostMessage(window, 0x111, (IntPtr)1, GetDlgItem(window, 1)); }
}
'@
$setup = Start-Process $Installer -PassThru
$null = $setup.Handle  # Without this, PowerShell loses the exit code.
$clock = [Diagnostics.Stopwatch]::StartNew()
$shown = ''
while (-not $setup.HasExited) {
  if ($clock.Elapsed.TotalSeconds -gt $Seconds) { $setup.Kill(); throw "The installer did not finish in $Seconds seconds. It last showed: $shown" }
  $windows = [Window]::Of($setup.Id)
  if ($windows.Count -gt 1) { throw "The installer asked something: $(($windows | ForEach-Object { [Window]::Read($_) }) -join ' || ')" }
  if ($windows.Count -eq 1) {
    $text = [Window]::Read($windows[0]) -replace '\s+', ' '
    if ($text -ne $shown) { $shown = $text; '{0,6:n1} s  {1}' -f $clock.Elapsed.TotalSeconds, $text.Substring(0, [Math]::Min(300, $text.Length)) }
    if ([Window]::Forward($windows[0])) { [Window]::Press($windows[0]) }
  }
  Start-Sleep -Milliseconds 500
}
if ($setup.ExitCode -ne 0) { throw "The installer stopped with code $($setup.ExitCode)." }
'Installed in {0:n0} seconds' -f $clock.Elapsed.TotalSeconds

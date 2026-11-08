param(
  [int]$ProcessId = 0,
  [string[]]$ProcessName = @('Ekd5', 'GameViewer*'),
  [switch]$IncludeProcessTree,
  [string]$IncludeCommandLinePattern,
  [int]$PollMilliseconds = 250,
  [int]$DurationSeconds = 0,
  [string]$LogPath,
  [switch]$ListSessions
)

$source = @'
using System;
using System.Runtime.InteropServices;
using System.Collections.Generic;

public static class ProcessAudioSessionMute {
    const uint CLSCTX_ALL = 23;

    [ComImport, Guid("BCDE0395-E52F-467C-8E3D-C4579291692E")]
    class MMDeviceEnumeratorComObject { }

    [ComImport, InterfaceType(ComInterfaceType.InterfaceIsIUnknown), Guid("A95664D2-9614-4F35-A746-DE8DB63617E6")]
    interface IMMDeviceEnumerator {
        int EnumAudioEndpoints(int dataFlow, int stateMask, out IMMDeviceCollection devices);
        int GetDefaultAudioEndpoint(int dataFlow, int role, out IMMDevice endpoint);
        int GetDevice(string id, out IMMDevice device);
        int RegisterEndpointNotificationCallback(IntPtr client);
        int UnregisterEndpointNotificationCallback(IntPtr client);
    }

    [ComImport, InterfaceType(ComInterfaceType.InterfaceIsIUnknown), Guid("0BD7A1BE-7A1A-44DB-8397-CC5392387B5E")]
    interface IMMDeviceCollection {
        int GetCount(out int count);
        int Item(int index, out IMMDevice device);
    }

    [ComImport, InterfaceType(ComInterfaceType.InterfaceIsIUnknown), Guid("D666063F-1587-4E43-81F1-B948E807363F")]
    interface IMMDevice {
        int Activate(ref Guid iid, uint clsCtx, IntPtr activationParams,
            [MarshalAs(UnmanagedType.IUnknown)] out object instance);
        int OpenPropertyStore(uint access, out IntPtr store);
        int GetId([MarshalAs(UnmanagedType.LPWStr)] out string id);
        int GetState(out uint state);
    }

    [ComImport, InterfaceType(ComInterfaceType.InterfaceIsIUnknown), Guid("77AA99A0-1BD6-484F-8BC7-2C654C9A9B6F")]
    interface IAudioSessionManager2 {
        int GetAudioSessionControl(IntPtr sessionGuid, uint streamFlags, out IntPtr sessionControl);
        int GetSimpleAudioVolume(IntPtr sessionGuid, uint streamFlags, out IntPtr simpleVolume);
        int GetSessionEnumerator(out IAudioSessionEnumerator sessionEnumerator);
        int RegisterSessionNotification(IntPtr notification);
        int UnregisterSessionNotification(IntPtr notification);
        int RegisterDuckNotification(string sessionId, IntPtr notification);
        int UnregisterDuckNotification(IntPtr notification);
    }

    [ComImport, InterfaceType(ComInterfaceType.InterfaceIsIUnknown), Guid("E2F5BB11-0570-40CA-ACDD-3AA01277DEE8")]
    interface IAudioSessionEnumerator {
        int GetCount(out int count);
        int GetSession(int index, out IAudioSessionControl session);
    }

    [ComImport, InterfaceType(ComInterfaceType.InterfaceIsIUnknown), Guid("F4B1A599-7266-4319-A8CA-E70ACB11E8CD")]
    interface IAudioSessionControl {
        int GetState(out int state);
        int GetDisplayName([MarshalAs(UnmanagedType.LPWStr)] out string name);
        int SetDisplayName([MarshalAs(UnmanagedType.LPWStr)] string name, IntPtr eventContext);
        int GetIconPath([MarshalAs(UnmanagedType.LPWStr)] out string path);
        int SetIconPath([MarshalAs(UnmanagedType.LPWStr)] string path, IntPtr eventContext);
        int GetGroupingParam(out Guid groupingParam);
        int SetGroupingParam(ref Guid groupingParam, IntPtr eventContext);
        int RegisterAudioSessionNotification(IntPtr client);
        int UnregisterAudioSessionNotification(IntPtr client);
    }

    [ComImport, InterfaceType(ComInterfaceType.InterfaceIsIUnknown), Guid("BFB7FF88-7239-4FC9-8FA2-07C950BE9C6D")]
    interface IAudioSessionControl2 {
        int GetState(out int state);
        int GetDisplayName([MarshalAs(UnmanagedType.LPWStr)] out string name);
        int SetDisplayName([MarshalAs(UnmanagedType.LPWStr)] string name, IntPtr eventContext);
        int GetIconPath([MarshalAs(UnmanagedType.LPWStr)] out string path);
        int SetIconPath([MarshalAs(UnmanagedType.LPWStr)] string path, IntPtr eventContext);
        int GetGroupingParam(out Guid groupingParam);
        int SetGroupingParam(ref Guid groupingParam, IntPtr eventContext);
        int RegisterAudioSessionNotification(IntPtr client);
        int UnregisterAudioSessionNotification(IntPtr client);
        int GetSessionIdentifier([MarshalAs(UnmanagedType.LPWStr)] out string id);
        int GetSessionInstanceIdentifier([MarshalAs(UnmanagedType.LPWStr)] out string id);
        int GetProcessId(out uint processId);
        int IsSystemSoundsSession();
        int SetDuckingPreference(bool optOut);
    }

    [ComImport, InterfaceType(ComInterfaceType.InterfaceIsIUnknown), Guid("87CE5498-68D6-44E5-9215-6DA47EF883D8")]
    interface ISimpleAudioVolume {
        int SetMasterVolume(float level, ref Guid eventContext);
        int GetMasterVolume(out float level);
        int SetMute(bool mute, ref Guid eventContext);
        int GetMute(out bool mute);
    }

    [ComImport, InterfaceType(ComInterfaceType.InterfaceIsIUnknown), Guid("C02216F6-8C67-4B5B-9D00-D008E73E0064")]
    interface IAudioMeterInformation {
        int GetPeakValue(out float peak);
        int GetMeteringChannelCount(out int channelCount);
        int GetChannelsPeakValues(int channelCount, [Out] float[] peakValues);
        int QueryHardwareSupport(out uint hardwareSupportMask);
    }

    public static int SetMute(int targetProcessId, bool mute) {
        var enumerator = (IMMDeviceEnumerator)new MMDeviceEnumeratorComObject();
        IMMDeviceCollection endpoints;
        Marshal.ThrowExceptionForHR(enumerator.EnumAudioEndpoints(0, 1, out endpoints));
        int endpointCount;
        Marshal.ThrowExceptionForHR(endpoints.GetCount(out endpointCount));
        int matched = 0;
        for (var endpointIndex = 0; endpointIndex < endpointCount; endpointIndex++) {
            IMMDevice endpoint;
            Marshal.ThrowExceptionForHR(endpoints.Item(endpointIndex, out endpoint));
            var managerIid = typeof(IAudioSessionManager2).GUID;
            object managerObject;
            Marshal.ThrowExceptionForHR(endpoint.Activate(ref managerIid, CLSCTX_ALL, IntPtr.Zero, out managerObject));
            var manager = (IAudioSessionManager2)managerObject;
            IAudioSessionEnumerator sessions;
            Marshal.ThrowExceptionForHR(manager.GetSessionEnumerator(out sessions));
            int count;
            Marshal.ThrowExceptionForHR(sessions.GetCount(out count));
            for (var index = 0; index < count; index++) {
                IAudioSessionControl control;
                Marshal.ThrowExceptionForHR(sessions.GetSession(index, out control));
                var control2 = control as IAudioSessionControl2;
                if (control2 == null) continue;
                uint owner;
                Marshal.ThrowExceptionForHR(control2.GetProcessId(out owner));
                if (owner != (uint)targetProcessId) continue;
                var volume = control as ISimpleAudioVolume;
                if (volume == null) continue;
                var context = Guid.NewGuid();
                if (mute) {
                    Marshal.ThrowExceptionForHR(volume.SetMasterVolume(0f, ref context));
                }
                Marshal.ThrowExceptionForHR(volume.SetMute(mute, ref context));
                if (mute) {
                    bool actualMute;
                    float actualVolume;
                    Marshal.ThrowExceptionForHR(volume.GetMute(out actualMute));
                    Marshal.ThrowExceptionForHR(volume.GetMasterVolume(out actualVolume));
                    if (!actualMute || actualVolume > 0.0001f) {
                        throw new InvalidOperationException(
                            "Audio session readback did not confirm mute");
                    }
                }
                matched++;
            }
        }
        return matched;
    }

    public static string[] ListSessions() {
        var output = new List<string>();
        var enumerator = (IMMDeviceEnumerator)new MMDeviceEnumeratorComObject();
        IMMDeviceCollection endpoints;
        Marshal.ThrowExceptionForHR(enumerator.EnumAudioEndpoints(0, 1, out endpoints));
        int endpointCount;
        Marshal.ThrowExceptionForHR(endpoints.GetCount(out endpointCount));
        for (var endpointIndex = 0; endpointIndex < endpointCount; endpointIndex++) {
            IMMDevice endpoint;
            Marshal.ThrowExceptionForHR(endpoints.Item(endpointIndex, out endpoint));
            string endpointId;
            Marshal.ThrowExceptionForHR(endpoint.GetId(out endpointId));
            var managerIid = typeof(IAudioSessionManager2).GUID;
            object managerObject;
            Marshal.ThrowExceptionForHR(endpoint.Activate(ref managerIid, CLSCTX_ALL, IntPtr.Zero, out managerObject));
            var manager = (IAudioSessionManager2)managerObject;
            IAudioSessionEnumerator sessions;
            Marshal.ThrowExceptionForHR(manager.GetSessionEnumerator(out sessions));
            int count;
            Marshal.ThrowExceptionForHR(sessions.GetCount(out count));
            for (var index = 0; index < count; index++) {
                IAudioSessionControl control;
                Marshal.ThrowExceptionForHR(sessions.GetSession(index, out control));
                var control2 = control as IAudioSessionControl2;
                if (control2 == null) continue;
                uint owner;
                Marshal.ThrowExceptionForHR(control2.GetProcessId(out owner));
                int state;
                Marshal.ThrowExceptionForHR(control.GetState(out state));
                bool mute = false;
                float volume = -1f;
                float peak = -1f;
                var simpleVolume = control as ISimpleAudioVolume;
                if (simpleVolume != null) {
                    Marshal.ThrowExceptionForHR(simpleVolume.GetMute(out mute));
                    Marshal.ThrowExceptionForHR(simpleVolume.GetMasterVolume(out volume));
                }
                var meter = control as IAudioMeterInformation;
                if (meter != null) {
                    Marshal.ThrowExceptionForHR(meter.GetPeakValue(out peak));
                }
                var processName = System.Diagnostics.Process.GetProcessById((int)owner).ProcessName;
                output.Add("endpoint=" + endpointId + " pid=" + owner + " process=" + processName + " state=" + state + " mute=" + mute + " volume=" + volume + " peak=" + peak);
            }
        }
        return output.ToArray();
    }
}
'@

Add-Type -TypeDefinition $source -Language CSharp

if ($ListSessions) {
  [ProcessAudioSessionMute]::ListSessions()
  return
}

if ($ProcessId -le 0 -and ($null -eq $ProcessName -or $ProcessName.Count -eq 0)) {
  throw 'Specify either -ProcessId or -ProcessName.'
}

$deadline = if ($DurationSeconds -gt 0) {
  (Get-Date).AddSeconds($DurationSeconds)
} else {
  $null
}
$lastStatus = $null
$errorLogged = $false

function Get-TargetProcessIds {
  $processes = @(Get-CimInstance Win32_Process |
    Select-Object ProcessId,ParentProcessId,CommandLine)
  $roots = if ($ProcessId -gt 0) {
    @(Get-Process -Id $ProcessId -ErrorAction SilentlyContinue |
      Select-Object -ExpandProperty Id)
  } else {
    @(Get-Process -Name $ProcessName -ErrorAction SilentlyContinue |
      Select-Object -ExpandProperty Id)
  }

  $targetIds = [System.Collections.Generic.HashSet[int]]::new()
  foreach ($rootId in $roots) {
    [void]$targetIds.Add([int]$rootId)
  }
  if ($IncludeProcessTree -and $targetIds.Count -gt 0) {
    $added = $true
    while ($added) {
      $added = $false
      foreach ($process in $processes) {
        if ($targetIds.Contains([int]$process.ParentProcessId) -and
            -not $targetIds.Contains([int]$process.ProcessId)) {
          [void]$targetIds.Add([int]$process.ProcessId)
          $added = $true
        }
      }
    }
  }
  if ($IncludeCommandLinePattern) {
    foreach ($process in $processes) {
      if ([int]$process.ProcessId -ne $PID -and
          $process.CommandLine -match $IncludeCommandLinePattern) {
        [void]$targetIds.Add([int]$process.ProcessId)
      }
    }
  }
  return @($targetIds)
}

while ($null -eq $deadline -or (Get-Date) -lt $deadline) {
  $targetIds = @(Get-TargetProcessIds)
  if ($targetIds.Count -eq 0) {
    if ($ProcessId -gt 0) { break }
    $lastStatus = 'waiting'
    Start-Sleep -Milliseconds $PollMilliseconds
    continue
  }

  $statuses = @()
  $mutedSessions = 0
  foreach ($targetId in $targetIds) {
    try {
      $matched = [ProcessAudioSessionMute]::SetMute($targetId, $true)
      $mutedSessions += $matched
      $statuses += ('{0}:{1}' -f $targetId, $matched)
    } catch {
      # The process can exit between enumeration and activation.
      if (-not $errorLogged -and $LogPath) {
        Add-Content -LiteralPath $LogPath -Value ("{0} pid={1} error={2}" -f
          (Get-Date -Format o), $targetId, $_.Exception.Message)
        $errorLogged = $true
      }
    }
  }

  $status = if ($ProcessId -gt 0) {
    [string]$mutedSessions
  } else {
    $statuses -join ','
  }
  if ($status -ne $lastStatus -and $LogPath) {
    Add-Content -LiteralPath $LogPath -Value ("{0} matched={1}" -f
      (Get-Date -Format o), $status)
  }
  $lastStatus = $status
  Start-Sleep -Milliseconds $PollMilliseconds
}

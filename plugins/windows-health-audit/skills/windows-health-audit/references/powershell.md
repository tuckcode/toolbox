# Read-only PowerShell field guide

Run relevant blocks in Windows PowerShell on the affected PC. Each block writes to the console. Inspect errors as well as successful rows. Keep full messages on the PC and share only relevant redacted excerpts. Built-in graphical alternatives include System Information (msinfo32), Event Viewer (eventvwr.msc), Reliability Monitor (perfmon /rel), Device Manager and Task Manager.

## 1. Inventory

```powershell
Get-Date -Format o
Get-TimeZone | Select-Object Id
Get-CimInstance Win32_OperatingSystem | Select-Object Caption, Version, BuildNumber, LastBootUpTime
Get-CimInstance Win32_ComputerSystem | Select-Object Manufacturer, Model, SystemSKUNumber, TotalPhysicalMemory
Get-CimInstance Win32_Processor | Select-Object Name, NumberOfCores
Get-CimInstance Win32_VideoController | Select-Object Name, DriverVersion
Get-CimInstance Win32_PhysicalMemory | Select-Object Capacity, ConfiguredClockSpeed
Get-NetAdapter | Select-Object InterfaceDescription, Status, LinkSpeed
Get-CimInstance Win32_DiskDrive | Select-Object Model, Size, FirmwareRevision
```

## 2. Events and reliability

Set the window on the affected PC. For a known incident use its local date/time and start with ten minutes on either side. Widen for delayed reports. Run the initialization again when changing the window.

```powershell
$end = Get-Date
$start = $end.AddDays(-7)
foreach ($log in 'System','Application') {
    Get-WinEvent -FilterHashtable @{LogName=$log; StartTime=$start; EndTime=$end; Level=1,2,3} -MaxEvents 150 |
        Select-Object @{n='Time';e={$_.TimeCreated.ToString('o')}}, LogName, ProviderName, Id, RecordId
}
Get-CimInstance Win32_ReliabilityRecords -Filter ("TimeGenerated >= '{0}'" -f ([Management.ManagementDateTimeConverter]::ToDmtfDateTime($start))) |
    Where-Object { $_.TimeGenerated -le $end } |
    Sort-Object TimeGenerated -Descending | Select-Object -First 100 TimeGenerated, SourceName, EventIdentifier, ProductName
```

The first query caps each log and excludes informational events. Use the provider query below for shutdown requests, memory test results and hardware reports at any level. Inspect a specific record's message locally by substituting its log and record number in the last line. If Reliability Monitor is empty or unavailable, report the gap. An empty successful query and a permissions error have different meanings.

```powershell
foreach ($source in 'User32','Microsoft-Windows-WHEA-Logger','Microsoft-Windows-MemoryDiagnostics-Results','Microsoft-Windows-WER-SystemErrorReporting') {
    Get-WinEvent -FilterHashtable @{LogName='System'; ProviderName=$source; StartTime=$start; EndTime=$end} -MaxEvents 30 |
        Select-Object TimeCreated, ProviderName, Id, RecordId
}
# Example lookup using an observed System record number
# Get-WinEvent -LogName System -FilterXPath '*[System[EventRecordID=12345]]' | Select-Object TimeCreated, ProviderName, Id, Message
```

## 3. Connectivity

Replace the reserved example hostname with the affected service's public hostname. Repeat for a known-working comparison host. Use a bare hostname, no private URLs or tokens. These are outbound requests. Run probes in the user's normal network context.

```powershell
$serviceHost = 'example.org'
Get-Date -Format o
Resolve-DnsName -Name $serviceHost -DnsOnly | Select-Object Name, Type, IPAddress
Test-NetConnection -ComputerName $serviceHost -Port 443 | Select-Object ComputerName, InterfaceAlias, TcpTestSucceeded
curl.exe --disable --head --silent --show-error --output NUL --max-time 12 --write-out 'HTTP=%{http_code} TLS_verify=%{ssl_verify_result} TLS_seconds=%{time_appconnect} total_seconds=%{time_total}\n' "https://$serviceHost/"
$LASTEXITCODE
```

Interpret the curl error/exit code together with the timings. HTTP 000 means no HTTP status was received. A zero verification field alone cannot establish a completed handshake. Keep certificate verification enabled. If curl is absent, open the public HTTPS page normally and record any certificate or HTTP error. A proxy, DNS filtering or different app networking stack can change the path. If loss is suspected, a short `ping.exe -n 5` to an intended responsive host can sample ICMP. A silent host may simply filter ICMP.

## 4. Firmware identity

```powershell
Get-CimInstance Win32_BaseBoard | Select-Object Manufacturer, Product, Version
Get-CimInstance Win32_BIOS | Select-Object Manufacturer, SMBIOSBIOSVersion, ReleaseDate
```

Pair this with the OEM system model from stage 1. Check component firmware through an existing read-only vendor status view when available. A firmware-class device driver version may differ from the firmware actually running.

## 5. Hardware health

```powershell
Get-Volume | Where-Object DriveLetter | Select-Object DriveLetter, HealthStatus, SizeRemaining, Size
$disks = Get-PhysicalDisk
$disks | Select-Object DeviceId, FriendlyName, MediaType, HealthStatus, OperationalStatus
foreach ($disk in $disks) {
    $disk | Get-StorageReliabilityCounter |
        Select-Object DeviceId, Temperature, Wear, ReadErrorsUncorrected, WriteErrorsUncorrected, PowerOnHours
}
```

Record unsupported counters per disk. Temperature here refers to storage. For CPU/GPU use a labeled sensor reading if available. Use the stage 2 provider history for WHEA and previous memory checks. Scheduling a new boot-time memory test requires approval.

## 6. Drivers and software

```powershell
Get-CimInstance Win32_PnPEntity -Filter 'ConfigManagerErrorCode > 0' | Select-Object Name, ConfigManagerErrorCode
Get-CimInstance Win32_PnPSignedDriver |
    Where-Object { $_.DeviceClass -in 'DISPLAY','NET','SCSIADAPTER' } |
    Select-Object DeviceName, DriverProviderName, DriverVersion, DriverDate
Get-CimInstance Win32_StartupCommand | Select-Object -ExpandProperty Name -Unique
Get-CimInstance Win32_Service -Filter "State='Running'" | Select-Object -ExpandProperty DisplayName
```

Filter service and startup results locally to components relevant to the failure. Check Windows Security's provider view for registered security products. For a suspected app use Installed apps or its About dialog to confirm the version. Avoid Win32_Product enumeration because it can initiate installer consistency checks.

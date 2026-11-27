#Requires -Version 5.1
# Local queries only. Each section can succeed independently.
[CmdletBinding()]
param()
$ErrorActionPreference = 'Stop'

function Show-Section([string]$Title, [scriptblock]$Query) {
    "## $Title"
    try {
        $rows = @(& $Query)
        if ($rows.Count) {
            ($rows | Format-Table -AutoSize | Out-String -Width 180).TrimEnd()
        } else {
            'No rows returned.'
        }
    } catch {
        "Unavailable ($($_.CategoryInfo.Category))."
    }
}

"Snapshot $(Get-Date -Format o)"
Show-Section 'Windows' {
    Get-CimInstance Win32_OperatingSystem -Property Caption,BuildNumber,LastBootUpTime |
        Select-Object Caption, BuildNumber, LastBootUpTime
}
Show-Section 'Hardware' {
    Get-CimInstance Win32_ComputerSystem -Property Manufacturer,Model,TotalPhysicalMemory |
        Select-Object Manufacturer, Model, @{n='RAM_GiB';e={[math]::Round($_.TotalPhysicalMemory / 1GB, 1)}}
}
Show-Section 'Graphics' {
    Get-CimInstance Win32_VideoController -Property Name,DriverVersion | Select-Object Name, DriverVersion
}
Show-Section 'BIOS' {
    Get-CimInstance Win32_BIOS -Property SMBIOSBIOSVersion,ReleaseDate | Select-Object SMBIOSBIOSVersion, ReleaseDate
}
Show-Section 'Fixed volumes' {
    Get-CimInstance Win32_LogicalDisk -Filter 'DriveType=3' -Property DeviceID,FreeSpace,Size |
        Select-Object DeviceID, @{n='Free_GiB';e={[math]::Round($_.FreeSpace / 1GB, 1)}},
            @{n='Size_GiB';e={[math]::Round($_.Size / 1GB, 1)}}
}
Show-Section 'Storage health reported by Windows' {
    Get-PhysicalDisk | Select-Object MediaType, HealthStatus, OperationalStatus
}
Show-Section 'Network adapters' {
    Get-NetAdapter | Select-Object InterfaceDescription, Status, LinkSpeed
}

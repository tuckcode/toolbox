#Requires -Version 5.1
# Filters inside the Windows Event Log service. Omits event messages and payloads.
[CmdletBinding()]
param(
    [datetime]$End = (Get-Date),
    [ValidateRange(1, 10080)][int]$Minutes = 10080,
    [ValidateRange(1, 150)][int]$Limit = 30
)
$start = $End.AddMinutes(-$Minutes)
"Local window $($start.ToString('o')) through $($End.ToString('o'))"
foreach ($log in 'System','Application') {
    "## $log (critical, error and warning)"
    try {
        $filter = @{LogName=$log; StartTime=$start; EndTime=$End; Level=1,2,3}
        $events = @(Get-WinEvent -FilterHashtable $filter -MaxEvents ($Limit + 1) -ErrorAction Stop)
        if ($events.Count -gt $Limit) { "Capped at the newest $Limit rows." }
        $events | Select-Object -First $Limit | ForEach-Object {
            '{0} | {1} | event {2} | record {3}' -f $_.TimeCreated.ToString('o'), $_.ProviderName, $_.Id, $_.RecordId
        }
    } catch {
        if ($_.FullyQualifiedErrorId -like 'NoMatchingEventsFound*') { 'No matching records.' }
        else { "Unavailable ($($_.CategoryInfo.Category))." }
    }
}

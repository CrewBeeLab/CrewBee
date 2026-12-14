# Read-only metadata discovery. Does not read config, credentials or private app databases.
$kimiCommands = @(Get-Command kimi -ErrorAction SilentlyContinue | ForEach-Object { @{ name = $_.Name; path = $_.Source } })
$kimiProcesses = @(Get-Process -ErrorAction SilentlyContinue | Where-Object ProcessName -Like '*kimi*' | ForEach-Object { @{ name = $_.ProcessName; path = $_.Path } })
$kimiApps = @(foreach ($kimiKey in @('HKCU:\Software\Microsoft\Windows\CurrentVersion\Uninstall\*', 'HKLM:\Software\Microsoft\Windows\CurrentVersion\Uninstall\*', 'HKLM:\Software\WOW6432Node\Microsoft\Windows\CurrentVersion\Uninstall\*')) {
    Get-ItemProperty $kimiKey -ErrorAction SilentlyContinue | Where-Object DisplayName -Like '*Kimi*' | ForEach-Object { @{ name = $_.DisplayName; version = $_.DisplayVersion; path = $_.InstallLocation; displayIcon = $_.DisplayIcon } }
})
$kimiExtensions = @(Get-ChildItem (Join-Path $env:USERPROFILE '.vscode/extensions') -Directory -ErrorAction SilentlyContinue | Where-Object Name -Like '*kimi*' | ForEach-Object { @{ name = $_.Name; path = $_.FullName } })
$kimiCandidateRoots = @((Join-Path $env:USERPROFILE '.local/bin'), (Join-Path $env:LOCALAPPDATA 'Programs'), (Join-Path $env:APPDATA 'npm'))
$kimiCandidates = @(foreach ($kimiCandidateRoot in $kimiCandidateRoots) {
    Get-ChildItem -LiteralPath $kimiCandidateRoot -ErrorAction SilentlyContinue | Where-Object Name -Like '*kimi*' | ForEach-Object { @{ name = $_.Name; path = $_.FullName } }
})
[ordered]@{ kind = 'bounded-host-metadata-probe'; commands = $kimiCommands; processes = $kimiProcesses; installedApps = $kimiApps; vscodeExtensions = $kimiExtensions; candidateEntries = $kimiCandidates; credentialsRead = $false; downloadsAttempted = 0 } | ConvertTo-Json -Depth 5

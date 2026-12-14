# Local: pass the absolute path to an existing official CLI. CI downloads one pinned binary.
param([string]$CodexBinary)
$ErrorActionPreference = 'Stop'
$PSNativeCommandUseErrorActionPreference = $true
Set-Location (Resolve-Path (Join-Path $PSScriptRoot '../../..'))
if ($env:GITHUB_ACTIONS -eq 'true' -and $env:GITHUB_EVENT_NAME -eq 'pull_request') {
    $parents = git show -s --format=%P HEAD
    if ($parents -ne "$env:EXPECTED_BASE $env:EXPECTED_HEAD") { throw 'Unexpected PR integration commit' }
}
if (-not $CodexBinary) {
    if ($env:GITHUB_ACTIONS -ne 'true') { throw 'Specify -CodexBinary for local verification' }
    $CodexBinary = Join-Path $env:RUNNER_TEMP 'codex.exe'
    Invoke-WebRequest 'https://github.com/openai/codex/releases/download/rust-v0.177.4/codex-x86_64-pc-windows-msvc.exe' -OutFile $CodexBinary
    if ((Get-FileHash -LiteralPath $CodexBinary).Hash -ne 'a7e945068d6eee4c2f6ffbaf0e7532fb1f2fbee787f87c967c0303d81a19b03b') { throw 'CLI hash mismatch' }
}
$artifacts = 'integrations/codex/.artifacts'
$compiler = node -p "require.resolve('typescript/bin/tsc')"
node $compiler --noEmit -p integrations/codex/tsconfig.json
node scripts/harnesses/codex/pack.mjs
node --test 'tests/harnesses/codex/*.test.mjs'
$release = Get-ChildItem "$artifacts/releases" -Directory | Sort-Object LastWriteTime -Descending | Select-Object -First 1
node scripts/harnesses/codex/plugin-probe.mjs $CodexBinary $release.Name
$receipt = Get-ChildItem "$artifacts/p-*/report.json" | Sort-Object LastWriteTime -Descending | Select-Object -First 1
$probe = Get-Content -LiteralPath $receipt.FullName -Raw | ConvertFrom-Json
$pack = Get-Content -LiteralPath (Join-Path $release.FullName 'pack-report.json') -Raw | ConvertFrom-Json
if ($probe.host -ne 'codex-cli 0.177.4' -or !$probe.activation.promptAfter -or $probe.activation.otherProject -or $probe.modelCalls -ne 0) {
    throw 'Missing isolated CLI evidence'
}
if ($probe.zipSha256 -ne $pack.sha256."crewbee-local-$($pack.version).zip") { throw 'Probe input mismatch' }
if ($env:GITHUB_ACTIONS -eq 'true') {
    $target = New-Item -ItemType Directory -Path "$artifacts/upload"
    foreach ($name in @("crewbee-local-$($pack.version).zip", "crewbee-skills-$($pack.version).zip", "crewbee-codex-$($pack.version).tgz")) {
        $file = Join-Path $release.FullName $name
        if ((Get-FileHash -LiteralPath $file).Hash -ne $pack.sha256.$name) { throw 'Artifact mismatch' }
        Copy-Item -LiteralPath $file -Destination $target
    }
    Copy-Item -LiteralPath (Join-Path $release.FullName 'SHA256SUMS'), $receipt.FullName -Destination $target
    Set-Content -Path (Join-Path $target 'commit.txt') -Value $env:GITHUB_SHA
    if ($parents) { Set-Content -Path (Join-Path $target 'parents.txt') -Value $parents }
}

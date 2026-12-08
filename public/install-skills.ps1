# AI Skills One-Line Importer (Configure $BaseUrl to your deployed domain)
$ErrorActionPreference = "Stop"
[Net.ServicePointManager]::SecurityProtocol = [Net.SecurityProtocolType]::Tls12
$BaseUrl = if ($env:SKILLS_HUB_URL) { $env:SKILLS_HUB_URL } else { "https://skills.example.com" }
$Tmp = Join-Path $env:TEMP ("ai-skills-" + [Guid]::NewGuid().ToString("N").Substring(0, 8))
New-Item -ItemType Directory -Path $Tmp -Force | Out-Null
$Zip = Join-Path $Tmp "bundle.zip"
$Stage = Join-Path $Tmp "stage"
Invoke-WebRequest -Uri "$BaseUrl/packages/bundles/cc-switch-core-31.zip" -OutFile $Zip -UseBasicParsing
Expand-Archive -Path $Zip -DestinationPath $Stage -Force
@("$HOME\.cc-switch\skills", "$HOME\.codex\skills", "$HOME\.gemini\config\skills", "$HOME\.claude\skills") | ForEach-Object {
  New-Item -ItemType Directory -Path $_ -Force | Out-Null
  Copy-Item -Path "$Stage\*" -Destination $_ -Recurse -Force
}
Remove-Item $Tmp -Recurse -Force -ErrorAction SilentlyContinue
Write-Host ">>> AI Skills imported successfully!" -ForegroundColor Green
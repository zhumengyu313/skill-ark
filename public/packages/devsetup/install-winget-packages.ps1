# Open-Source Windows Dev Environment Batch Installer (WinGet)
$ErrorActionPreference = "Continue"
$DefaultPackages = @(
  @{ Name = "Git"; Id = "Git.Git"; Source = "winget" }
  @{ Name = "Node.js LTS"; Id = "OpenJS.NodeJS.LTS"; Source = "winget" }
  @{ Name = "Python 3.13"; Id = "Python.Python.3.13"; Source = "winget" }
  @{ Name = "Visual Studio Code"; Id = "Microsoft.VisualStudioCode"; Source = "winget" }
  @{ Name = "Codex Desktop"; Id = "9PLM9XGG6VKS"; Source = "msstore" }
  @{ Name = "Antigravity IDE"; Id = "Google.AntigravityIDE"; Source = "winget" }
  @{ Name = "CC Switch"; Id = "farion1231.CC-Switch"; Source = "winget" }
  @{ Name = "DBeaver Community"; Id = "dbeaver.dbeaver"; Source = "winget" }
  @{ Name = "Google Chrome"; Id = "Google.Chrome"; Source = "winget" }
  @{ Name = "7-Zip"; Id = "7zip.7zip"; Source = "winget" }
)
foreach ($pkg in $DefaultPackages) {
  Write-Host ">>> Installing $($pkg.Name) ($($pkg.Id))..." -ForegroundColor Cyan
  winget install --exact --id $pkg.Id --source $pkg.Source --no-upgrade --accept-package-agreements --accept-source-agreements
}
Write-Host ">>> 装机队列执行完成！" -ForegroundColor Green
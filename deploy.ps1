# deploy.ps1
# Creates or updates the game on Azure App Service. Safe to run again: players and scores are kept.
param(
    [Parameter(Mandatory)] [string] $AppName,
    [Parameter(Mandatory)] [string] $Subscription,
    [string] $ResourceGroup = 'reindeer-crossing-rg',
    [string] $Location = 'eastus2',
    [string] $Sku = 'B1'
)
$ErrorActionPreference = 'Stop'
$PSNativeCommandUseErrorActionPreference = $true
$sub = @('--subscription', $Subscription)
$plan = "$AppName-plan"

if ((az group exists -n $ResourceGroup @sub) -ne 'true') {
    Write-Host "Creating resource group $ResourceGroup"
    az group create -n $ResourceGroup -l $Location @sub -o none
}
if (-not (az appservice plan list -g $ResourceGroup @sub --query "[?name=='$plan'].name" -o tsv)) {
    Write-Host "Creating $Sku plan"
    az appservice plan create -n $plan -g $ResourceGroup -l $Location --is-linux --sku $Sku @sub -o none
}
if (-not (az webapp list -g $ResourceGroup @sub --query "[?name=='$AppName'].name" -o tsv)) {
    Write-Host "Creating web app $AppName"
    az webapp create -n $AppName -g $ResourceGroup -p $plan --runtime 'NODE:24-lts' @sub -o none
}
az webapp config set -n $AppName -g $ResourceGroup --min-tls-version 1.2 --ftps-state Disabled --http20-enabled true @sub -o none
az webapp update -n $AppName -g $ResourceGroup --https-only true @sub -o none

# The password is only made once. It lives in the app's settings and in a local file that git ignores.
$hasPassword = az webapp config appsettings list -n $AppName -g $ResourceGroup @sub --query "[?name=='ADMIN_PASSWORD'].name" -o tsv
if (-not $hasPassword) {
    $bytes = [byte[]]::new(12)
    [Security.Cryptography.RandomNumberGenerator]::Fill($bytes)
    $password = 'Sleigh-' + ([Convert]::ToHexString($bytes).ToLower() -replace '(.{6})(?!$)', '$1-')
    Set-Content -Path "$PSScriptRoot/admin-password.txt" -Value $password -NoNewline
    az webapp config appsettings set -n $AppName -g $ResourceGroup --settings "ADMIN_PASSWORD=$password" 'SCM_DO_BUILD_DURING_DEPLOYMENT=false' @sub -o none
    Write-Host 'Admin password written to admin-password.txt'
}

$zip = Join-Path ([IO.Path]::GetTempPath()) "$AppName.zip"
Compress-Archive -Path "$PSScriptRoot/server.js", "$PSScriptRoot/package.json", "$PSScriptRoot/public" -DestinationPath $zip -Force
Write-Host 'Uploading the game'
# Sent straight to the app's upload service, because 'az webapp deploy' failed on this app again and again.
$scm = az webapp show -n $AppName -g $ResourceGroup @sub --query "hostNameSslStates[?hostType=='Repository'].name | [0]" -o tsv
$headers = @{ Authorization = "Bearer $(az account get-access-token @sub --query accessToken -o tsv)" }
$before = try { (Invoke-RestMethod "https://$scm/api/deployments/latest" -Headers $headers -TimeoutSec 60).id } catch { $null }
Invoke-RestMethod "https://$scm/api/publish?type=zip&async=true" -Method Post -Headers $headers -InFile $zip -ContentType 'application/zip' -TimeoutSec 300 | Out-Null
$done = $false
foreach ($try in 1..60) {
    Start-Sleep -Seconds 3
    $now = try { Invoke-RestMethod "https://$scm/api/deployments/latest" -Headers $headers -TimeoutSec 30 } catch { $null }
    if (-not $now -or $now.id -eq $before -or -not $now.complete) { continue }
    if ($now.status -ne 4) { throw "Azure could not install the upload: $($now.status_text)" }
    $done = $true
    break
}
if (-not $done) { throw 'Azure did not finish installing the upload in time.' }
# Set after the upload: on a new app, starting before the code is there crash-loops and blocks the upload.
$alwaysOn = if ($Sku -in 'F1', 'D1') { 'false' } else { 'true' }
az webapp config set -n $AppName -g $ResourceGroup --startup-file 'node server.js' --always-on $alwaysOn @sub -o none
Write-Host "Ready: https://$(az webapp show -n $AppName -g $ResourceGroup @sub --query defaultHostName -o tsv)"

# deploy.ps1
# Creates or updates the game on Azure App Service. Safe to run again: players and scores are kept.
param(
    [Parameter(Mandatory)] [string] $AppName,
    [Parameter(Mandatory)] [string] $Subscription,
    [string] $ResourceGroup = 'reindeer-crossing-rg',
    [string] $Location = 'eastus2',
    [string] $Sku = 'F1'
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
az webapp config set -n $AppName -g $ResourceGroup --startup-file 'node server.js' --min-tls-version 1.2 --ftps-state Disabled --http20-enabled true @sub -o none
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
az webapp deploy -n $AppName -g $ResourceGroup --src-path $zip --type zip @sub -o none
Write-Host "Ready: https://$(az webapp show -n $AppName -g $ResourceGroup @sub --query defaultHostName -o tsv)"

# Smart Productivity Systems - Firebase Setup Script
# Run this script AFTER downloading your service account JSON from Firebase Console
# 
# === HOW TO DOWNLOAD THE JSON ===
# 1. Open: https://console.firebase.google.com/project/smart-productivity-systems/settings/serviceaccounts/adminsdk
# 2. Click "Generate new private key"
# 3. Click "Generate key" in the dialog
# 4. Your browser will DOWNLOAD a JSON file (check your Downloads folder or look for a Chrome/Edge download bar)
# 5. Move that JSON file to this folder: Smart Productivity Systems\server\config\
# 6. Rename it to: serviceAccountKey.json
# 7. Then restart the server (rs in nodemon terminal)
#
# === ALTERNATIVELY: Run this script to auto-configure ===
# After saving the file as serviceAccountKey.json, run:
#   powershell -ExecutionPolicy Bypass -File setup-firebase.ps1

$keyPath = "$PSScriptRoot\config\serviceAccountKey.json"

if (-not (Test-Path $keyPath)) {
    Write-Host ""
    Write-Host "=====================================================" -ForegroundColor Yellow
    Write-Host "  Firebase Service Account Key NOT FOUND" -ForegroundColor Red
    Write-Host "=====================================================" -ForegroundColor Yellow
    Write-Host ""
    Write-Host "Please follow these steps:" -ForegroundColor Cyan
    Write-Host ""
    Write-Host "1. Open your browser and go to:" -ForegroundColor White
    Write-Host "   https://console.firebase.google.com/project/smart-productivity-systems/settings/serviceaccounts/adminsdk" -ForegroundColor Blue
    Write-Host ""
    Write-Host "2. Click 'Generate new private key'" -ForegroundColor White
    Write-Host "3. Click 'Generate key' in the popup" -ForegroundColor White
    Write-Host "4. A JSON file will be DOWNLOADED to your Downloads folder" -ForegroundColor White
    Write-Host ""
    Write-Host "5. Open Downloads folder:" -ForegroundColor White
    Write-Host "   Press Win+R, type: %USERPROFILE%\Downloads" -ForegroundColor Gray
    Write-Host ""
    Write-Host "6. Find the file named like:" -ForegroundColor White
    Write-Host "   smart-productivity-systems-firebase-adminsdk-*.json" -ForegroundColor Gray
    Write-Host ""
    Write-Host "7. Copy that file to:" -ForegroundColor White
    Write-Host "   $PSScriptRoot\config\" -ForegroundColor Gray
    Write-Host ""
    Write-Host "8. Rename it to: serviceAccountKey.json" -ForegroundColor White
    Write-Host ""
    Write-Host "9. Re-run this script: powershell -ExecutionPolicy Bypass -File setup-firebase.ps1" -ForegroundColor White
    Write-Host ""
    
    # Auto-detect if the file exists in Downloads
    $downloads = "$env:USERPROFILE\Downloads"
    $jsonFiles = Get-ChildItem -Path $downloads -Filter "smart-productivity*adminsdk*.json" -ErrorAction SilentlyContinue
    
    if ($jsonFiles) {
        Write-Host "✅ FOUND a matching file in Downloads!" -ForegroundColor Green
        Write-Host "   File: $($jsonFiles[0].Name)" -ForegroundColor Green
        Write-Host ""
        $copy = Read-Host "Copy it automatically? (Y/n)"
        if ($copy -ne 'n') {
            Copy-Item $jsonFiles[0].FullName -Destination $keyPath -Force
            Write-Host "✅ File copied to config/serviceAccountKey.json" -ForegroundColor Green
        }
    }
    
    if (-not (Test-Path $keyPath)) {
        exit 1
    }
}

Write-Host ""
Write-Host "✅ Found serviceAccountKey.json" -ForegroundColor Green

# Read the JSON
$keyData = Get-Content $keyPath -Raw | ConvertFrom-Json

$projectId   = $keyData.project_id
$clientEmail = $keyData.client_email
$privateKey  = $keyData.private_key -replace "`n", "\n"

Write-Host "   Project ID:    $projectId" -ForegroundColor Cyan
Write-Host "   Client Email:  $clientEmail" -ForegroundColor Cyan

# Update .env
$envPath = "$PSScriptRoot\.env"
$envContent = @"
PORT=5000
JWT_SECRET=smart_report_jwt_secret_2024
CLIENT_URL=http://localhost:5173
NODE_ENV=development

# Firebase - Firestore Database
FIREBASE_PROJECT_ID=$projectId
FIREBASE_CLIENT_EMAIL=$clientEmail
FIREBASE_PRIVATE_KEY="$privateKey"
"@

Set-Content -Path $envPath -Value $envContent -Encoding UTF8
Write-Host ""
Write-Host "✅ .env updated with Firebase credentials!" -ForegroundColor Green
Write-Host ""
Write-Host "=====================================================" -ForegroundColor Green
Write-Host "  SETUP COMPLETE! Restart your server now:" -ForegroundColor Green
Write-Host "  In the server terminal, type: rs (then Enter)" -ForegroundColor Green
Write-Host "=====================================================" -ForegroundColor Green
Write-Host ""

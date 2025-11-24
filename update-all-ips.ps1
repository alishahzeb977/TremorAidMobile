# PowerShell script to update all hardcoded IPs from old IP to new IP
# This script finds and updates ALL API base URLs in the project

param(
    [string]$oldIP = "192.168.18.93",
    [string]$newIP = "192.168.18.93"
    # [string]$newIP (To be changed in next session when I change the IP/network) = 192.168.18.93
)

Write-Host "=== TremorAid IP Address Updater ===" -ForegroundColor Cyan
Write-Host "Updating IP addresses from $oldIP to $newIP..." -ForegroundColor Green

# All files that contain API base URLs (comprehensive list)
$files = @(
    "App.js",
    "screens\HandleResourceRequestScreen.js",
    "screens\NotificationsList.js", 
    "screens\RegisterScreen.js",
    "screens\ReporterNotificationsScreen.js",
    "screens\ResourceRequestDetailsScreen.js",
    "screens\ResourceRequestScreen.js",
    "screens\Notifications.js",
    "screens\LoginScreen.js",
    "screens\MapScreen.js",
    "screens\Admin\AdminNotificationsScreen.js",
    "screens\Admin\AdminDashboardScreen.js",
    "screens\Admin\ReviewApplicationsScreen.js",
    "screens\Admin\ResourceManagementScreen.js",
    "screens\Admin\ManageReportersScreen.js",
    "screens\Profile\ProfileScreen.js",
    "screens\Profile\MyReportsScreen.js",
    "screens\Reports\SubmitBuildingScreen.js",
    "screens\Reports\ViewAIDamageListScreen.js",
    "screens\Reports\MyDraftsScreen.js",
    "screens\Reports\ManualReportScreen.js",
    "screens\Reports\FollowUpReportScreen.js",
    "services\api.js",
    "services\authService.js",
    "services\notificationService.js",
    "services\resourceService.js",
    "services\earthquakeService.js",
    "services\uploadService.js",
    "services\damageAssessmentService.js",
    "utils\api.js",
    "config\api.js"
)

$totalFiles = $files.Count
$updatedFiles = 0
$notFoundFiles = 0

Write-Host "Checking $totalFiles files..." -ForegroundColor Yellow

foreach ($file in $files) {
    $fullPath = Join-Path (Get-Location) $file
    if (Test-Path $fullPath) {
        $content = Get-Content $fullPath -Raw
        if ($content -match $oldIP) {
            Write-Host "Updating: $file" -ForegroundColor Yellow
            (Get-Content $fullPath) -replace $oldIP, $newIP | Set-Content $fullPath
            Write-Host "Updated successfully" -ForegroundColor Green
            $updatedFiles++
        } else {
            Write-Host "No changes needed: $file" -ForegroundColor Gray
        }
    } else {
        Write-Host "File not found: $file" -ForegroundColor Red
        $notFoundFiles++
    }
}

Write-Host "=== UPDATE SUMMARY ===" -ForegroundColor Cyan
Write-Host "Files updated: $updatedFiles" -ForegroundColor Green
Write-Host "Files not found: $notFoundFiles" -ForegroundColor Red

if ($updatedFiles -gt 0) {
    Write-Host "All API base URLs updated!" -ForegroundColor Green
    Write-Host "Restart your Expo app: npx expo start --clear" -ForegroundColor Cyan
} else {
    Write-Host "No files needed updating" -ForegroundColor Blue
}

Write-Host "Next time run: .\update-all-ips.ps1 -oldIP '$newIP' -newIP 'NEW_IP'" -ForegroundColor Yellow
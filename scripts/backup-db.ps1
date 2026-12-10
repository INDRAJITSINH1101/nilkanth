param(
  [switch]$VerifyRestore
)

$ErrorActionPreference = "Stop"
$DbHost = if ($env:DB_HOST) { $env:DB_HOST } else { "127.0.0.1" }
$DbPort = if ($env:DB_PORT) { $env:DB_PORT } else { "3306" }
$DbUser = if ($env:DB_USER) { $env:DB_USER } else { "root" }
$DbName = if ($env:DB_NAME) { $env:DB_NAME } else { "nilkanth_architect" }
$MysqlBin = "C:\xampp\mysql\bin"
$BackupDir = Join-Path $PSScriptRoot "..\database\backups"
New-Item -ItemType Directory -Force -Path $BackupDir | Out-Null

$Stamp = Get-Date -Format "yyyyMMdd_HHmmss"
$DumpFile = Join-Path $BackupDir "${DbName}_${Stamp}.sql"

& "$MysqlBin\mysqldump.exe" -h $DbHost -P $DbPort -u $DbUser --single-transaction --routines --triggers --databases $DbName --result-file="$DumpFile"
if (-not (Test-Path $DumpFile) -or (Get-Item $DumpFile).Length -lt 1024) {
  throw "Backup failed or dump file too small: $DumpFile"
}

$SizeKB = [math]::Round((Get-Item $DumpFile).Length / 1KB, 2)
$Hash = (Get-FileHash -Path $DumpFile -Algorithm SHA256).Hash
Write-Host "BACKUP_OK file=$DumpFile sizeKB=$SizeKB sha256=$Hash"

if ($VerifyRestore) {
  $VerifyDb = "nilkanth_verify_restore"
  $SqlText = (Get-Content -Raw -Path $DumpFile) -replace "``$DbName``", "``$VerifyDb``" -replace "CREATE DATABASE /\*!32312 IF NOT EXISTS\*/ ``$DbName``", "CREATE DATABASE IF NOT EXISTS ``$VerifyDb``" -replace "USE ``$DbName``", "USE ``$VerifyDb``"
  $TempFile = Join-Path $BackupDir "tmp_verify_${Stamp}.sql"
  Set-Content -Path $TempFile -Value $SqlText -Encoding UTF8

  & "$MysqlBin\mysql.exe" -h $DbHost -P $DbPort -u $DbUser -e "DROP DATABASE IF EXISTS $VerifyDb; CREATE DATABASE $VerifyDb CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;"
  Get-Content -Raw -Path $TempFile | & "$MysqlBin\mysql.exe" -h $DbHost -P $DbPort -u $DbUser $VerifyDb

  $Counts = & "$MysqlBin\mysql.exe" -h $DbHost -P $DbPort -u $DbUser -N -B -e "
    SELECT 'projects', COUNT(*) FROM $VerifyDb.projects
    UNION ALL SELECT 'services', COUNT(*) FROM $VerifyDb.services
    UNION ALL SELECT 'service_hubs', COUNT(*) FROM $VerifyDb.service_hubs
    UNION ALL SELECT 'faqs', COUNT(*) FROM $VerifyDb.faqs
    UNION ALL SELECT 'clients', COUNT(*) FROM $VerifyDb.clients
    UNION ALL SELECT 'blogs', COUNT(*) FROM $VerifyDb.blogs
    UNION ALL SELECT 'admin_users', COUNT(*) FROM $VerifyDb.admin_users;"
  Write-Host "RESTORE_VERIFY_COUNTS:"
  $Counts | ForEach-Object { Write-Host "  $_" }

  & "$MysqlBin\mysql.exe" -h $DbHost -P $DbPort -u $DbUser -e "DROP DATABASE IF EXISTS $VerifyDb;"
  Remove-Item $TempFile -Force
  Write-Host "RESTORE_VERIFY_OK"
}

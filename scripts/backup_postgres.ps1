param(
  [string]$BackupDir = ".\backups\postgres",
  [int]$KeepDays = 14
)

$ErrorActionPreference = "Stop"

New-Item -ItemType Directory -Force -Path $BackupDir | Out-Null

$date = Get-Date -Format "yyyy-MM-dd_HHmm"
$hostFile = Join-Path $BackupDir "diocontickets_$date.dump"

# 1. pg_dump внутри контейнера (Linux, байты не искажаются)
docker compose exec -T postgres pg_dump -U diocontickets -d diocontickets_db -Fc -f /tmp/backup.dump

# 2. docker cp в хост (бинарь, без PowerShell `>`)
docker compose cp postgres:/tmp/backup.dump $hostFile

# 3. почистить временный файл в контейнере
docker compose exec postgres rm /tmp/backup.dump

# 4. проверить, что файл не пустой и это PGDMP
$bytes = [System.IO.File]::ReadAllBytes($hostFile)
if ($bytes.Length -lt 5 -or $bytes[0] -ne 0x50 -or $bytes[1] -ne 0x47) {
  throw "Backup file is invalid: $hostFile"
}

# 5. удалить старые (старше KeepDays)
Get-ChildItem $BackupDir -Filter "diocontickets_*.dump" |
  Where-Object { $_.LastWriteTime -lt (Get-Date).AddDays(-$KeepDays) } |
  Remove-Item -Force

Write-Host "Backup done: $hostFile ($([math]::Round($bytes.Length / 1KB, 1)) KB)"
$root = Split-Path -Parent $PSScriptRoot
$sqlPath = Join-Path $root "database\supabase\002_reset_and_urban_park.sql"
$sql = Get-Content -Raw -Path $sqlPath
Set-Clipboard -Value $sql
$url = "https://supabase.com/dashboard/project/xhocxjhuypjcqzazcsoq/sql/new"
Start-Process $url
Write-Host "SQL copiado al portapapeles. En Supabase SQL Editor: Ctrl+V y Run."
Write-Host "Archivo: $sqlPath"
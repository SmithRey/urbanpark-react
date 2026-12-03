# Urban Park — despliegue en Vercel (ejecutar después de: npx vercel login)
param(
  [string]$ProductionUrl = ""
)

$ErrorActionPreference = "Continue"
$root = Split-Path -Parent $PSScriptRoot
Set-Location $root

function Read-DotEnv([string]$path) {
  $map = @{}
  if (-not (Test-Path $path)) { return $map }
  Get-Content $path | ForEach-Object {
    $line = $_.Trim()
    if ($line -eq "" -or $line.StartsWith("#")) { return }
    if ($line -match '^\s*([^#=]+)=(.*)$') {
      $map[$Matches[1].Trim()] = $Matches[2].Trim()
    }
  }
  return $map
}

$client = Read-DotEnv (Join-Path $root ".env")
$server = Read-DotEnv (Join-Path $root "server\.env")

if (-not $server["SUPABASE_SERVICE_ROLE_KEY"]) {
  Write-Error "Falta SUPABASE_SERVICE_ROLE_KEY en server\.env"
}

$jwtProd = [Convert]::ToBase64String((1..48 | ForEach-Object { Get-Random -Maximum 256 }))
if (-not $ProductionUrl) {
  $ProductionUrl = Read-Host "URL de Vercel tras el 1er deploy (ej. https://urbanpark-react.vercel.app) o deja vacío y luego redeploy"
}

Write-Host "==> Comprueba sesion Vercel..."
& npx.cmd vercel whoami

if (Test-Path (Join-Path $root ".vercel\project.json")) {
  Write-Host "==> Proyecto Vercel ya enlazado (.vercel)."
} else {
  Write-Host "==> Enlazar proyecto..."
  & npx.cmd vercel link --yes --project urbanpark-react
}

function Set-VercelEnv($name, $value, $env = "production") {
  if ([string]::IsNullOrWhiteSpace($value)) { return }
  $tmp = [System.IO.Path]::GetTempFileName()
  try {
    [System.IO.File]::WriteAllText($tmp, $value)
    cmd.exe /c "type `"$tmp`" | npx.cmd vercel env add $name $env --force" | Out-Null
    Write-Host "  -> $name"
  } finally {
    Remove-Item $tmp -Force -ErrorAction SilentlyContinue
  }
}

Write-Host "==> Variables de entorno (Production)..."
Write-Host "     (no usar NODE_ENV en Vercel: impide instalar devDependencies y falla el build)"
Set-VercelEnv "JWT_SECRET" $jwtProd
Set-VercelEnv "DB_BACKEND" "supabase"
Set-VercelEnv "SUPABASE_URL" $server["SUPABASE_URL"]
Set-VercelEnv "SUPABASE_SERVICE_ROLE_KEY" $server["SUPABASE_SERVICE_ROLE_KEY"]
Set-VercelEnv "ALLOW_REGISTRATION" "false"
Set-VercelEnv "SEED_DEMO" "false"
Set-VercelEnv "VITE_SUPABASE_URL" $client["VITE_SUPABASE_URL"]
Set-VercelEnv "VITE_SUPABASE_PUBLISHABLE_KEY" $client["VITE_SUPABASE_PUBLISHABLE_KEY"]
if ($ProductionUrl) {
  Set-VercelEnv "CORS_ORIGIN" $ProductionUrl.TrimEnd("/")
}

Write-Host "==> Deploy produccion..."
& npx.cmd vercel deploy --prod

if (-not $ProductionUrl) {
  Write-Host ""
  Write-Host "Cuando tengas la URL final, en Vercel pon CORS_ORIGIN con esa URL y ejecuta: npx vercel deploy --prod"
}

Write-Host ""
Write-Host "JWT de produccion generado para Vercel (distinto del local). Guárdalo en un gestor de contraseñas."
$ErrorActionPreference = 'Stop'
$projectRoot = Split-Path -Parent $PSScriptRoot
if (-not $env:JAVA_HOME) { $env:JAVA_HOME = 'C:\Program Files\Android\Android Studio\jbr' }
# Keep Windows Unix-domain socket names shorter than the OS path limit.
$socketDir = Join-Path $projectRoot '.gradle-tmp'
New-Item -ItemType Directory -Force -Path $socketDir | Out-Null
$previousJavaOptions = $env:JAVA_TOOL_OPTIONS
$env:JAVA_TOOL_OPTIONS = "$previousJavaOptions -Djdk.net.unixdomain.tmpdir=$socketDir".Trim()
Push-Location (Join-Path $projectRoot 'android')
try { & .\gradlew.bat --no-daemon assembleDebug; if ($LASTEXITCODE -ne 0) { throw 'Android build failed.' } } finally { Pop-Location; $env:JAVA_TOOL_OPTIONS = $previousJavaOptions }
$artifactDir = Join-Path $projectRoot 'artifacts'
New-Item -ItemType Directory -Force -Path $artifactDir | Out-Null
Copy-Item -LiteralPath (Join-Path $projectRoot 'android\app\build\outputs\apk\debug\app-debug.apk') -Destination (Join-Path $artifactDir 'eVOT-debug.apk')
Write-Output "APK: $artifactDir\eVOT-debug.apk"

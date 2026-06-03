param(
    # Path to the JDK bin folder inside your Anypoint Studio installation.
    # Example: C:\AnypointStudio-7.x\AnypointStudio\plugins\org.mule.tooling.jdk.win32.x86_64_1.x.x\bin
    [Parameter(Mandatory)][string]$JdkBin,

    # Path to the Maven repository of any deployed Mule app that has pulled in
    # mule-secure-configuration-property-module (the app name does not matter).
    # Example: C:\AnypointStudio-7.x\...\mule\apps\<your-app>\repository
    [Parameter(Mandatory)][string]$Repo
)

$ErrorActionPreference = 'Stop'

$modJar = Join-Path $Repo 'com\mulesoft\modules\mule-secure-configuration-property-module\1.3.0\mule-secure-configuration-property-module-1.3.0-mule-plugin.jar'
$encJar = Join-Path $Repo 'org\mule\mule-encryption\1.3.2\mule-encryption-1.3.2.jar'
$cp = "$modJar;$encJar"
$here = Split-Path -Parent $MyInvocation.MyCommand.Path
$out  = Join-Path $here '..\test\vectors\vectors.json'
New-Item -ItemType Directory -Force -Path (Split-Path $out) | Out-Null

& "$JdkBin\javac.exe" -cp $cp -d $here (Join-Path $here 'GenVectors.java')
if ($LASTEXITCODE -ne 0) { throw 'javac failed' }
$json = & "$JdkBin\java.exe" '-Dfile.encoding=UTF-8' -cp "$here;$cp" GenVectors
if ($LASTEXITCODE -ne 0) { throw 'java run failed' }
# Write UTF-8 WITHOUT BOM so Node/Vitest JSON import is clean
[System.IO.File]::WriteAllText((Resolve-Path -LiteralPath (Split-Path $out)).Path + '\vectors.json', ($json -join "`n"), (New-Object System.Text.UTF8Encoding($false)))
Write-Host "Wrote $out"

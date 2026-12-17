# Compila Bruma y deja la app completa en dist\Bruma.
# Requiere: Rust estable x86_64-pc-windows-gnu, MinGW-w64 (windres), CMake, NASM y .NET Framework 4.
$ErrorActionPreference = "Stop"
Set-Location $PSScriptRoot
New-Item -ItemType Directory -Force dist\Bruma | Out-Null
Copy-Item runtime\* dist\Bruma -Force
$dest = Resolve-Path dist\Bruma
# Datos de versión de Ventana.exe, tomados de Cargo.toml para que coincidan con Bruma.exe.
$version = (Select-String -Path Cargo.toml -Pattern '^version = "(.+)"').Matches[0].Groups[1].Value
$info = Join-Path (Resolve-Path dist) "VentanaInfo.cs"
@"
using System.Reflection;
[assembly: AssemblyTitle("Bruma")]
[assembly: AssemblyProduct("Bruma")]
[assembly: AssemblyCompany("nazareno11414")]
[assembly: AssemblyCopyright("MIT License")]
[assembly: AssemblyVersion("$version.0")]
[assembly: AssemblyFileVersion("$version.0")]
[assembly: AssemblyInformationalVersion("$version")]
"@ | Set-Content -Encoding UTF8 $info
& "$env:WINDIR\Microsoft.NET\Framework64\v4.0.30319\csc.exe" /nologo /target:winexe /platform:x64 /win32icon:src\bruma.ico "/out:$dest\Ventana.exe" "/r:$dest\Microsoft.Web.WebView2.Core.dll" "/r:$dest\Microsoft.Web.WebView2.WinForms.dll" src\Ventana.cs $info
if ($LASTEXITCODE) { throw "No se pudo compilar Ventana.exe" }
cargo build --release --locked
if ($LASTEXITCODE) { throw "No se pudo compilar Bruma.exe" }
Copy-Item target\release\Bruma.exe $dest -Force
Write-Host "Listo: $dest"

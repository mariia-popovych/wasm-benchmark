# Готує три файли для Moodle у папці moodle/:
#   <префікс>_текст.pdf    – основний текст без додатків
#   <префікс>_додаток.pdf  – додатки (README, структура, код, результати), нумерація сторінок продовжує текст
#   <префікс>_програма.zip – код програми з README
# Потрібні Node.js і встановлений MS Word. Запуск з кореня проєкту:
#   npm run moodle      або      powershell -ExecutionPolicy Bypass -File report\make-moodle.ps1
param([string]$Prefix = '2026_ФеІ-25_Попович_М-Д_А')
$ErrorActionPreference = 'Stop'
$root = Split-Path -Parent $PSScriptRoot
Set-Location $root
$out = Join-Path $root 'moodle'
New-Item -ItemType Directory -Force $out | Out-Null

function Update-Doc([string]$docx, [string]$pdf) {
  # Оновлює зміст і поля, зберігає .docx, експортує PDF, повертає кількість сторінок
  $word = New-Object -ComObject Word.Application
  $word.Visible = $false
  $word.DisplayAlerts = 0
  $pages = 0
  try {
    $doc = $word.Documents.Open($docx)
    foreach ($toc in $doc.TablesOfContents) { $toc.Update() }
    $doc.Fields.Update() | Out-Null
    foreach ($toc in $doc.TablesOfContents) { $toc.UpdatePageNumbers() }
    $doc.Repaginate()
    $pages = $doc.ComputeStatistics(2)
    $doc.Save()
    $doc.SaveAs([ref]$pdf, [ref]17)   # 17 = wdFormatPDF
    try { $doc.Close([ref]0) } catch { }
  } finally {
    try { $word.Quit() } catch { }   # Word 2007 інколи завершується сам після експорту PDF
    [System.Runtime.InteropServices.Marshal]::FinalReleaseComObject($word) | Out-Null
  }
  return $pages
}

Write-Host '1/4 Збирання документів...'
node report/build-report.mjs
if ($LASTEXITCODE) { throw 'build-report failed' }

Write-Host '2/4 Основний текст: зміст, нумерація, PDF...'
$textPages = Update-Doc (Join-Path $root 'Курсова_текст.docx') (Join-Path $out "${Prefix}_текст.pdf")
Write-Host "   сторінок у тексті: $textPages"

Write-Host '3/4 Додатки (нумерація з наступної сторінки)...'
node report/build-report.mjs --only-app --start ($textPages + 1)
if ($LASTEXITCODE) { throw 'build-report failed' }
$appPages = Update-Doc (Join-Path $root 'Курсова_додатки.docx') (Join-Path $out "${Prefix}_додаток.pdf")
Write-Host "   сторінок у додатках: $appPages"

Write-Host '4/4 Архів програми...'
$stage = Join-Path ([System.IO.Path]::GetTempPath()) ('wasm-benchmark-' + [guid]::NewGuid())
$dst = Join-Path $stage 'wasm-benchmark'
New-Item -ItemType Directory -Force $dst | Out-Null
$items = 'assembly', 'c', 'src', 'web', 'build', 'results', 'figures', 'screenshots', 'report',
         'package.json', 'package-lock.json', 'README.md', 'NOTES.md', 'kernels.c', 'kernels.js', 'kernels.wasm', 'bench.mjs',
         'results_1.csv', 'results_2.csv', 'results_3.csv', '.gitignore'
foreach ($i in $items) { if (Test-Path $i) { Copy-Item $i -Destination $dst -Recurse } }
$old = Join-Path $dst 'report\content_old'
if (Test-Path $old) { Remove-Item $old -Recurse -Force }
$zip = Join-Path $out "${Prefix}_програма.zip"
if (Test-Path $zip) { Remove-Item $zip -Force }
Compress-Archive -Path $dst -DestinationPath $zip
Remove-Item $stage -Recurse -Force
Write-Host "Готово: $out"
Get-ChildItem $out | Format-Table Name, Length -AutoSize

# Оновлює зміст у .docx через встановлений MS Word і рахує сторінки.
# Запуск: powershell -ExecutionPolicy Bypass -File report\update-word.ps1 <шлях до docx>
param([string]$Path)
$full = (Resolve-Path $Path).Path
$word = New-Object -ComObject Word.Application
$word.Visible = $false
$word.DisplayAlerts = 0
try {
  $doc = $word.Documents.Open($full)
  foreach ($toc in $doc.TablesOfContents) { $toc.Update() }
  $doc.Fields.Update() | Out-Null
  $doc.Repaginate()
  "pages=" + $doc.ComputeStatistics(2)
  "words=" + $doc.ComputeStatistics(0)
  $doc.Save()
  if ($args.Count -gt 0) {
    try { $doc.ExportAsFixedFormat($args[0], 17); "pdf=ok" } catch { "pdf=failed: $($_.Exception.Message)" }
  }
  $doc.Close()
} finally {
  $word.Quit()
}

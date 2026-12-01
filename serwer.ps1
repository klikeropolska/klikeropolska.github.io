# Prosty serwer lokalny do podglądu strony: http://localhost:5500
# Uruchamia się z folderu projektu i serwuje jego pliki.
$port = 5500
$root = $PSScriptRoot
$typy = @{ '.html'='text/html; charset=utf-8'; '.css'='text/css; charset=utf-8'; '.js'='application/javascript; charset=utf-8';
           '.png'='image/png'; '.jpg'='image/jpeg'; '.svg'='image/svg+xml'; '.ico'='image/x-icon' }
$listener = New-Object System.Net.HttpListener
$listener.Prefixes.Add("http://localhost:$port/")
$listener.Start()
Write-Host "Serwer działa: http://localhost:$port"
while ($listener.IsListening) {
  $ctx = $listener.GetContext()
  $sciezka = [Uri]::UnescapeDataString($ctx.Request.Url.AbsolutePath.TrimStart('/'))
  if ($sciezka -eq '') { $sciezka = 'index.html' }
  $plik = [IO.Path]::GetFullPath((Join-Path $root $sciezka))
  if ($plik.StartsWith($root) -and (Test-Path $plik -PathType Leaf)) {
    $bajty = [IO.File]::ReadAllBytes($plik)
    $typ = $typy[[IO.Path]::GetExtension($plik).ToLower()]
    if ($typ) { $ctx.Response.ContentType = $typ }
    # Nie zapamiętuj plików – przeglądarka zawsze pobiera najnowszą wersję
    $ctx.Response.Headers.Add('Cache-Control', 'no-store')
    $ctx.Response.OutputStream.Write($bajty, 0, $bajty.Length)
  } else {
    $ctx.Response.StatusCode = 404
  }
  $ctx.Response.Close()
}

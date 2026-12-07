$body = '{"email":"demo@scamsathi.local","password":"demo1234"}'
$response = Invoke-WebRequest -Uri http://localhost:3000/api/auth/login -Method POST -ContentType 'application/json' -Body $body
Write-Host "Status: $($response.StatusCode)"
Write-Host "Content: $($response.Content)"
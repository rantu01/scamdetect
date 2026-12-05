$response = Invoke-WebRequest -Uri http://127.0.0.1:3000/api/auth/login -Method POST -ContentType 'application/json' -Body '{"email":"demo@scamsathi.local","password":"demo1234"}'
Write-Host "Status: $($response.StatusCode)"
Write-Host "Content: $($response.Content)"
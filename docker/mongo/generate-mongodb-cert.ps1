$KEYFILE_PATH = ".\mongodb-keyfile"
$CERT_FILE = "$KEYFILE_PATH\mongodb.pem"

if (!(Test-Path -Path $KEYFILE_PATH)) {
    New-Item -ItemType Directory -Path $KEYFILE_PATH -Force | Out-Null
}

if (!(Test-Path -Path $CERT_FILE)) {
    Write-Host "Gerando certificado TLS para MongoDB..." -ForegroundColor Cyan
    
    & openssl req -newkey rsa:2048 -new -x509 -days 3650 -nodes `
        -out "$KEYFILE_PATH\mongodb-cert.crt" `
        -keyout "$KEYFILE_PATH\mongodb-cert.key" `
        -subj "/C=BR/ST=RJ/L=Rio de Janeiro/O=Portfolio/CN=mongodb"
    
    Get-Content "$KEYFILE_PATH\mongodb-cert.key", "$KEYFILE_PATH\mongodb-cert.crt" | Set-Content $CERT_FILE
    
    Write-Host "✅ Certificado TLS gerado com sucesso!" -ForegroundColor Green
} else {
    Write-Host "ℹ️  Certificado TLS já existe." -ForegroundColor Yellow
}

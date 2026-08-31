#!/bin/bash

KEYFILE_PATH="./mongodb-keyfile"
CERT_FILE="$KEYFILE_PATH/mongodb.pem"

mkdir -p "$KEYFILE_PATH"

if [ ! -f "$CERT_FILE" ]; then
  echo "Gerando certificado TLS para MongoDB..."
  
  openssl req -newkey rsa:2048 -new -x509 -days 3650 -nodes \
    -out "$KEYFILE_PATH/mongodb-cert.crt" \
    -keyout "$KEYFILE_PATH/mongodb-cert.key" \
    -subj "/C=BR/ST=RJ/L=Rio de Janeiro/O=Portfolio/CN=mongodb"
  
  cat "$KEYFILE_PATH/mongodb-cert.key" "$KEYFILE_PATH/mongodb-cert.crt" > "$CERT_FILE"
  
  chmod 600 "$CERT_FILE"
  
  echo "✅ Certificado TLS gerado com sucesso!"
else
  echo "ℹ️  Certificado TLS já existe."
fi

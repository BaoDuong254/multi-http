#!/usr/bin/env bash
set -euo pipefail
mkdir -p certs
openssl req -x509 -newkey rsa:2048 -nodes \
  -keyout certs/key.pem -out certs/cert.pem \
  -subj "/CN=localhost" -days 365
echo "Generated certs/key.pem and certs/cert.pem"

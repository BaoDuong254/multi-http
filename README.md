# Multi-HTTP Project

This project provides a simple HTTP server with SSL support and an Nginx reverse proxy setup. It is designed for local development and testing of secure HTTP connections.

## Features

- Node.js HTTP server with SSL (HTTPS)
- Self-signed certificate generation script
- Nginx reverse proxy configuration
- Docker Compose for easy orchestration

## Project Structure

```text
.
├── certs/
│   ├── cert.pem         # SSL certificate
│   └── key.pem          # SSL private key
├── generate-cert.sh     # Script to generate self-signed certificates
├── nginx/
│   └── nginx.conf       # Nginx configuration file
├── package.json         # Node.js project metadata
├── server.js            # Main HTTP server
└── docker-compose.yml   # Docker Compose setup
```

## Getting Started

### 1. Generate SSL Certificates

Run the following command to generate self-signed certificates:

```sh
chmod +x generate-cert.sh
./generate-cert.sh
```

Certificates will be created in the `certs/` directory.

### 2. Start the Server

```sh
npm start
```

### 3. Run with Docker Compose

```sh
docker-compose up -d
```

This will start both the Node.js server and Nginx reverse proxy.


## Example curl Tests

Below are example curl commands to test different HTTP versions, endpoints, and behaviors:

### HTTP/1.0 (plaintext, port 8080)

```bash
curl -v --http1.0 http://localhost:8080/
```

### HTTP/1.1 (plaintext, port 8080)

```bash
curl -v --http1.1 http://localhost:8080/
```

### HTTP/2 (TLS, port 8443)

```bash
curl -vk --http2 https://localhost:8443/
```

### HTTPS with forced HTTP/1.1 (ALPN fallback)

```bash
curl -vk --http1.1 https://localhost:8443/
```

### View headers to compare protocol versions

```bash
curl -v --http1.0 http://localhost:8080/headers
curl -v --http1.1 http://localhost:8080/headers
curl -vk --http2 https://localhost:8443/headers
```

### Test streaming (chunked vs data frames)

```bash
curl -v --http1.1 http://localhost:8080/stream
curl -vk --http2 https://localhost:8443/stream
```

### POST echo

```bash
curl -v --http1.1 -X POST http://localhost:8080/echo -d '{"hello":"world"}' -H 'content-type: application/json'
curl -vk --http2 -X POST https://localhost:8443/echo -d 'ping'
```

### Testing via Nginx Proxy

**Note:** HTTP/3 requires curl built with ngtcp2/nghttp3 support. Check with `curl -V` to see if 'Features: HTTP3' is listed.

#### HTTP/3 via Nginx proxy (port 443)

```bash
curl -vk --http3 https://localhost/
```

#### HTTP/2 via Nginx proxy

```bash
curl -vk --http2 https://localhost/
```

#### Force HTTP/1.1 via Nginx proxy

```bash
curl -vk --http1.1 https://localhost/
```

#### View upstream headers received by Node.js

```bash
curl -vk --http3 https://localhost/headers
curl -vk --http2 https://localhost/headers
curl -vk --http1.1 https://localhost/headers
```

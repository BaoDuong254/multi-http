import http from "node:http";
import http2 from "node:http2";
import fs from "node:fs";
import path from "node:path";
import url from "node:url";

const __dirname = path.dirname(url.fileURLToPath(import.meta.url));

// ---------- Common handlers ----------
function handleRoutes(req, res, httpVersion) {
	const { method, url: reqUrl, headers } = req;

	// Simple router
	if (reqUrl === "/" && method === "GET") {
		const body = JSON.stringify({
			message: "Hello from Node!",
			protocol: `HTTP/${httpVersion}`,
			note:
				httpVersion === "2.0"
					? "This is HTTP/2 over TLS (ALPN)"
					: "This is HTTP/1.x (1.0 or 1.1, depending on client)",
		});
		// For 1.x: set headers via res.setHeader; For h2: the wrapper adapts.
		res.setHeader("content-type", "application/json; charset=utf-8");
		res.setHeader("x-demo-protocol", `HTTP/${httpVersion}`);
		res.writeHead(200);
		res.end(body);
		return;
	}

	if (reqUrl === "/headers" && method === "GET") {
		res.setHeader("content-type", "application/json; charset=utf-8");
		res.writeHead(200);
		res.end(JSON.stringify({ httpVersion, headers }, null, 2));
		return;
	}

	if (reqUrl === "/echo" && method === "POST") {
		let data = [];
		req.on("data", (chunk) => data.push(chunk));
		req.on("end", () => {
			const body = Buffer.concat(data).toString();
			res.setHeader("content-type", "application/json; charset=utf-8");
			res.writeHead(200);
			res.end(JSON.stringify({ httpVersion, received: body || null }));
		});
		return;
	}

	if (reqUrl === "/stream" && method === "GET") {
		// Stream chunked (HTTP/1.1) hoặc data frames (HTTP/2)
		res.setHeader("content-type", "text/plain; charset=utf-8");
		res.writeHead(200);
		const chunks = ["Chunk #1\n", "Chunk #2\n", "Chunk #3\n", "Done.\n"];
		let i = 0;
		const timer = setInterval(() => {
			if (i < chunks.length) {
				res.write(chunks[i++]);
			} else {
				clearInterval(timer);
				res.end();
			}
		}, 400);
		return;
	}

	// 404
	res.writeHead(404, { "content-type": "application/json; charset=utf-8" });
	res.end(JSON.stringify({ error: "Not found", httpVersion }));
}

// ---------- HTTP/1.x server (plaintext) ----------
const httpServer = http.createServer((req, res) => {
	// req.httpVersion là '1.1' nếu client gửi 1.1; nếu client ép 1.0 -> '1.0'
	handleRoutes(req, res, req.httpVersion);
});

const PORT_HTTP = 8080;
httpServer.listen(PORT_HTTP, () => {
	console.log(`HTTP/1.x server listening on http://localhost:${PORT_HTTP}`);
});

// ---------- HTTP/2 TLS server with ALPN (h2 + fallback http/1.1) ----------
const keyPath = path.join(__dirname, "certs", "key.pem");
const certPath = path.join(__dirname, "certs", "cert.pem");
if (!fs.existsSync(keyPath) || !fs.existsSync(certPath)) {
	console.error("Missing TLS certs. Run ./generate-cert.sh first.");
	process.exit(1);
}

const http2Server = http2.createSecureServer(
	{
		key: fs.readFileSync(keyPath),
		cert: fs.readFileSync(certPath),
		allowHTTP1: true, // Cho phép client không hỗ trợ h2 fallback về HTTP/1.1 qua TLS
	},
	(req, res) => {
		// Khi allowHTTP1: true, callback này cũng nhận HTTP/1.1 request (được wrap giống http)
		// Với HTTP/2, req.httpVersionMajor === 2, req.httpVersion === '2.0'
		handleRoutes(req, res, req.httpVersion);
	}
);

http2Server.on("sessionError", (err) => {
	console.error("HTTP/2 session error:", err);
});

const PORT_HTTPS = 8443;
http2Server.listen(PORT_HTTPS, () => {
	console.log(
		`HTTPS server (HTTP/2 + HTTP/1.1 via ALPN) on https://localhost:${PORT_HTTPS}`
	);
	console.log(
		"Tip: trust the self-signed cert or use curl -k for local testing."
	);
});

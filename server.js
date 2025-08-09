import http from "node:http";
import http2 from "node:http2";
import fs from "node:fs";
import path from "node:path";
import url from "node:url";

const __dirname = path.dirname(url.fileURLToPath(import.meta.url));

function handleRoutes(req, res, httpVersion) {
	const { method, url: reqUrl, headers } = req;

	if (reqUrl === "/" && method === "GET") {
		const body = JSON.stringify({
			message: "Hello from Node!",
			protocol: `HTTP/${httpVersion}`,
			note:
				httpVersion === "2.0"
					? "This is HTTP/2 over TLS (ALPN)"
					: "This is HTTP/1.x (1.0 or 1.1, depending on client)",
		});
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

	res.writeHead(404, { "content-type": "application/json; charset=utf-8" });
	res.end(JSON.stringify({ error: "Not found", httpVersion }));
}

const httpServer = http.createServer((req, res) => {
	handleRoutes(req, res, req.httpVersion);
});

const PORT_HTTP = 8080;
httpServer.listen(PORT_HTTP, () => {
	console.log(`HTTP/1.x server listening on http://localhost:${PORT_HTTP}`);
});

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
		allowHTTP1: true,
	},
	(req, res) => {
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

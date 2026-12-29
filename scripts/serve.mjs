import fs from "node:fs";
import path from "node:path";
import http from "node:http";
import { fileURLToPath, pathToFileURL } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, "..");
const DIST = path.join(ROOT, "dist");
export const PREFIX = "/family-wealth-guide";
const PREFIX_LEN = PREFIX.length + 1;

const MIME = {
  ".html": "text/html; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".mjs": "text/javascript; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".svg": "image/svg+xml",
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".webp": "image/webp",
  ".ico": "image/x-icon",
  ".xml": "application/xml; charset=utf-8",
  ".txt": "text/plain; charset=utf-8",
};

export function startServer(port = 4173) {
  const server = http.createServer((req, res) => {
    let pathname;
    try {
      pathname = decodeURIComponent(new URL(req.url, "http://localhost").pathname);
    } catch (e) {
      res.writeHead(400).end("Bad Request");
      return;
    }
    if (pathname === "/" || pathname === PREFIX) {
      res.writeHead(302, { Location: PREFIX + "/" }).end();
      return;
    }
    if (!pathname.startsWith(PREFIX + "/")) {
      res.writeHead(404, { "Content-Type": "text/html; charset=utf-8" }).end(fs.readFileSync(path.join(DIST, "404.html")));
      return;
    }
    let rel = pathname.slice(PREFIX_LEN);
    if (rel === "") rel = "index.html";
    const safe = path.normalize(rel).replace(/^(\.\.[/\\])+/, "");
    let file = path.join(DIST, safe);
    if (!file.startsWith(DIST)) {
      res.writeHead(403).end("Forbidden");
      return;
    }
    if (fs.existsSync(file) && fs.statSync(file).isDirectory()) {
      file = path.join(file, "index.html");
    }
    if (!fs.existsSync(file) || fs.statSync(file).isDirectory()) {
      res.writeHead(404, { "Content-Type": "text/html; charset=utf-8" });
      res.end(fs.readFileSync(path.join(DIST, "404.html")));
      return;
    }
    const ext = path.extname(file).toLowerCase();
    res.writeHead(200, {
      "Content-Type": MIME[ext] || "application/octet-stream",
      "Cache-Control": "no-store",
    });
    fs.createReadStream(file).pipe(res);
  });
  return new Promise((resolve) => {
    server.listen(port, "127.0.0.1", () => resolve(server));
  });
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const port = Number(process.env.PORT) || 4173;
  startServer(port).then(() => {
    console.log(`预览地址（模拟 GitHub Pages 子路径）：http://127.0.0.1:${port}${PREFIX}/`);
  });
}

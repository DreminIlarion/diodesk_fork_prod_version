import { createServer } from "node:http";
import { readFile } from "node:fs";
createServer((req, res) => {
  const file = req.url.split("?")[0].slice(1) || "index.html";
  const type = {
    html: "text/html; charset=utf-8",
    js: "text/javascript",
    css: "text/css",
    woff2: "font/woff2",
  }[file.split(".").pop()];
  if (!/^[a-zA-Z0-9._-]+$/.test(file) || !type) return res.writeHead(404).end();
  readFile("dist/" + file, (err, data) =>
    err
      ? res.writeHead(404).end()
      : res
          .writeHead(200, { "Content-Type": type, "Cache-Control": "no-cache" })
          .end(data),
  );
}).listen(3003, "127.0.0.1");

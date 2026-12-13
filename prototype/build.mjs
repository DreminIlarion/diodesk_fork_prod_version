import { build } from "esbuild";
import { writeFileSync } from "node:fs";
await build({
  entryPoints: ["app.jsx"],
  bundle: true,
  jsx: "automatic",
  minify: true,
  outdir: "dist",
  loader: { ".woff2": "file" },
  define: { "process.env.NODE_ENV": '"production"' },
});
writeFileSync(
  "dist/index.html",
  '<!doctype html><html lang="ru"><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>DIO Desk · Прототип</title><link rel="stylesheet" href="/app.css"><div id="root"></div><script src="/app.js"></script></html>',
);

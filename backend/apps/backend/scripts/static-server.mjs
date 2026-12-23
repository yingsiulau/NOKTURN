import { createReadStream, statSync } from "node:fs"
import { createServer } from "node:http"
import path from "node:path"

const TYPES = {
  ".html": "text/html; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".png": "image/png",
  ".webp": "image/webp",
}

/** Serves only the storefront's own file types, so backend/.env stays private. */
export function createShopServer(root) {
  return createServer((req, res) => {
    const { pathname } = new URL(req.url, "http://localhost")
    let file
    try {
      file = path.join(root, decodeURIComponent(pathname))
    } catch {
      file = root
    }
    if (pathname === "/") {
      file = path.join(root, "index.html")
    }
    const type = TYPES[path.extname(file)]
    const inShop =
      file.startsWith(root + path.sep) &&
      !file.startsWith(path.join(root, "backend") + path.sep)
    if (!type || !inShop || !statSync(file, { throwIfNoEntry: false })?.isFile()) {
      res.writeHead(404).end("Not found")
      return
    }
    res.writeHead(200, { "Content-Type": type, "Cache-Control": "no-store" })
    createReadStream(file).pipe(res)
  })
}

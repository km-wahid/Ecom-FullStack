import { createServer } from 'node:http'
import { createReadStream } from 'node:fs'
import { stat } from 'node:fs/promises'
import { Readable } from 'node:stream'
import { extname, resolve, sep } from 'node:path'
import { forwardApi } from '../edge/worker.mjs'

const portFlag = process.argv.indexOf('--port')
const port = portFlag < 0 ? 3010 : Number(process.argv[portFlag + 1])
const host = '127.0.0.1'
const origin = `http://${host}:${port}`
const apiOrigin = process.env.API_ORIGIN || 'http://127.0.0.1:3333'
const directory = resolve('dist')
const contentTypes = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.webp': 'image/webp',
  '.txt': 'text/plain; charset=utf-8',
}

createServer(async (incoming, outgoing) => {
  try {
    const url = new URL(incoming.url, origin)
    if (url.pathname === '/api' || url.pathname.startsWith('/api/')) {
      const request = new Request(origin + url.pathname + url.search, {
        method: incoming.method,
        headers: incoming.headers,
        body: ['GET', 'HEAD'].includes(incoming.method) ? undefined : Readable.toWeb(incoming),
        duplex: 'half',
      })
      const response = await forwardApi(request, apiOrigin, { allowLocalHttp: true })
      for (const [name, value] of response.headers) {
        if (
          !['set-cookie', 'content-encoding', 'content-length', 'transfer-encoding'].includes(name)
        ) {
          outgoing.setHeader(name, value)
        }
      }
      const cookies = response.headers.getSetCookie()
      if (cookies.length) outgoing.setHeader('set-cookie', cookies)
      outgoing.writeHead(response.status)
      if (response.body) Readable.fromWeb(response.body).pipe(outgoing)
      else outgoing.end()
      return
    }
    let file = resolve(directory, '.' + decodeURIComponent(url.pathname))
    if (!file.startsWith(directory + sep) || !(await stat(file).catch(() => undefined))?.isFile()) {
      file = resolve(directory, 'index.html')
    }
    await stat(file)
    outgoing.setHeader('content-type', contentTypes[extname(file)] ?? 'application/octet-stream')
    if (incoming.method === 'HEAD') outgoing.end()
    else createReadStream(file).pipe(outgoing)
  } catch {
    outgoing.writeHead(500).end('Could not serve the local preview.')
  }
}).listen(port, host, () => {
  console.log(`Storefront preview listening at ${origin}`)
})

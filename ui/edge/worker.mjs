function apiError(status, code, message) {
  return Response.json(
    { success: false, error: { code, message } },
    { status, headers: { 'Cache-Control': 'no-store' } }
  )
}

export async function forwardApi(request, apiOrigin, { allowLocalHttp = false } = {}) {
  const url = new URL(request.url)
  if (!url.pathname.startsWith('/api/v1/')) {
    return apiError(404, 'NOT_FOUND', 'API route not found.')
  }

  let upstream
  try {
    upstream = new URL(apiOrigin)
    const localHttp =
      allowLocalHttp &&
      upstream.protocol === 'http:' &&
      ['localhost', '127.0.0.1', '[::1]'].includes(upstream.hostname)
    if (
      (upstream.protocol !== 'https:' && !localHttp) ||
      upstream.origin === url.origin ||
      upstream.username ||
      upstream.password
    ) {
      throw new Error('Invalid API origin')
    }
    upstream.pathname = url.pathname
    upstream.search = url.search
    upstream.hash = ''
  } catch {
    return apiError(503, 'API_UNAVAILABLE', 'The store API is unavailable.')
  }

  const headers = new Headers(request.headers)
  headers.delete('host')
  headers.delete('forwarded')
  headers.delete('x-forwarded-for')
  headers.delete('x-forwarded-host')
  headers.delete('x-forwarded-proto')

  try {
    const response = await fetch(upstream, {
      method: request.method,
      headers,
      body: request.body,
      duplex: 'half',
      redirect: 'manual',
      cache: 'no-store',
    })
    const result = new Response(response.body, response)
    result.headers.set('Cache-Control', 'no-store')
    return result
  } catch {
    return apiError(502, 'BAD_GATEWAY', 'Could not reach the store API.')
  }
}

export default {
  fetch(request, env) {
    return forwardApi(request, env.API_ORIGIN)
  },
}

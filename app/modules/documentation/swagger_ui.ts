export const swaggerHtml = `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>ChinaShop API — Swagger</title>
  <link rel="stylesheet" href="/docs/assets/swagger-ui.css">
</head>
<body>
  <p id="swagger-status" role="status">Use customer or admin login below. Session cookies and CSRF are handled by this browser.</p>
  <div id="swagger-ui"></div>
  <script src="/docs/assets/swagger-ui-bundle.js"></script>
  <script src="/docs/swagger-initializer.js"></script>
</body>
</html>`

// External initializer keeps inline scripts out of the Swagger page's CSP.
export const swaggerInitializer = String.raw`window.addEventListener('load', function () {
  const status = document.getElementById('swagger-status');
  let ui;

  async function csrfToken() {
    const response = await fetch('/api/v1/auth/csrf-token', {
      credentials: 'same-origin', cache: 'no-store', headers: { Accept: 'application/json' }
    });
    if (!response.ok) throw new Error('Cannot establish the CSRF session. Refresh the page and retry.');
    const payload = await response.json();
    const token = payload.data && payload.data.csrfToken;
    if (typeof token !== 'string' || !token) throw new Error('The API did not return a CSRF token.');
    if (ui) ui.preauthorizeApiKey('csrfToken', token);
    return token;
  }

  ui = SwaggerUIBundle({
    url: '/openapi.json',
    dom_id: '#swagger-ui',
    deepLinking: true,
    displayRequestDuration: true,
    withCredentials: true,
    persistAuthorization: false,
    queryConfigEnabled: false,
    validatorUrl: null,
    supportedSubmitMethods: ['get', 'post', 'put', 'patch', 'delete'],
    async requestInterceptor(request) {
      const target = new URL(request.url, window.location.origin);
      if (target.origin !== window.location.origin) throw new Error('Swagger requests must use this API origin.');
      request.credentials = 'same-origin';
      const method = (request.method || 'GET').toUpperCase();
      if (target.pathname.startsWith('/api/v1/') && ['POST', 'PUT', 'PATCH', 'DELETE'].includes(method)) {
        request.headers = request.headers || {};
        request.headers['X-CSRF-TOKEN'] = await csrfToken();
      }
      return request;
    },
    onComplete() {
      csrfToken().catch(function (error) { status.textContent = error.message; });
    }
  });
});`

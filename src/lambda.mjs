import { handle, scheduled } from './service.mjs';

const notFoundAsset = async () => new Response('Not found', { status: 404 });

/**
 * AWS Lambda handler for API Gateway HTTP API (v2) events.
 * Routes /health and /api/* requests through the shared Web-Standard service handler.
 */
export async function handler(event) {
  // An EventBridge schedule calls the same function to send newsletters that are due.
  if (event?.source === 'aws.events') return scheduled(process.env);
  const method = event?.requestContext?.http?.method || event?.httpMethod || 'GET';
  const rawPath = event?.rawPath || event?.path || '/';
  const rawQuery = event?.rawQueryString ? `?${event.rawQueryString}` : '';
  const headers = new Headers(event?.headers || {});
  const host = headers.get('x-forwarded-host') || headers.get('host') || 'api.pathwisse.com';
  const proto = headers.get('x-forwarded-proto') || 'https';
  const url = `${proto}://${host}${rawPath}${rawQuery}`;

  const sourceIp = event?.requestContext?.http?.sourceIp;
  if (sourceIp && !headers.has('x-forwarded-for')) {
    headers.set('x-forwarded-for', sourceIp);
  }

  let body;
  if (method !== 'GET' && method !== 'HEAD' && event?.body != null) {
    body = event.isBase64Encoded ? Buffer.from(event.body, 'base64') : event.body;
  }

  const request = new Request(url, { method, headers, body });
  const response = await handle(request, { ...process.env, CLIENT_IP: sourceIp }, notFoundAsset);
  const binary = /^image\//.test(response.headers.get('content-type') || '');
  const bytes = Buffer.from(await response.arrayBuffer());

  const outHeaders = {};
  response.headers.forEach((value, key) => {
    if (key !== 'set-cookie') outHeaders[key] = value;
  });

  return {
    statusCode: response.status,
    headers: outHeaders,
    cookies: response.headers.getSetCookie(),
    body: bytes.toString(binary ? 'base64' : 'utf8'),
    isBase64Encoded: binary,
  };
}

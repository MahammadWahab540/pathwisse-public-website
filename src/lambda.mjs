import { handle } from './service.mjs';

const notFoundAsset = async () => new Response('Not found', { status: 404 });

/**
 * AWS Lambda handler for API Gateway HTTP API (v2) events.
 * Routes /health and /api/* requests through the shared Web-Standard service handler.
 */
export async function handler(event) {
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
  const response = await handle(request, process.env, notFoundAsset);
  const responseText = await response.text();

  const outHeaders = {};
  response.headers.forEach((value, key) => {
    outHeaders[key] = value;
  });

  return {
    statusCode: response.status,
    headers: outHeaders,
    body: responseText,
    isBase64Encoded: false,
  };
}

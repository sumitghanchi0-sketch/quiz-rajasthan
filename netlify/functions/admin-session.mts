import { getUser } from '@netlify/identity';

export default async function adminSession(request: Request) {
  const headers = { 'Cache-Control': 'no-store' };
  if (request.method !== 'GET') {
    return new Response(null, { status: 405, headers: { ...headers, Allow: 'GET' } });
  }

  const user = await getUser();
  const status = !user ? 401 : user.roles?.includes('admin') ? 204 : 403;
  return new Response(null, { status, headers });
}

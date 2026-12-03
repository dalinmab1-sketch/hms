const API_BASE = import.meta.env.VITE_API_BASE_URL || '/v1';

export async function apiRequest(path, { method = 'GET', body, token, branchId = 'brn_pp_main', headers = {} } = {}) {
  const res = await fetch(`${API_BASE}${path}`, {
    method,
    headers: {
      'Content-Type': 'application/json',
      'X-Branch-Id': branchId,
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...headers
    },
    body: body ? JSON.stringify(body) : undefined
  });
  const json = await res.json();
  if (!res.ok) {
    throw new Error(json?.error?.message || 'Request failed');
  }
  return json.data;
}

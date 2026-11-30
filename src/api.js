// Thin client for the DayAir backend (server/apiServer.mjs). The session lives in an HttpOnly cookie,
// so nothing secret is ever stored in JavaScript.
async function request(method, path, body) {
  let res;
  try {
    res = await fetch(`/api${path}`, {
      method, credentials: 'same-origin',
      headers: body === undefined ? {} : { 'Content-Type': 'application/json' },
      body: body === undefined ? undefined : JSON.stringify(body),
    });
  } catch { throw Object.assign(new Error('network'), { code: 'network' }); }
  const data = res.status === 204 ? {} : await res.json().catch(() => ({}));
  if (!res.ok) throw Object.assign(new Error(data.error || 'request-failed'), { status: res.status, code: data.error || 'request-failed' });
  return data;
}

export const api = {
  me: () => request('GET', '/auth/me'),
  signup: body => request('POST', '/auth/signup', body),
  login: body => request('POST', '/auth/login', body),
  logout: () => request('POST', '/auth/logout', {}),
  getPreferences: () => request('GET', '/preferences'),
  getSettings: () => request('GET', '/settings'),
  updateSettings: body => request('PUT', '/settings', body),
  updatePreferences: body => request('PUT', '/preferences', body),
  listEntries: () => request('GET', '/entries'),
  createEntry: body => request('POST', '/entries', body),
  updateEntry: (id, patch) => request('PUT', `/entries/${id}`, patch),
  deleteEntry: id => request('DELETE', `/entries/${id}`),
  getEntryChecklist: id => request('GET', `/entries/${id}/checklist`),
  updateEntryChecklist: (id, preparationIds) => request('PUT', `/entries/${id}/checklist`, { preparationIds }),
  listPreparations: () => request('GET', '/preparations'),
  createPreparation: body => request('POST', '/preparations', body),
  updatePreparation: (id, patch) => request('PUT', `/preparations/${id}`, patch),
  deletePreparation: id => request('DELETE', `/preparations/${id}`),
};

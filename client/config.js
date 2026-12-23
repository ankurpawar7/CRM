// API Configuration for SmartCRM
// For GitHub Pages deployment, set API_URL to your backend server (e.g., Render or Railway)
// For local development, leave empty to use relative paths

// When deployed to GitHub Pages, this should point to your backend server
// Example: 'https://smartcrm.onrender.com'
export const API_URL = window.__CRM_API_URL__ || '';

export async function api(path, body) {
  const res = await fetch(
    API_URL + '/api' + path,
    body !== undefined
      ? {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(body),
        }
      : {},
  );
  const fallbackError =
    res.status === 404
      ? 'Backend API (/api) returned 404. Deploy the Netlify Function/backend and set MONGODB_URI, or use the local server at http://localhost:5000.'
      : 'Server unavailable. Please try again.';
  const data = await res.json().catch(() => ({ error: fallbackError }));
  if (!res.ok)
    throw Object.assign(new Error(data.error || 'Unable to complete request.'), {
      status: res.status,
    });
  return data;
}

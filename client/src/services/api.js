const API_BASE_URL = (
  import.meta.env.VITE_API_BASE_URL || 'http://localhost:5000/api'
).replace(/\/+$/, '');

export const SERVER_ORIGIN = API_BASE_URL.replace(/\/api$/, '');

export function resolveAssetUrl(path) {
  if (!path) return '';
  if (path.startsWith('http://') || path.startsWith('https://')) {
    return path;
  }
  if (path.startsWith('/uploads/')) {
    return `${SERVER_ORIGIN}${path}`;
  }
  return path;
}

const ADMIN_TOKEN_KEY = 'chai_chaska_admin_token';

export function getStoredToken() {
  return localStorage.getItem(ADMIN_TOKEN_KEY) || '';
}

export function setStoredToken(token) {
  if (token) {
    localStorage.setItem(ADMIN_TOKEN_KEY, token);
  } else {
    localStorage.removeItem(ADMIN_TOKEN_KEY);
  }
}

async function request(endpoint, { method = 'GET', body, token, isFormData = false } = {}) {
  const headers = {};
  if (!isFormData) {
    headers['Content-Type'] = 'application/json';
  }
  const authToken = token ?? getStoredToken();
  if (authToken) {
    headers.Authorization = `Bearer ${authToken}`;
  }

  let response;
  try {
    response = await fetch(`${API_BASE_URL}${endpoint}`, {
      method,
      headers,
      body: isFormData ? body : body !== undefined ? JSON.stringify(body) : undefined,
    });
  } catch (networkErr) {
    throw new Error(
      'Unable to reach the Chai Chaska server. Please make sure the backend API is running.'
    );
  }

  const contentType = response.headers.get('content-type') || '';
  const data = contentType.includes('application/json') ? await response.json() : null;

  if (!response.ok) {
    const message =
      data?.error?.message || data?.message || `Request failed with status ${response.status}`;
    const error = new Error(message);
    error.status = response.status;
    error.code = data?.error?.code;
    throw error;
  }

  return data;
}

export const api = {
  // Public endpoints
  getHealth: () => request('/health'),
  getMenu: () => request('/menu'),
  getCategories: () => request('/categories'),
  getProducts: (params = {}) => {
    const query = new URLSearchParams();
    Object.entries(params).forEach(([k, v]) => {
      if (v !== undefined && v !== null && v !== '') {
        query.set(k, String(v));
      }
    });
    const qs = query.toString();
    return request(`/products${qs ? `?${qs}` : ''}`);
  },
  getProductById: (id) => request(`/products/${encodeURIComponent(id)}`),
  createOrder: (payload) => request('/orders', { method: 'POST', body: payload }),
  submitContact: (payload) => request('/contact', { method: 'POST', body: payload }),

  // Admin auth
  adminLogin: (credentials) => request('/admin/login', { method: 'POST', body: credentials }),
  adminLogout: () => request('/admin/logout', { method: 'POST' }),
  adminMe: () => request('/admin/me'),

  // Admin dashboard & operations
  getDashboard: () => request('/admin/dashboard'),
  getAdminOrders: (params = {}) => {
    const query = new URLSearchParams();
    if (params.status && params.status !== 'all') query.set('status', params.status);
    if (params.search) query.set('search', params.search);
    const qs = query.toString();
    return request(`/admin/orders${qs ? `?${qs}` : ''}`);
  },
  updateOrderStatus: (id, status) =>
    request(`/admin/orders/${encodeURIComponent(id)}/status`, {
      method: 'PATCH',
      body: { status },
    }),

  getAdminProducts: () => request('/admin/products'),
  createProduct: (formData) =>
    request('/admin/products', { method: 'POST', body: formData, isFormData: true }),
  updateProduct: (id, formData) =>
    request(`/admin/products/${encodeURIComponent(id)}`, {
      method: 'PUT',
      body: formData,
      isFormData: true,
    }),
  deleteProduct: (id) => request(`/admin/products/${encodeURIComponent(id)}`, { method: 'DELETE' }),

  getAdminCategories: () => request('/admin/categories'),
  createCategory: (payload) => request('/admin/categories', { method: 'POST', body: payload }),
  updateCategory: (id, payload) =>
    request(`/admin/categories/${encodeURIComponent(id)}`, { method: 'PUT', body: payload }),
  deleteCategory: (id) =>
    request(`/admin/categories/${encodeURIComponent(id)}`, { method: 'DELETE' }),

  getAdminContacts: () => request('/admin/contacts'),
  updateContactStatus: (id, status) =>
    request(`/admin/contacts/${encodeURIComponent(id)}/status`, {
      method: 'PATCH',
      body: { status },
    }),
};

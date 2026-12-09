import { useCallback, useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  ClipboardList,
  Coffee,
  FolderTree,
  LayoutDashboard,
  LogOut,
  Mail,
  Pencil,
  Plus,
  RefreshCw,
  Trash2,
} from 'lucide-react';
import { api, resolveAssetUrl } from '../services/api';
import { useAuth } from '../services/AuthContext';
import { formatINR } from '../services/cartStorage';

const ORDER_STATUSES = [
  'new',
  'pending_confirmation',
  'confirmed',
  'preparing',
  'ready',
  'completed',
  'cancelled',
];

const EMPTY_PRODUCT_FORM = {
  id: null,
  name: '',
  category_id: '',
  price: '',
  description: '',
  badge: '',
  display_order: 0,
  is_available: true,
  is_featured: false,
  image_url: '',
  imageFile: null,
};

const EMPTY_CATEGORY_FORM = {
  id: null,
  name: '',
  description: '',
  note: '',
  display_order: 0,
  is_active: true,
};

export default function AdminDashboardPage() {
  const { admin, logout } = useAuth();
  const navigate = useNavigate();

  const [activeTab, setActiveTab] = useState('overview');
  const [loading, setLoading] = useState(true);
  const [feedback, setFeedback] = useState({ type: '', text: '' });

  const [dashboard, setDashboard] = useState({ metrics: {}, recentOrders: [] });
  const [orders, setOrders] = useState([]);
  const [orderStatusFilter, setOrderStatusFilter] = useState('all');
  const [orderSearch, setOrderSearch] = useState('');

  const [products, setProducts] = useState([]);
  const [categories, setCategories] = useState([]);
  const [contacts, setContacts] = useState([]);

  const [productForm, setProductForm] = useState(EMPTY_PRODUCT_FORM);
  const [showProductModal, setShowProductModal] = useState(false);

  const [categoryForm, setCategoryForm] = useState(EMPTY_CATEGORY_FORM);
  const [showCategoryModal, setShowCategoryModal] = useState(false);

  const loadAll = useCallback(async () => {
    setLoading(true);
    try {
      const [dashRes, ordersRes, prodRes, catRes, contactRes] = await Promise.all([
        api.getDashboard(),
        api.getAdminOrders({ status: orderStatusFilter, search: orderSearch }),
        api.getAdminProducts(),
        api.getAdminCategories(),
        api.getAdminContacts(),
      ]);
      setDashboard(dashRes.data);
      setOrders(ordersRes.data || []);
      setProducts(prodRes.data || []);
      setCategories(catRes.data || []);
      setContacts(contactRes.data || []);
    } catch (err) {
      setFeedback({ type: 'error', text: err.message });
    } finally {
      setLoading(false);
    }
  }, [orderStatusFilter, orderSearch]);

  useEffect(() => {
    loadAll();
  }, [loadAll]);

  const handleLogout = async () => {
    await logout();
    navigate('/admin/login', { replace: true });
  };

  const handleOrderStatusChange = async (orderId, nextStatus) => {
    try {
      await api.updateOrderStatus(orderId, nextStatus);
      setFeedback({ type: 'success', text: `Order status updated to "${nextStatus}".` });
      await loadAll();
    } catch (err) {
      setFeedback({ type: 'error', text: err.message });
    }
  };

  const openNewProductModal = () => {
    setProductForm({
      ...EMPTY_PRODUCT_FORM,
      category_id: categories[0]?.id || '',
    });
    setShowProductModal(true);
  };

  const openEditProductModal = (prod) => {
    setProductForm({
      id: prod.id,
      name: prod.name,
      category_id: prod.category_id,
      price: prod.price,
      description: prod.description || '',
      badge: prod.badge || '',
      display_order: prod.display_order || 0,
      is_available: prod.is_available !== false,
      is_featured: Boolean(prod.is_featured),
      image_url: prod.image_url || '',
      imageFile: null,
    });
    setShowProductModal(true);
  };

  const handleSaveProduct = async (e) => {
    e.preventDefault();
    try {
      const fd = new FormData();
      fd.append('name', productForm.name);
      fd.append('category_id', productForm.category_id);
      fd.append('price', String(productForm.price));
      fd.append('description', productForm.description);
      fd.append('badge', productForm.badge);
      fd.append('display_order', String(productForm.display_order || 0));
      fd.append('is_available', String(productForm.is_available));
      fd.append('is_featured', String(productForm.is_featured));
      if (productForm.imageFile) {
        fd.append('image', productForm.imageFile);
      } else if (productForm.image_url) {
        fd.append('image_url', productForm.image_url);
      }

      if (productForm.id) {
        await api.updateProduct(productForm.id, fd);
        setFeedback({ type: 'success', text: 'Product updated successfully.' });
      } else {
        await api.createProduct(fd);
        setFeedback({ type: 'success', text: 'Product created successfully.' });
      }
      setShowProductModal(false);
      await loadAll();
    } catch (err) {
      setFeedback({ type: 'error', text: err.message });
    }
  };

  const handleToggleProductAvailability = async (prod) => {
    try {
      const fd = new FormData();
      fd.append('is_available', String(!prod.is_available));
      await api.updateProduct(prod.id, fd);
      setFeedback({
        type: 'success',
        text: `${prod.name} marked ${!prod.is_available ? 'available' : 'unavailable'}.`,
      });
      await loadAll();
    } catch (err) {
      setFeedback({ type: 'error', text: err.message });
    }
  };

  const handleDeleteProduct = async (prod) => {
    if (!window.confirm(`Delete "${prod.name}" from the menu?`)) return;
    try {
      await api.deleteProduct(prod.id);
      setFeedback({ type: 'success', text: `Deleted "${prod.name}".` });
      await loadAll();
    } catch (err) {
      setFeedback({ type: 'error', text: err.message });
    }
  };

  const openNewCategoryModal = () => {
    setCategoryForm(EMPTY_CATEGORY_FORM);
    setShowCategoryModal(true);
  };

  const openEditCategoryModal = (cat) => {
    setCategoryForm({
      id: cat.id,
      name: cat.name,
      description: cat.description || '',
      note: cat.note || '',
      display_order: cat.display_order || 0,
      is_active: cat.is_active !== false,
    });
    setShowCategoryModal(true);
  };

  const handleSaveCategory = async (e) => {
    e.preventDefault();
    try {
      const payload = {
        name: categoryForm.name,
        description: categoryForm.description,
        note: categoryForm.note,
        display_order: Number(categoryForm.display_order || 0),
        is_active: categoryForm.is_active,
      };
      if (categoryForm.id) {
        await api.updateCategory(categoryForm.id, payload);
        setFeedback({ type: 'success', text: 'Category updated successfully.' });
      } else {
        await api.createCategory(payload);
        setFeedback({ type: 'success', text: 'Category created successfully.' });
      }
      setShowCategoryModal(false);
      await loadAll();
    } catch (err) {
      setFeedback({ type: 'error', text: err.message });
    }
  };

  const handleDeleteCategory = async (cat) => {
    if (!window.confirm(`Delete category "${cat.name}"?`)) return;
    try {
      await api.deleteCategory(cat.id);
      setFeedback({ type: 'success', text: `Deleted category "${cat.name}".` });
      await loadAll();
    } catch (err) {
      setFeedback({ type: 'error', text: err.message });
    }
  };

  const handleContactStatus = async (contactId, status) => {
    try {
      await api.updateContactStatus(contactId, status);
      await loadAll();
    } catch (err) {
      setFeedback({ type: 'error', text: err.message });
    }
  };

  const m = dashboard.metrics || {};

  return (
    <div className="admin-shell">
      <aside className="admin-sidebar">
        <div className="brand-lockup">
          <img
            src="/images/chai-chaska-logo.jpg"
            alt="Chai Chaska"
            className="brand-seal"
          />
          <div>
            <div className="brand-title">
              Chai Chaska<sup className="brand-tm">TM</sup>
            </div>
            <div className="brand-tagline">Admin Console</div>
          </div>
        </div>

        <nav className="admin-nav">
          <button
            type="button"
            className={`admin-nav-btn ${activeTab === 'overview' ? 'active' : ''}`}
            onClick={() => setActiveTab('overview')}
          >
            <LayoutDashboard size={18} /> Overview
          </button>
          <button
            type="button"
            className={`admin-nav-btn ${activeTab === 'orders' ? 'active' : ''}`}
            onClick={() => setActiveTab('orders')}
          >
            <ClipboardList size={18} /> Orders ({m.newOrders ?? 0} new)
          </button>
          <button
            type="button"
            className={`admin-nav-btn ${activeTab === 'products' ? 'active' : ''}`}
            onClick={() => setActiveTab('products')}
          >
            <Coffee size={18} /> Menu Products ({products.length})
          </button>
          <button
            type="button"
            className={`admin-nav-btn ${activeTab === 'categories' ? 'active' : ''}`}
            onClick={() => setActiveTab('categories')}
          >
            <FolderTree size={18} /> Categories ({categories.length})
          </button>
          <button
            type="button"
            className={`admin-nav-btn ${activeTab === 'contacts' ? 'active' : ''}`}
            onClick={() => setActiveTab('contacts')}
          >
            <Mail size={18} /> Messages ({m.newContacts ?? 0})
          </button>
        </nav>

        <div style={{ marginTop: 'auto', display: 'grid', gap: '0.6rem' }}>
          <Link to="/" className="btn btn-outline-light btn-sm">
            View Storefront →
          </Link>
          <button type="button" className="btn btn-danger btn-sm" onClick={handleLogout}>
            <LogOut size={15} /> Logout
          </button>
        </div>
      </aside>

      <main className="admin-content">
        <div className="admin-topbar">
          <div>
            <h1 style={{ fontFamily: 'var(--font-display)', margin: 0, fontSize: '1.7rem' }}>
              {activeTab === 'overview' && 'Dashboard Overview'}
              {activeTab === 'orders' && 'Incoming Orders'}
              {activeTab === 'products' && 'Menu & Product Management'}
              {activeTab === 'categories' && 'Category Management'}
              {activeTab === 'contacts' && 'Customer Messages'}
            </h1>
            <div style={{ fontSize: '0.88rem', color: 'var(--cc-text-muted)' }}>
              Signed in as <strong>{admin?.name}</strong> ({admin?.email})
            </div>
          </div>

          <button type="button" className="btn btn-outline btn-sm" onClick={loadAll}>
            <RefreshCw size={15} /> Refresh Data
          </button>
        </div>

        {feedback.text && (
          <div className={`alert ${feedback.type === 'error' ? 'alert-error' : 'alert-success'}`}>
            {feedback.text}
          </div>
        )}

        {loading && !products.length ? (
          <p>Loading dashboard data...</p>
        ) : (
          <>
            {activeTab === 'overview' && (
              <>
                <div className="kpi-grid">
                  <div className="kpi-card">
                    <div className="kpi-label">Total Orders</div>
                    <div className="kpi-value">{m.totalOrders ?? 0}</div>
                  </div>
                  <div className="kpi-card">
                    <div className="kpi-label">New Orders</div>
                    <div className="kpi-value" style={{ color: 'var(--cc-terracotta)' }}>
                      {m.newOrders ?? 0}
                    </div>
                  </div>
                  <div className="kpi-card">
                    <div className="kpi-label">Pending Orders</div>
                    <div className="kpi-value">{m.pendingOrders ?? 0}</div>
                  </div>
                  <div className="kpi-card">
                    <div className="kpi-label">Completed Orders</div>
                    <div className="kpi-value" style={{ color: 'var(--cc-leaf)' }}>
                      {m.completedOrders ?? 0}
                    </div>
                  </div>
                  <div className="kpi-card">
                    <div className="kpi-label">Recorded Revenue</div>
                    <div className="kpi-value">{formatINR(m.totalRevenue ?? 0)}</div>
                    <div style={{ fontSize: '0.78rem', color: 'var(--cc-text-muted)' }}>
                      Completed: {formatINR(m.completedRevenue ?? 0)}
                    </div>
                  </div>
                </div>

                <h2 style={{ fontFamily: 'var(--font-display)', marginBottom: '0.8rem' }}>
                  Recent Orders
                </h2>
                <div className="data-table-wrap">
                  <table className="data-table">
                    <thead>
                      <tr>
                        <th>Reference</th>
                        <th>Customer</th>
                        <th>Items</th>
                        <th>Total</th>
                        <th>Status</th>
                        <th>Created</th>
                      </tr>
                    </thead>
                    <tbody>
                      {(dashboard.recentOrders || []).length === 0 ? (
                        <tr>
                          <td colSpan={6} style={{ textAlign: 'center', padding: '1.5rem' }}>
                            No orders recorded yet.
                          </td>
                        </tr>
                      ) : (
                        dashboard.recentOrders.map((order) => (
                          <tr key={order.id}>
                            <td><strong>{order.order_reference}</strong></td>
                            <td>
                              {order.customer_name}
                              <div style={{ fontSize: '0.8rem', color: 'var(--cc-text-muted)' }}>
                                {order.customer_phone}
                              </div>
                            </td>
                            <td>
                              {(order.items || []).map((it) => `${it.product_name} × ${it.quantity}`).join(', ')}
                            </td>
                            <td><strong>{formatINR(order.total_amount)}</strong></td>
                            <td>
                              <span className={`status-pill status-${order.status}`}>
                                {order.status.replace('_', ' ')}
                              </span>
                            </td>
                            <td>{new Date(order.created_at).toLocaleString()}</td>
                          </tr>
                        ))
                      )}
                    </tbody>
                  </table>
                </div>
              </>
            )}

            {activeTab === 'orders' && (
              <>
                <div className="menu-toolbar">
                  <input
                    type="search"
                    className="form-control"
                    style={{ maxWidth: '320px' }}
                    placeholder="Search reference, name or phone..."
                    value={orderSearch}
                    onChange={(e) => setOrderSearch(e.target.value)}
                  />
                  <select
                    className="form-control"
                    style={{ maxWidth: '240px' }}
                    value={orderStatusFilter}
                    onChange={(e) => setOrderStatusFilter(e.target.value)}
                  >
                    <option value="all">All Statuses</option>
                    {ORDER_STATUSES.map((st) => (
                      <option key={st} value={st}>
                        {st.replace('_', ' ').toUpperCase()}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="data-table-wrap">
                  <table className="data-table">
                    <thead>
                      <tr>
                        <th>Order Ref</th>
                        <th>Customer Details</th>
                        <th>Ordered Products</th>
                        <th>Total</th>
                        <th>Status</th>
                        <th>Update Status</th>
                      </tr>
                    </thead>
                    <tbody>
                      {orders.length === 0 ? (
                        <tr>
                          <td colSpan={6} style={{ textAlign: 'center', padding: '1.5rem' }}>
                            No orders match your filter.
                          </td>
                        </tr>
                      ) : (
                        orders.map((order) => (
                          <tr key={order.id}>
                            <td>
                              <strong>{order.order_reference}</strong>
                              <div style={{ fontSize: '0.78rem', color: 'var(--cc-text-muted)' }}>
                                {new Date(order.created_at).toLocaleString()}
                              </div>
                            </td>
                            <td>
                              <strong>{order.customer_name}</strong>
                              <div>{order.customer_phone}</div>
                              {order.office_number && (
                                <div style={{ fontSize: '0.82rem', color: 'var(--cc-espresso)', fontWeight: 700, marginTop: '0.15rem' }}>
                                  Office: {order.office_number}
                                </div>
                              )}
                              <div style={{ fontSize: '0.78rem', color: 'var(--cc-chai-brown)', fontWeight: 700, marginTop: '0.2rem' }}>
                                {order.payment_method === 'upi_qr' ? 'Payment: UPI QR' : 'Payment: Pay at Café'}
                              </div>
                              {order.instructions && (
                                <div style={{ fontSize: '0.82rem', color: 'var(--cc-terracotta)', marginTop: '0.25rem' }}>
                                  Note: {order.instructions}
                                </div>
                              )}
                            </td>
                            <td>
                              {(order.items || []).map((item) => (
                                <div key={item.id}>
                                  {item.product_name} × {item.quantity} ({formatINR(item.line_total)})
                                </div>
                              ))}
                            </td>
                            <td><strong>{formatINR(order.total_amount)}</strong></td>
                            <td>
                              <span className={`status-pill status-${order.status}`}>
                                {order.status.replace('_', ' ')}
                              </span>
                            </td>
                            <td>
                              <select
                                className="form-control"
                                value={order.status}
                                onChange={(e) => handleOrderStatusChange(order.id, e.target.value)}
                                aria-label={`Update status for ${order.order_reference}`}
                              >
                                {ORDER_STATUSES.map((st) => (
                                  <option key={st} value={st}>
                                    {st.replace('_', ' ')}
                                  </option>
                                ))}
                              </select>
                            </td>
                          </tr>
                        ))
                      )}
                    </tbody>
                  </table>
                </div>
              </>
            )}

            {activeTab === 'products' && (
              <>
                <div style={{ marginBottom: '1rem', display: 'flex', justifyContent: 'flex-end' }}>
                  <button type="button" className="btn btn-primary" onClick={openNewProductModal}>
                    <Plus size={16} /> Add New Product
                  </button>
                </div>

                <div className="data-table-wrap">
                  <table className="data-table">
                    <thead>
                      <tr>
                        <th>Image</th>
                        <th>Item</th>
                        <th>Category</th>
                        <th>Price</th>
                        <th>Availability</th>
                        <th>Actions</th>
                      </tr>
                    </thead>
                    <tbody>
                      {products.map((prod) => (
                        <tr key={prod.id}>
                          <td>
                            <img
                              src={
                                resolveAssetUrl(prod.image_url) ||
                                `/images/categories/${prod.category_slug || 'tea'}.svg`
                              }
                              alt={prod.name}
                              style={{ width: '56px', height: '42px', objectFit: 'cover', borderRadius: '6px' }}
                            />
                          </td>
                          <td>
                            <strong>{prod.name}</strong>
                            {prod.badge && (
                              <span
                                style={{
                                  marginLeft: '0.45rem',
                                  fontSize: '0.72rem',
                                  background: 'var(--cc-amber-soft)',
                                  padding: '0.12rem 0.45rem',
                                  borderRadius: '999px',
                                  fontWeight: 700,
                                }}
                              >
                                {prod.badge}
                              </span>
                            )}
                            <div style={{ fontSize: '0.82rem', color: 'var(--cc-text-muted)' }}>
                              {prod.description}
                            </div>
                          </td>
                          <td>{prod.category_name}</td>
                          <td><strong>{formatINR(prod.price)}</strong></td>
                          <td>
                            <button
                              type="button"
                              className={`btn btn-sm ${prod.is_available ? 'btn-outline' : 'btn-danger'}`}
                              onClick={() => handleToggleProductAvailability(prod)}
                            >
                              {prod.is_available ? 'Available' : 'Unavailable'}
                            </button>
                          </td>
                          <td>
                            <div style={{ display: 'flex', gap: '0.45rem' }}>
                              <button
                                type="button"
                                className="btn btn-dark btn-sm"
                                onClick={() => openEditProductModal(prod)}
                                aria-label={`Edit ${prod.name}`}
                              >
                                <Pencil size={14} /> Edit
                              </button>
                              <button
                                type="button"
                                className="btn btn-danger btn-sm"
                                onClick={() => handleDeleteProduct(prod)}
                                aria-label={`Delete ${prod.name}`}
                              >
                                <Trash2 size={14} />
                              </button>
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </>
            )}

            {activeTab === 'categories' && (
              <>
                <div style={{ marginBottom: '1rem', display: 'flex', justifyContent: 'flex-end' }}>
                  <button type="button" className="btn btn-primary" onClick={openNewCategoryModal}>
                    <Plus size={16} /> Add Category
                  </button>
                </div>

                <div className="data-table-wrap">
                  <table className="data-table">
                    <thead>
                      <tr>
                        <th>Order</th>
                        <th>Name</th>
                        <th>Note / Subtitle</th>
                        <th>Status</th>
                        <th>Actions</th>
                      </tr>
                    </thead>
                    <tbody>
                      {categories.map((cat) => (
                        <tr key={cat.id}>
                          <td>{cat.display_order}</td>
                          <td>
                            <strong>{cat.name}</strong>
                            <div style={{ fontSize: '0.82rem', color: 'var(--cc-text-muted)' }}>
                              {cat.description}
                            </div>
                          </td>
                          <td>{cat.note || '—'}</td>
                          <td>{cat.is_active !== false ? 'Active' : 'Hidden'}</td>
                          <td>
                            <div style={{ display: 'flex', gap: '0.45rem' }}>
                              <button
                                type="button"
                                className="btn btn-dark btn-sm"
                                onClick={() => openEditCategoryModal(cat)}
                              >
                                <Pencil size={14} /> Edit
                              </button>
                              <button
                                type="button"
                                className="btn btn-danger btn-sm"
                                onClick={() => handleDeleteCategory(cat)}
                              >
                                <Trash2 size={14} />
                              </button>
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </>
            )}

            {activeTab === 'contacts' && (
              <div className="data-table-wrap">
                <table className="data-table">
                  <thead>
                    <tr>
                      <th>Sender</th>
                      <th>Subject &amp; Message</th>
                      <th>Status</th>
                      <th>Date</th>
                    </tr>
                  </thead>
                  <tbody>
                    {contacts.length === 0 ? (
                      <tr>
                        <td colSpan={4} style={{ textAlign: 'center', padding: '1.5rem' }}>
                          No contact messages yet.
                        </td>
                      </tr>
                    ) : (
                      contacts.map((c) => (
                        <tr key={c.id}>
                          <td>
                            <strong>{c.name}</strong>
                            <div>{c.phone}</div>
                            {c.email && <div style={{ fontSize: '0.82rem' }}>{c.email}</div>}
                          </td>
                          <td>
                            <strong>{c.subject}</strong>
                            <p style={{ margin: '0.25rem 0 0', color: 'var(--cc-text-muted)' }}>
                              {c.message}
                            </p>
                          </td>
                          <td>
                            <select
                              className="form-control"
                              value={c.status}
                              onChange={(e) => handleContactStatus(c.id, e.target.value)}
                            >
                              <option value="new">New</option>
                              <option value="read">Read</option>
                              <option value="resolved">Resolved</option>
                            </select>
                          </td>
                          <td>{new Date(c.created_at).toLocaleString()}</td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            )}
          </>
        )}
      </main>

      {showProductModal && (
        <div
          className="drawer-backdrop"
          style={{ justifyContent: 'center', alignItems: 'center', padding: '1rem' }}
          onClick={() => setShowProductModal(false)}
        >
          <div
            className="form-card"
            style={{ maxWidth: '540px', width: '100%', maxHeight: '90vh', overflowY: 'auto' }}
            onClick={(e) => e.stopPropagation()}
          >
            <h2 style={{ fontFamily: 'var(--font-display)', marginTop: 0 }}>
              {productForm.id ? 'Edit Product' : 'Add Product'}
            </h2>
            <form className="form-grid" onSubmit={handleSaveProduct}>
              <div className="form-group">
                <label className="form-label">Product Name *</label>
                <input
                  className="form-control"
                  value={productForm.name}
                  onChange={(e) => setProductForm({ ...productForm, name: e.target.value })}
                  required
                />
              </div>

              <div className="grid-2">
                <div className="form-group">
                  <label className="form-label">Category *</label>
                  <select
                    className="form-control"
                    value={productForm.category_id}
                    onChange={(e) =>
                      setProductForm({ ...productForm, category_id: e.target.value })
                    }
                    required
                  >
                    {categories.map((cat) => (
                      <option key={cat.id} value={cat.id}>
                        {cat.name}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="form-group">
                  <label className="form-label">Price (₹) *</label>
                  <input
                    type="number"
                    step="0.01"
                    min="1"
                    className="form-control"
                    value={productForm.price}
                    onChange={(e) => setProductForm({ ...productForm, price: e.target.value })}
                    required
                  />
                </div>
              </div>

              <div className="form-group">
                <label className="form-label">Description</label>
                <textarea
                  rows={2}
                  className="form-control"
                  value={productForm.description}
                  onChange={(e) =>
                    setProductForm({ ...productForm, description: e.target.value })
                  }
                />
              </div>

              <div className="grid-2">
                <div className="form-group">
                  <label className="form-label">Badge (optional)</label>
                  <input
                    className="form-control"
                    placeholder="e.g. Bestseller"
                    value={productForm.badge}
                    onChange={(e) => setProductForm({ ...productForm, badge: e.target.value })}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Display Order</label>
                  <input
                    type="number"
                    min="0"
                    className="form-control"
                    value={productForm.display_order}
                    onChange={(e) =>
                      setProductForm({ ...productForm, display_order: e.target.value })
                    }
                  />
                </div>
              </div>

              <div className="form-group">
                <label className="form-label">Upload Product Image (JPG/PNG/WebP)</label>
                <input
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  className="form-control"
                  onChange={(e) =>
                    setProductForm({ ...productForm, imageFile: e.target.files?.[0] || null })
                  }
                />
              </div>

              <div className="form-group">
                <label className="form-label">Or Image URL</label>
                <input
                  className="form-control"
                  value={productForm.image_url}
                  onChange={(e) =>
                    setProductForm({ ...productForm, image_url: e.target.value })
                  }
                  placeholder="/images/categories/tea.svg"
                />
              </div>

              <div style={{ display: 'flex', gap: '1.25rem' }}>
                <label style={{ display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
                  <input
                    type="checkbox"
                    checked={productForm.is_available}
                    onChange={(e) =>
                      setProductForm({ ...productForm, is_available: e.target.checked })
                    }
                  />
                  Available
                </label>
                <label style={{ display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
                  <input
                    type="checkbox"
                    checked={productForm.is_featured}
                    onChange={(e) =>
                      setProductForm({ ...productForm, is_featured: e.target.checked })
                    }
                  />
                  Featured on Home
                </label>
              </div>

              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.65rem' }}>
                <button
                  type="button"
                  className="btn btn-outline"
                  onClick={() => setShowProductModal(false)}
                >
                  Cancel
                </button>
                <button type="submit" className="btn btn-primary">
                  Save Product
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {showCategoryModal && (
        <div
          className="drawer-backdrop"
          style={{ justifyContent: 'center', alignItems: 'center', padding: '1rem' }}
          onClick={() => setShowCategoryModal(false)}
        >
          <div
            className="form-card"
            style={{ maxWidth: '480px', width: '100%' }}
            onClick={(e) => e.stopPropagation()}
          >
            <h2 style={{ fontFamily: 'var(--font-display)', marginTop: 0 }}>
              {categoryForm.id ? 'Edit Category' : 'Add Category'}
            </h2>
            <form className="form-grid" onSubmit={handleSaveCategory}>
              <div className="form-group">
                <label className="form-label">Category Name *</label>
                <input
                  className="form-control"
                  value={categoryForm.name}
                  onChange={(e) => setCategoryForm({ ...categoryForm, name: e.target.value })}
                  required
                />
              </div>
              <div className="form-group">
                <label className="form-label">Description</label>
                <textarea
                  rows={2}
                  className="form-control"
                  value={categoryForm.description}
                  onChange={(e) =>
                    setCategoryForm({ ...categoryForm, description: e.target.value })
                  }
                />
              </div>
              <div className="form-group">
                <label className="form-label">Kitchen Note</label>
                <input
                  className="form-control"
                  value={categoryForm.note}
                  onChange={(e) => setCategoryForm({ ...categoryForm, note: e.target.value })}
                  placeholder="e.g. Served with Dahi & Green Chutney"
                />
              </div>
              <div className="grid-2">
                <div className="form-group">
                  <label className="form-label">Display Order</label>
                  <input
                    type="number"
                    min="0"
                    className="form-control"
                    value={categoryForm.display_order}
                    onChange={(e) =>
                      setCategoryForm({ ...categoryForm, display_order: e.target.value })
                    }
                  />
                </div>
                <label style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', marginTop: '1.3rem' }}>
                  <input
                    type="checkbox"
                    checked={categoryForm.is_active}
                    onChange={(e) =>
                      setCategoryForm({ ...categoryForm, is_active: e.target.checked })
                    }
                  />
                  Active on Menu
                </label>
              </div>
              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.65rem' }}>
                <button
                  type="button"
                  className="btn btn-outline"
                  onClick={() => setShowCategoryModal(false)}
                >
                  Cancel
                </button>
                <button type="submit" className="btn btn-primary">
                  Save Category
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

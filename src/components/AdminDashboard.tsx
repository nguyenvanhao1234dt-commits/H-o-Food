import React, { useCallback, useEffect, useState } from 'react';
import {
  ArrowLeft,
  CheckCircle2,
  FolderPlus,
  LayoutDashboard,
  LogOut,
  Package,
  Plus,
  Printer,
  ShoppingCart,
  Tag,
  Trash2,
  Upload,
  Users,
  X,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import type {
  Category,
  Coupon,
  Customer,
  DashboardStats,
  Order,
  OrderStatus,
  Product,
} from '../types/store';
import {
  formatDateVN,
  formatVND,
  ORDER_STATUS_META,
  STUDIO_IMAGE_PRESETS,
} from '../lib/format';
import { SmartImage } from './SmartImage';

type AdminTab = 'dashboard' | 'products' | 'orders' | 'customers' | 'coupons';

interface AdminDashboardProps {
  onBackToStore: () => void;
  onCatalogChanged: () => void;
}

export function AdminDashboard({
  onBackToStore,
  onCatalogChanged,
}: AdminDashboardProps) {
  const { firebaseUser, profile, loading, signInWithGoogle, signOut, getFreshToken } =
    useAuth();

  const [tab, setTab] = useState<AdminTab>('dashboard');
  const [stats, setStats] = useState<DashboardStats | null>(null);
  const [products, setProducts] = useState<Product[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [orders, setOrders] = useState<Order[]>([]);
  const [orderStatusFilter, setOrderStatusFilter] = useState<string>('all');
  const [customers, setCustomers] = useState<Customer[]>([]);
  const [coupons, setCoupons] = useState<Coupon[]>([]);
  const [busy, setBusy] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  // Product modal state
  const [productModalOpen, setProductModalOpen] = useState(false);
  const [editingProduct, setEditingProduct] = useState<Product | null>(null);
  const [pName, setPName] = useState('');
  const [pCategoryId, setPCategoryId] = useState<string>('');
  const [pUnit, setPUnit] = useState('kg');
  const [pOrigin, setPOrigin] = useState('Việt Nam - Đạt chuẩn VietGAP');
  const [pDesc, setPDesc] = useState('');
  const [pCostPrice, setPCostPrice] = useState('0');
  const [pSellPrice, setPSellPrice] = useState('0');
  const [pWholesalePrice, setPWholesalePrice] = useState('');
  const [pStock, setPStock] = useState('50');
  const [pLowThreshold, setPLowThreshold] = useState('10');
  const [pImageUrl, setPImageUrl] = useState(STUDIO_IMAGE_PRESETS[0].url);
  const [pFeatured, setPFeatured] = useState(true);
  const [pActive, setPActive] = useState(true);
  const [uploadingImg, setUploadingImg] = useState(false);

  // Category modal state
  const [catName, setCatName] = useState('');
  const [catDesc, setCatDesc] = useState('');

  // Order detail / invoice modal
  const [selectedOrder, setSelectedOrder] = useState<Order | null>(null);

  // Customer history modal
  const [selectedCustomer, setSelectedCustomer] = useState<Customer | null>(null);

  // Coupon form
  const [couponCode, setCouponCode] = useState('');
  const [couponDesc, setCouponDesc] = useState('');
  const [couponType, setCouponType] = useState<'percent' | 'fixed'>('percent');
  const [couponValue, setCouponValue] = useState('10');
  const [couponMinOrder, setCouponMinOrder] = useState('200000');

  const authFetch = useCallback(
    async (url: string, options: RequestInit = {}) => {
      const token = await getFreshToken();
      if (!token) throw new Error('Chưa đăng nhập.');
      const res = await fetch(url, {
        ...options,
        headers: {
          ...(options.headers || {}),
          Authorization: `Bearer ${token}`,
        },
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Thao tác thất bại.');
      }
      return data;
    },
    [getFreshToken]
  );

  const loadAllAdminData = useCallback(async () => {
    if (!profile || profile.role !== 'admin') return;
    setBusy(true);
    setErrorMsg(null);
    try {
      const [dashData, prodData, catData, orderData, custData, couponData] =
        await Promise.all([
          authFetch('/api/admin/dashboard'),
          authFetch('/api/admin/products'),
          authFetch('/api/admin/categories'),
          authFetch(
            orderStatusFilter === 'all'
              ? '/api/admin/orders'
              : `/api/admin/orders?status=${encodeURIComponent(orderStatusFilter)}`
          ),
          authFetch('/api/admin/customers'),
          authFetch('/api/admin/coupons'),
        ]);
      setStats(dashData);
      setProducts(prodData);
      setCategories(catData);
      setOrders(orderData);
      setCustomers(custData);
      setCoupons(couponData);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Không thể tải dữ liệu quản trị.');
    } finally {
      setBusy(false);
    }
  }, [authFetch, profile, orderStatusFilter]);

  useEffect(() => {
    loadAllAdminData();
  }, [loadAllAdminData]);

  const openCreateProduct = () => {
    setEditingProduct(null);
    setPName('');
    setPCategoryId(categories[0] ? String(categories[0].id) : '');
    setPUnit('kg');
    setPOrigin('Việt Nam - Đạt chuẩn VietGAP');
    setPDesc('');
    setPCostPrice('100000');
    setPSellPrice('145000');
    setPWholesalePrice('130000');
    setPStock('50');
    setPLowThreshold('10');
    setPImageUrl(STUDIO_IMAGE_PRESETS[0].url);
    setPFeatured(true);
    setPActive(true);
    setProductModalOpen(true);
  };

  const openEditProduct = (p: Product) => {
    setEditingProduct(p);
    setPName(p.name);
    setPCategoryId(p.categoryId ? String(p.categoryId) : '');
    setPUnit(p.unit);
    setPOrigin(p.origin || '');
    setPDesc(p.description || '');
    setPCostPrice(String(p.costPrice));
    setPSellPrice(String(p.sellPrice));
    setPWholesalePrice(p.wholesalePrice != null ? String(p.wholesalePrice) : '');
    setPStock(String(p.stockQuantity));
    setPLowThreshold(String(p.lowStockThreshold));
    setPImageUrl(p.imageUrl || STUDIO_IMAGE_PRESETS[0].url);
    setPFeatured(p.isFeatured);
    setPActive(p.isActive);
    setProductModalOpen(true);
  };

  const handleImageFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadingImg(true);
    setErrorMsg(null);
    try {
      const dataUrl = await new Promise<string>((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => resolve(String(reader.result));
        reader.onerror = () => reject(new Error('Không thể đọc tệp ảnh.'));
        reader.readAsDataURL(file);
      });
      const res = await authFetch('/api/admin/upload-image', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ dataUrl }),
      });
      setPImageUrl(res.imageUrl);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Tải ảnh thất bại.');
    } finally {
      setUploadingImg(false);
    }
  };

  const handleSaveProduct = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    try {
      const payload = {
        name: pName,
        categoryId: pCategoryId ? Number(pCategoryId) : null,
        unit: pUnit,
        origin: pOrigin,
        description: pDesc,
        costPrice: Number(pCostPrice),
        sellPrice: Number(pSellPrice),
        wholesalePrice: pWholesalePrice ? Number(pWholesalePrice) : null,
        stockQuantity: Number(pStock),
        lowStockThreshold: Number(pLowThreshold),
        imageUrl: pImageUrl,
        isFeatured: pFeatured,
        isActive: pActive,
      };
      if (editingProduct) {
        await authFetch(`/api/admin/products/${editingProduct.id}`, {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload),
        });
      } else {
        await authFetch('/api/admin/products', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload),
        });
      }
      setProductModalOpen(false);
      await loadAllAdminData();
      onCatalogChanged();
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Lưu sản phẩm thất bại.');
    }
  };

  const handleDeleteProduct = async (id: number) => {
    try {
      await authFetch(`/api/admin/products/${id}`, { method: 'DELETE' });
      await loadAllAdminData();
      onCatalogChanged();
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Xóa sản phẩm thất bại.');
    }
  };

  const handleCreateCategory = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!catName.trim()) return;
    try {
      await authFetch('/api/admin/categories', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: catName,
          description: catDesc,
          imageUrl: STUDIO_IMAGE_PRESETS[0].url,
          sortOrder: categories.length + 1,
        }),
      });
      setCatName('');
      setCatDesc('');
      await loadAllAdminData();
      onCatalogChanged();
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Tạo danh mục thất bại.');
    }
  };

  const handleDeleteCategory = async (id: number) => {
    try {
      await authFetch(`/api/admin/categories/${id}`, { method: 'DELETE' });
      await loadAllAdminData();
      onCatalogChanged();
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Xóa danh mục thất bại.');
    }
  };

  const handleUpdateOrderStatus = async (orderId: number, status: OrderStatus) => {
    try {
      const updated = await authFetch(`/api/admin/orders/${orderId}/status`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status }),
      });
      if (selectedOrder && selectedOrder.id === orderId) {
        setSelectedOrder({ ...selectedOrder, status: updated.status });
      }
      await loadAllAdminData();
      onCatalogChanged();
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Cập nhật đơn hàng thất bại.');
    }
  };

  const handleCreateCoupon = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await authFetch('/api/admin/coupons', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          code: couponCode,
          description: couponDesc,
          discountType: couponType,
          discountValue: Number(couponValue),
          minOrderAmount: Number(couponMinOrder),
          isActive: true,
        }),
      });
      setCouponCode('');
      setCouponDesc('');
      await loadAllAdminData();
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Tạo mã giảm giá thất bại.');
    }
  };

  const handleToggleCoupon = async (coupon: Coupon) => {
    try {
      await authFetch(`/api/admin/coupons/${coupon.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ isActive: !coupon.isActive }),
      });
      await loadAllAdminData();
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Cập nhật mã thất bại.');
    }
  };

  const handleDeleteCoupon = async (id: number) => {
    try {
      await authFetch(`/api/admin/coupons/${id}`, { method: 'DELETE' });
      await loadAllAdminData();
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Xóa mã thất bại.');
    }
  };

  // Gate: loading / unauthenticated / unauthorized
  if (loading) {
    return (
      <div className="max-w-3xl mx-auto px-4 py-20 text-center text-sm text-[#526056]">
        Đang xác thực quyền quản trị...
      </div>
    );
  }

  if (!firebaseUser || profile?.role !== 'admin') {
    return (
      <div className="max-w-md mx-auto px-4 py-16">
        <div className="bg-white border border-[#E5E0D5] rounded-2xl p-6 sm:p-8 text-center space-y-5">
          <div className="w-12 h-12 rounded-xl bg-[#EBF5EE] text-[#1F6E43] flex items-center justify-center mx-auto">
            <LayoutDashboard className="w-6 h-6" />
          </div>
          <div className="space-y-2">
            <h1 className="font-display text-2xl font-bold text-[#132A1E]">
              Quản trị Thùy Vân Food
            </h1>
            {!firebaseUser ? (
              <p className="text-sm text-[#526056]">
                Đăng nhập bằng tài khoản Google quản trị viên để quản lý sản phẩm, đơn hàng, tồn kho và khách hàng.
              </p>
            ) : (
              <p className="text-sm text-rose-700">
                Tài khoản <strong>{firebaseUser.email}</strong> hiện có quyền Khách hàng, chưa được cấp quyền Quản trị viên.
              </p>
            )}
          </div>

          <div className="flex flex-col gap-2.5">
            {!firebaseUser ? (
              <button
                type="button"
                onClick={signInWithGoogle}
                className="h-11 px-5 rounded-lg bg-[#1F6E43] hover:bg-[#165332] text-white text-sm font-semibold transition-colors cursor-pointer"
              >
                Đăng nhập Google Quản trị
              </button>
            ) : (
              <button
                type="button"
                onClick={signOut}
                className="h-11 px-5 rounded-lg border border-[#DCD6C8] text-sm font-semibold text-[#1A241E] hover:bg-[#F6F3EB] cursor-pointer"
              >
                Đăng xuất & đổi tài khoản
              </button>
            )}
            <button
              type="button"
              onClick={onBackToStore}
              className="h-10 px-4 rounded-lg text-sm font-medium text-[#526056] hover:text-[#132A1E] inline-flex items-center justify-center gap-1.5 cursor-pointer"
            >
              <ArrowLeft className="w-4 h-4" />
              <span>Quay về cửa hàng</span>
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-6 sm:py-8">
      <div className="flex flex-col lg:flex-row gap-6">
        {/* Sidebar */}
        <aside className="lg:w-64 shrink-0 space-y-4">
          <div className="bg-white border border-[#E5E0D5] rounded-xl p-4 space-y-3">
            <div className="pb-3 border-b border-[#F0ECE2]">
              <div className="text-xs text-[#526056]">Quản trị viên</div>
              <div className="font-semibold text-sm text-[#132A1E] truncate">
                {profile.name || profile.email}
              </div>
              <div className="text-xs text-[#526056] truncate">{profile.email}</div>
            </div>

            <nav className="flex lg:flex-col gap-1 overflow-x-auto pb-1 lg:pb-0">
              {[
                { id: 'dashboard', label: 'Tổng quan', icon: LayoutDashboard },
                { id: 'products', label: 'Sản phẩm & Kho', icon: Package },
                { id: 'orders', label: 'Đơn hàng', icon: ShoppingCart },
                { id: 'customers', label: 'Khách hàng', icon: Users },
                { id: 'coupons', label: 'Mã giảm giá', icon: Tag },
              ].map((item) => {
                const Icon = item.icon;
                const active = tab === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setTab(item.id as AdminTab)}
                    className={`flex items-center gap-2.5 px-3 py-2.5 rounded-lg text-sm font-medium whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                      active
                        ? 'bg-[#1F6E43] text-white'
                        : 'text-[#3D4B41] hover:bg-[#F6F3EB]'
                    }`}
                  >
                    <Icon className="w-4 h-4 shrink-0" />
                    <span>{item.label}</span>
                  </button>
                );
              })}
            </nav>

            <div className="pt-3 border-t border-[#F0ECE2] flex gap-2">
              <button
                type="button"
                onClick={onBackToStore}
                className="flex-1 h-9 px-3 rounded-lg border border-[#DCD6C8] text-xs font-medium text-[#1A241E] hover:bg-[#F6F3EB] inline-flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <ArrowLeft className="w-3.5 h-3.5" />
                <span>Xem Shop</span>
              </button>
              <button
                type="button"
                onClick={signOut}
                className="h-9 px-3 rounded-lg border border-[#DCD6C8] text-xs font-medium text-rose-700 hover:bg-rose-50 inline-flex items-center justify-center cursor-pointer"
                aria-label="Đăng xuất"
              >
                <LogOut className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        </aside>

        {/* Main Content */}
        <main className="flex-1 min-w-0 space-y-6">
          {errorMsg && (
            <div className="p-3.5 rounded-xl bg-rose-50 border border-rose-200 text-sm text-rose-800 flex items-center justify-between gap-3">
              <span>{errorMsg}</span>
              <button
                type="button"
                onClick={() => setErrorMsg(null)}
                className="text-xs underline cursor-pointer"
              >
                Đóng
              </button>
            </div>
          )}

          {/* TAB 1: DASHBOARD */}
          {tab === 'dashboard' && (
            <div className="space-y-6">
              <div className="flex items-center justify-between gap-4">
                <h1 className="font-display text-2xl font-bold text-[#132A1E]">
                  Tổng quan kinh doanh
                </h1>
                <button
                  type="button"
                  onClick={loadAllAdminData}
                  disabled={busy}
                  className="h-9 px-3.5 rounded-lg border border-[#DCD6C8] bg-white text-xs font-semibold hover:bg-[#F6F3EB] cursor-pointer"
                >
                  {busy ? 'Đang tải...' : 'Làm mới dữ liệu'}
                </button>
              </div>

              {stats && (
                <>
                  <div className="grid grid-cols-2 md:grid-cols-5 gap-3 sm:gap-4">
                    <div className="bg-white border border-[#E5E0D5] rounded-xl p-4">
                      <div className="text-xs text-[#526056]">Tổng đơn hàng</div>
                      <div className="mt-1 font-mono-num text-2xl font-bold text-[#132A1E]">
                        {stats.totalOrders}
                      </div>
                    </div>
                    <div className="bg-white border border-[#E5E0D5] rounded-xl p-4 col-span-2 md:col-span-1">
                      <div className="text-xs text-[#526056]">Tổng doanh thu</div>
                      <div className="mt-1 font-mono-num text-xl font-bold text-[#1F6E43]">
                        {formatVND(stats.totalRevenue)}
                      </div>
                    </div>
                    <div className="bg-white border border-[#E5E0D5] rounded-xl p-4">
                      <div className="text-xs text-[#526056]">Số sản phẩm</div>
                      <div className="mt-1 font-mono-num text-2xl font-bold text-[#132A1E]">
                        {stats.totalProducts}
                      </div>
                    </div>
                    <div className="bg-white border border-[#E5E0D5] rounded-xl p-4">
                      <div className="text-xs text-[#526056]">Đơn đang xử lý</div>
                      <div className="mt-1 font-mono-num text-2xl font-bold text-amber-700">
                        {stats.processingOrders}
                      </div>
                    </div>
                    <div className="bg-white border border-[#E5E0D5] rounded-xl p-4">
                      <div className="text-xs text-[#526056]">Đơn hoàn thành</div>
                      <div className="mt-1 font-mono-num text-2xl font-bold text-emerald-700">
                        {stats.completedOrders}
                      </div>
                    </div>
                  </div>

                  {/* Low stock alert */}
                  {stats.lowStockProducts.length > 0 && (
                    <div className="bg-amber-50/70 border border-amber-200 rounded-xl p-4 space-y-2">
                      <div className="text-sm font-semibold text-amber-900">
                        Cảnh báo tồn kho thấp ({stats.lowStockProducts.length} mặt hàng)
                      </div>
                      <div className="flex flex-wrap gap-3 text-xs text-amber-800">
                        {stats.lowStockProducts.map((lp) => (
                          <span key={lp.id} className="font-medium">
                            {lp.name}: <strong className="font-mono-num">{lp.quantity ?? 0}</strong>
                          </span>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* Recent Orders */}
                  <div className="bg-white border border-[#E5E0D5] rounded-xl overflow-hidden">
                    <div className="px-4 py-3 border-b border-[#E5E0D5] flex items-center justify-between">
                      <h2 className="font-display font-semibold text-base text-[#132A1E]">
                        Đơn hàng gần đây
                      </h2>
                      <button
                        type="button"
                        onClick={() => setTab('orders')}
                        className="text-xs font-semibold text-[#1F6E43] hover:underline cursor-pointer"
                      >
                        Xem tất cả
                      </button>
                    </div>
                    {stats.recentOrders.length === 0 ? (
                      <div className="p-8 text-center text-sm text-[#526056]">
                        Chưa có đơn hàng nào. Khi khách đặt mua, đơn hàng thực tế sẽ hiển thị tại đây.
                      </div>
                    ) : (
                      <div className="overflow-x-auto">
                        <table className="w-full text-sm text-left">
                          <thead className="bg-[#F6F3EB] text-xs text-[#526056]">
                            <tr>
                              <th className="px-4 py-2.5 font-semibold">Mã đơn</th>
                              <th className="px-4 py-2.5 font-semibold">Khách hàng</th>
                              <th className="px-4 py-2.5 font-semibold">Trạng thái</th>
                              <th className="px-4 py-2.5 font-semibold text-right">Tổng tiền</th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-[#F0ECE2]">
                            {stats.recentOrders.map((o) => {
                              const meta = ORDER_STATUS_META[o.status];
                              return (
                                <tr key={o.id} className="hover:bg-[#FDFCF8]">
                                  <td className="px-4 py-3 font-mono-num font-semibold text-xs">
                                    {o.orderCode}
                                  </td>
                                  <td className="px-4 py-3">
                                    <div className="font-medium text-[#1A241E]">
                                      {o.customerName}
                                    </div>
                                    <div className="text-xs text-[#526056] font-mono-num">
                                      {o.customerPhone}
                                    </div>
                                  </td>
                                  <td className="px-4 py-3">
                                    <span
                                      className={`inline-block text-[11px] font-semibold px-2 py-0.5 rounded ${meta.bgColor} ${meta.textColor}`}
                                    >
                                      {meta.label}
                                    </span>
                                  </td>
                                  <td className="px-4 py-3 text-right font-mono-num font-bold text-[#1F6E43]">
                                    {formatVND(o.totalAmount)}
                                  </td>
                                </tr>
                              );
                            })}
                          </tbody>
                        </table>
                      </div>
                    )}
                  </div>
                </>
              )}
            </div>
          )}

          {/* TAB 2: PRODUCTS & CATEGORIES */}
          {tab === 'products' && (
            <div className="space-y-6">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <h1 className="font-display text-2xl font-bold text-[#132A1E]">
                  Quản lý sản phẩm & tồn kho
                </h1>
                <button
                  type="button"
                  onClick={openCreateProduct}
                  className="inline-flex items-center gap-2 h-10 px-4 rounded-lg bg-[#1F6E43] hover:bg-[#165332] text-white text-sm font-semibold cursor-pointer"
                >
                  <Plus className="w-4 h-4" />
                  <span>Thêm sản phẩm</span>
                </button>
              </div>

              <div className="bg-white border border-[#E5E0D5] rounded-xl overflow-hidden">
                <div className="overflow-x-auto">
                  <table className="w-full text-sm text-left">
                    <thead className="bg-[#F6F3EB] text-xs text-[#526056]">
                      <tr>
                        <th className="px-4 py-3 font-semibold">Sản phẩm</th>
                        <th className="px-4 py-3 font-semibold">Danh mục</th>
                        <th className="px-4 py-3 font-semibold text-right">Giá vốn</th>
                        <th className="px-4 py-3 font-semibold text-right">Giá bán</th>
                        <th className="px-4 py-3 font-semibold text-right">Tồn kho</th>
                        <th className="px-4 py-3 font-semibold text-right">Thao tác</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#F0ECE2]">
                      {products.map((p) => (
                        <tr key={p.id} className="hover:bg-[#FDFCF8]">
                          <td className="px-4 py-3">
                            <div className="flex items-center gap-3">
                              <div className="w-12 h-9 rounded-md overflow-hidden bg-[#F6F3EB] shrink-0">
                                <SmartImage
                                  src={p.imageUrl}
                                  alt={p.name}
                                  className="w-full h-full object-cover"
                                />
                              </div>
                              <div>
                                <div className="font-semibold text-[#1A241E]">{p.name}</div>
                                <div className="text-xs text-[#526056]">
                                  Đơn vị: {p.unit} · {p.isActive ? 'Đang bán' : 'Đang ẩn'}
                                </div>
                              </div>
                            </div>
                          </td>
                          <td className="px-4 py-3 text-xs text-[#3D4B41]">
                            {p.categoryName || 'Chưa phân loại'}
                          </td>
                          <td className="px-4 py-3 text-right font-mono-num text-xs text-[#526056]">
                            {formatVND(p.costPrice)}
                          </td>
                          <td className="px-4 py-3 text-right font-mono-num font-bold text-[#1F6E43]">
                            {formatVND(p.sellPrice)}
                          </td>
                          <td className="px-4 py-3 text-right font-mono-num">
                            <span
                              className={`font-semibold ${
                                p.stockQuantity <= p.lowStockThreshold
                                  ? 'text-rose-700'
                                  : 'text-[#1A241E]'
                              }`}
                            >
                              {p.stockQuantity}
                            </span>
                          </td>
                          <td className="px-4 py-3 text-right space-x-2 whitespace-nowrap">
                            <button
                              type="button"
                              onClick={() => openEditProduct(p)}
                              className="text-xs font-semibold text-[#1F6E43] hover:underline cursor-pointer"
                            >
                              Sửa
                            </button>
                            <button
                              type="button"
                              onClick={() => handleDeleteProduct(p.id)}
                              className="text-xs font-semibold text-rose-700 hover:underline cursor-pointer"
                            >
                              Xóa
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>

              {/* Category Management */}
              <div className="bg-white border border-[#E5E0D5] rounded-xl p-5 space-y-4">
                <h2 className="font-display text-base font-bold text-[#132A1E] flex items-center gap-2">
                  <FolderPlus className="w-4 h-4 text-[#1F6E43]" />
                  <span>Quản lý danh mục sản phẩm</span>
                </h2>
                <form
                  onSubmit={handleCreateCategory}
                  className="grid grid-cols-1 sm:grid-cols-3 gap-3"
                >
                  <input
                    type="text"
                    required
                    value={catName}
                    onChange={(e) => setCatName(e.target.value)}
                    placeholder="Tên danh mục mới (VD: Hải sản tươi)"
                    className="h-10 px-3 text-sm bg-[#FDFCF8] border border-[#DCD6C8] rounded-lg focus:outline-none focus:border-[#1F6E43]"
                  />
                  <input
                    type="text"
                    value={catDesc}
                    onChange={(e) => setCatDesc(e.target.value)}
                    placeholder="Mô tả ngắn..."
                    className="h-10 px-3 text-sm bg-[#FDFCF8] border border-[#DCD6C8] rounded-lg focus:outline-none focus:border-[#1F6E43]"
                  />
                  <button
                    type="submit"
                    className="h-10 px-4 rounded-lg bg-[#132A1E] hover:bg-[#1F6E43] text-white text-sm font-semibold cursor-pointer"
                  >
                    Thêm danh mục
                  </button>
                </form>

                <div className="divide-y divide-[#F0ECE2] border-t border-[#F0ECE2]">
                  {categories.map((c) => (
                    <div
                      key={c.id}
                      className="py-2.5 flex items-center justify-between gap-3 text-sm"
                    >
                      <div>
                        <span className="font-semibold text-[#1A241E]">{c.name}</span>
                        <span className="text-xs text-[#526056] ml-2">
                          ({c.productCount ?? 0} sản phẩm)
                        </span>
                      </div>
                      <button
                        type="button"
                        onClick={() => handleDeleteCategory(c.id)}
                        className="text-xs text-rose-700 hover:underline cursor-pointer"
                      >
                        Xóa
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* TAB 3: ORDERS */}
          {tab === 'orders' && (
            <div className="space-y-5">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <h1 className="font-display text-2xl font-bold text-[#132A1E]">
                  Quản lý đơn hàng
                </h1>
                <div className="flex flex-wrap gap-1.5">
                  {[
                    { key: 'all', label: 'Tất cả' },
                    { key: 'pending', label: 'Chờ xác nhận' },
                    { key: 'confirmed', label: 'Đã xác nhận' },
                    { key: 'shipping', label: 'Đang giao' },
                    { key: 'completed', label: 'Hoàn thành' },
                    { key: 'cancelled', label: 'Đã hủy' },
                  ].map((f) => (
                    <button
                      key={f.key}
                      type="button"
                      onClick={() => setOrderStatusFilter(f.key)}
                      className={`h-8 px-3 rounded-lg text-xs font-medium cursor-pointer transition-colors ${
                        orderStatusFilter === f.key
                          ? 'bg-[#1F6E43] text-white'
                          : 'bg-white border border-[#E5E0D5] text-[#3D4B41] hover:bg-[#F6F3EB]'
                      }`}
                    >
                      {f.label}
                    </button>
                  ))}
                </div>
              </div>

              <div className="bg-white border border-[#E5E0D5] rounded-xl overflow-hidden">
                {orders.length === 0 ? (
                  <div className="p-10 text-center text-sm text-[#526056]">
                    Không có đơn hàng nào trong trạng thái này.
                  </div>
                ) : (
                  <div className="overflow-x-auto">
                    <table className="w-full text-sm text-left">
                      <thead className="bg-[#F6F3EB] text-xs text-[#526056]">
                        <tr>
                          <th className="px-4 py-3 font-semibold">Mã đơn & Ngày</th>
                          <th className="px-4 py-3 font-semibold">Khách hàng</th>
                          <th className="px-4 py-3 font-semibold text-right">Tổng tiền</th>
                          <th className="px-4 py-3 font-semibold">Trạng thái</th>
                          <th className="px-4 py-3 font-semibold text-right">Thao tác</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-[#F0ECE2]">
                        {orders.map((o) => {
                          const meta = ORDER_STATUS_META[o.status];
                          return (
                            <tr key={o.id} className="hover:bg-[#FDFCF8]">
                              <td className="px-4 py-3">
                                <div className="font-mono-num text-xs font-bold text-[#132A1E]">
                                  {o.orderCode}
                                </div>
                                <div className="text-xs text-[#526056] font-mono-num">
                                  {formatDateVN(o.createdAt)}
                                </div>
                              </td>
                              <td className="px-4 py-3">
                                <div className="font-medium text-[#1A241E]">
                                  {o.customerName}
                                </div>
                                <div className="text-xs text-[#526056]">
                                  {o.customerPhone} · {o.shippingAddress}
                                </div>
                              </td>
                              <td className="px-4 py-3 text-right font-mono-num font-bold text-[#1F6E43]">
                                {formatVND(o.totalAmount)}
                              </td>
                              <td className="px-4 py-3">
                                <select
                                  value={o.status}
                                  onChange={(e) =>
                                    handleUpdateOrderStatus(
                                      o.id,
                                      e.target.value as OrderStatus
                                    )
                                  }
                                  className={`text-xs font-semibold px-2.5 py-1.5 rounded-lg cursor-pointer ${meta.bgColor} ${meta.textColor}`}
                                >
                                  <option value="pending">Chờ xác nhận</option>
                                  <option value="confirmed">Đã xác nhận</option>
                                  <option value="shipping">Đang giao hàng</option>
                                  <option value="completed">Hoàn thành</option>
                                  <option value="cancelled">Đã hủy</option>
                                </select>
                              </td>
                              <td className="px-4 py-3 text-right space-x-2 whitespace-nowrap">
                                <button
                                  type="button"
                                  onClick={() => setSelectedOrder(o)}
                                  className="inline-flex items-center gap-1 text-xs font-semibold text-[#1F6E43] hover:underline cursor-pointer"
                                >
                                  <Printer className="w-3.5 h-3.5" />
                                  <span>Chi tiết / In</span>
                                </button>
                                {o.status !== 'cancelled' && (
                                  <button
                                    type="button"
                                    onClick={() =>
                                      handleUpdateOrderStatus(o.id, 'cancelled')
                                    }
                                    className="text-xs font-semibold text-rose-700 hover:underline cursor-pointer"
                                  >
                                    Hủy đơn
                                  </button>
                                )}
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            </div>
          )}

          {/* TAB 4: CUSTOMERS */}
          {tab === 'customers' && (
            <div className="space-y-5">
              <h1 className="font-display text-2xl font-bold text-[#132A1E]">
                Quản lý khách hàng
              </h1>
              <div className="bg-white border border-[#E5E0D5] rounded-xl overflow-hidden">
                {customers.length === 0 ? (
                  <div className="p-10 text-center text-sm text-[#526056]">
                    Chưa có dữ liệu khách hàng. Khách hàng mới sẽ được lưu tự động khi đặt đơn hàng.
                  </div>
                ) : (
                  <div className="overflow-x-auto">
                    <table className="w-full text-sm text-left">
                      <thead className="bg-[#F6F3EB] text-xs text-[#526056]">
                        <tr>
                          <th className="px-4 py-3 font-semibold">Họ tên</th>
                          <th className="px-4 py-3 font-semibold">Số điện thoại</th>
                          <th className="px-4 py-3 font-semibold">Địa chỉ</th>
                          <th className="px-4 py-3 font-semibold text-right">Số đơn</th>
                          <th className="px-4 py-3 font-semibold text-right">Tổng chi tiêu</th>
                          <th className="px-4 py-3 font-semibold text-right">Lịch sử</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-[#F0ECE2]">
                        {customers.map((c) => (
                          <tr key={c.id} className="hover:bg-[#FDFCF8]">
                            <td className="px-4 py-3 font-semibold text-[#1A241E]">
                              {c.fullName}
                            </td>
                            <td className="px-4 py-3 font-mono-num text-xs">
                              {c.phone}
                            </td>
                            <td className="px-4 py-3 text-xs text-[#526056] max-w-xs truncate">
                              {c.address}
                            </td>
                            <td className="px-4 py-3 text-right font-mono-num">
                              {c.orderCount}
                            </td>
                            <td className="px-4 py-3 text-right font-mono-num font-bold text-[#1F6E43]">
                              {formatVND(c.totalSpent)}
                            </td>
                            <td className="px-4 py-3 text-right">
                              <button
                                type="button"
                                onClick={() => setSelectedCustomer(c)}
                                className="text-xs font-semibold text-[#1F6E43] hover:underline cursor-pointer"
                              >
                                Xem lịch sử
                              </button>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            </div>
          )}

          {/* TAB 5: COUPONS */}
          {tab === 'coupons' && (
            <div className="space-y-6">
              <h1 className="font-display text-2xl font-bold text-[#132A1E]">
                Quản lý mã giảm giá
              </h1>

              <form
                onSubmit={handleCreateCoupon}
                className="bg-white border border-[#E5E0D5] rounded-xl p-5 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3 items-end"
              >
                <div>
                  <label className="block text-xs font-medium text-[#3D4B41] mb-1">
                    Mã giảm giá *
                  </label>
                  <input
                    required
                    type="text"
                    value={couponCode}
                    onChange={(e) => setCouponCode(e.target.value.toUpperCase())}
                    placeholder="VD: GIAM10"
                    className="w-full h-10 px-3 text-sm border border-[#DCD6C8] rounded-lg uppercase font-mono-num"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#3D4B41] mb-1">
                    Loại giảm
                  </label>
                  <select
                    value={couponType}
                    onChange={(e) =>
                      setCouponType(e.target.value as 'percent' | 'fixed')
                    }
                    className="w-full h-10 px-3 text-sm border border-[#DCD6C8] rounded-lg bg-white"
                  >
                    <option value="percent">Phần trăm (%)</option>
                    <option value="fixed">Số tiền cố định (đ)</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#3D4B41] mb-1">
                    Giá trị *
                  </label>
                  <input
                    required
                    type="number"
                    min="1"
                    value={couponValue}
                    onChange={(e) => setCouponValue(e.target.value)}
                    className="w-full h-10 px-3 text-sm border border-[#DCD6C8] rounded-lg font-mono-num"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#3D4B41] mb-1">
                    Đơn tối thiểu (đ)
                  </label>
                  <input
                    type="number"
                    min="0"
                    value={couponMinOrder}
                    onChange={(e) => setCouponMinOrder(e.target.value)}
                    className="w-full h-10 px-3 text-sm border border-[#DCD6C8] rounded-lg font-mono-num"
                  />
                </div>
                <button
                  type="submit"
                  className="h-10 px-4 rounded-lg bg-[#1F6E43] hover:bg-[#165332] text-white text-sm font-semibold cursor-pointer"
                >
                  Tạo mã mới
                </button>
                <div className="sm:col-span-2 lg:col-span-5">
                  <input
                    type="text"
                    value={couponDesc}
                    onChange={(e) => setCouponDesc(e.target.value)}
                    placeholder="Mô tả chương trình khuyến mãi..."
                    className="w-full h-9 px-3 text-sm border border-[#DCD6C8] rounded-lg"
                  />
                </div>
              </form>

              <div className="bg-white border border-[#E5E0D5] rounded-xl overflow-hidden">
                <table className="w-full text-sm text-left">
                  <thead className="bg-[#F6F3EB] text-xs text-[#526056]">
                    <tr>
                      <th className="px-4 py-3 font-semibold">Mã</th>
                      <th className="px-4 py-3 font-semibold">Mức giảm</th>
                      <th className="px-4 py-3 font-semibold">Đơn tối thiểu</th>
                      <th className="px-4 py-3 font-semibold">Đã dùng</th>
                      <th className="px-4 py-3 font-semibold">Trạng thái</th>
                      <th className="px-4 py-3 font-semibold text-right">Thao tác</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#F0ECE2]">
                    {coupons.map((c) => (
                      <tr key={c.id}>
                        <td className="px-4 py-3">
                          <div className="font-mono-num font-bold text-[#132A1E]">
                            {c.code}
                          </div>
                          <div className="text-xs text-[#526056]">{c.description}</div>
                        </td>
                        <td className="px-4 py-3 font-mono-num font-semibold text-[#1F6E43]">
                          {c.discountType === 'percent'
                            ? `${c.discountValue}%`
                            : formatVND(c.discountValue)}
                        </td>
                        <td className="px-4 py-3 font-mono-num text-xs">
                          {formatVND(c.minOrderAmount)}
                        </td>
                        <td className="px-4 py-3 font-mono-num text-xs">
                          {c.usedCount}
                          {c.maxUses ? ` / ${c.maxUses}` : ''}
                        </td>
                        <td className="px-4 py-3">
                          <button
                            type="button"
                            onClick={() => handleToggleCoupon(c)}
                            className={`text-xs font-semibold px-2.5 py-1 rounded cursor-pointer ${
                              c.isActive
                                ? 'bg-emerald-50 text-emerald-800 border border-emerald-200'
                                : 'bg-slate-100 text-slate-600 border border-slate-200'
                            }`}
                          >
                            {c.isActive ? 'Đang kích hoạt' : 'Tạm ngưng'}
                          </button>
                        </td>
                        <td className="px-4 py-3 text-right">
                          <button
                            type="button"
                            onClick={() => handleDeleteCoupon(c.id)}
                            className="text-rose-700 hover:underline text-xs font-semibold cursor-pointer inline-flex items-center gap-1"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                            <span>Xóa</span>
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </main>
      </div>

      {/* Product Add/Edit Modal */}
      {productModalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#132A1E]/55 backdrop-blur-xs"
          onClick={() => setProductModalOpen(false)}
        >
          <div
            className="bg-[#FDFCF8] border border-[#E5E0D5] rounded-2xl max-w-2xl w-full max-h-[92vh] overflow-y-auto shadow-xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="px-5 py-4 border-b border-[#E5E0D5] flex items-center justify-between bg-white sticky top-0 z-10">
              <h2 className="font-display text-lg font-bold text-[#132A1E]">
                {editingProduct ? 'Cập nhật sản phẩm' : 'Thêm sản phẩm mới'}
              </h2>
              <button
                type="button"
                onClick={() => setProductModalOpen(false)}
                className="w-9 h-9 inline-flex items-center justify-center rounded-lg hover:bg-[#F2EFE7] cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSaveProduct} className="p-5 space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="sm:col-span-2">
                  <label className="block text-xs font-medium text-[#3D4B41] mb-1">
                    Tên sản phẩm *
                  </label>
                  <input
                    required
                    type="text"
                    value={pName}
                    onChange={(e) => setPName(e.target.value)}
                    className="w-full h-10 px-3 text-sm bg-white border border-[#DCD6C8] rounded-lg"
                  />
                </div>

                <div>
                  <label className="block text-xs font-medium text-[#3D4B41] mb-1">
                    Danh mục
                  </label>
                  <select
                    value={pCategoryId}
                    onChange={(e) => setPCategoryId(e.target.value)}
                    className="w-full h-10 px-3 text-sm bg-white border border-[#DCD6C8] rounded-lg"
                  >
                    <option value="">Chọn danh mục</option>
                    {categories.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.name}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-medium text-[#3D4B41] mb-1">
                    Đơn vị tính *
                  </label>
                  <input
                    required
                    type="text"
                    value={pUnit}
                    onChange={(e) => setPUnit(e.target.value)}
                    placeholder="kg, hộp, khay 500g, con..."
                    className="w-full h-10 px-3 text-sm bg-white border border-[#DCD6C8] rounded-lg"
                  />
                </div>

                <div>
                  <label className="block text-xs font-medium text-[#3D4B41] mb-1">
                    Giá vốn (đ) *
                  </label>
                  <input
                    required
                    type="number"
                    min="0"
                    value={pCostPrice}
                    onChange={(e) => setPCostPrice(e.target.value)}
                    className="w-full h-10 px-3 text-sm bg-white border border-[#DCD6C8] rounded-lg font-mono-num"
                  />
                </div>

                <div>
                  <label className="block text-xs font-medium text-[#3D4B41] mb-1">
                    Giá bán lẻ (đ) *
                  </label>
                  <input
                    required
                    type="number"
                    min="1"
                    value={pSellPrice}
                    onChange={(e) => setPSellPrice(e.target.value)}
                    className="w-full h-10 px-3 text-sm bg-white border border-[#DCD6C8] rounded-lg font-mono-num"
                  />
                </div>

                <div>
                  <label className="block text-xs font-medium text-[#3D4B41] mb-1">
                    Giá sỉ nhà hàng (đ)
                  </label>
                  <input
                    type="number"
                    min="0"
                    value={pWholesalePrice}
                    onChange={(e) => setPWholesalePrice(e.target.value)}
                    className="w-full h-10 px-3 text-sm bg-white border border-[#DCD6C8] rounded-lg font-mono-num"
                  />
                </div>

                <div>
                  <label className="block text-xs font-medium text-[#3D4B41] mb-1">
                    Số lượng tồn kho *
                  </label>
                  <input
                    required
                    type="number"
                    min="0"
                    value={pStock}
                    onChange={(e) => setPStock(e.target.value)}
                    className="w-full h-10 px-3 text-sm bg-white border border-[#DCD6C8] rounded-lg font-mono-num"
                  />
                </div>

                <div>
                  <label className="block text-xs font-medium text-[#3D4B41] mb-1">
                    Nguồn gốc / Xuất xứ
                  </label>
                  <input
                    type="text"
                    value={pOrigin}
                    onChange={(e) => setPOrigin(e.target.value)}
                    className="w-full h-10 px-3 text-sm bg-white border border-[#DCD6C8] rounded-lg"
                  />
                </div>

                <div>
                  <label className="block text-xs font-medium text-[#3D4B41] mb-1">
                    Ngưỡng cảnh báo sắp hết
                  </label>
                  <input
                    type="number"
                    min="1"
                    value={pLowThreshold}
                    onChange={(e) => setPLowThreshold(e.target.value)}
                    className="w-full h-10 px-3 text-sm bg-white border border-[#DCD6C8] rounded-lg font-mono-num"
                  />
                </div>
              </div>

              {/* Image Upload & Preset Picker */}
              <div className="p-4 bg-white border border-[#E5E0D5] rounded-xl space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-xs font-semibold text-[#1A241E]">
                    Hình ảnh sản phẩm
                  </span>
                  <label className="inline-flex items-center gap-1.5 h-8 px-3 rounded-lg bg-[#EBF5EE] text-[#1F6E43] text-xs font-semibold cursor-pointer hover:bg-[#DCF0E2]">
                    <Upload className="w-3.5 h-3.5" />
                    <span>{uploadingImg ? 'Đang tải...' : 'Tải ảnh từ máy'}</span>
                    <input
                      type="file"
                      accept="image/png,image/jpeg,image/webp"
                      onChange={handleImageFileChange}
                      className="hidden"
                    />
                  </label>
                </div>

                <div className="flex items-center gap-3">
                  <div className="w-20 h-16 rounded-lg overflow-hidden bg-[#F6F3EB] border border-[#E5E0D5] shrink-0">
                    <SmartImage
                      src={pImageUrl}
                      alt={pName || 'Xem trước'}
                      className="w-full h-full object-cover"
                    />
                  </div>
                  <select
                    value={pImageUrl}
                    onChange={(e) => setPImageUrl(e.target.value)}
                    className="flex-1 h-10 px-3 text-xs bg-[#FDFCF8] border border-[#DCD6C8] rounded-lg"
                  >
                    {STUDIO_IMAGE_PRESETS.map((preset) => (
                      <option key={preset.url} value={preset.url}>
                        Ảnh mẫu: {preset.label}
                      </option>
                    ))}
                    {!STUDIO_IMAGE_PRESETS.some((s) => s.url === pImageUrl) && (
                      <option value={pImageUrl}>Ảnh đã tải lên ({pImageUrl})</option>
                    )}
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-[#3D4B41] mb-1">
                  Mô tả sản phẩm
                </label>
                <textarea
                  rows={3}
                  value={pDesc}
                  onChange={(e) => setPDesc(e.target.value)}
                  className="w-full p-3 text-sm bg-white border border-[#DCD6C8] rounded-lg"
                />
              </div>

              <div className="flex items-center gap-6 text-sm">
                <label className="inline-flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={pFeatured}
                    onChange={(e) => setPFeatured(e.target.checked)}
                    className="accent-[#1F6E43]"
                  />
                  <span>Sản phẩm nổi bật</span>
                </label>
                <label className="inline-flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={pActive}
                    onChange={(e) => setPActive(e.target.checked)}
                    className="accent-[#1F6E43]"
                  />
                  <span>Đang mở bán</span>
                </label>
              </div>

              <div className="pt-2 flex justify-end gap-2.5">
                <button
                  type="button"
                  onClick={() => setProductModalOpen(false)}
                  className="h-10 px-4 rounded-lg border border-[#DCD6C8] text-sm font-medium cursor-pointer"
                >
                  Hủy
                </button>
                <button
                  type="submit"
                  className="h-10 px-5 rounded-lg bg-[#1F6E43] hover:bg-[#165332] text-white text-sm font-semibold cursor-pointer"
                >
                  {editingProduct ? 'Lưu thay đổi' : 'Tạo sản phẩm'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Order Detail & Printable Invoice Modal */}
      {selectedOrder && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#132A1E]/55 backdrop-blur-xs"
          onClick={() => setSelectedOrder(null)}
        >
          <div
            id="printable-invoice"
            className="bg-white border border-[#E5E0D5] rounded-2xl max-w-2xl w-full max-h-[92vh] overflow-y-auto p-6 space-y-5 shadow-xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between border-b border-[#E5E0D5] pb-4">
              <div>
                <div className="font-display text-lg font-bold text-[#132A1E]">
                  CÔNG TY TNHH TM DV THUỲ VÂN FOOD
                </div>
                <div className="text-xs text-[#526056]">
                  Tươi ngon mỗi ngày – An tâm từng bữa ăn · Hotline: 0909 688 345
                </div>
                <div className="mt-2 font-mono-num text-sm font-bold text-[#1F6E43]">
                  HÓA ĐƠN BÁN HÀNG #{selectedOrder.orderCode}
                </div>
              </div>
              <div className="flex items-center gap-2 no-print">
                <button
                  type="button"
                  onClick={() => window.print()}
                  className="inline-flex items-center gap-1.5 h-9 px-3 rounded-lg bg-[#1F6E43] text-white text-xs font-semibold cursor-pointer"
                >
                  <Printer className="w-3.5 h-3.5" />
                  <span>In hóa đơn</span>
                </button>
                <button
                  type="button"
                  onClick={() => setSelectedOrder(null)}
                  className="w-9 h-9 inline-flex items-center justify-center rounded-lg hover:bg-[#F2EFE7] cursor-pointer"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm">
              <div className="space-y-1">
                <div className="text-xs text-[#526056]">Khách hàng</div>
                <div className="font-semibold">{selectedOrder.customerName}</div>
                <div className="font-mono-num text-xs">{selectedOrder.customerPhone}</div>
                <div className="text-xs text-[#3D4B41]">{selectedOrder.shippingAddress}</div>
              </div>
              <div className="space-y-1 sm:text-right">
                <div className="text-xs text-[#526056]">Thông tin đơn</div>
                <div className="text-xs font-mono-num">
                  Ngày đặt: {formatDateVN(selectedOrder.createdAt)}
                </div>
                <div className="text-xs">
                  Thanh toán:{' '}
                  {selectedOrder.paymentMethod === 'bank_transfer'
                    ? 'Chuyển khoản'
                    : 'Tiền mặt (COD)'}
                </div>
                <div className="text-xs font-semibold">
                  Trạng thái: {ORDER_STATUS_META[selectedOrder.status].label}
                </div>
              </div>
            </div>

            {selectedOrder.note && (
              <div className="p-3 rounded-lg bg-[#F6F3EB] text-xs text-[#3D4B41]">
                <strong>Ghi chú:</strong> {selectedOrder.note}
              </div>
            )}

            <table className="w-full text-sm border-t border-b border-[#E5E0D5]">
              <thead>
                <tr className="text-xs text-[#526056] border-b border-[#E5E0D5]">
                  <th className="py-2 text-left">Sản phẩm</th>
                  <th className="py-2 text-right">Đơn giá</th>
                  <th className="py-2 text-right">SL</th>
                  <th className="py-2 text-right">Thành tiền</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#F0ECE2]">
                {(selectedOrder.items || []).map((it, idx) => (
                  <tr key={idx}>
                    <td className="py-2.5">
                      {it.productName}{' '}
                      <span className="text-xs text-[#526056]">({it.unit})</span>
                    </td>
                    <td className="py-2.5 text-right font-mono-num">
                      {formatVND(it.unitPrice)}
                    </td>
                    <td className="py-2.5 text-right font-mono-num">{it.quantity}</td>
                    <td className="py-2.5 text-right font-mono-num font-semibold">
                      {formatVND(it.lineTotal)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>

            <div className="space-y-1.5 text-sm max-w-xs ml-auto">
              <div className="flex justify-between text-[#526056]">
                <span>Tạm tính:</span>
                <span className="font-mono-num">{formatVND(selectedOrder.subtotalAmount)}</span>
              </div>
              {selectedOrder.discountAmount > 0 && (
                <div className="flex justify-between text-[#1F6E43]">
                  <span>Giảm giá ({selectedOrder.couponCode}):</span>
                  <span className="font-mono-num">
                    -{formatVND(selectedOrder.discountAmount)}
                  </span>
                </div>
              )}
              <div className="flex justify-between text-[#526056]">
                <span>Phí giao hàng:</span>
                <span className="font-mono-num">
                  {selectedOrder.shippingFee === 0
                    ? 'Miễn phí'
                    : formatVND(selectedOrder.shippingFee)}
                </span>
              </div>
              <div className="flex justify-between text-base font-bold text-[#132A1E] pt-2 border-t border-[#E5E0D5]">
                <span>Tổng cộng:</span>
                <span className="font-mono-num text-[#1F6E43]">
                  {formatVND(selectedOrder.totalAmount)}
                </span>
              </div>
            </div>

            <div className="pt-3 border-t border-[#E5E0D5] flex flex-wrap items-center justify-between gap-3 no-print">
              <span className="text-xs text-[#526056]">Cập nhật trạng thái đơn:</span>
              <div className="flex flex-wrap gap-1.5">
                {(
                  ['pending', 'confirmed', 'shipping', 'completed', 'cancelled'] as OrderStatus[]
                ).map((st) => (
                  <button
                    key={st}
                    type="button"
                    onClick={() => handleUpdateOrderStatus(selectedOrder.id, st)}
                    className={`h-8 px-2.5 rounded-lg text-xs font-semibold cursor-pointer ${
                      selectedOrder.status === st
                        ? 'bg-[#1F6E43] text-white'
                        : 'border border-[#DCD6C8] text-[#3D4B41] hover:bg-[#F6F3EB]'
                    }`}
                  >
                    {ORDER_STATUS_META[st].label}
                  </button>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Customer Purchase History Modal */}
      {selectedCustomer && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#132A1E]/55 backdrop-blur-xs"
          onClick={() => setSelectedCustomer(null)}
        >
          <div
            className="bg-[#FDFCF8] border border-[#E5E0D5] rounded-2xl max-w-xl w-full max-h-[85vh] overflow-y-auto p-6 space-y-4 shadow-xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-[#E5E0D5] pb-3">
              <div>
                <h2 className="font-display text-lg font-bold text-[#132A1E]">
                  {selectedCustomer.fullName}
                </h2>
                <div className="text-xs text-[#526056]">
                  {selectedCustomer.phone} · {selectedCustomer.address}
                </div>
              </div>
              <button
                type="button"
                onClick={() => setSelectedCustomer(null)}
                className="w-8 h-8 inline-flex items-center justify-center rounded-lg hover:bg-[#F2EFE7] cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="space-y-2.5">
              {selectedCustomer.orders.length === 0 ? (
                <p className="text-sm text-[#526056]">Chưa có lịch sử mua hàng.</p>
              ) : (
                selectedCustomer.orders.map((o) => (
                  <div
                    key={o.id}
                    className="p-3 bg-white border border-[#E5E0D5] rounded-xl flex items-center justify-between text-sm"
                  >
                    <div>
                      <div className="font-mono-num font-bold text-xs">{o.orderCode}</div>
                      <div className="text-xs text-[#526056]">
                        {formatDateVN(o.createdAt)} · {ORDER_STATUS_META[o.status].label}
                      </div>
                    </div>
                    <div className="font-mono-num font-bold text-[#1F6E43]">
                      {formatVND(o.totalAmount)}
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

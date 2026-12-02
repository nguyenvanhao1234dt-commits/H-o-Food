import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import dotenv from 'dotenv';
import express from 'express';
import {
  createCategory,
  createCouponAdmin,
  createOrderTransaction,
  createProductWithInventory,
  deleteCategory,
  deleteCouponAdmin,
  deleteProduct,
  getAdminDashboardStats,
  getProductById,
  listAllOrdersAdmin,
  listCategories,
  listCouponsAdmin,
  listCustomersAdmin,
  listOrdersForUser,
  listProducts,
  toggleCouponAdmin,
  updateCategory,
  updateOrderStatusAdmin,
  updateProductWithInventory,
  validateCoupon,
} from './src/db/queries.ts';
import {
  optionalAuth,
  requireAdmin,
  requireAuth,
  type AuthRequest,
} from './src/middleware/auth.ts';

dotenv.config();

const PORT = Number(process.env.PORT) || 3000;
const app = express();
const uploadsDir = path.resolve(process.cwd(), 'uploads');

if (!fs.existsSync(uploadsDir)) {
  fs.mkdirSync(uploadsDir, { recursive: true });
}

app.use(express.json({ limit: '5mb' }));
app.use('/uploads', express.static(uploadsDir));

function slugifyVietnamese(input: string): string {
  return input
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/g, 'd')
    .replace(/Đ/g, 'D')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 80);
}

// Health check
app.get('/api/health', (_req, res) => {
  res.json({ ok: true });
});

// Public Storefront APIs
app.get('/api/categories', async (_req, res) => {
  try {
    const data = await listCategories();
    res.json(data);
  } catch (error) {
    res.status(500).json({
      error: error instanceof Error ? error.message : 'Lỗi tải danh mục.',
    });
  }
});

app.get('/api/products', async (req, res) => {
  try {
    const search = typeof req.query.search === 'string' ? req.query.search : undefined;
    const category =
      typeof req.query.category === 'string' ? req.query.category : undefined;
    const sort = typeof req.query.sort === 'string' ? req.query.sort : undefined;
    const data = await listProducts({
      search,
      categorySlug: category,
      sort,
      includeInactive: false,
    });
    res.json(data);
  } catch (error) {
    res.status(500).json({
      error: error instanceof Error ? error.message : 'Lỗi tải sản phẩm.',
    });
  }
});

app.get('/api/products/:id', async (req, res) => {
  const id = Number(req.params.id);
  if (!Number.isInteger(id) || id <= 0) {
    return res.status(400).json({ error: 'Mã sản phẩm không hợp lệ.' });
  }
  try {
    const product = await getProductById(id);
    if (!product || !product.isActive) {
      return res.status(404).json({ error: 'Không tìm thấy sản phẩm.' });
    }
    res.json(product);
  } catch (error) {
    res.status(500).json({
      error: error instanceof Error ? error.message : 'Lỗi tải chi tiết sản phẩm.',
    });
  }
});

app.post('/api/coupons/validate', async (req, res) => {
  const code = typeof req.body?.code === 'string' ? req.body.code : '';
  const subtotalAmount = Number(req.body?.subtotalAmount ?? 0);
  if (!Number.isFinite(subtotalAmount) || subtotalAmount < 0) {
    return res.status(400).json({ valid: false, message: 'Giá trị đơn hàng không hợp lệ.' });
  }
  try {
    const result = await validateCoupon(code, Math.round(subtotalAmount));
    res.json(result);
  } catch (error) {
    res.status(500).json({
      valid: false,
      message: error instanceof Error ? error.message : 'Không thể kiểm tra mã giảm giá.',
    });
  }
});

app.post('/api/orders', optionalAuth, async (req: AuthRequest, res) => {
  const body = req.body ?? {};
  const customerName =
    typeof body.customerName === 'string' ? body.customerName.trim() : '';
  const customerPhone =
    typeof body.customerPhone === 'string' ? body.customerPhone.trim() : '';
  const customerEmail =
    typeof body.customerEmail === 'string' ? body.customerEmail.trim() : '';
  const shippingAddress =
    typeof body.shippingAddress === 'string' ? body.shippingAddress.trim() : '';
  const paymentMethod =
    body.paymentMethod === 'bank_transfer' ? 'bank_transfer' : 'cod';
  const couponCode =
    typeof body.couponCode === 'string' ? body.couponCode.trim() : undefined;
  const note = typeof body.note === 'string' ? body.note.trim() : undefined;
  const rawItems: unknown[] = Array.isArray(body.items) ? body.items : [];

  if (customerName.length < 2) {
    return res.status(400).json({ error: 'Vui lòng nhập họ tên người nhận.' });
  }
  if (!/^[0-9+\s.-]{8,15}$/.test(customerPhone)) {
    return res.status(400).json({ error: 'Số điện thoại không hợp lệ.' });
  }
  if (shippingAddress.length < 5) {
    return res.status(400).json({ error: 'Vui lòng nhập địa chỉ giao hàng chi tiết.' });
  }

  const items = rawItems
    .map((it) => {
      const rec = it as Record<string, unknown>;
      return {
        productId: Number(rec?.productId),
        quantity: Number(rec?.quantity),
      };
    })
    .filter(
      (it) =>
        Number.isInteger(it.productId) &&
        it.productId > 0 &&
        Number.isFinite(it.quantity) &&
        it.quantity >= 1
    );

  if (items.length === 0) {
    return res.status(400).json({ error: 'Giỏ hàng chưa có sản phẩm hợp lệ.' });
  }

  try {
    const order = await createOrderTransaction({
      userUid: req.user?.uid ?? null,
      userId: req.dbUser?.id ?? null,
      customerName,
      customerPhone,
      customerEmail: customerEmail || req.user?.email || '',
      shippingAddress,
      paymentMethod,
      couponCode,
      note,
      items,
    });
    res.status(201).json(order);
  } catch (error) {
    res.status(400).json({
      error: error instanceof Error ? error.message : 'Đặt hàng thất bại.',
    });
  }
});

// Authenticated User Routes
app.get('/api/auth/me', requireAuth, (req: AuthRequest, res) => {
  res.json({
    id: req.dbUser?.id,
    uid: req.dbUser?.uid,
    email: req.dbUser?.email,
    name: req.dbUser?.name,
    role: req.dbUser?.role,
  });
});

app.get('/api/my-orders', requireAuth, async (req: AuthRequest, res) => {
  try {
    const orders = await listOrdersForUser(req.user!.uid, req.user?.email);
    res.json(orders);
  } catch (error) {
    res.status(500).json({
      error: error instanceof Error ? error.message : 'Không thể tải đơn hàng.',
    });
  }
});

// Admin Protected Routes
app.get('/api/admin/dashboard', requireAuth, requireAdmin, async (_req, res) => {
  try {
    const stats = await getAdminDashboardStats();
    res.json(stats);
  } catch (error) {
    res.status(500).json({
      error: error instanceof Error ? error.message : 'Lỗi tải thống kê.',
    });
  }
});

app.get('/api/admin/products', requireAuth, requireAdmin, async (_req, res) => {
  try {
    const data = await listProducts({ includeInactive: true });
    res.json(data);
  } catch (error) {
    res.status(500).json({
      error: error instanceof Error ? error.message : 'Lỗi tải sản phẩm.',
    });
  }
});

app.post('/api/admin/products', requireAuth, requireAdmin, async (req, res) => {
  const b = req.body ?? {};
  const name = typeof b.name === 'string' ? b.name.trim() : '';
  const unit = typeof b.unit === 'string' ? b.unit.trim() : 'kg';
  const sellPrice = Number(b.sellPrice);
  const costPrice = Number(b.costPrice ?? 0);
  const wholesalePrice =
    b.wholesalePrice !== undefined && b.wholesalePrice !== null && b.wholesalePrice !== ''
      ? Number(b.wholesalePrice)
      : null;
  const stockQuantity = Number(b.stockQuantity ?? 0);

  if (!name || !Number.isFinite(sellPrice) || sellPrice <= 0) {
    return res
      .status(400)
      .json({ error: 'Tên sản phẩm và giá bán hợp lệ là bắt buộc.' });
  }

  const baseSlug = slugifyVietnamese(name) || `san-pham-${Date.now()}`;
  const slug = `${baseSlug}-${crypto.randomBytes(2).toString('hex')}`;

  try {
    const created = await createProductWithInventory({
      categoryId: b.categoryId ? Number(b.categoryId) : null,
      name,
      slug,
      description: typeof b.description === 'string' ? b.description : '',
      origin: typeof b.origin === 'string' ? b.origin : '',
      unit,
      costPrice: Number.isFinite(costPrice) ? costPrice : 0,
      sellPrice,
      wholesalePrice:
        wholesalePrice !== null && Number.isFinite(wholesalePrice)
          ? wholesalePrice
          : null,
      imageUrl: typeof b.imageUrl === 'string' ? b.imageUrl : '',
      isFeatured: Boolean(b.isFeatured ?? true),
      isActive: Boolean(b.isActive ?? true),
      stockQuantity: Number.isFinite(stockQuantity) ? stockQuantity : 0,
      lowStockThreshold: Number(b.lowStockThreshold ?? 10),
    });
    res.status(201).json(created);
  } catch (error) {
    res.status(500).json({
      error: error instanceof Error ? error.message : 'Không thể tạo sản phẩm.',
    });
  }
});

app.put('/api/admin/products/:id', requireAuth, requireAdmin, async (req, res) => {
  const id = Number(req.params.id);
  if (!Number.isInteger(id) || id <= 0) {
    return res.status(400).json({ error: 'Mã sản phẩm không hợp lệ.' });
  }
  const b = req.body ?? {};
  try {
    const updated = await updateProductWithInventory(id, {
      categoryId:
        b.categoryId !== undefined ? (b.categoryId ? Number(b.categoryId) : null) : undefined,
      name: typeof b.name === 'string' ? b.name : undefined,
      description: typeof b.description === 'string' ? b.description : undefined,
      origin: typeof b.origin === 'string' ? b.origin : undefined,
      unit: typeof b.unit === 'string' ? b.unit : undefined,
      costPrice: b.costPrice !== undefined ? Number(b.costPrice) : undefined,
      sellPrice: b.sellPrice !== undefined ? Number(b.sellPrice) : undefined,
      wholesalePrice:
        b.wholesalePrice !== undefined
          ? b.wholesalePrice === '' || b.wholesalePrice === null
            ? null
            : Number(b.wholesalePrice)
          : undefined,
      imageUrl: typeof b.imageUrl === 'string' ? b.imageUrl : undefined,
      isFeatured: b.isFeatured !== undefined ? Boolean(b.isFeatured) : undefined,
      isActive: b.isActive !== undefined ? Boolean(b.isActive) : undefined,
      stockQuantity: b.stockQuantity !== undefined ? Number(b.stockQuantity) : undefined,
      lowStockThreshold:
        b.lowStockThreshold !== undefined ? Number(b.lowStockThreshold) : undefined,
    });
    if (!updated) {
      return res.status(404).json({ error: 'Không tìm thấy sản phẩm.' });
    }
    res.json(updated);
  } catch (error) {
    res.status(500).json({
      error: error instanceof Error ? error.message : 'Không thể cập nhật sản phẩm.',
    });
  }
});

app.delete('/api/admin/products/:id', requireAuth, requireAdmin, async (req, res) => {
  const id = Number(req.params.id);
  if (!Number.isInteger(id) || id <= 0) {
    return res.status(400).json({ error: 'Mã sản phẩm không hợp lệ.' });
  }
  try {
    const deleted = await deleteProduct(id);
    if (!deleted) {
      return res.status(404).json({ error: 'Không tìm thấy sản phẩm.' });
    }
    res.json({ ok: true, id });
  } catch (error) {
    res.status(500).json({
      error: error instanceof Error ? error.message : 'Không thể xóa sản phẩm.',
    });
  }
});

app.post('/api/admin/upload-image', requireAuth, requireAdmin, async (req, res) => {
  const dataUrl = typeof req.body?.dataUrl === 'string' ? req.body.dataUrl : '';
  const match = /^data:(image\/(?:png|jpeg|jpg|webp));base64,([A-Za-z0-9+/=]+)$/.exec(
    dataUrl
  );
  if (!match) {
    return res
      .status(400)
      .json({ error: 'Chỉ hỗ trợ ảnh PNG, JPG hoặc WEBP hợp lệ.' });
  }
  const mime = match[1];
  const base64 = match[2];
  const buffer = Buffer.from(base64, 'base64');
  if (buffer.byteLength > 2.5 * 1024 * 1024) {
    return res.status(400).json({ error: 'Dung lượng ảnh tối đa 2.5MB.' });
  }

  const ext = mime === 'image/png' ? 'png' : mime === 'image/webp' ? 'webp' : 'jpg';
  const filename = `${crypto.randomUUID()}.${ext}`;
  const targetPath = path.resolve(uploadsDir, filename);

  if (!targetPath.startsWith(uploadsDir + path.sep)) {
    return res.status(400).json({ error: 'Đường dẫn không hợp lệ.' });
  }

  try {
    await fs.promises.writeFile(targetPath, buffer);
    res.status(201).json({ imageUrl: `/uploads/${filename}` });
  } catch (error) {
    console.error('upload-image write error:', error);
    res.status(500).json({ error: 'Không thể lưu tệp hình ảnh.' });
  }
});

app.get('/api/admin/categories', requireAuth, requireAdmin, async (_req, res) => {
  try {
    const data = await listCategories();
    res.json(data);
  } catch (error) {
    res.status(500).json({
      error: error instanceof Error ? error.message : 'Không thể tải danh mục.',
    });
  }
});

app.post('/api/admin/categories', requireAuth, requireAdmin, async (req, res) => {
  const name = typeof req.body?.name === 'string' ? req.body.name.trim() : '';
  if (!name) {
    return res.status(400).json({ error: 'Tên danh mục là bắt buộc.' });
  }
  const slug = `${slugifyVietnamese(name) || 'danh-muc'}-${crypto.randomBytes(2).toString('hex')}`;
  try {
    const created = await createCategory({
      name,
      slug,
      description: typeof req.body?.description === 'string' ? req.body.description : '',
      imageUrl: typeof req.body?.imageUrl === 'string' ? req.body.imageUrl : '',
      sortOrder: Number(req.body?.sortOrder ?? 0),
    });
    res.status(201).json(created);
  } catch (error) {
    res.status(500).json({
      error: error instanceof Error ? error.message : 'Không thể tạo danh mục.',
    });
  }
});

app.put('/api/admin/categories/:id', requireAuth, requireAdmin, async (req, res) => {
  const id = Number(req.params.id);
  if (!Number.isInteger(id) || id <= 0) {
    return res.status(400).json({ error: 'Mã danh mục không hợp lệ.' });
  }
  try {
    const updated = await updateCategory(id, {
      name: typeof req.body?.name === 'string' ? req.body.name : undefined,
      description:
        typeof req.body?.description === 'string' ? req.body.description : undefined,
      imageUrl: typeof req.body?.imageUrl === 'string' ? req.body.imageUrl : undefined,
      sortOrder:
        req.body?.sortOrder !== undefined ? Number(req.body.sortOrder) : undefined,
    });
    if (!updated) {
      return res.status(404).json({ error: 'Không tìm thấy danh mục.' });
    }
    res.json(updated);
  } catch (error) {
    res.status(500).json({
      error: error instanceof Error ? error.message : 'Không thể cập nhật danh mục.',
    });
  }
});

app.delete('/api/admin/categories/:id', requireAuth, requireAdmin, async (req, res) => {
  const id = Number(req.params.id);
  if (!Number.isInteger(id) || id <= 0) {
    return res.status(400).json({ error: 'Mã danh mục không hợp lệ.' });
  }
  try {
    const deleted = await deleteCategory(id);
    if (!deleted) {
      return res.status(404).json({ error: 'Không tìm thấy danh mục.' });
    }
    res.json({ ok: true, id });
  } catch (error) {
    res.status(500).json({
      error: error instanceof Error ? error.message : 'Không thể xóa danh mục.',
    });
  }
});

app.get('/api/admin/orders', requireAuth, requireAdmin, async (req, res) => {
  const status = typeof req.query.status === 'string' ? req.query.status : undefined;
  try {
    const data = await listAllOrdersAdmin(status);
    res.json(data);
  } catch (error) {
    res.status(500).json({
      error: error instanceof Error ? error.message : 'Lỗi tải danh sách đơn hàng.',
    });
  }
});

app.patch('/api/admin/orders/:id/status', requireAuth, requireAdmin, async (req, res) => {
  const id = Number(req.params.id);
  const status = req.body?.status;
  const allowed = ['pending', 'confirmed', 'shipping', 'completed', 'cancelled'];
  if (!Number.isInteger(id) || id <= 0 || !allowed.includes(status)) {
    return res.status(400).json({ error: 'Trạng thái hoặc mã đơn hàng không hợp lệ.' });
  }
  try {
    const updated = await updateOrderStatusAdmin(id, status);
    if (!updated) {
      return res.status(404).json({ error: 'Không tìm thấy đơn hàng.' });
    }
    res.json(updated);
  } catch (error) {
    res.status(500).json({
      error: error instanceof Error ? error.message : 'Không thể cập nhật đơn hàng.',
    });
  }
});

app.get('/api/admin/customers', requireAuth, requireAdmin, async (_req, res) => {
  try {
    const data = await listCustomersAdmin();
    res.json(data);
  } catch (error) {
    res.status(500).json({
      error: error instanceof Error ? error.message : 'Không thể tải danh sách khách hàng.',
    });
  }
});

app.get('/api/admin/coupons', requireAuth, requireAdmin, async (_req, res) => {
  try {
    const data = await listCouponsAdmin();
    res.json(data);
  } catch (error) {
    res.status(500).json({
      error: error instanceof Error ? error.message : 'Không thể tải mã giảm giá.',
    });
  }
});

app.post('/api/admin/coupons', requireAuth, requireAdmin, async (req, res) => {
  const code = typeof req.body?.code === 'string' ? req.body.code.trim() : '';
  const discountType = req.body?.discountType === 'fixed' ? 'fixed' : 'percent';
  const discountValue = Number(req.body?.discountValue);
  const minOrderAmount = Number(req.body?.minOrderAmount ?? 0);
  if (!code || !Number.isFinite(discountValue) || discountValue <= 0) {
    return res.status(400).json({ error: 'Mã giảm giá và giá trị giảm là bắt buộc.' });
  }
  try {
    const created = await createCouponAdmin({
      code,
      description: typeof req.body?.description === 'string' ? req.body.description : '',
      discountType,
      discountValue,
      minOrderAmount: Number.isFinite(minOrderAmount) ? minOrderAmount : 0,
      maxUses: req.body?.maxUses ? Number(req.body.maxUses) : null,
      isActive: Boolean(req.body?.isActive ?? true),
    });
    res.status(201).json(created);
  } catch (error) {
    res.status(500).json({
      error: error instanceof Error ? error.message : 'Không thể tạo mã giảm giá.',
    });
  }
});

app.patch('/api/admin/coupons/:id', requireAuth, requireAdmin, async (req, res) => {
  const id = Number(req.params.id);
  if (!Number.isInteger(id) || id <= 0) {
    return res.status(400).json({ error: 'Mã không hợp lệ.' });
  }
  try {
    const updated = await toggleCouponAdmin(id, Boolean(req.body?.isActive));
    if (!updated) {
      return res.status(404).json({ error: 'Không tìm thấy mã giảm giá.' });
    }
    res.json(updated);
  } catch (error) {
    res.status(500).json({
      error: error instanceof Error ? error.message : 'Không thể cập nhật mã giảm giá.',
    });
  }
});

app.delete('/api/admin/coupons/:id', requireAuth, requireAdmin, async (req, res) => {
  const id = Number(req.params.id);
  if (!Number.isInteger(id) || id <= 0) {
    return res.status(400).json({ error: 'Mã không hợp lệ.' });
  }
  try {
    const deleted = await deleteCouponAdmin(id);
    if (!deleted) {
      return res.status(404).json({ error: 'Không tìm thấy mã giảm giá.' });
    }
    res.json({ ok: true, id });
  } catch (error) {
    res.status(500).json({
      error: error instanceof Error ? error.message : 'Không thể xóa mã giảm giá.',
    });
  }
});

async function startServer() {
  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Thuy Van Food server running on http://0.0.0.0:${PORT}`);
  });
}

startServer();

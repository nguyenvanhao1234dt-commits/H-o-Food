import { and, asc, desc, eq, ilike, inArray, or, sql } from 'drizzle-orm';
import { db } from './index.ts';
import {
  categories,
  coupons,
  customers,
  inventory,
  orderItems,
  orders,
  products,
  users,
} from './schema.ts';

const OWNER_EMAIL = (process.env.ADMIN_EMAIL || 'nguyenvanhao1234dt@gmail.com').toLowerCase();

export async function getOrCreateUser(uid: string, email: string, name?: string) {
  try {
    const normalizedEmail = (email || '').toLowerCase();
    const existing = await db
      .select()
      .from(users)
      .where(eq(users.uid, uid))
      .limit(1);

    if (existing.length > 0) {
      const shouldBeAdmin =
        existing[0].role === 'admin' || normalizedEmail === OWNER_EMAIL;
      if (
        (shouldBeAdmin && existing[0].role !== 'admin') ||
        (name && name !== existing[0].name) ||
        (normalizedEmail && normalizedEmail !== existing[0].email)
      ) {
        const updated = await db
          .update(users)
          .set({
            email: normalizedEmail || existing[0].email,
            name: name ?? existing[0].name,
            role: shouldBeAdmin ? 'admin' : existing[0].role,
          })
          .where(eq(users.uid, uid))
          .returning();
        return updated[0];
      }
      return existing[0];
    }

    const adminCheck = await db
      .select({ id: users.id })
      .from(users)
      .where(eq(users.role, 'admin'))
      .limit(1);

    const role =
      normalizedEmail === OWNER_EMAIL || adminCheck.length === 0
        ? 'admin'
        : 'customer';

    const inserted = await db
      .insert(users)
      .values({
        uid,
        email: normalizedEmail,
        name: name || '',
        role,
      })
      .onConflictDoUpdate({
        target: users.uid,
        set: {
          email: normalizedEmail,
          name: name || '',
        },
      })
      .returning();

    return inserted[0];
  } catch (error) {
    console.error('getOrCreateUser failed:', error);
    throw new Error('Không thể đồng bộ thông tin tài khoản.', { cause: error });
  }
}

export async function listCategories() {
  try {
    const rows = await db
      .select()
      .from(categories)
      .orderBy(asc(categories.sortOrder), asc(categories.id));

    const counts = await db
      .select({
        categoryId: products.categoryId,
        count: sql<number>`count(*)::int`,
      })
      .from(products)
      .where(eq(products.isActive, true))
      .groupBy(products.categoryId);

    const countMap = new Map<number, number>();
    for (const c of counts) {
      if (c.categoryId !== null) {
        countMap.set(c.categoryId, Number(c.count));
      }
    }

    return rows.map((cat) => ({
      ...cat,
      productCount: countMap.get(cat.id) ?? 0,
    }));
  } catch (error) {
    console.error('listCategories failed:', error);
    throw new Error('Không thể tải danh mục sản phẩm.', { cause: error });
  }
}

export async function createCategory(input: {
  name: string;
  slug: string;
  description?: string;
  imageUrl?: string;
  sortOrder?: number;
}) {
  try {
    const [created] = await db
      .insert(categories)
      .values({
        name: input.name.trim(),
        slug: input.slug.trim(),
        description: input.description?.trim() ?? '',
        imageUrl: input.imageUrl?.trim() ?? '',
        sortOrder: input.sortOrder ?? 0,
      })
      .returning();
    return created;
  } catch (error) {
    console.error('createCategory failed:', error);
    throw new Error('Không thể tạo danh mục mới.', { cause: error });
  }
}

export async function updateCategory(
  id: number,
  input: {
    name?: string;
    slug?: string;
    description?: string;
    imageUrl?: string;
    sortOrder?: number;
  }
) {
  try {
    const [updated] = await db
      .update(categories)
      .set({
        ...(input.name !== undefined ? { name: input.name.trim() } : {}),
        ...(input.slug !== undefined ? { slug: input.slug.trim() } : {}),
        ...(input.description !== undefined ? { description: input.description.trim() } : {}),
        ...(input.imageUrl !== undefined ? { imageUrl: input.imageUrl.trim() } : {}),
        ...(input.sortOrder !== undefined ? { sortOrder: input.sortOrder } : {}),
      })
      .where(eq(categories.id, id))
      .returning();
    return updated ?? null;
  } catch (error) {
    console.error('updateCategory failed:', error);
    throw new Error('Không thể cập nhật danh mục.', { cause: error });
  }
}

export async function deleteCategory(id: number) {
  try {
    const [deleted] = await db
      .delete(categories)
      .where(eq(categories.id, id))
      .returning();
    return deleted ?? null;
  } catch (error) {
    console.error('deleteCategory failed:', error);
    throw new Error('Không thể xóa danh mục.', { cause: error });
  }
}

export async function listProducts(filters?: {
  search?: string;
  categorySlug?: string;
  sort?: string;
  includeInactive?: boolean;
}) {
  try {
    const conditions = [];
    if (!filters?.includeInactive) {
      conditions.push(eq(products.isActive, true));
    }
    if (filters?.search && filters.search.trim()) {
      const q = `%${filters.search.trim()}%`;
      conditions.push(or(ilike(products.name, q), ilike(products.description, q)));
    }
    if (filters?.categorySlug && filters.categorySlug !== 'all') {
      const cat = await db
        .select({ id: categories.id })
        .from(categories)
        .where(eq(categories.slug, filters.categorySlug))
        .limit(1);
      if (cat.length === 0) {
        return [];
      }
      conditions.push(eq(products.categoryId, cat[0].id));
    }

    let orderClause = [desc(products.isFeatured), asc(products.id)];
    if (filters?.sort === 'price_asc') {
      orderClause = [asc(products.sellPrice), asc(products.id)];
    } else if (filters?.sort === 'price_desc') {
      orderClause = [desc(products.sellPrice), asc(products.id)];
    }

    const rows = await db
      .select({
        id: products.id,
        categoryId: products.categoryId,
        categoryName: categories.name,
        categorySlug: categories.slug,
        name: products.name,
        slug: products.slug,
        description: products.description,
        origin: products.origin,
        unit: products.unit,
        costPrice: products.costPrice,
        sellPrice: products.sellPrice,
        wholesalePrice: products.wholesalePrice,
        imageUrl: products.imageUrl,
        isFeatured: products.isFeatured,
        isActive: products.isActive,
        stockQuantity: inventory.quantity,
        lowStockThreshold: inventory.lowStockThreshold,
        createdAt: products.createdAt,
        updatedAt: products.updatedAt,
      })
      .from(products)
      .leftJoin(categories, eq(products.categoryId, categories.id))
      .leftJoin(inventory, eq(products.id, inventory.productId))
      .where(conditions.length > 0 ? and(...conditions) : undefined)
      .orderBy(...orderClause);

    return rows.map((r) => ({
      ...r,
      stockQuantity: r.stockQuantity ?? 0,
      lowStockThreshold: r.lowStockThreshold ?? 10,
    }));
  } catch (error) {
    console.error('listProducts failed:', error);
    throw new Error('Không thể tải danh sách sản phẩm.', { cause: error });
  }
}

export async function getProductById(id: number) {
  try {
    const rows = await db
      .select({
        id: products.id,
        categoryId: products.categoryId,
        categoryName: categories.name,
        categorySlug: categories.slug,
        name: products.name,
        slug: products.slug,
        description: products.description,
        origin: products.origin,
        unit: products.unit,
        costPrice: products.costPrice,
        sellPrice: products.sellPrice,
        wholesalePrice: products.wholesalePrice,
        imageUrl: products.imageUrl,
        isFeatured: products.isFeatured,
        isActive: products.isActive,
        stockQuantity: inventory.quantity,
        lowStockThreshold: inventory.lowStockThreshold,
        createdAt: products.createdAt,
        updatedAt: products.updatedAt,
      })
      .from(products)
      .leftJoin(categories, eq(products.categoryId, categories.id))
      .leftJoin(inventory, eq(products.id, inventory.productId))
      .where(eq(products.id, id))
      .limit(1);

    if (rows.length === 0) return null;
    return {
      ...rows[0],
      stockQuantity: rows[0].stockQuantity ?? 0,
      lowStockThreshold: rows[0].lowStockThreshold ?? 10,
    };
  } catch (error) {
    console.error('getProductById failed:', error);
    throw new Error('Không thể tải chi tiết sản phẩm.', { cause: error });
  }
}

export async function createProductWithInventory(input: {
  categoryId: number | null;
  name: string;
  slug: string;
  description?: string;
  origin?: string;
  unit: string;
  costPrice: number;
  sellPrice: number;
  wholesalePrice?: number | null;
  imageUrl?: string;
  isFeatured?: boolean;
  isActive?: boolean;
  stockQuantity: number;
  lowStockThreshold?: number;
}) {
  try {
    return await db.transaction(async (tx) => {
      const [created] = await tx
        .insert(products)
        .values({
          categoryId: input.categoryId,
          name: input.name.trim(),
          slug: input.slug.trim(),
          description: input.description?.trim() ?? '',
          origin: input.origin?.trim() || 'Việt Nam - Đạt chuẩn VietGAP',
          unit: input.unit.trim() || 'kg',
          costPrice: Math.max(0, Math.round(input.costPrice)),
          sellPrice: Math.max(0, Math.round(input.sellPrice)),
          wholesalePrice:
            input.wholesalePrice != null
              ? Math.max(0, Math.round(input.wholesalePrice))
              : null,
          imageUrl: input.imageUrl?.trim() ?? '',
          isFeatured: input.isFeatured ?? true,
          isActive: input.isActive ?? true,
        })
        .returning();

      await tx.insert(inventory).values({
        productId: created.id,
        quantity: Math.max(0, Math.round(input.stockQuantity)),
        lowStockThreshold: Math.max(1, Math.round(input.lowStockThreshold ?? 10)),
      });

      return created;
    });
  } catch (error) {
    console.error('createProductWithInventory failed:', error);
    throw new Error('Không thể thêm sản phẩm mới.', { cause: error });
  }
}

export async function updateProductWithInventory(
  id: number,
  input: {
    categoryId?: number | null;
    name?: string;
    slug?: string;
    description?: string;
    origin?: string;
    unit?: string;
    costPrice?: number;
    sellPrice?: number;
    wholesalePrice?: number | null;
    imageUrl?: string;
    isFeatured?: boolean;
    isActive?: boolean;
    stockQuantity?: number;
    lowStockThreshold?: number;
  }
) {
  try {
    return await db.transaction(async (tx) => {
      const [updated] = await tx
        .update(products)
        .set({
          ...(input.categoryId !== undefined ? { categoryId: input.categoryId } : {}),
          ...(input.name !== undefined ? { name: input.name.trim() } : {}),
          ...(input.slug !== undefined ? { slug: input.slug.trim() } : {}),
          ...(input.description !== undefined ? { description: input.description.trim() } : {}),
          ...(input.origin !== undefined ? { origin: input.origin.trim() } : {}),
          ...(input.unit !== undefined ? { unit: input.unit.trim() } : {}),
          ...(input.costPrice !== undefined
            ? { costPrice: Math.max(0, Math.round(input.costPrice)) }
            : {}),
          ...(input.sellPrice !== undefined
            ? { sellPrice: Math.max(0, Math.round(input.sellPrice)) }
            : {}),
          ...(input.wholesalePrice !== undefined
            ? {
                wholesalePrice:
                  input.wholesalePrice !== null
                    ? Math.max(0, Math.round(input.wholesalePrice))
                    : null,
              }
            : {}),
          ...(input.imageUrl !== undefined ? { imageUrl: input.imageUrl.trim() } : {}),
          ...(input.isFeatured !== undefined ? { isFeatured: input.isFeatured } : {}),
          ...(input.isActive !== undefined ? { isActive: input.isActive } : {}),
          updatedAt: new Date(),
        })
        .where(eq(products.id, id))
        .returning();

      if (!updated) return null;

      if (input.stockQuantity !== undefined || input.lowStockThreshold !== undefined) {
        const existingInv = await tx
          .select()
          .from(inventory)
          .where(eq(inventory.productId, id))
          .limit(1);

        if (existingInv.length > 0) {
          await tx
            .update(inventory)
            .set({
              ...(input.stockQuantity !== undefined
                ? { quantity: Math.max(0, Math.round(input.stockQuantity)) }
                : {}),
              ...(input.lowStockThreshold !== undefined
                ? { lowStockThreshold: Math.max(1, Math.round(input.lowStockThreshold)) }
                : {}),
              updatedAt: new Date(),
            })
            .where(eq(inventory.productId, id));
        } else {
          await tx.insert(inventory).values({
            productId: id,
            quantity: Math.max(0, Math.round(input.stockQuantity ?? 0)),
            lowStockThreshold: Math.max(1, Math.round(input.lowStockThreshold ?? 10)),
          });
        }
      }

      return updated;
    });
  } catch (error) {
    console.error('updateProductWithInventory failed:', error);
    throw new Error('Không thể cập nhật sản phẩm.', { cause: error });
  }
}

export async function deleteProduct(id: number) {
  try {
    const [deleted] = await db
      .delete(products)
      .where(eq(products.id, id))
      .returning();
    return deleted ?? null;
  } catch (error) {
    console.error('deleteProduct failed:', error);
    throw new Error('Không thể xóa sản phẩm.', { cause: error });
  }
}

export async function validateCoupon(code: string, subtotalAmount: number) {
  try {
    const normalized = code.trim().toUpperCase();
    if (!normalized) {
      return { valid: false as const, message: 'Vui lòng nhập mã giảm giá.' };
    }
    const rows = await db
      .select()
      .from(coupons)
      .where(eq(coupons.code, normalized))
      .limit(1);

    if (rows.length === 0) {
      return { valid: false as const, message: 'Mã giảm giá không tồn tại.' };
    }

    const coupon = rows[0];
    if (!coupon.isActive) {
      return { valid: false as const, message: 'Mã giảm giá hiện đã tạm ngưng.' };
    }
    if (coupon.expiresAt && new Date(coupon.expiresAt) < new Date()) {
      return { valid: false as const, message: 'Mã giảm giá đã hết hạn sử dụng.' };
    }
    if (coupon.maxUses !== null && coupon.usedCount >= coupon.maxUses) {
      return { valid: false as const, message: 'Mã giảm giá đã hết lượt sử dụng.' };
    }
    if (subtotalAmount < coupon.minOrderAmount) {
      return {
        valid: false as const,
        message: `Đơn hàng tối thiểu ${coupon.minOrderAmount.toLocaleString('vi-VN')}đ để áp dụng mã này.`,
      };
    }

    const discountAmount =
      coupon.discountType === 'percent'
        ? Math.min(subtotalAmount, Math.round((subtotalAmount * coupon.discountValue) / 100))
        : Math.min(subtotalAmount, coupon.discountValue);

    return {
      valid: true as const,
      coupon,
      discountAmount,
      message: coupon.description || 'Áp dụng mã giảm giá thành công.',
    };
  } catch (error) {
    console.error('validateCoupon failed:', error);
    throw new Error('Không thể kiểm tra mã giảm giá.', { cause: error });
  }
}

export async function createOrderTransaction(input: {
  userUid?: string | null;
  userId?: number | null;
  customerName: string;
  customerPhone: string;
  customerEmail?: string;
  shippingAddress: string;
  paymentMethod: 'cod' | 'bank_transfer';
  couponCode?: string;
  note?: string;
  items: Array<{ productId: number; quantity: number }>;
}) {
  try {
    return await db.transaction(async (tx) => {
      if (!input.items || input.items.length === 0) {
        throw new Error('Giỏ hàng đang trống.');
      }

      const productIds = input.items.map((item) => item.productId);
      const dbProducts = await tx
        .select({
          id: products.id,
          name: products.name,
          unit: products.unit,
          costPrice: products.costPrice,
          sellPrice: products.sellPrice,
          isActive: products.isActive,
          stockQuantity: inventory.quantity,
        })
        .from(products)
        .leftJoin(inventory, eq(products.id, inventory.productId))
        .where(inArray(products.id, productIds));

      const productMap = new Map(dbProducts.map((p) => [p.id, p]));

      let subtotalAmount = 0;
      const lineItems: Array<{
        productId: number;
        productName: string;
        unit: string;
        unitPrice: number;
        costPrice: number;
        quantity: number;
        lineTotal: number;
      }> = [];

      for (const reqItem of input.items) {
        const qty = Math.max(1, Math.floor(reqItem.quantity));
        const prod = productMap.get(reqItem.productId);
        if (!prod || !prod.isActive) {
          throw new Error(`Sản phẩm #${reqItem.productId} không còn kinh doanh.`);
        }
        const available = prod.stockQuantity ?? 0;
        if (available < qty) {
          throw new Error(
            `Sản phẩm "${prod.name}" chỉ còn ${available} ${prod.unit} trong kho.`
          );
        }

        const lineTotal = prod.sellPrice * qty;
        subtotalAmount += lineTotal;
        lineItems.push({
          productId: prod.id,
          productName: prod.name,
          unit: prod.unit,
          unitPrice: prod.sellPrice,
          costPrice: prod.costPrice,
          quantity: qty,
          lineTotal,
        });
      }

      let appliedCouponCode: string | null = null;
      let discountAmount = 0;

      if (input.couponCode && input.couponCode.trim()) {
        const codeUpper = input.couponCode.trim().toUpperCase();
        const couponRows = await tx
          .select()
          .from(coupons)
          .where(eq(coupons.code, codeUpper))
          .limit(1);

        if (couponRows.length === 0) {
          throw new Error('Mã giảm giá không hợp lệ.');
        }
        const c = couponRows[0];
        if (!c.isActive) {
          throw new Error('Mã giảm giá đã tạm ngưng.');
        }
        if (c.expiresAt && new Date(c.expiresAt) < new Date()) {
          throw new Error('Mã giảm giá đã hết hạn.');
        }
        if (c.maxUses !== null && c.usedCount >= c.maxUses) {
          throw new Error('Mã giảm giá đã hết lượt sử dụng.');
        }
        if (subtotalAmount < c.minOrderAmount) {
          throw new Error(
            `Đơn hàng cần tối thiểu ${c.minOrderAmount.toLocaleString('vi-VN')}đ để dùng mã ${c.code}.`
          );
        }

        discountAmount =
          c.discountType === 'percent'
            ? Math.min(subtotalAmount, Math.round((subtotalAmount * c.discountValue) / 100))
            : Math.min(subtotalAmount, c.discountValue);
        appliedCouponCode = c.code;

        await tx
          .update(coupons)
          .set({ usedCount: sql`${coupons.usedCount} + 1` })
          .where(eq(coupons.id, c.id));
      }

      const netAfterDiscount = Math.max(0, subtotalAmount - discountAmount);
      const shippingFee = netAfterDiscount >= 500000 ? 0 : 25000;
      const totalAmount = netAfterDiscount + shippingFee;

      // Find or create customer by phone
      const normalizedPhone = input.customerPhone.trim();
      const existingCustomers = await tx
        .select()
        .from(customers)
        .where(eq(customers.phone, normalizedPhone))
        .limit(1);

      let customerId: number;
      if (existingCustomers.length > 0) {
        const [updatedCust] = await tx
          .update(customers)
          .set({
            fullName: input.customerName.trim(),
            address: input.shippingAddress.trim(),
            email: input.customerEmail?.trim() || existingCustomers[0].email,
            userId: input.userId ?? existingCustomers[0].userId,
            updatedAt: new Date(),
          })
          .where(eq(customers.id, existingCustomers[0].id))
          .returning();
        customerId = updatedCust.id;
      } else {
        const [createdCust] = await tx
          .insert(customers)
          .values({
            userId: input.userId ?? null,
            fullName: input.customerName.trim(),
            phone: normalizedPhone,
            email: input.customerEmail?.trim() || '',
            address: input.shippingAddress.trim(),
            customerType: subtotalAmount >= 1000000 ? 'wholesale' : 'retail',
          })
          .returning();
        customerId = createdCust.id;
      }

      const now = new Date();
      const datePart = `${now.getFullYear().toString().slice(-2)}${String(
        now.getMonth() + 1
      ).padStart(2, '0')}${String(now.getDate()).padStart(2, '0')}`;
      const randPart = Math.floor(1000 + Math.random() * 9000);
      const orderCode = `TVF-${datePart}-${randPart}`;

      const [createdOrder] = await tx
        .insert(orders)
        .values({
          orderCode,
          customerId,
          userUid: input.userUid ?? null,
          customerName: input.customerName.trim(),
          customerPhone: normalizedPhone,
          customerEmail: input.customerEmail?.trim() || '',
          shippingAddress: input.shippingAddress.trim(),
          paymentMethod: input.paymentMethod,
          status: 'pending',
          couponCode: appliedCouponCode,
          subtotalAmount,
          discountAmount,
          shippingFee,
          totalAmount,
          note: input.note?.trim() || '',
        })
        .returning();

      for (const item of lineItems) {
        await tx.insert(orderItems).values({
          orderId: createdOrder.id,
          productId: item.productId,
          productName: item.productName,
          unit: item.unit,
          unitPrice: item.unitPrice,
          costPrice: item.costPrice,
          quantity: item.quantity,
          lineTotal: item.lineTotal,
        });

        await tx
          .update(inventory)
          .set({
            quantity: sql`GREATEST(0, ${inventory.quantity} - ${item.quantity})`,
            updatedAt: new Date(),
          })
          .where(eq(inventory.productId, item.productId));
      }

      return {
        ...createdOrder,
        items: lineItems,
      };
    });
  } catch (error) {
    console.error('createOrderTransaction failed:', error);
    if (error instanceof Error && error.message.startsWith('Sản phẩm')) {
      throw error;
    }
    if (error instanceof Error && (error.message.includes('Mã giảm giá') || error.message.includes('Đơn hàng') || error.message.includes('Giỏ hàng'))) {
      throw error;
    }
    throw new Error('Không thể tạo đơn hàng. Vui lòng thử lại.', { cause: error });
  }
}

export async function listOrdersForUser(uid: string, email?: string) {
  try {
    const condition = email
      ? or(eq(orders.userUid, uid), eq(orders.customerEmail, email.toLowerCase()))
      : eq(orders.userUid, uid);

    const userOrders = await db
      .select()
      .from(orders)
      .where(condition)
      .orderBy(desc(orders.createdAt));

    if (userOrders.length === 0) return [];

    const orderIds = userOrders.map((o) => o.id);
    const items = await db
      .select()
      .from(orderItems)
      .where(inArray(orderItems.orderId, orderIds));

    const itemMap = new Map<number, typeof items>();
    for (const item of items) {
      const list = itemMap.get(item.orderId) ?? [];
      list.push(item);
      itemMap.set(item.orderId, list);
    }

    return userOrders.map((o) => ({
      ...o,
      items: itemMap.get(o.id) ?? [],
    }));
  } catch (error) {
    console.error('listOrdersForUser failed:', error);
    throw new Error('Không thể tải lịch sử đơn hàng.', { cause: error });
  }
}

export async function getAdminDashboardStats() {
  try {
    const allOrders = await db.select().from(orders).orderBy(desc(orders.createdAt));
    const allProducts = await db
      .select({
        id: products.id,
        name: products.name,
        quantity: inventory.quantity,
        lowStockThreshold: inventory.lowStockThreshold,
      })
      .from(products)
      .leftJoin(inventory, eq(products.id, inventory.productId));

    const totalOrders = allOrders.length;
    const totalRevenue = allOrders
      .filter((o) => o.status !== 'cancelled')
      .reduce((sum, o) => sum + o.totalAmount, 0);
    const processingOrders = allOrders.filter(
      (o) => o.status === 'pending' || o.status === 'confirmed' || o.status === 'shipping'
    ).length;
    const completedOrders = allOrders.filter((o) => o.status === 'completed').length;
    const cancelledOrders = allOrders.filter((o) => o.status === 'cancelled').length;

    const totalProducts = allProducts.length;
    const lowStockProducts = allProducts.filter(
      (p) => (p.quantity ?? 0) <= (p.lowStockThreshold ?? 10)
    );

    return {
      totalOrders,
      totalRevenue,
      totalProducts,
      processingOrders,
      completedOrders,
      cancelledOrders,
      lowStockCount: lowStockProducts.length,
      lowStockProducts,
      recentOrders: allOrders.slice(0, 6),
    };
  } catch (error) {
    console.error('getAdminDashboardStats failed:', error);
    throw new Error('Không thể tải thống kê quản trị.', { cause: error });
  }
}

export async function listAllOrdersAdmin(status?: string) {
  try {
    const rows = await db
      .select()
      .from(orders)
      .where(status && status !== 'all' ? eq(orders.status, status) : undefined)
      .orderBy(desc(orders.createdAt));

    if (rows.length === 0) return [];

    const orderIds = rows.map((o) => o.id);
    const items = await db
      .select()
      .from(orderItems)
      .where(inArray(orderItems.orderId, orderIds));

    const itemMap = new Map<number, typeof items>();
    for (const item of items) {
      const list = itemMap.get(item.orderId) ?? [];
      list.push(item);
      itemMap.set(item.orderId, list);
    }

    return rows.map((o) => ({
      ...o,
      items: itemMap.get(o.id) ?? [],
    }));
  } catch (error) {
    console.error('listAllOrdersAdmin failed:', error);
    throw new Error('Không thể tải danh sách đơn hàng.', { cause: error });
  }
}

export async function updateOrderStatusAdmin(
  orderId: number,
  nextStatus: 'pending' | 'confirmed' | 'shipping' | 'completed' | 'cancelled'
) {
  try {
    return await db.transaction(async (tx) => {
      const existingRows = await tx
        .select()
        .from(orders)
        .where(eq(orders.id, orderId))
        .limit(1);

      if (existingRows.length === 0) return null;
      const current = existingRows[0];

      // Restore stock if cancelling a non-cancelled order
      if (nextStatus === 'cancelled' && current.status !== 'cancelled') {
        const items = await tx
          .select()
          .from(orderItems)
          .where(eq(orderItems.orderId, orderId));

        for (const item of items) {
          if (item.productId) {
            await tx
              .update(inventory)
              .set({
                quantity: sql`${inventory.quantity} + ${item.quantity}`,
                updatedAt: new Date(),
              })
              .where(eq(inventory.productId, item.productId));
          }
        }
      }

      const [updated] = await tx
        .update(orders)
        .set({
          status: nextStatus,
          updatedAt: new Date(),
        })
        .where(eq(orders.id, orderId))
        .returning();

      return updated;
    });
  } catch (error) {
    console.error('updateOrderStatusAdmin failed:', error);
    throw new Error('Không thể cập nhật trạng thái đơn hàng.', { cause: error });
  }
}

export async function listCustomersAdmin() {
  try {
    const custRows = await db
      .select()
      .from(customers)
      .orderBy(desc(customers.updatedAt));

    const allOrders = await db
      .select()
      .from(orders)
      .orderBy(desc(orders.createdAt));

    const ordersByCust = new Map<number, typeof allOrders>();
    for (const o of allOrders) {
      if (o.customerId !== null) {
        const list = ordersByCust.get(o.customerId) ?? [];
        list.push(o);
        ordersByCust.set(o.customerId, list);
      }
    }

    return custRows.map((c) => {
      const custOrders = ordersByCust.get(c.id) ?? [];
      const totalSpent = custOrders
        .filter((o) => o.status !== 'cancelled')
        .reduce((sum, o) => sum + o.totalAmount, 0);
      return {
        ...c,
        orderCount: custOrders.length,
        totalSpent,
        orders: custOrders,
      };
    });
  } catch (error) {
    console.error('listCustomersAdmin failed:', error);
    throw new Error('Không thể tải danh sách khách hàng.', { cause: error });
  }
}

export async function listCouponsAdmin() {
  try {
    return await db.select().from(coupons).orderBy(desc(coupons.createdAt));
  } catch (error) {
    console.error('listCouponsAdmin failed:', error);
    throw new Error('Không thể tải danh sách mã giảm giá.', { cause: error });
  }
}

export async function createCouponAdmin(input: {
  code: string;
  description?: string;
  discountType: 'percent' | 'fixed';
  discountValue: number;
  minOrderAmount: number;
  maxUses?: number | null;
  isActive?: boolean;
}) {
  try {
    const [created] = await db
      .insert(coupons)
      .values({
        code: input.code.trim().toUpperCase(),
        description: input.description?.trim() ?? '',
        discountType: input.discountType,
        discountValue: Math.max(1, Math.round(input.discountValue)),
        minOrderAmount: Math.max(0, Math.round(input.minOrderAmount)),
        maxUses: input.maxUses ?? null,
        isActive: input.isActive ?? true,
      })
      .returning();
    return created;
  } catch (error) {
    console.error('createCouponAdmin failed:', error);
    throw new Error('Không thể tạo mã giảm giá.', { cause: error });
  }
}

export async function toggleCouponAdmin(id: number, isActive: boolean) {
  try {
    const [updated] = await db
      .update(coupons)
      .set({ isActive })
      .where(eq(coupons.id, id))
      .returning();
    return updated ?? null;
  } catch (error) {
    console.error('toggleCouponAdmin failed:', error);
    throw new Error('Không thể cập nhật mã giảm giá.', { cause: error });
  }
}

export async function deleteCouponAdmin(id: number) {
  try {
    const [deleted] = await db
      .delete(coupons)
      .where(eq(coupons.id, id))
      .returning();
    return deleted ?? null;
  } catch (error) {
    console.error('deleteCouponAdmin failed:', error);
    throw new Error('Không thể xóa mã giảm giá.', { cause: error });
  }
}

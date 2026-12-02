export interface Category {
  id: number;
  name: string;
  slug: string;
  description: string | null;
  imageUrl: string | null;
  sortOrder: number;
  productCount?: number;
}

export interface Product {
  id: number;
  categoryId: number | null;
  categoryName: string | null;
  categorySlug: string | null;
  name: string;
  slug: string;
  description: string | null;
  origin: string | null;
  unit: string;
  costPrice: number;
  sellPrice: number;
  wholesalePrice: number | null;
  imageUrl: string | null;
  isFeatured: boolean;
  isActive: boolean;
  stockQuantity: number;
  lowStockThreshold: number;
}

export interface CartItem {
  product: Product;
  quantity: number;
}

export interface OrderItem {
  id?: number;
  orderId?: number;
  productId: number | null;
  productName: string;
  unit: string;
  unitPrice: number;
  costPrice: number;
  quantity: number;
  lineTotal: number;
}

export type OrderStatus =
  | 'pending'
  | 'confirmed'
  | 'shipping'
  | 'completed'
  | 'cancelled';

export interface Order {
  id: number;
  orderCode: string;
  customerId: number | null;
  userUid: string | null;
  customerName: string;
  customerPhone: string;
  customerEmail: string | null;
  shippingAddress: string;
  paymentMethod: 'cod' | 'bank_transfer';
  status: OrderStatus;
  couponCode: string | null;
  subtotalAmount: number;
  discountAmount: number;
  shippingFee: number;
  totalAmount: number;
  note: string | null;
  createdAt: string;
  updatedAt: string;
  items?: OrderItem[];
}

export interface Customer {
  id: number;
  userId: number | null;
  fullName: string;
  phone: string;
  email: string | null;
  address: string;
  customerType: string;
  notes: string | null;
  createdAt: string;
  updatedAt: string;
  orderCount: number;
  totalSpent: number;
  orders: Order[];
}

export interface Coupon {
  id: number;
  code: string;
  description: string | null;
  discountType: 'percent' | 'fixed';
  discountValue: number;
  minOrderAmount: number;
  maxUses: number | null;
  usedCount: number;
  isActive: boolean;
  expiresAt: string | null;
  createdAt: string;
}

export interface DashboardStats {
  totalOrders: number;
  totalRevenue: number;
  totalProducts: number;
  processingOrders: number;
  completedOrders: number;
  cancelledOrders: number;
  lowStockCount: number;
  lowStockProducts: Array<{
    id: number;
    name: string;
    quantity: number | null;
    lowStockThreshold: number | null;
  }>;
  recentOrders: Order[];
}

export interface AuthUserProfile {
  id: number;
  uid: string;
  email: string;
  name: string | null;
  role: 'admin' | 'customer';
}

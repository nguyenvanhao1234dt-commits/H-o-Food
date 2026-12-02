import type { OrderStatus } from '../types/store';

export function formatVND(amount: number): string {
  return `${new Intl.NumberFormat('vi-VN').format(Math.round(amount))}đ`;
}

export function formatDateVN(value: string | Date): string {
  const d = typeof value === 'string' ? new Date(value) : value;
  if (Number.isNaN(d.getTime())) return '';
  return new Intl.DateTimeFormat('vi-VN', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  }).format(d);
}

export const ORDER_STATUS_META: Record<
  OrderStatus,
  { label: string; textColor: string; bgColor: string }
> = {
  pending: {
    label: 'Chờ xác nhận',
    textColor: 'text-amber-800',
    bgColor: 'bg-amber-50 border border-amber-200',
  },
  confirmed: {
    label: 'Đã xác nhận',
    textColor: 'text-sky-800',
    bgColor: 'bg-sky-50 border border-sky-200',
  },
  shipping: {
    label: 'Đang giao hàng',
    textColor: 'text-indigo-800',
    bgColor: 'bg-indigo-50 border border-indigo-200',
  },
  completed: {
    label: 'Hoàn thành',
    textColor: 'text-emerald-800',
    bgColor: 'bg-emerald-50 border border-emerald-200',
  },
  cancelled: {
    label: 'Đã hủy',
    textColor: 'text-rose-800',
    bgColor: 'bg-rose-50 border border-rose-200',
  },
};

export const STUDIO_IMAGE_PRESETS = [
  {
    label: 'Thịt Heo Ba Rọi & Sườn Non',
    url: '/src/assets/images/pork_belly_fresh_1796192289423.jpg',
  },
  {
    label: 'Thịt Nạc Dăm & Thịt Xay',
    url: '/src/assets/images/pork_shoulder_minced_1796192291226.jpg',
  },
  {
    label: 'Thịt Gà Ta & Ức Gà',
    url: '/src/assets/images/chicken_fresh_cuts_1796192289635.jpg',
  },
  {
    label: 'Thịt Bò Thăn & Bắp Bò',
    url: '/src/assets/images/beef_marbled_cuts_1796192291160.jpg',
  },
  {
    label: 'Combo Tổng Hợp Heo - Bò - Gà',
    url: '/src/assets/images/hero_fresh_meat_banner_1796192290920.jpg',
  },
  {
    label: 'Thùng Sỉ Giữ Lạnh Nhà Hàng',
    url: '/src/assets/images/wholesale_fresh_delivery_1796192291797.jpg',
  },
];

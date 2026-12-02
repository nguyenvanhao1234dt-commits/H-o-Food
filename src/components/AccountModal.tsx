import React, { useEffect, useState } from 'react';
import { LogOut, Package, Shield, UserCheck, X } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import type { Order } from '../types/store';
import { formatDateVN, formatVND, ORDER_STATUS_META } from '../lib/format';

interface AccountModalProps {
  open: boolean;
  onClose: () => void;
  onOpenAdmin: () => void;
}

export function AccountModal({ open, onClose, onOpenAdmin }: AccountModalProps) {
  const { firebaseUser, profile, loading, signInWithGoogle, signOut, getFreshToken } =
    useAuth();
  const [orders, setOrders] = useState<Order[]>([]);
  const [loadingOrders, setLoadingOrders] = useState(false);

  useEffect(() => {
    if (!open || !firebaseUser) {
      setOrders([]);
      return;
    }
    let cancelled = false;
    (async () => {
      setLoadingOrders(true);
      try {
        const token = await getFreshToken();
        if (!token) return;
        const res = await fetch('/api/my-orders', {
          headers: { Authorization: `Bearer ${token}` },
        });
        if (res.ok && !cancelled) {
          const data = (await res.json()) as Order[];
          setOrders(data);
        }
      } finally {
        if (!cancelled) setLoadingOrders(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [open, firebaseUser, getFreshToken]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#132A1E]/55 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-label="Tài khoản khách hàng"
      onClick={onClose}
    >
      <div
        className="bg-[#FDFCF8] border border-[#E5E0D5] rounded-2xl max-w-xl w-full overflow-hidden shadow-xl max-h-[90vh] flex flex-col"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="px-5 py-4 border-b border-[#E5E0D5] flex items-center justify-between bg-white">
          <h2 className="font-display text-lg font-bold text-[#132A1E]">
            Tài khoản Thùy Vân Food
          </h2>
          <button
            type="button"
            onClick={onClose}
            className="w-9 h-9 inline-flex items-center justify-center rounded-lg hover:bg-[#F2EFE7] cursor-pointer"
            aria-label="Đóng cửa sổ tài khoản"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-5 overflow-y-auto space-y-5">
          {loading ? (
            <p className="text-sm text-[#526056]">Đang kiểm tra đăng nhập...</p>
          ) : !firebaseUser ? (
            <div className="text-center py-6 space-y-4">
              <div className="w-12 h-12 rounded-xl bg-[#EBF5EE] text-[#1F6E43] flex items-center justify-center mx-auto">
                <UserCheck className="w-6 h-6" />
              </div>
              <div className="space-y-1">
                <h3 className="font-display text-lg font-bold text-[#132A1E]">
                  Đăng nhập nhanh bằng Google
                </h3>
                <p className="text-sm text-[#526056] max-w-sm mx-auto">
                  Theo dõi lịch sử đơn hàng đã đặt, đặt lại nhanh cho gia đình hoặc quán ăn, và truy cập hệ thống quản trị (nếu là quản trị viên).
                </p>
              </div>
              <button
                type="button"
                onClick={signInWithGoogle}
                className="inline-flex items-center justify-center gap-2.5 h-11 px-6 rounded-lg bg-[#1F6E43] hover:bg-[#165332] text-white text-sm font-semibold transition-colors cursor-pointer"
              >
                <span>Đăng nhập với Google</span>
              </button>
            </div>
          ) : (
            <>
              <div className="p-4 bg-white border border-[#E5E0D5] rounded-xl flex flex-wrap items-center justify-between gap-3">
                <div>
                  <div className="font-semibold text-[#132A1E]">
                    {profile?.name || firebaseUser.displayName || 'Khách hàng'}
                  </div>
                  <div className="text-xs text-[#526056]">
                    {firebaseUser.email} ·{' '}
                    <span className="font-medium text-[#1F6E43]">
                      {profile?.role === 'admin' ? 'Quản trị viên' : 'Khách hàng'}
                    </span>
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  {profile?.role === 'admin' && (
                    <button
                      type="button"
                      onClick={() => {
                        onClose();
                        onOpenAdmin();
                      }}
                      className="inline-flex items-center gap-1.5 h-9 px-3 rounded-lg bg-[#132A1E] text-white text-xs font-semibold hover:bg-[#1F6E43] transition-colors cursor-pointer"
                    >
                      <Shield className="w-3.5 h-3.5" />
                      <span>Vào Admin</span>
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={signOut}
                    className="inline-flex items-center gap-1.5 h-9 px-3 rounded-lg border border-[#DCD6C8] text-xs font-medium text-[#3D4B41] hover:bg-[#F6F3EB] cursor-pointer"
                  >
                    <LogOut className="w-3.5 h-3.5" />
                    <span>Đăng xuất</span>
                  </button>
                </div>
              </div>

              <div className="space-y-3">
                <h3 className="font-display font-semibold text-sm text-[#132A1E] flex items-center gap-2">
                  <Package className="w-4 h-4 text-[#1F6E43]" />
                  <span>Lịch sử đơn hàng của bạn</span>
                </h3>

                {loadingOrders ? (
                  <p className="text-sm text-[#526056]">Đang tải đơn hàng...</p>
                ) : orders.length === 0 ? (
                  <div className="p-5 rounded-xl bg-[#F6F3EB] border border-[#E5E0D5] text-sm text-[#526056] text-center">
                    Bạn chưa có đơn hàng nào được ghi nhận với tài khoản này.
                  </div>
                ) : (
                  <div className="space-y-2.5">
                    {orders.map((order) => {
                      const meta = ORDER_STATUS_META[order.status];
                      return (
                        <div
                          key={order.id}
                          className="p-3.5 bg-white border border-[#E5E0D5] rounded-xl space-y-2"
                        >
                          <div className="flex items-center justify-between gap-2">
                            <span className="font-mono-num text-xs font-bold text-[#132A1E]">
                              {order.orderCode}
                            </span>
                            <span
                              className={`text-[11px] font-semibold px-2 py-0.5 rounded ${meta.bgColor} ${meta.textColor}`}
                            >
                              {meta.label}
                            </span>
                          </div>
                          <div className="text-xs text-[#526056]">
                            {formatDateVN(order.createdAt)} · {order.shippingAddress}
                          </div>
                          {order.items && order.items.length > 0 && (
                            <div className="text-xs text-[#3D4B41] border-t border-[#F0ECE2] pt-2 space-y-0.5">
                              {order.items.map((it, idx) => (
                                <div key={idx} className="flex justify-between">
                                  <span>
                                    {it.productName} × {it.quantity} {it.unit}
                                  </span>
                                  <span className="font-mono-num">
                                    {formatVND(it.lineTotal)}
                                  </span>
                                </div>
                              ))}
                            </div>
                          )}
                          <div className="flex justify-between items-center pt-1.5 border-t border-[#F0ECE2] text-sm font-bold">
                            <span>Tổng cộng</span>
                            <span className="font-mono-num text-[#1F6E43]">
                              {formatVND(order.totalAmount)}
                            </span>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
}

import React, { useEffect, useState } from 'react';
import {
  CheckCircle2,
  Minus,
  Plus,
  ShoppingBag,
  Tag,
  Trash2,
  X,
} from 'lucide-react';
import type { CartItem, Order } from '../types/store';
import { formatDateVN, formatVND } from '../lib/format';
import { useAuth } from '../context/AuthContext';
import { SmartImage } from './SmartImage';

interface CartCheckoutDrawerProps {
  open: boolean;
  onClose: () => void;
  items: CartItem[];
  onUpdateQty: (productId: number, qty: number) => void;
  onRemoveItem: (productId: number) => void;
  onClearCart: () => void;
  onOrderSuccess: () => void;
  prefillCouponCode?: string;
}

export function CartCheckoutDrawer({
  open,
  onClose,
  items,
  onUpdateQty,
  onRemoveItem,
  onClearCart,
  onOrderSuccess,
  prefillCouponCode,
}: CartCheckoutDrawerProps) {
  const { firebaseUser, getFreshToken } = useAuth();
  const [step, setStep] = useState<'cart' | 'checkout' | 'success'>('cart');

  // Coupon state
  const [couponInput, setCouponInput] = useState('');
  const [appliedCoupon, setAppliedCoupon] = useState<{
    code: string;
    discountAmount: number;
    message: string;
  } | null>(null);
  const [couponError, setCouponError] = useState<string | null>(null);
  const [checkingCoupon, setCheckingCoupon] = useState(false);

  // Checkout form state
  const [customerName, setCustomerName] = useState('');
  const [customerPhone, setCustomerPhone] = useState('');
  const [customerEmail, setCustomerEmail] = useState('');
  const [shippingAddress, setShippingAddress] = useState('');
  const [paymentMethod, setPaymentMethod] = useState<'cod' | 'bank_transfer'>('cod');
  const [note, setNote] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [completedOrder, setCompletedOrder] = useState<Order | null>(null);

  useEffect(() => {
    if (firebaseUser) {
      if (!customerName && firebaseUser.displayName) {
        setCustomerName(firebaseUser.displayName);
      }
      if (!customerEmail && firebaseUser.email) {
        setCustomerEmail(firebaseUser.email);
      }
    }
  }, [firebaseUser, customerName, customerEmail]);

  useEffect(() => {
    if (prefillCouponCode) {
      setCouponInput(prefillCouponCode);
    }
  }, [prefillCouponCode]);

  if (!open) return null;

  const subtotal = items.reduce(
    (sum, it) => sum + it.product.sellPrice * it.quantity,
    0
  );
  const discount = appliedCoupon ? appliedCoupon.discountAmount : 0;
  const netAmount = Math.max(0, subtotal - discount);
  const shippingFee = items.length === 0 ? 0 : netAmount >= 500000 ? 0 : 25000;
  const totalAmount = netAmount + shippingFee;

  const handleApplyCoupon = async (codeOverride?: string) => {
    const codeToTry = (codeOverride ?? couponInput).trim().toUpperCase();
    if (!codeToTry) {
      setCouponError('Vui lòng nhập mã giảm giá.');
      return;
    }
    setCheckingCoupon(true);
    setCouponError(null);
    try {
      const res = await fetch('/api/coupons/validate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ code: codeToTry, subtotalAmount: subtotal }),
      });
      const data = await res.json();
      if (data.valid) {
        setAppliedCoupon({
          code: data.coupon.code,
          discountAmount: data.discountAmount,
          message: data.message,
        });
        setCouponInput(data.coupon.code);
      } else {
        setAppliedCoupon(null);
        setCouponError(data.message || 'Mã giảm giá không hợp lệ.');
      }
    } catch {
      setCouponError('Không thể kiểm tra mã giảm giá lúc này.');
    } finally {
      setCheckingCoupon(false);
    }
  };

  const handlePlaceOrder = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitError(null);

    if (items.length === 0) {
      setSubmitError('Giỏ hàng của bạn đang trống.');
      return;
    }

    setSubmitting(true);
    try {
      const token = await getFreshToken();
      const headers: Record<string, string> = {
        'Content-Type': 'application/json',
      };
      if (token) {
        headers.Authorization = `Bearer ${token}`;
      }

      const res = await fetch('/api/orders', {
        method: 'POST',
        headers,
        body: JSON.stringify({
          customerName,
          customerPhone,
          customerEmail,
          shippingAddress,
          paymentMethod,
          couponCode: appliedCoupon?.code || undefined,
          note,
          items: items.map((it) => ({
            productId: it.product.id,
            quantity: it.quantity,
          })),
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        setSubmitError(data.error || 'Đặt hàng thất bại. Vui lòng kiểm tra lại.');
        return;
      }

      setCompletedOrder(data as Order);
      setAppliedCoupon(null);
      setCouponInput('');
      setNote('');
      onClearCart();
      onOrderSuccess();
      setStep('success');
    } catch {
      setSubmitError('Lỗi kết nối máy chủ. Vui lòng thử lại.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleCloseDrawer = () => {
    if (step === 'success') {
      setStep('cart');
      setCompletedOrder(null);
    }
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end bg-[#132A1E]/50 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-label="Giỏ hàng và thanh toán"
      onClick={handleCloseDrawer}
    >
      <div
        className="w-full max-w-lg bg-[#FDFCF8] h-full flex flex-col border-l border-[#E5E0D5] shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="px-5 py-4 border-b border-[#E5E0D5] flex items-center justify-between bg-white">
          <div className="flex items-center gap-2.5">
            <ShoppingBag className="w-5 h-5 text-[#1F6E43]" />
            <h2 className="font-display text-lg font-bold text-[#132A1E]">
              {step === 'cart' && `Giỏ hàng (${items.length})`}
              {step === 'checkout' && 'Thông tin đặt hàng'}
              {step === 'success' && 'Đặt hàng thành công'}
            </h2>
          </div>
          <button
            type="button"
            onClick={handleCloseDrawer}
            className="w-9 h-9 inline-flex items-center justify-center rounded-lg hover:bg-[#F2EFE7] text-[#1A241E] cursor-pointer"
            aria-label="Đóng giỏ hàng"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto p-5 space-y-5">
          {step === 'success' && completedOrder ? (
            <div className="space-y-5 py-2">
              <div className="p-5 rounded-xl bg-[#EBF5EE] border border-[#C6E3CF] text-center space-y-2">
                <CheckCircle2 className="w-10 h-10 text-[#1F6E43] mx-auto" />
                <h3 className="font-display text-xl font-bold text-[#132A1E]">
                  Cảm ơn bạn đã đặt hàng!
                </h3>
                <p className="text-sm text-[#3D4B41]">
                  Đơn hàng{' '}
                  <span className="font-mono-num font-bold text-[#1F6E43]">
                    {completedOrder.orderCode}
                  </span>{' '}
                  đã được gửi về hệ thống Thùy Vân Food.
                </p>
              </div>

              <div className="bg-white border border-[#E5E0D5] rounded-xl p-4 space-y-3 text-sm">
                <div className="flex justify-between text-xs text-[#526056]">
                  <span>Thời gian đặt:</span>
                  <span className="font-mono-num">
                    {formatDateVN(completedOrder.createdAt)}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-[#526056]">Người nhận:</span>
                  <span className="font-semibold text-[#1A241E]">
                    {completedOrder.customerName}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-[#526056]">Số điện thoại:</span>
                  <span className="font-mono-num text-[#1A241E]">
                    {completedOrder.customerPhone}
                  </span>
                </div>
                <div className="flex justify-between gap-4">
                  <span className="text-[#526056] shrink-0">Giao đến:</span>
                  <span className="text-right text-[#1A241E]">
                    {completedOrder.shippingAddress}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-[#526056]">Thanh toán:</span>
                  <span className="font-medium text-[#1A241E]">
                    {completedOrder.paymentMethod === 'bank_transfer'
                      ? 'Chuyển khoản ngân hàng'
                      : 'Thanh toán khi nhận hàng (COD)'}
                  </span>
                </div>

                {completedOrder.items && completedOrder.items.length > 0 && (
                  <div className="pt-3 border-t border-[#E5E0D5] space-y-2">
                    {completedOrder.items.map((it, idx) => (
                      <div key={idx} className="flex justify-between text-xs">
                        <span className="text-[#3D4B41]">
                          {it.productName} × {it.quantity} {it.unit}
                        </span>
                        <span className="font-mono-num font-semibold text-[#1A241E]">
                          {formatVND(it.lineTotal)}
                        </span>
                      </div>
                    ))}
                  </div>
                )}

                <div className="pt-3 border-t border-[#E5E0D5] space-y-1.5">
                  <div className="flex justify-between text-xs text-[#526056]">
                    <span>Tạm tính</span>
                    <span className="font-mono-num">
                      {formatVND(completedOrder.subtotalAmount)}
                    </span>
                  </div>
                  {completedOrder.discountAmount > 0 && (
                    <div className="flex justify-between text-xs text-[#1F6E43]">
                      <span>Giảm giá ({completedOrder.couponCode})</span>
                      <span className="font-mono-num">
                        -{formatVND(completedOrder.discountAmount)}
                      </span>
                    </div>
                  )}
                  <div className="flex justify-between text-xs text-[#526056]">
                    <span>Phí giao hàng</span>
                    <span className="font-mono-num">
                      {completedOrder.shippingFee === 0
                        ? 'Miễn phí'
                        : formatVND(completedOrder.shippingFee)}
                    </span>
                  </div>
                  <div className="flex justify-between text-base font-bold text-[#132A1E] pt-1">
                    <span>Tổng thanh toán</span>
                    <span className="font-mono-num text-[#1F6E43]">
                      {formatVND(completedOrder.totalAmount)}
                    </span>
                  </div>
                </div>
              </div>

              <button
                type="button"
                onClick={handleCloseDrawer}
                className="w-full h-11 rounded-lg bg-[#1F6E43] hover:bg-[#165332] text-white font-semibold text-sm transition-colors cursor-pointer"
              >
                Tiếp tục mua sắm
              </button>
            </div>
          ) : items.length === 0 ? (
            <div className="py-16 text-center space-y-3">
              <ShoppingBag className="w-10 h-10 text-[#9AA69E] mx-auto" />
              <p className="text-base font-semibold text-[#1A241E]">
                Giỏ hàng đang trống
              </p>
              <p className="text-sm text-[#526056] max-w-xs mx-auto">
                Hãy chọn thịt heo, thịt gà, thịt bò tươi ngon để thêm vào giỏ hàng nhé.
              </p>
              <button
                type="button"
                onClick={onClose}
                className="inline-flex items-center justify-center h-10 px-5 rounded-lg bg-[#1F6E43] text-white text-sm font-semibold cursor-pointer"
              >
                Xem thực phẩm hôm nay
              </button>
            </div>
          ) : step === 'cart' ? (
            <>
              {/* Free shipping indicator */}
              <div className="p-3 rounded-lg bg-[#F6F3EB] border border-[#E5E0D5] text-xs text-[#3D4B41]">
                {netAmount >= 500000 ? (
                  <span>
                    Đơn hàng của bạn đã đủ điều kiện{' '}
                    <strong className="text-[#1F6E43]">
                      Miễn phí giao hàng nội thành
                    </strong>
                    .
                  </span>
                ) : (
                  <span>
                    Mua thêm{' '}
                    <strong className="font-mono-num text-[#1F6E43]">
                      {formatVND(500000 - netAmount)}
                    </strong>{' '}
                    để được miễn phí giao hàng nội thành (phí chuẩn 25.000đ).
                  </span>
                )}
              </div>

              {/* Cart Items */}
              <div className="space-y-3">
                {items.map(({ product, quantity }) => (
                  <div
                    key={product.id}
                    className="flex gap-3 p-3 bg-white border border-[#E5E0D5] rounded-xl"
                  >
                    <div className="w-20 h-16 rounded-lg overflow-hidden bg-[#F6F3EB] shrink-0">
                      <SmartImage
                        src={product.imageUrl}
                        alt={product.name}
                        className="w-full h-full object-cover"
                      />
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-start justify-between gap-2">
                        <h4 className="text-sm font-semibold text-[#1A241E] line-clamp-1">
                          {product.name}
                        </h4>
                        <button
                          type="button"
                          onClick={() => onRemoveItem(product.id)}
                          className="text-[#6B7A6F] hover:text-rose-700 p-1 cursor-pointer"
                          aria-label={`Xóa ${product.name}`}
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                      <div className="text-xs text-[#526056]">
                        {formatVND(product.sellPrice)} / {product.unit}
                      </div>

                      <div className="mt-2 flex items-center justify-between">
                        <div className="inline-flex items-center border border-[#DCD6C8] rounded-md bg-[#FDFCF8]">
                          <button
                            type="button"
                            onClick={() =>
                              quantity > 1
                                ? onUpdateQty(product.id, quantity - 1)
                                : onRemoveItem(product.id)
                            }
                            className="w-7 h-7 inline-flex items-center justify-center hover:bg-[#F2EFE7] cursor-pointer"
                            aria-label="Giảm số lượng"
                          >
                            <Minus className="w-3.5 h-3.5" />
                          </button>
                          <span className="w-8 text-center font-mono-num text-xs font-semibold">
                            {quantity}
                          </span>
                          <button
                            type="button"
                            onClick={() =>
                              onUpdateQty(
                                product.id,
                                Math.min(product.stockQuantity, quantity + 1)
                              )
                            }
                            className="w-7 h-7 inline-flex items-center justify-center hover:bg-[#F2EFE7] cursor-pointer"
                            aria-label="Tăng số lượng"
                          >
                            <Plus className="w-3.5 h-3.5" />
                          </button>
                        </div>

                        <span className="font-mono-num text-sm font-bold text-[#1F6E43]">
                          {formatVND(product.sellPrice * quantity)}
                        </span>
                      </div>
                    </div>
                  </div>
                ))}
              </div>

              {/* Coupon Input */}
              <div className="p-4 bg-white border border-[#E5E0D5] rounded-xl space-y-2.5">
                <label className="flex items-center gap-1.5 text-xs font-semibold text-[#1A241E]">
                  <Tag className="w-3.5 h-3.5 text-[#1F6E43]" />
                  <span>Mã giảm giá</span>
                </label>
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={couponInput}
                    onChange={(e) => setCouponInput(e.target.value.toUpperCase())}
                    placeholder="Nhập mã (VD: CHAOBANMOI)"
                    className="flex-1 h-9 px-3 text-sm bg-[#FDFCF8] border border-[#DCD6C8] rounded-lg uppercase font-mono-num focus:outline-none focus:border-[#1F6E43]"
                  />
                  <button
                    type="button"
                    disabled={checkingCoupon}
                    onClick={() => handleApplyCoupon()}
                    className="h-9 px-3.5 rounded-lg bg-[#132A1E] hover:bg-[#1F6E43] text-white text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer"
                  >
                    {checkingCoupon ? 'Đang kiểm tra...' : 'Áp dụng'}
                  </button>
                </div>
                {appliedCoupon && (
                  <div className="flex items-center justify-between text-xs text-[#1F6E43] bg-[#EBF5EE] px-2.5 py-1.5 rounded-md">
                    <span>
                      Đã áp dụng <strong>{appliedCoupon.code}</strong> (-
                      {formatVND(appliedCoupon.discountAmount)})
                    </span>
                    <button
                      type="button"
                      onClick={() => {
                        setAppliedCoupon(null);
                        setCouponInput('');
                      }}
                      className="underline cursor-pointer"
                    >
                      Gỡ
                    </button>
                  </div>
                )}
                {couponError && (
                  <p className="text-xs text-rose-700">{couponError}</p>
                )}
              </div>
            </>
          ) : (
            <form id="checkout-form" onSubmit={handlePlaceOrder} className="space-y-4">
              <div className="space-y-3 bg-white border border-[#E5E0D5] rounded-xl p-4">
                <h3 className="font-display font-semibold text-sm text-[#132A1E]">
                  Thông tin người nhận hàng
                </h3>
                <div>
                  <label className="block text-xs font-medium text-[#3D4B41] mb-1">
                    Họ và tên *
                  </label>
                  <input
                    required
                    type="text"
                    value={customerName}
                    onChange={(e) => setCustomerName(e.target.value)}
                    placeholder="Nguyễn Thị Lan"
                    className="w-full h-10 px-3 text-sm bg-[#FDFCF8] border border-[#DCD6C8] rounded-lg focus:outline-none focus:border-[#1F6E43]"
                  />
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-medium text-[#3D4B41] mb-1">
                      Số điện thoại *
                    </label>
                    <input
                      required
                      type="tel"
                      value={customerPhone}
                      onChange={(e) => setCustomerPhone(e.target.value)}
                      placeholder="0901234567"
                      className="w-full h-10 px-3 text-sm bg-[#FDFCF8] border border-[#DCD6C8] rounded-lg focus:outline-none focus:border-[#1F6E43]"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-[#3D4B41] mb-1">
                      Email (nhận thông báo)
                    </label>
                    <input
                      type="email"
                      value={customerEmail}
                      onChange={(e) => setCustomerEmail(e.target.value)}
                      placeholder="email@example.com"
                      className="w-full h-10 px-3 text-sm bg-[#FDFCF8] border border-[#DCD6C8] rounded-lg focus:outline-none focus:border-[#1F6E43]"
                    />
                  </div>
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#3D4B41] mb-1">
                    Địa chỉ giao hàng *
                  </label>
                  <input
                    required
                    type="text"
                    value={shippingAddress}
                    onChange={(e) => setShippingAddress(e.target.value)}
                    placeholder="Số nhà, tên đường, phường/xã, quận/huyện"
                    className="w-full h-10 px-3 text-sm bg-[#FDFCF8] border border-[#DCD6C8] rounded-lg focus:outline-none focus:border-[#1F6E43]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#3D4B41] mb-1">
                    Ghi chú sơ chế / giờ giao
                  </label>
                  <textarea
                    rows={2}
                    value={note}
                    onChange={(e) => setNote(e.target.value)}
                    placeholder="Ví dụ: Sườn chặt khúc vừa, giao trước 8h sáng..."
                    className="w-full p-2.5 text-sm bg-[#FDFCF8] border border-[#DCD6C8] rounded-lg focus:outline-none focus:border-[#1F6E43]"
                  />
                </div>
              </div>

              <div className="space-y-2.5 bg-white border border-[#E5E0D5] rounded-xl p-4">
                <h3 className="font-display font-semibold text-sm text-[#132A1E]">
                  Phương thức thanh toán
                </h3>
                <label className="flex items-start gap-3 p-3 rounded-lg border border-[#E5E0D5] cursor-pointer hover:bg-[#F6F3EB]">
                  <input
                    type="radio"
                    name="paymentMethod"
                    checked={paymentMethod === 'cod'}
                    onChange={() => setPaymentMethod('cod')}
                    className="mt-0.5 accent-[#1F6E43]"
                  />
                  <div>
                    <div className="text-sm font-semibold text-[#1A241E]">
                      Thanh toán khi nhận hàng (COD)
                    </div>
                    <div className="text-xs text-[#526056]">
                      Kiểm tra độ tươi ngon trước khi thanh toán tiền mặt cho nhân viên giao hàng.
                    </div>
                  </div>
                </label>

                <label className="flex items-start gap-3 p-3 rounded-lg border border-[#E5E0D5] cursor-pointer hover:bg-[#F6F3EB]">
                  <input
                    type="radio"
                    name="paymentMethod"
                    checked={paymentMethod === 'bank_transfer'}
                    onChange={() => setPaymentMethod('bank_transfer')}
                    className="mt-0.5 accent-[#1F6E43]"
                  />
                  <div>
                    <div className="text-sm font-semibold text-[#1A241E]">
                      Chuyển khoản ngân hàng (Công ty)
                    </div>
                    <div className="text-xs text-[#526056]">
                      Chuyển khoản theo mã đơn hàng sau khi xác nhận đặt hàng. Hỗ trợ xuất hóa đơn cho nhà hàng.
                    </div>
                  </div>
                </label>
              </div>

              {submitError && (
                <div className="p-3 rounded-lg bg-rose-50 border border-rose-200 text-xs text-rose-800">
                  {submitError}
                </div>
              )}
            </form>
          )}
        </div>

        {/* Footer Totals & Action */}
        {step !== 'success' && items.length > 0 && (
          <div className="p-5 border-t border-[#E5E0D5] bg-white space-y-3">
            <div className="space-y-1 text-sm">
              <div className="flex justify-between text-[#526056]">
                <span>Tạm tính</span>
                <span className="font-mono-num">{formatVND(subtotal)}</span>
              </div>
              {discount > 0 && (
                <div className="flex justify-between text-[#1F6E43]">
                  <span>Giảm giá ({appliedCoupon?.code})</span>
                  <span className="font-mono-num">-{formatVND(discount)}</span>
                </div>
              )}
              <div className="flex justify-between text-[#526056]">
                <span>Phí giao hàng</span>
                <span className="font-mono-num">
                  {shippingFee === 0 ? 'Miễn phí' : formatVND(shippingFee)}
                </span>
              </div>
              <div className="flex justify-between text-base font-bold text-[#132A1E] pt-1 border-t border-[#F0ECE2]">
                <span>Tổng cộng</span>
                <span className="font-mono-num text-[#1F6E43]">
                  {formatVND(totalAmount)}
                </span>
              </div>
            </div>

            {step === 'cart' ? (
              <button
                type="button"
                onClick={() => setStep('checkout')}
                className="w-full h-11 rounded-lg bg-[#1F6E43] hover:bg-[#165332] text-white font-semibold text-sm transition-colors cursor-pointer"
              >
                Tiến hành đặt hàng · {formatVND(totalAmount)}
              </button>
            ) : (
              <div className="flex gap-2.5">
                <button
                  type="button"
                  onClick={() => setStep('cart')}
                  className="h-11 px-4 rounded-lg border border-[#DCD6C8] text-[#3D4B41] text-sm font-medium hover:bg-[#F6F3EB] cursor-pointer"
                >
                  Quay lại
                </button>
                <button
                  type="submit"
                  form="checkout-form"
                  disabled={submitting}
                  className="flex-1 h-11 rounded-lg bg-[#1F6E43] hover:bg-[#165332] disabled:opacity-60 text-white font-semibold text-sm transition-colors cursor-pointer"
                >
                  {submitting
                    ? 'Đang gửi đơn hàng...'
                    : `Xác nhận đặt hàng · ${formatVND(totalAmount)}`}
                </button>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}

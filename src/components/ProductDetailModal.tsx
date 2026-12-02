import React, { useState } from 'react';
import { Minus, Plus, ShieldCheck, ShoppingBag, Truck, X } from 'lucide-react';
import type { Product } from '../types/store';
import { formatVND } from '../lib/format';
import { SmartImage } from './SmartImage';

interface ProductDetailModalProps {
  product: Product | null;
  onClose: () => void;
  onAddToCart: (product: Product, qty: number) => void;
}

export function ProductDetailModal({
  product,
  onClose,
  onAddToCart,
}: ProductDetailModalProps) {
  const [quantity, setQuantity] = useState(1);

  if (!product) return null;

  const inStock = product.stockQuantity > 0;
  const maxQty = Math.max(1, product.stockQuantity);

  const handleConfirm = () => {
    if (!inStock) return;
    onAddToCart(product, quantity);
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#132A1E]/55 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-labelledby="product-detail-title"
      onClick={onClose}
    >
      <div
        className="bg-[#FDFCF8] border border-[#E5E0D5] rounded-2xl max-w-3xl w-full overflow-hidden shadow-xl max-h-[92vh] flex flex-col"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between px-5 py-3.5 border-b border-[#E5E0D5]">
          <div className="text-xs text-[#526056] flex items-center gap-2">
            <span>{product.categoryName || 'Thực phẩm tươi'}</span>
            <span aria-hidden="true">·</span>
            <span>{product.origin || 'Đạt chuẩn VietGAP'}</span>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="w-9 h-9 inline-flex items-center justify-center rounded-lg hover:bg-[#F2EFE7] text-[#1A241E] cursor-pointer"
            aria-label="Đóng chi tiết sản phẩm"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="overflow-y-auto p-5 sm:p-6 grid grid-cols-1 md:grid-cols-2 gap-6 items-start">
          <div className="aspect-[4/3] w-full rounded-xl overflow-hidden bg-[#F6F3EB] border border-[#E5E0D5]">
            <SmartImage
              src={product.imageUrl}
              alt={product.name}
              className="w-full h-full object-cover"
            />
          </div>

          <div className="space-y-4">
            <div>
              <h2
                id="product-detail-title"
                className="font-display text-2xl font-bold text-[#132A1E] leading-tight"
              >
                {product.name}
              </h2>
              <p className="mt-2 text-sm text-[#526056] leading-relaxed">
                {product.description ||
                  'Thực phẩm tươi mới mỗi ngày, pha lóc và đóng gói đảm bảo vệ sinh an toàn thực phẩm.'}
              </p>
            </div>

            <div className="p-4 rounded-xl bg-[#F6F3EB] border border-[#E5E0D5] space-y-2">
              <div className="flex items-baseline justify-between">
                <span className="text-sm text-[#526056]">Giá bán lẻ:</span>
                <div className="text-right">
                  <span className="font-mono-num text-2xl font-bold text-[#1F6E43]">
                    {formatVND(product.sellPrice)}
                  </span>
                  <span className="text-xs text-[#526056] ml-1">
                    / {product.unit}
                  </span>
                </div>
              </div>

              {product.wholesalePrice && (
                <div className="flex items-baseline justify-between pt-2 border-t border-[#E5E0D5]">
                  <span className="text-xs text-[#526056]">
                    Giá sỉ quán ăn / nhà hàng:
                  </span>
                  <span className="font-mono-num text-sm font-semibold text-[#132A1E]">
                    {formatVND(product.wholesalePrice)} / {product.unit}
                  </span>
                </div>
              )}

              <div className="flex items-center justify-between pt-2 border-t border-[#E5E0D5] text-xs">
                <span className="text-[#526056]">Tình trạng kho:</span>
                <span
                  className={`font-semibold ${
                    inStock ? 'text-[#1F6E43]' : 'text-rose-700'
                  }`}
                >
                  {inStock
                    ? `Còn hàng (${product.stockQuantity} ${product.unit})`
                    : 'Tạm hết hàng'}
                </span>
              </div>
            </div>

            <div className="space-y-2 text-xs text-[#3D4B41]">
              <div className="flex items-center gap-2">
                <ShieldCheck className="w-4 h-4 text-[#1F6E43] shrink-0" />
                <span>Kiểm dịch thú y & truy xuất nguồn gốc rõ ràng</span>
              </div>
              <div className="flex items-center gap-2">
                <Truck className="w-4 h-4 text-[#1F6E43] shrink-0" />
                <span>Giao nhanh nội thành từ 1–2 giờ, miễn phí đơn từ 500.000đ</span>
              </div>
            </div>

            {inStock && (
              <div className="pt-2 flex items-center gap-3">
                <div className="inline-flex items-center border border-[#DCD6C8] rounded-lg bg-white">
                  <button
                    type="button"
                    onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                    className="w-10 h-10 inline-flex items-center justify-center text-[#1A241E] hover:bg-[#F6F3EB] cursor-pointer"
                    aria-label="Giảm số lượng"
                  >
                    <Minus className="w-4 h-4" />
                  </button>
                  <span className="w-10 text-center font-mono-num text-sm font-semibold">
                    {quantity}
                  </span>
                  <button
                    type="button"
                    onClick={() => setQuantity((q) => Math.min(maxQty, q + 1))}
                    className="w-10 h-10 inline-flex items-center justify-center text-[#1A241E] hover:bg-[#F6F3EB] cursor-pointer"
                    aria-label="Tăng số lượng"
                  >
                    <Plus className="w-4 h-4" />
                  </button>
                </div>

                <button
                  type="button"
                  onClick={handleConfirm}
                  className="flex-1 h-10 px-4 rounded-lg bg-[#1F6E43] hover:bg-[#165332] text-white text-sm font-semibold inline-flex items-center justify-center gap-2 transition-colors cursor-pointer"
                >
                  <ShoppingBag className="w-4 h-4" />
                  <span>
                    Thêm vào giỏ · {formatVND(product.sellPrice * quantity)}
                  </span>
                </button>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

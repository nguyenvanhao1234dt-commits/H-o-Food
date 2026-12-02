import React, { useState } from 'react';
import { Check, Eye, Plus } from 'lucide-react';
import type { Product } from '../types/store';
import { formatVND } from '../lib/format';
import { SmartImage } from './SmartImage';

interface ProductCardProps {
  product: Product;
  onAddToCart: (product: Product) => void;
  onViewDetail: (product: Product) => void;
}

export function ProductCard({
  product,
  onAddToCart,
  onViewDetail,
}: ProductCardProps) {
  const [justAdded, setJustAdded] = useState(false);
  const inStock = product.stockQuantity > 0;

  const handleAdd = () => {
    if (!inStock) return;
    onAddToCart(product);
    setJustAdded(true);
    setTimeout(() => setJustAdded(false), 900);
  };

  return (
    <article className="group bg-white border border-[#E5E0D5] rounded-xl overflow-hidden flex flex-col transition-transform duration-200 hover:-translate-y-0.5 hover:shadow-sm">
      <button
        type="button"
        onClick={() => onViewDetail(product)}
        className="relative aspect-[4/3] w-full bg-[#F6F3EB] overflow-hidden cursor-pointer text-left"
      >
        <SmartImage
          src={product.imageUrl}
          alt={product.name}
          className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
        />
      </button>

      <div className="p-2 sm:p-4 flex flex-col flex-1 justify-between gap-2 sm:gap-3">
        <div className="space-y-1 sm:space-y-1.5">
          {/* Unboxed typographic metadata */}
          <div className="flex items-center gap-1.5 text-[10px] sm:text-xs text-[#526056] truncate">
            <span className="truncate">{product.categoryName || 'Thực phẩm'}</span>
            <span aria-hidden="true">·</span>
            <span className="shrink-0">{product.unit}</span>
          </div>

          <h3 className="font-display font-semibold text-[11px] sm:text-base leading-snug text-[#1A241E] line-clamp-2">
            {product.name}
          </h3>

          <div className="flex flex-wrap items-baseline justify-between gap-1 pt-0.5">
            <span className="font-mono-num text-xs sm:text-lg font-bold text-[#1F6E43]">
              {formatVND(product.sellPrice)}
            </span>
            <span
              className={`text-[10px] sm:text-xs font-medium ${
                inStock ? 'text-[#1F6E43]' : 'text-rose-700'
              }`}
            >
              {inStock ? 'Còn hàng' : 'Hết hàng'}
            </span>
          </div>
        </div>

        {/* Actions */}
        <div className="flex flex-col sm:flex-row gap-1.5 sm:gap-2 pt-1 border-t border-[#F0ECE2]">
          <button
            type="button"
            disabled={!inStock}
            onClick={handleAdd}
            className={`flex-1 inline-flex items-center justify-center gap-1 min-h-[36px] sm:min-h-[40px] px-2 sm:px-3 rounded-lg text-[11px] sm:text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer ${
              !inStock
                ? 'bg-[#F2EFE7] text-[#8C9890] cursor-not-allowed'
                : justAdded
                ? 'bg-[#132A1E] text-white'
                : 'bg-[#1F6E43] hover:bg-[#165332] text-white'
            }`}
          >
            {justAdded ? (
              <>
                <Check className="w-3.5 h-3.5 shrink-0" />
                <span>Đã thêm</span>
              </>
            ) : (
              <>
                <Plus className="w-3.5 h-3.5 shrink-0" />
                <span className="sm:hidden">Thêm</span>
                <span className="hidden sm:inline">Thêm vào giỏ</span>
              </>
            )}
          </button>

          <button
            type="button"
            onClick={() => onViewDetail(product)}
            className="inline-flex items-center justify-center gap-1 min-h-[34px] sm:min-h-[40px] px-2 sm:px-3 rounded-lg border border-[#DCD6C8] hover:border-[#1F6E43] hover:text-[#1F6E43] text-[#3D4B41] text-[11px] sm:text-xs font-medium transition-colors whitespace-nowrap cursor-pointer"
          >
            <Eye className="w-3.5 h-3.5 shrink-0 hidden sm:inline" />
            <span>Chi tiết</span>
          </button>
        </div>
      </div>
    </article>
  );
}

import React, { useState } from 'react';
import {
  Menu,
  Search,
  ShoppingBag,
  User,
  X,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';

interface HeaderProps {
  searchQuery: string;
  onSearchChange: (val: string) => void;
  cartCount: number;
  onOpenCart: () => void;
  onOpenAccount: () => void;
  onNavigateSection: (sectionId: string) => void;
  onOpenAdmin: () => void;
  isAdminView: boolean;
  onBackToStore: () => void;
}

export function Header({
  searchQuery,
  onSearchChange,
  cartCount,
  onOpenCart,
  onOpenAccount,
  onNavigateSection,
  onOpenAdmin,
  isAdminView,
  onBackToStore,
}: HeaderProps) {
  const { profile, firebaseUser } = useAuth();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const handleLinkClick = (sectionId: string) => {
    setMobileMenuOpen(false);
    if (isAdminView) {
      onBackToStore();
      setTimeout(() => onNavigateSection(sectionId), 60);
    } else {
      onNavigateSection(sectionId);
    }
  };

  return (
    <header className="sticky top-0 z-40 bg-[#FDFCF8]/95 backdrop-blur-md border-b border-[#E5E0D5]">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-4 lg:gap-8">
        {/* Zone 1: Brand Wordmark */}
        <div className="flex items-center gap-3 shrink-0">
          <button
            type="button"
            onClick={() => setMobileMenuOpen((v) => !v)}
            className="lg:hidden inline-flex items-center justify-center w-10 h-10 rounded-lg text-[#1A241E] hover:bg-[#F2EFE7] transition-colors"
            aria-label={mobileMenuOpen ? 'Đóng menu' : 'Mở menu'}
          >
            {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
          <a
            href="#top"
            onClick={(e) => {
              e.preventDefault();
              if (isAdminView) onBackToStore();
              else window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
            className="font-display text-lg sm:text-xl font-bold tracking-tight text-[#132A1E] whitespace-nowrap shrink-0"
          >
            THÙY VÂN FOOD
          </a>
        </div>

        {/* Zone 2: Nav Links + Inline Search */}
        {!isAdminView ? (
          <div className="hidden lg:flex items-center gap-6 flex-1 justify-center min-w-0">
            <nav className="flex items-center gap-5 text-sm font-medium text-[#3D4B41]">
              <button
                type="button"
                onClick={() => handleLinkClick('categories')}
                className="hover:text-[#1F6E43] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                Danh mục
              </button>
              <button
                type="button"
                onClick={() => handleLinkClick('about')}
                className="hover:text-[#1F6E43] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                Giới thiệu
              </button>
              <button
                type="button"
                onClick={() => handleLinkClick('shipping-policy')}
                className="hover:text-[#1F6E43] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                Giao hàng
              </button>
              <button
                type="button"
                onClick={() => handleLinkClick('contact')}
                className="hover:text-[#1F6E43] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                Liên hệ
              </button>
              <button
                type="button"
                onClick={onOpenAdmin}
                className="hover:text-[#1F6E43] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                Quản trị
              </button>
            </nav>

            <div className="relative w-60 xl:w-72 shrink-0">
              <Search className="w-4 h-4 text-[#6B7A6F] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => {
                  onSearchChange(e.target.value);
                  const el = document.getElementById('catalog');
                  if (el && e.target.value.trim().length === 1) {
                    el.scrollIntoView({ behavior: 'smooth', block: 'start' });
                  }
                }}
                placeholder="Tìm thịt heo, gà, bò..."
                aria-label="Tìm kiếm sản phẩm"
                className="w-full h-9 pl-9 pr-3 text-sm bg-[#F6F3EB] border border-[#E5E0D5] rounded-lg text-[#1A241E] placeholder:text-[#6B7A6F] focus:outline-none focus:border-[#1F6E43] focus:bg-white transition-colors"
              />
            </div>
          </div>
        ) : (
          <nav className="hidden lg:flex items-center gap-6 text-sm font-medium text-[#3D4B41]">
            <button
              type="button"
              onClick={onBackToStore}
              className="hover:text-[#1F6E43] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              Về trang bán hàng
            </button>
          </nav>
        )}

        {/* Zone 3: Account & Cart */}
        <div className="flex items-center gap-2 sm:gap-3 shrink-0">
          <button
            type="button"
            onClick={onOpenAccount}
            className="inline-flex items-center gap-2 h-10 px-3 rounded-lg text-sm font-medium text-[#1A241E] hover:bg-[#F2EFE7] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            aria-label="Tài khoản khách hàng"
          >
            <User className="w-4 h-4 text-[#1F6E43]" />
            <span className="hidden sm:inline max-w-[120px] truncate">
              {firebaseUser
                ? profile?.name || firebaseUser.displayName || 'Tài khoản'
                : 'Tài khoản'}
            </span>
          </button>

          {!isAdminView && (
            <button
              type="button"
              onClick={onOpenCart}
              className="inline-flex items-center gap-2 h-10 px-3.5 sm:px-4 rounded-lg bg-[#1F6E43] hover:bg-[#165332] text-white text-sm font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              aria-label="Mở giỏ hàng"
            >
              <ShoppingBag className="w-4 h-4" />
              <span className="hidden sm:inline">Giỏ hàng</span>
              <span className="font-mono-num text-xs bg-white/20 px-1.5 py-0.5 rounded">
                {cartCount}
              </span>
            </button>
          )}
        </div>
      </div>

      {/* Mobile Dropdown Drawer */}
      {mobileMenuOpen && (
        <div className="lg:hidden border-t border-[#E5E0D5] bg-[#FDFCF8] px-4 py-4 space-y-3">
          {!isAdminView && (
            <div className="relative">
              <Search className="w-4 h-4 text-[#6B7A6F] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => onSearchChange(e.target.value)}
                placeholder="Tìm thịt heo, gà, bò..."
                className="w-full h-10 pl-9 pr-3 text-sm bg-[#F6F3EB] border border-[#E5E0D5] rounded-lg text-[#1A241E] focus:outline-none focus:border-[#1F6E43]"
              />
            </div>
          )}
          <div className="grid grid-cols-2 gap-2 text-sm font-medium">
            <button
              type="button"
              onClick={() => handleLinkClick('categories')}
              className="text-left px-3 py-2.5 rounded-lg hover:bg-[#F2EFE7] text-[#1A241E]"
            >
              Danh mục thực phẩm
            </button>
            <button
              type="button"
              onClick={() => handleLinkClick('about')}
              className="text-left px-3 py-2.5 rounded-lg hover:bg-[#F2EFE7] text-[#1A241E]"
            >
              Giới thiệu
            </button>
            <button
              type="button"
              onClick={() => handleLinkClick('shipping-policy')}
              className="text-left px-3 py-2.5 rounded-lg hover:bg-[#F2EFE7] text-[#1A241E]"
            >
              Chính sách giao hàng
            </button>
            <button
              type="button"
              onClick={() => handleLinkClick('contact')}
              className="text-left px-3 py-2.5 rounded-lg hover:bg-[#F2EFE7] text-[#1A241E]"
            >
              Liên hệ
            </button>
            <button
              type="button"
              onClick={() => {
                setMobileMenuOpen(false);
                onOpenAdmin();
              }}
              className="text-left px-3 py-2.5 rounded-lg bg-[#EBF5EE] text-[#1F6E43] font-semibold col-span-2"
            >
              Hệ thống quản trị Admin
            </button>
          </div>
        </div>
      )}
    </header>
  );
}

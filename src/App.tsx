import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  ArrowRight,
  Award,
  Check,
  Clock,
  Headphones,
  MapPin,
  MessageCircle,
  Phone,
  Search,
  ShieldCheck,
  SlidersHorizontal,
  Sparkles,
  Tag,
  Truck,
} from 'lucide-react';
import { AuthProvider } from './context/AuthContext';
import type { CartItem, Category, Product } from './types/store';
import { Header } from './components/Header';
import { ProductCard } from './components/ProductCard';
import { ProductDetailModal } from './components/ProductDetailModal';
import { CartCheckoutDrawer } from './components/CartCheckoutDrawer';
import { AccountModal } from './components/AccountModal';
import { PolicyModal, type PolicyType } from './components/PolicyModal';
import { AdminDashboard } from './components/AdminDashboard';
import { SmartImage } from './components/SmartImage';

const HERO_IMAGE = '/src/assets/images/hero_fresh_meat_banner_1796192290920.jpg';
const WHOLESALE_IMAGE = '/src/assets/images/wholesale_fresh_delivery_1796192291797.jpg';

const SAMPLE_TESTIMONIALS = [
  {
    name: 'Chị Minh Thư',
    role: 'Nội trợ · Quận 7, TP.HCM',
    quote:
      'Ba rọi rút sườn và thịt gà ở Thùy Vân Food giao sáng nào cũng rất tươi, không bị chảy nước, đóng gói sạch sẽ tiện bảo quản cho cả tuần.',
  },
  {
    name: 'Anh Hoàng Nam',
    role: 'Chủ Quán Cơm Tấm Thành Đạt',
    quote:
      'Quán mình nhập sỉ sườn non và nạc dăm mỗi ngày lúc 5h30 sáng. Hàng luôn đúng trọng lượng, giá ổn định giúp quán chủ động chi phí.',
  },
  {
    name: 'Chị Ngọc Hân',
    role: 'Bếp trưởng Nhà hàng Gia Đình Mộc',
    quote:
      'Thăn nội bò và bắp bò hoa cắt sẵn đều đẹp, nhân viên hỗ trợ đổi trả nhanh nếu có yêu cầu phát sinh về quy cách.',
  },
];

function StorefrontApp() {
  const [view, setView] = useState<'store' | 'admin'>('store');
  const [categories, setCategories] = useState<Category[]>([]);
  const [products, setProducts] = useState<Product[]>([]);
  const [loadingCatalog, setLoadingCatalog] = useState(true);
  const [catalogError, setCatalogError] = useState<string | null>(null);

  // Storefront filters
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<string>('all');
  const [sortOrder, setSortOrder] = useState<'featured' | 'price_asc' | 'price_desc'>(
    'featured'
  );

  // Interactive modals / drawers
  const [cart, setCart] = useState<CartItem[]>([]);
  const [cartOpen, setCartOpen] = useState(false);
  const [prefillCoupon, setPrefillCoupon] = useState<string | undefined>(undefined);
  const [detailProduct, setDetailProduct] = useState<Product | null>(null);
  const [accountOpen, setAccountOpen] = useState(false);
  const [policyModal, setPolicyModal] = useState<PolicyType>(null);
  const [copiedCode, setCopiedCode] = useState<string | null>(null);

  const fetchCatalog = useCallback(async () => {
    setLoadingCatalog(true);
    setCatalogError(null);
    try {
      const [catRes, prodRes] = await Promise.all([
        fetch('/api/categories'),
        fetch('/api/products'),
      ]);
      if (!catRes.ok || !prodRes.ok) {
        throw new Error('Không thể tải dữ liệu thực phẩm.');
      }
      const [catData, prodData] = await Promise.all([
        catRes.json() as Promise<Category[]>,
        prodRes.json() as Promise<Product[]>,
      ]);
      setCategories(catData);
      setProducts(prodData);
    } catch (err) {
      setCatalogError(
        err instanceof Error ? err.message : 'Lỗi kết nối máy chủ.'
      );
    } finally {
      setLoadingCatalog(false);
    }
  }, []);

  useEffect(() => {
    fetchCatalog();
  }, [fetchCatalog]);

  const filteredProducts = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    let list = products.filter((p) => {
      const matchesCat =
        selectedCategory === 'all' || p.categorySlug === selectedCategory;
      const matchesSearch =
        !q ||
        p.name.toLowerCase().includes(q) ||
        (p.description || '').toLowerCase().includes(q) ||
        (p.categoryName || '').toLowerCase().includes(q);
      return matchesCat && matchesSearch;
    });

    if (sortOrder === 'price_asc') {
      list = [...list].sort((a, b) => a.sellPrice - b.sellPrice);
    } else if (sortOrder === 'price_desc') {
      list = [...list].sort((a, b) => b.sellPrice - a.sellPrice);
    }
    return list;
  }, [products, searchQuery, selectedCategory, sortOrder]);

  const addToCart = useCallback((product: Product, qty = 1) => {
    setCart((prev) => {
      const existing = prev.find((it) => it.product.id === product.id);
      if (existing) {
        return prev.map((it) =>
          it.product.id === product.id
            ? {
                ...it,
                quantity: Math.min(product.stockQuantity, it.quantity + qty),
              }
            : it
        );
      }
      return [
        ...prev,
        { product, quantity: Math.min(product.stockQuantity, qty) },
      ];
    });
  }, []);

  const updateCartQty = useCallback((productId: number, qty: number) => {
    setCart((prev) =>
      prev.map((it) =>
        it.product.id === productId ? { ...it, quantity: Math.max(1, qty) } : it
      )
    );
  }, []);

  const removeCartItem = useCallback((productId: number) => {
    setCart((prev) => prev.filter((it) => it.product.id !== productId));
  }, []);

  const clearCart = useCallback(() => {
    setCart([]);
  }, []);

  const cartCount = cart.reduce((sum, it) => sum + it.quantity, 0);

  const scrollToSection = (id: string) => {
    const el = document.getElementById(id);
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  const handleSelectCategoryCard = (slug: string) => {
    setSelectedCategory(slug);
    scrollToSection('catalog');
  };

  const handleUsePromoCode = (code: string) => {
    setPrefillCoupon(code);
    setCopiedCode(code);
    if (navigator.clipboard) {
      navigator.clipboard.writeText(code).catch(() => {});
    }
    setTimeout(() => setCopiedCode(null), 1600);
    setCartOpen(true);
  };

  return (
    <div id="top" className="min-h-screen flex flex-col bg-[#FDFCF8] text-[#1A241E]">
      <Header
        searchQuery={searchQuery}
        onSearchChange={setSearchQuery}
        cartCount={cartCount}
        onOpenCart={() => setCartOpen(true)}
        onOpenAccount={() => setAccountOpen(true)}
        onNavigateSection={scrollToSection}
        onOpenAdmin={() => setView('admin')}
        isAdminView={view === 'admin'}
        onBackToStore={() => setView('store')}
      />

      {view === 'admin' ? (
        <div className="flex-1">
          <AdminDashboard
            onBackToStore={() => setView('store')}
            onCatalogChanged={fetchCatalog}
          />
        </div>
      ) : (
        <main className="flex-1">
          {/* HERO BANNER */}
          <section className="border-b border-[#E5E0D5] bg-[#F6F3EB]">
            <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8 sm:py-12 lg:py-16">
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-stretch">
                <div className="lg:col-span-6 flex flex-col justify-center space-y-5">
                  <div className="text-xs sm:text-sm font-medium text-[#1F6E43] tracking-wide">
                    Công Ty TNHH TM DV Thuỳ Vân Food · Bán lẻ &amp; Bán sỉ
                  </div>

                  <h1 className="font-display text-3xl sm:text-4xl lg:text-[46px] font-bold tracking-tight text-[#132A1E] leading-[1.12] [text-wrap:balance]">
                    THỰC PHẨM TƯƠI NGON – GIAO HÀNG TẬN NƠI
                  </h1>

                  <p className="text-base sm:text-lg text-[#3D4B41] leading-relaxed max-w-xl">
                    Chọn thực phẩm chất lượng mỗi ngày, giá tốt cho gia đình, quán ăn và nhà hàng.
                  </p>

                  <div className="flex flex-wrap items-center gap-3 pt-1">
                    <button
                      type="button"
                      onClick={() => scrollToSection('catalog')}
                      className="h-11 px-6 rounded-lg bg-[#1F6E43] hover:bg-[#165332] text-white text-sm font-semibold inline-flex items-center gap-2 transition-colors whitespace-nowrap cursor-pointer"
                    >
                      <span>MUA SẮM NGAY</span>
                      <ArrowRight className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => scrollToSection('categories')}
                      className="h-11 px-6 rounded-lg bg-white border border-[#DCD6C8] hover:border-[#1F6E43] hover:text-[#1F6E43] text-[#132A1E] text-sm font-semibold transition-colors whitespace-nowrap cursor-pointer"
                    >
                      XEM DANH MỤC
                    </button>
                  </div>

                  <div className="pt-3 border-t border-[#E5E0D5] grid grid-cols-3 gap-4 text-xs sm:text-sm text-[#3D4B41]">
                    <div>
                      <div className="font-semibold text-[#132A1E]">Pha lóc mỗi sáng</div>
                      <div className="text-xs text-[#526056]">Thịt heo, bò, gà tươi</div>
                    </div>
                    <div>
                      <div className="font-semibold text-[#132A1E]">Giao nhanh 1–2h</div>
                      <div className="text-xs text-[#526056]">Nội thành &amp; lân cận</div>
                    </div>
                    <div>
                      <div className="font-semibold text-[#132A1E]">Giá sỉ tận gốc</div>
                      <div className="text-xs text-[#526056]">Quán ăn &amp; nhà hàng</div>
                    </div>
                  </div>
                </div>

                <div className="lg:col-span-6">
                  <div className="relative h-64 sm:h-80 lg:h-full min-h-[300px] rounded-2xl overflow-hidden border border-[#E5E0D5] bg-white">
                    <SmartImage
                      src={HERO_IMAGE}
                      alt="Thịt heo, thịt bò, thịt gà tươi ngon tại Thùy Vân Food"
                      className="w-full h-full object-cover"
                    />
                  </div>
                </div>
              </div>
            </div>
          </section>

          {/* DANH MỤC SẢN PHẨM (4 DANH MỤC CHÍNH) */}
          <section id="categories" className="max-w-7xl mx-auto px-4 sm:px-6 py-12 sm:py-16">
            <div className="flex flex-wrap items-end justify-between gap-4 mb-6 sm:mb-8">
              <div>
                <h2 className="font-display text-2xl sm:text-3xl font-bold text-[#132A1E]">
                  Danh mục thực phẩm
                </h2>
                <p className="mt-1 text-sm text-[#526056]">
                  Nguồn hàng kiểm dịch rõ ràng, chia khay hoặc pha lóc theo yêu cầu bếp.
                </p>
              </div>
            </div>

            <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-6">
              {categories.map((cat) => (
                <div
                  key={cat.id}
                  className="group bg-white border border-[#E5E0D5] rounded-xl overflow-hidden flex flex-col transition-transform duration-200 hover:-translate-y-0.5 hover:shadow-sm"
                >
                  <div className="aspect-[4/3] w-full bg-[#F6F3EB] overflow-hidden">
                    <SmartImage
                      src={cat.imageUrl}
                      alt={cat.name}
                      className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
                    />
                  </div>
                  <div className="p-3.5 sm:p-4 flex flex-col flex-1 justify-between gap-3">
                    <div>
                      <div className="text-[11px] text-[#526056]">
                        {cat.productCount ?? 0} sản phẩm
                      </div>
                      <h3 className="font-display text-sm sm:text-lg font-bold text-[#132A1E] mt-0.5">
                        {cat.name.toUpperCase()}
                      </h3>
                      {cat.description && (
                        <p className="hidden sm:block mt-1 text-xs text-[#526056] line-clamp-2">
                          {cat.description}
                        </p>
                      )}
                    </div>
                    <button
                      type="button"
                      onClick={() => handleSelectCategoryCard(cat.slug)}
                      className="inline-flex items-center justify-between h-9 px-3 rounded-lg bg-[#F6F3EB] hover:bg-[#1F6E43] text-[#132A1E] hover:text-white text-xs font-semibold transition-colors cursor-pointer"
                    >
                      <span>Xem sản phẩm</span>
                      <ArrowRight className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </section>

          {/* SẢN PHẨM NỔI BẬT & BỘ LỌC */}
          <section
            id="catalog"
            className="border-t border-b border-[#E5E0D5] bg-[#F6F3EB]/60 py-12 sm:py-16"
          >
            <div className="max-w-7xl mx-auto px-4 sm:px-6 space-y-6">
              <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4">
                <div>
                  <h2 className="font-display text-2xl sm:text-3xl font-bold text-[#132A1E]">
                    Sản phẩm nổi bật hôm nay
                  </h2>
                  <p className="mt-1 text-sm text-[#526056]">
                    Giá bán lẻ công khai, cập nhật tồn kho thực tế mỗi ngày.
                  </p>
                </div>

                {/* Search + Sort Controls */}
                <div className="flex flex-wrap items-center gap-2.5">
                  <div className="relative flex-1 sm:flex-none sm:w-64">
                    <Search className="w-4 h-4 text-[#6B7A6F] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                    <input
                      type="search"
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      placeholder="Tìm theo tên sản phẩm..."
                      className="w-full h-10 pl-9 pr-3 text-sm bg-white border border-[#DCD6C8] rounded-lg focus:outline-none focus:border-[#1F6E43]"
                    />
                  </div>

                  <div className="relative">
                    <SlidersHorizontal className="w-4 h-4 text-[#526056] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                    <select
                      value={sortOrder}
                      onChange={(e) =>
                        setSortOrder(
                          e.target.value as 'featured' | 'price_asc' | 'price_desc'
                        )
                      }
                      aria-label="Sắp xếp theo giá"
                      className="h-10 pl-9 pr-8 text-sm bg-white border border-[#DCD6C8] rounded-lg text-[#1A241E] focus:outline-none focus:border-[#1F6E43] cursor-pointer"
                    >
                      <option value="featured">Nổi bật</option>
                      <option value="price_asc">Giá tăng dần</option>
                      <option value="price_desc">Giá giảm dần</option>
                    </select>
                  </div>
                </div>
              </div>

              {/* Category Filter Tabs */}
              <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
                <button
                  type="button"
                  onClick={() => setSelectedCategory('all')}
                  className={`h-9 px-3.5 rounded-lg text-xs sm:text-sm font-medium whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                    selectedCategory === 'all'
                      ? 'bg-[#1F6E43] text-white'
                      : 'bg-white border border-[#E5E0D5] text-[#3D4B41] hover:border-[#1F6E43]'
                  }`}
                >
                  Tất cả ({products.length})
                </button>
                {categories.map((c) => (
                  <button
                    key={c.id}
                    type="button"
                    onClick={() => setSelectedCategory(c.slug)}
                    className={`h-9 px-3.5 rounded-lg text-xs sm:text-sm font-medium whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                      selectedCategory === c.slug
                        ? 'bg-[#1F6E43] text-white'
                        : 'bg-white border border-[#E5E0D5] text-[#3D4B41] hover:border-[#1F6E43]'
                    }`}
                  >
                    {c.slug === 'combo-si-nha-hang' ? 'Combo & Sỉ' : c.name}
                  </button>
                ))}
              </div>

              {/* 3-Column Grid on BOTH Mobile & Desktop */}
              {loadingCatalog ? (
                <div className="grid grid-cols-3 gap-2.5 sm:gap-6">
                  {[1, 2, 3, 4, 5, 6].map((n) => (
                    <div
                      key={n}
                      className="bg-white border border-[#E5E0D5] rounded-xl h-56 sm:h-80 animate-pulse"
                    />
                  ))}
                </div>
              ) : catalogError ? (
                <div className="p-8 bg-white border border-rose-200 rounded-xl text-center space-y-3">
                  <p className="text-sm text-rose-700">{catalogError}</p>
                  <button
                    type="button"
                    onClick={fetchCatalog}
                    className="h-9 px-4 rounded-lg bg-[#1F6E43] text-white text-xs font-semibold cursor-pointer"
                  >
                    Thử tải lại
                  </button>
                </div>
              ) : filteredProducts.length === 0 ? (
                <div className="p-10 bg-white border border-[#E5E0D5] rounded-xl text-center space-y-3">
                  <p className="text-sm font-semibold text-[#1A241E]">
                    Không tìm thấy sản phẩm phù hợp với từ khóa "{searchQuery}".
                  </p>
                  <button
                    type="button"
                    onClick={() => {
                      setSearchQuery('');
                      setSelectedCategory('all');
                    }}
                    className="h-9 px-4 rounded-lg border border-[#DCD6C8] text-xs font-semibold hover:bg-[#F6F3EB] cursor-pointer"
                  >
                    Xem tất cả sản phẩm
                  </button>
                </div>
              ) : (
                <div className="grid grid-cols-3 gap-2 sm:gap-5 lg:gap-6">
                  {filteredProducts.map((product) => (
                    <ProductCard
                      key={product.id}
                      product={product}
                      onAddToCart={(p) => addToCart(p, 1)}
                      onViewDetail={(p) => setDetailProduct(p)}
                    />
                  ))}
                </div>
              )}
            </div>
          </section>

          {/* LÝ DO CHỌN & KHU VỰC KHUYẾN MÃI */}
          <section id="about" className="max-w-7xl mx-auto px-4 sm:px-6 py-12 sm:py-16 space-y-12">
            {/* Lý do chọn Thùy Vân Food */}
            <div className="space-y-6">
              <div className="max-w-2xl">
                <h2 className="font-display text-2xl sm:text-3xl font-bold text-[#132A1E]">
                  Lý do chọn Thùy Vân Food
                </h2>
                <p className="mt-1.5 text-sm sm:text-base text-[#526056]">
                  Tươi ngon mỗi ngày – An tâm từng bữa ăn cho gia đình và bếp kinh doanh.
                </p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
                {[
                  {
                    icon: Sparkles,
                    title: 'Thực phẩm tươi ngon',
                    desc: 'Thịt heo, gà, bò pha lóc mới mỗi sáng, tuyệt đối không bán hàng tồn.',
                  },
                  {
                    icon: ShieldCheck,
                    title: 'Nguồn hàng kiểm tra',
                    desc: 'Đạt chuẩn VietGAP & giấy kiểm dịch thú y đầy đủ từng lô nhập.',
                  },
                  {
                    icon: Award,
                    title: 'Giá cả hợp lý',
                    desc: 'Bình ổn giá lẻ mỗi ngày, chiết khấu sỉ tốt cho quán ăn, nhà hàng.',
                  },
                  {
                    icon: Truck,
                    title: 'Giao hàng nhanh chóng',
                    desc: 'Xe giữ nhiệt 0–4°C giao tận bếp trong 1–2 giờ nội thành.',
                  },
                  {
                    icon: Headphones,
                    title: 'Hỗ trợ tận tình',
                    desc: 'Sơ chế chặt khúc, xay thịt theo yêu cầu và đổi trả nếu chưa hài lòng.',
                  },
                ].map((item) => {
                  const Icon = item.icon;
                  return (
                    <div
                      key={item.title}
                      className="p-4 bg-white border border-[#E5E0D5] rounded-xl space-y-2.5"
                    >
                      <div className="w-9 h-9 rounded-lg bg-[#EBF5EE] text-[#1F6E43] flex items-center justify-center">
                        <Icon className="w-4 h-4" />
                      </div>
                      <h3 className="font-display font-semibold text-sm text-[#132A1E]">
                        {item.title}
                      </h3>
                      <p className="text-xs text-[#526056] leading-relaxed">
                        {item.desc}
                      </p>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Khu vực khuyến mãi */}
            <div className="rounded-2xl overflow-hidden border border-[#E5E0D5] bg-[#132A1E] text-white grid grid-cols-1 lg:grid-cols-12">
              <div className="lg:col-span-7 p-6 sm:p-8 lg:p-10 space-y-6">
                <div className="space-y-2">
                  <div className="text-xs font-medium text-[#9BD4B1]">
                    Chương trình ưu đãi Thùy Vân Food
                  </div>
                  <h2 className="font-display text-2xl sm:text-3xl font-bold [text-wrap:balance]">
                    Ưu đãi gia đình &amp; giá sỉ quán ăn, nhà hàng
                  </h2>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  {[
                    {
                      title: 'Ưu đãi khách hàng mới',
                      detail: 'Giảm 30.000đ cho đơn từ 250.000đ',
                      code: 'CHAOBANMOI',
                    },
                    {
                      title: 'Giá sỉ quán ăn & nhà hàng',
                      detail: 'Giảm ngay 8% cho đơn sỉ từ 1.000.000đ',
                      code: 'GIASIQUANAN',
                    },
                    {
                      title: 'Khuyến mãi theo tuần',
                      detail: 'Giảm 5% toàn đơn từ 300.000đ',
                      code: 'TUANMOITUOI',
                    },
                  ].map((promo) => (
                    <div
                      key={promo.code}
                      className="p-3.5 rounded-xl bg-white/8 border border-white/15 flex flex-col justify-between gap-3"
                    >
                      <div>
                        <div className="text-xs font-semibold text-white">
                          {promo.title}
                        </div>
                        <div className="text-[11px] text-white/75 mt-1">
                          {promo.detail}
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => handleUsePromoCode(promo.code)}
                        className="inline-flex items-center justify-between gap-1.5 px-2.5 py-1.5 rounded-lg bg-[#1F6E43] hover:bg-[#268451] text-white font-mono-num text-xs font-semibold transition-colors cursor-pointer"
                      >
                        <span className="flex items-center gap-1">
                          <Tag className="w-3 h-3" />
                          {promo.code}
                        </span>
                        {copiedCode === promo.code ? (
                          <Check className="w-3.5 h-3.5" />
                        ) : (
                          <span className="text-[10px] font-sans">Dùng ngay</span>
                        )}
                      </button>
                    </div>
                  ))}
                </div>
              </div>

              <div className="lg:col-span-5 min-h-[220px]">
                <SmartImage
                  src={WHOLESALE_IMAGE}
                  alt="Thùng sỉ thực phẩm giữ lạnh giao quán ăn và nhà hàng"
                  className="w-full h-full object-cover"
                />
              </div>
            </div>
          </section>

          {/* CHÍNH SÁCH GIAO HÀNG & ĐÁNH GIÁ KHÁCH HÀNG */}
          <section
            id="shipping-policy"
            className="border-t border-[#E5E0D5] bg-[#F6F3EB]/70 py-12 sm:py-16"
          >
            <div className="max-w-7xl mx-auto px-4 sm:px-6 space-y-12">
              {/* Đánh giá khách hàng (Minh họa) */}
              <div className="space-y-5">
                <div className="flex flex-wrap items-baseline justify-between gap-2">
                  <div>
                    <h2 className="font-display text-2xl font-bold text-[#132A1E]">
                      Cảm nhận từ khách hàng
                    </h2>
                    <p className="text-xs text-[#526056] mt-1">
                      * Nội dung nhận xét minh họa mẫu cho đến khi hệ thống ghi nhận phản hồi thực tế từ khách hàng.
                    </p>
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  {SAMPLE_TESTIMONIALS.map((t) => (
                    <blockquote
                      key={t.name}
                      className="p-5 bg-white border border-[#E5E0D5] rounded-xl flex flex-col justify-between gap-4"
                    >
                      <p className="text-sm text-[#3D4B41] leading-relaxed">
                        “{t.quote}”
                      </p>
                      <footer className="pt-3 border-t border-[#F0ECE2]">
                        <div className="font-semibold text-sm text-[#132A1E]">
                          {t.name}
                        </div>
                        <div className="text-xs text-[#526056]">{t.role}</div>
                      </footer>
                    </blockquote>
                  ))}
                </div>
              </div>
            </div>
          </section>
        </main>
      )}

      {/* FOOTER */}
      <footer id="contact" className="bg-[#132A1E] text-white border-t border-[#1D3E2D]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-10 sm:py-12 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-8">
          <div className="space-y-3 sm:col-span-2 lg:col-span-1">
            <div className="font-display text-xl font-bold tracking-tight">
              THÙY VÂN FOOD
            </div>
            <p className="text-xs text-white/75 leading-relaxed">
              Công Ty TNHH Thương Mại Dịch Vụ Thuỳ Vân Food. Tươi ngon mỗi ngày – An tâm từng bữa ăn.
            </p>
          </div>

          <div className="space-y-2.5 text-xs text-white/80">
            <div className="font-semibold text-white text-sm">Thông tin liên hệ</div>
            <div className="flex items-start gap-2">
              <MapPin className="w-4 h-4 text-[#9BD4B1] shrink-0 mt-0.5" />
              <span>1443 Đ. 30 Tháng 4, Phước Thắng, Hồ Chí Minh, Việt Nam</span>
            </div>
            <div className="flex items-center gap-2">
              <Phone className="w-4 h-4 text-[#9BD4B1] shrink-0" />
              <a href="tel:0965079079" className="hover:text-white font-mono-num">
                0965079079
              </a>
            </div>
          </div>

          <div className="space-y-2.5 text-xs text-white/80">
            <div className="font-semibold text-white text-sm">Kênh kết nối</div>
            <div className="flex flex-col gap-2">
              <a
                href="https://zalo.me/0965079079"
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-2 hover:text-white"
              >
                <MessageCircle className="w-4 h-4 text-[#9BD4B1]" />
                <span>Zalo đặt sỉ &amp; lẻ: 0965079079</span>
              </a>
              <a
                href="https://facebook.com"
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-2 hover:text-white"
              >
                <span>Facebook: Thuỳ Vân Food Official</span>
              </a>
            </div>
          </div>

          <div className="space-y-2.5 text-xs text-white/80">
            <div className="font-semibold text-white text-sm">Chính sách &amp; Quy định</div>
            <div className="flex flex-col items-start gap-2">
              <button
                type="button"
                onClick={() => setPolicyModal('return')}
                className="hover:text-white hover:underline cursor-pointer"
              >
                Chính sách đổi trả
              </button>
              <button
                type="button"
                onClick={() => setPolicyModal('shipping')}
                className="hover:text-white hover:underline cursor-pointer"
              >
                Chính sách giao hàng
              </button>
              <button
                type="button"
                onClick={() => setPolicyModal('terms')}
                className="hover:text-white hover:underline cursor-pointer"
              >
                Điều khoản sử dụng
              </button>
            </div>
          </div>
        </div>

        <div className="border-t border-white/10">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 py-4 flex flex-col sm:flex-row items-center justify-between gap-2 text-xs text-white/65">
            <span>
              © {new Date().getFullYear()} Công Ty TNHH Thương Mại Dịch Vụ Thuỳ Vân Food.
            </span>
            <span>Thực phẩm tươi sống sạch cho gia đình, quán ăn &amp; nhà hàng.</span>
          </div>
        </div>
      </footer>

      {/* Modals & Drawers */}
      <ProductDetailModal
        product={detailProduct}
        onClose={() => setDetailProduct(null)}
        onAddToCart={addToCart}
      />

      <CartCheckoutDrawer
        open={cartOpen}
        onClose={() => setCartOpen(false)}
        items={cart}
        onUpdateQty={updateCartQty}
        onRemoveItem={removeCartItem}
        onClearCart={clearCart}
        onOrderSuccess={fetchCatalog}
        prefillCouponCode={prefillCoupon}
      />

      <AccountModal
        open={accountOpen}
        onClose={() => setAccountOpen(false)}
        onOpenAdmin={() => setView('admin')}
      />

      <PolicyModal policy={policyModal} onClose={() => setPolicyModal(null)} />
    </div>
  );
}

export default function App() {
  return (
    <AuthProvider>
      <StorefrontApp />
    </AuthProvider>
  );
}

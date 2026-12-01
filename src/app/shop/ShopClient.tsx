'use client';

import { useState, useMemo, useEffect } from 'react';
import Image from 'next/image';
import { Cinzel } from 'next/font/google';
import { ProductCard } from '@/components';
import { Sparkles, ShoppingBag, RotateCcw } from 'lucide-react';
import { useSearchParams, useRouter } from 'next/navigation';
import { Product } from '@/lib/data';

const cinzel = Cinzel({ subsets: ['latin'] });

interface CategoryDefinition {
  id: string;
  name: string;
  primaryImage: string;
  fallbackImage: string;
  alt: string;
  tagline: string;
  description: string;
}

const CATEGORIES: CategoryDefinition[] = [
  {
    id: 'all',
    name: 'All Products',
    primaryImage: '/images/categories/all-products.jpg',
    fallbackImage: '/logo.png',
    alt: 'All RuhQalam Collections & Flagship Gallery',
    tagline: 'The Complete Anthology of Islamic Luxury & Artistry',
    description: 'Explore our full gallery of authentic hand-crafted calligraphy, horology, artisan mini moulds, and royal lifestyle pieces.',
  },
  {
    id: 'watches',
    name: 'Watches',
    primaryImage: '/images/categories/watches.jpg',
    fallbackImage: '/images/box-10.jpeg',
    alt: 'Luxury Watches & Timepieces Collection',
    tagline: 'Masterpieces of Horology & Timeless Elegance',
    description: 'Precision-engineered luxury timepieces and gold chronographs crafted with supreme distinction.',
  },
  {
    id: 'mini-moulds',
    name: 'Mini Moulds',
    primaryImage: '/images/categories/mini-moulds.jpg',
    fallbackImage: '/images/box-2.jpeg',
    alt: 'Mini Moulds Collection',
    tagline: 'Precision-Crafted Mini Moulds for Bespoke Artistry',
    description: 'Intricate artisan mini moulds designed for delicate calligraphy casts, resin crafts, and luxury miniatures.',
  },
  {
    id: 'arts-crafts',
    name: 'Arts & Crafts',
    primaryImage: '/images/categories/arts-crafts.jpg',
    fallbackImage: '/images/box-1.jpeg',
    alt: 'Traditional Arts & Crafts Collection',
    tagline: 'Museum-Quality Handcrafted Calligraphy & Masterworks',
    description: 'Hand-lettered with reed qalam pens, genuine 24k gold leaf illumination, and museum-grade canvas.',
  },
  {
    id: 'beauty',
    name: 'Beauty',
    primaryImage: '/images/categories/beauty.jpg',
    fallbackImage: '/images/box-3.jpeg',
    alt: 'Royal Beauty & Fragrance Collection',
    tagline: 'The Essence of Royal Oud, Pure Amber & Radiant Self-Care',
    description: 'Rare artisanal perfumes, pure botanical elixirs, and gold-infused beauty indulgences.',
  },
  {
    id: 'home-appliances',
    name: 'Home Appliances',
    primaryImage: '/images/categories/home-appliances.jpg',
    fallbackImage: '/images/box-6.jpeg',
    alt: 'Premium Designer Home Appliances Collection',
    tagline: 'Sleek Modern Innovation Crafted for the Discerning Home',
    description: 'Architectural matte black and brushed gold smart appliances blending effortless performance with luxury.',
  },
];

function matchesCategory(productCategory: string, selectedId: string): boolean {
  if (!selectedId || selectedId === 'all') return true;

  const pCat = (productCategory || '').trim().toLowerCase();

  switch (selectedId) {
    case 'watches':
      return pCat === 'watches' || pCat.includes('watch') || pCat.includes('clock');

    case 'mini-moulds':
    case 'home-decor': {
      if (
        pCat === 'mini moulds' ||
        pCat === 'minimoulds' ||
        pCat === 'mini-moulds' ||
        pCat.includes('mould') ||
        pCat.includes('mold') ||
        pCat === 'home decor' ||
        pCat === 'homedecor' ||
        pCat.includes('decor')
      ) {
        return true;
      }
      const legacyDecor = ['lighting', 'wall decals', 'ceramics'];
      return legacyDecor.some((c) => pCat.includes(c));
    }

    case 'arts-crafts': {
      if (pCat === 'arts & crafts' || pCat === 'arts and crafts' || pCat.includes('craft')) return true;
      const legacyArts = ['canvas art', 'framed art', 'acrylic art', 'wood art', 'metal art', 'prints', 'calligraphy'];
      return legacyArts.some((c) => pCat.includes(c));
    }

    case 'beauty':
      return pCat === 'beauty' || pCat.includes('beauty') || pCat.includes('cosmetic') || pCat.includes('perfume') || pCat.includes('fragrance');

    case 'home-appliances':
      return pCat === 'home appliances' || pCat === 'home-appliances' || pCat.includes('appliance') || pCat.includes('electronic');

    default:
      return pCat === selectedId.toLowerCase();
  }
}

function CategoryCircleCard({
  cat,
  isSelected,
  showNewBadge = false,
  onClick,
}: {
  cat: CategoryDefinition;
  isSelected: boolean;
  showNewBadge?: boolean;
  onClick: () => void;
}) {
  const [failedSrc, setFailedSrc] = useState<string | null>(null);
  const imgSrc = failedSrc === cat.primaryImage ? cat.fallbackImage : cat.primaryImage;

  return (
    <button
      onClick={onClick}
      type="button"
      className="flex flex-col items-center gap-3 shrink-0 group focus:outline-none cursor-pointer snap-center"
      aria-pressed={isSelected}
      aria-label={`Filter by ${cat.name}${showNewBadge ? ' (New)' : ''}`}
    >
      <div
        className={`relative w-20 h-20 sm:w-24 sm:h-24 md:w-28 md:h-28 rounded-full p-[3px] transition-all duration-500 ${
          isSelected
            ? 'ring-2 ring-gold ring-offset-4 ring-offset-background scale-105 shadow-[0_0_25px_rgba(212,175,55,0.45)]'
            : 'ring-1 ring-border group-hover:ring-gold/60 group-hover:scale-105 group-hover:shadow-lg'
        }`}
      >
        {showNewBadge && (
          <span
            className="absolute -top-1.5 -right-1 sm:-top-1 sm:right-0 z-20 px-2 py-0.5 rounded-full bg-gradient-to-r from-[#d4af37] via-[#f5e396] to-[#b38728] text-black text-[8px] sm:text-[9px] font-black tracking-[0.18em] uppercase shadow-[0_4px_15px_rgba(212,175,55,0.6)] ring-2 ring-background"
          >
            NEW
          </span>
        )}
        <div className="w-full h-full rounded-full overflow-hidden relative bg-black/40">
          <Image
            src={imgSrc}
            alt={cat.alt}
            fill
            sizes="(max-width: 640px) 80px, (max-width: 768px) 96px, 112px"
            className="object-cover transition-transform duration-700 ease-out group-hover:scale-110"
            onError={() => {
              if (failedSrc !== cat.primaryImage) {
                setFailedSrc(cat.primaryImage);
              }
            }}
          />
          <div className="absolute inset-0 bg-gradient-to-t from-black/50 via-transparent to-transparent pointer-events-none" />
        </div>
      </div>
      <span
        className={`${cinzel.className} text-[10px] sm:text-[11px] md:text-xs font-black uppercase tracking-[0.16em] transition-colors duration-300 text-center max-w-[85px] sm:max-w-[100px] leading-tight ${
          isSelected ? 'text-gold' : 'text-muted group-hover:text-gold'
        }`}
      >
        {cat.name}
      </span>
    </button>
  );
}

export default function ShopClient({
  initialProducts,
  initialShowHomeDecorNewBadge = true,
  initialMiniMouldsCoverImage = '/images/categories/mini-moulds.jpg',
}: {
  initialProducts: Product[];
  initialShowHomeDecorNewBadge?: boolean;
  initialMiniMouldsCoverImage?: string;
}) {
  const searchParams = useSearchParams();
  const router = useRouter();

  // Read initial category from URL if present
  const urlCategory = searchParams.get('category');
  const initialSelectedId = useMemo(() => {
    if (!urlCategory) return 'all';
    const lower = urlCategory.toLowerCase();
    if (lower === 'home-decor' || lower === 'home decor') return 'mini-moulds';
    const found = CATEGORIES.find(
      (c) => c.id === lower || c.name.toLowerCase() === lower
    );
    return found ? found.id : 'all';
  }, [urlCategory]);

  const [selectedCategory, setSelectedCategory] = useState<string>(initialSelectedId);
  // Maintain stable order during visit without flickering
  const [products] = useState<Product[]>(initialProducts);
  const [showHomeDecorNewBadge, setShowHomeDecorNewBadge] = useState<boolean>(initialShowHomeDecorNewBadge);
  const [miniMouldsCoverImage, setMiniMouldsCoverImage] = useState<string>(initialMiniMouldsCoverImage);
  const [failedBannerSrc, setFailedBannerSrc] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    Promise.all([
      fetch('/api/settings?key=homeDecorNewBadgeEnabled', { cache: 'no-store' }).then((res) =>
        res.ok ? res.json() : null
      ),
      fetch('/api/settings?key=miniMouldsCoverImage', { cache: 'no-store' }).then((res) =>
        res.ok ? res.json() : null
      ),
    ])
      .then(([badgeData, coverData]) => {
        if (!active) return;
        if (badgeData && (badgeData.value === 'true' || badgeData.value === 'false')) {
          setShowHomeDecorNewBadge(badgeData.value === 'true');
        }
        if (coverData && typeof coverData.value === 'string' && coverData.value.trim().length > 0) {
          setMiniMouldsCoverImage(coverData.value.trim());
        }
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, []);

  const categories = useMemo(
    () =>
      CATEGORIES.map((cat) =>
        cat.id === 'mini-moulds' && miniMouldsCoverImage
          ? { ...cat, primaryImage: miniMouldsCoverImage }
          : cat
      ),
    [miniMouldsCoverImage]
  );

  const handleCategoryClick = (catId: string) => {
    // If clicking currently active category, toggle back to 'all'
    const nextCategory = selectedCategory === catId ? 'all' : catId;
    setSelectedCategory(nextCategory);

    // Update URL shallowly for shareable links
    if (nextCategory === 'all') {
      router.replace('/shop', { scroll: false });
    } else {
      router.replace(`/shop?category=${nextCategory}`, { scroll: false });
    }
  };

  const filteredProducts = useMemo(() => {
    return products.filter((p) => matchesCategory(p.category, selectedCategory));
  }, [products, selectedCategory]);

  const activeCategoryObj = categories.find((c) => c.id === selectedCategory) || categories[0];
  const bannerImgSrc =
    failedBannerSrc === activeCategoryObj.primaryImage
      ? activeCategoryObj.fallbackImage
      : activeCategoryObj.primaryImage;

  return (
    <div className="max-w-7xl mx-auto px-6 py-6 md:py-10 space-y-12 md:space-y-16">
      {/* SECTION A — SHOP BY CATEGORY */}
      <section className="space-y-6 animate-fade-up">
        <div className="text-center space-y-2">
          <span className="text-[9px] sm:text-[10px] font-black tracking-[0.4em] uppercase text-gold">
            Curated Collections
          </span>
          <h1 className={`${cinzel.className} text-2xl sm:text-4xl md:text-5xl font-black text-foreground tracking-tight uppercase`}>
            Shop by Category
          </h1>
        </div>

        {/* Circular Categories Row */}
        <div className="relative">
          <div className="flex items-center justify-start md:justify-center gap-5 sm:gap-8 md:gap-10 overflow-x-auto no-scrollbar py-6 px-4 -mx-6 md:mx-0 snap-x">
            {categories.map((cat) => (
              <CategoryCircleCard
                key={cat.id}
                cat={cat}
                isSelected={selectedCategory === cat.id}
                showNewBadge={cat.id === 'mini-moulds' && showHomeDecorNewBadge}
                onClick={() => handleCategoryClick(cat.id)}
              />
            ))}
          </div>
        </div>
      </section>

      {/* SECTION B — EXPLORE OUR PRODUCTS */}
      <section className="space-y-8 animate-fade-up">
        {/* PREMIUM CATEGORY COVER HERO BANNER */}
        <div className="relative rounded-[2rem] md:rounded-[2.5rem] overflow-hidden border border-gold/30 shadow-2xl bg-black">
          <div className="relative h-60 sm:h-72 md:h-80 w-full overflow-hidden">
            <Image
              src={bannerImgSrc}
              alt={activeCategoryObj.alt}
              fill
              priority
              sizes="(max-width: 1280px) 100vw, 1280px"
              className="object-cover object-center filter brightness-[0.6] contrast-[1.1] transition-transform duration-1000 ease-out hover:scale-105"
              onError={() => {
                if (failedBannerSrc !== activeCategoryObj.primaryImage) {
                  setFailedBannerSrc(activeCategoryObj.primaryImage);
                }
              }}
            />
            {/* Atmospheric Multi-layer Gradient Vignette */}
            <div className="absolute inset-0 bg-gradient-to-r from-black/95 via-black/70 to-black/30" />
            <div className="absolute inset-0 bg-gradient-to-t from-black via-black/40 to-transparent" />
            <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_top_left,rgba(212,175,55,0.22),transparent_65%)]" />

            {/* Banner Content */}
            <div className="absolute inset-0 p-6 sm:p-8 md:p-12 flex flex-col justify-end max-w-2xl space-y-3">
              <div className="flex items-center gap-2.5 flex-wrap">
                <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-gold/20 border border-gold/40 backdrop-blur-md text-gold text-[9px] sm:text-[10px] font-black tracking-[0.25em] uppercase">
                  <Sparkles className="w-3 h-3 text-gold" />
                  {selectedCategory === 'all' ? 'FLAGSHIP GALLERY' : 'CURATED COLLECTION'}
                </span>
                {selectedCategory === 'mini-moulds' && showHomeDecorNewBadge && (
                  <span className="inline-flex items-center px-2.5 py-1 rounded-full bg-gradient-to-r from-[#d4af37] via-[#f5e396] to-[#b38728] text-black text-[9px] sm:text-[10px] font-black tracking-[0.2em] uppercase shadow-lg">
                    NEW
                  </span>
                )}
                <span className="text-white/60 text-[9px] sm:text-[10px] font-bold tracking-[0.2em] uppercase">
                  {filteredProducts.length} {filteredProducts.length === 1 ? 'PIECE' : 'PIECES'}
                </span>
              </div>

              <div className="space-y-1">
                <h2 className={`${cinzel.className} text-2xl sm:text-3xl md:text-5xl font-black text-white tracking-tight uppercase leading-none drop-shadow-md`}>
                  {activeCategoryObj.name}
                </h2>
                <p className="text-gold text-xs sm:text-sm font-bold tracking-[0.15em] uppercase drop-shadow">
                  {activeCategoryObj.tagline}
                </p>
              </div>

              <p className="text-white/80 text-xs sm:text-sm leading-relaxed hidden sm:block max-w-xl font-light">
                {activeCategoryObj.description}
              </p>
            </div>

            {/* Reset to All Products Button if a category is filtered */}
            {selectedCategory !== 'all' && (
              <div className="absolute top-5 right-5 sm:top-8 sm:right-8 z-10">
                <button
                  onClick={() => handleCategoryClick('all')}
                  className="px-4 py-2 sm:px-5 sm:py-2.5 rounded-full bg-black/60 hover:bg-gold hover:text-black text-gold border border-gold/40 transition-all duration-300 text-[9px] sm:text-[10px] font-black tracking-[0.2em] uppercase backdrop-blur-md flex items-center gap-2 shadow-lg cursor-pointer"
                >
                  <RotateCcw className="w-3 h-3" />
                  <span className="hidden sm:inline">ALL COLLECTIONS</span>
                  <span className="sm:hidden">ALL</span>
                </button>
              </div>
            )}
          </div>
        </div>

        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-4 border-b border-border">
          <div className="space-y-1">
            <h3 className={`${cinzel.className} text-xl sm:text-2xl font-black text-foreground tracking-tight uppercase`}>
              Explore Available Pieces
            </h3>
            <p className="text-muted text-xs font-bold tracking-[0.15em] uppercase">
              {selectedCategory === 'all'
                ? `Displaying all ${filteredProducts.length} authentic pieces`
                : `Displaying ${filteredProducts.length} ${filteredProducts.length === 1 ? 'item' : 'items'} in ${activeCategoryObj.name}`}
            </p>
          </div>

          {selectedCategory !== 'all' && (
            <button
              onClick={() => handleCategoryClick('all')}
              className="text-[10px] font-black tracking-[0.2em] uppercase text-gold hover:text-foreground flex items-center gap-2 transition-all self-start sm:self-auto px-5 py-2.5 rounded-full border border-gold/40 hover:border-gold shadow-sm hover:shadow"
            >
              <RotateCcw className="w-3 h-3" /> All Products
            </button>
          )}
        </div>

        {/* Product Grid */}
        {filteredProducts.length > 0 ? (
          <div className="grid grid-cols-2 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4 md:gap-10">
            {filteredProducts.map((product) => (
              <ProductCard key={product.id} product={product} />
            ))}
          </div>
        ) : (
          <div className="py-20 md:py-28 text-center space-y-6 bg-secondary/5 rounded-[2.5rem] border border-dashed border-border/80 p-8 md:p-12">
            <div className="w-16 h-16 mx-auto rounded-full bg-gold/10 flex items-center justify-center border border-gold/20 shadow-inner">
              <Sparkles className="w-8 h-8 text-gold" strokeWidth={1.5} />
            </div>
            <div className="space-y-2 max-w-md mx-auto">
              <h3 className={`${cinzel.className} text-xl sm:text-2xl font-black text-foreground tracking-tight uppercase`}>
                No Products In {activeCategoryObj.name}
              </h3>
              <p className="text-muted text-xs sm:text-sm leading-relaxed">
                We are currently crafting new additions for this collection. Explore our full gallery of authentic masterpieces below.
              </p>
            </div>
            <button
              onClick={() => handleCategoryClick('all')}
              className="btn-secondary inline-flex items-center gap-2 text-[10px] font-black tracking-[0.25em]"
            >
              <ShoppingBag className="w-4 h-4 text-gold" />
              VIEW ALL PRODUCTS
            </button>
          </div>
        )}
      </section>
    </div>
  );
}

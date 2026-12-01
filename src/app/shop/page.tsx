import { Metadata } from 'next';
import { getProducts, getSetting, Product } from '@/lib/data';
import ShopClient from './ShopClient';
import { Suspense } from 'react';
import fs from 'fs';
import path from 'path';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  title: 'Shop All Collections | RUHQALAM',
  description: 'Explore our curated collection of luxury Islamic calligraphy, watches, mini moulds, arts & crafts, beauty, and home appliances.',
  alternates: {
    canonical: '/shop',
  },
  openGraph: {
    title: 'Shop All Collections | RUHQALAM',
    description: 'Explore our curated collection of luxury Islamic calligraphy, watches, mini moulds, arts & crafts, beauty, and home appliances.',
    url: 'https://ruhqalam.art/shop',
  },
};

// Durstenfeld / Fisher-Yates array shuffle for uniform randomization
function shuffleProducts<T>(array: T[]): T[] {
  const shuffled = [...array];
  for (let i = shuffled.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
  }
  return shuffled;
}

function resolveLocalMiniMouldsCover(): string {
  const candidates = ['mini-moulds.jpg', 'mini-moulds.jpeg', 'mini-moulds.png', 'mini-moulds.webp'];
  for (const filename of candidates) {
    if (fs.existsSync(path.join(process.cwd(), 'public', 'images', 'categories', filename))) {
      return `/images/categories/${filename}`;
    }
  }
  return '/images/categories/home-decor.jpg';
}

export default async function ShopPage() {
  const [fetchedProducts, homeDecorBadgeSetting, miniMouldsCoverSetting] = await Promise.all([
    getProducts(),
    getSetting('homeDecorNewBadgeEnabled'),
    getSetting('miniMouldsCoverImage'),
  ]);
  let products = fetchedProducts;

  // If database returns empty (e.g. offline preview / unconfigured DATABASE_URL),
  // safely fall back to existing catalog data so products render seamlessly.
  if (!products || products.length === 0) {
    try {
      const fallback = await import('@/data/products.json');
      products = (fallback.default || fallback) as unknown as Product[];
    } catch {
      products = [];
    }
  }

  // Randomize initial ordering on each Shop page visit while keeping product data intact
  const randomizedProducts = shuffleProducts(products);
  const showHomeDecorNewBadge = homeDecorBadgeSetting !== 'false';
  const initialMiniMouldsCoverImage =
    miniMouldsCoverSetting && miniMouldsCoverSetting.trim().length > 0
      ? miniMouldsCoverSetting.trim()
      : resolveLocalMiniMouldsCover();

  return (
    <Suspense
      fallback={
        <div className="max-w-7xl mx-auto px-6 py-20 text-center space-y-4">
          <div className="w-10 h-10 border-2 border-gold/30 border-t-gold rounded-full animate-spin mx-auto" />
          <p className="text-[10px] font-black uppercase tracking-[0.3em] text-muted">
            Loading Gallery...
          </p>
        </div>
      }
    >
      <ShopClient
        initialProducts={randomizedProducts as Product[]}
        initialShowHomeDecorNewBadge={showHomeDecorNewBadge}
        initialMiniMouldsCoverImage={initialMiniMouldsCoverImage}
      />
    </Suspense>
  );
}

import React, { useState, useMemo, useEffect } from 'react';
import { useApp } from '../context/AppContext';
import { ProductCard } from './ProductCard';
import { OptimizedImage } from './OptimizedImage';
import { useNetworkProfile } from '../utils/network';
import { isProductPubliclyVisible } from '../lib/productsRepository';
import { m } from 'motion/react';
import {
  ArrowLeft,
  ArrowRight,
  Search,
  Store,
  Star,
  MapPin,
  ShieldCheck,
  SlidersHorizontal,
  X,
} from 'lucide-react';

export const PlacesView: React.FC = () => {
  const {
    places,
    selectedPlace,
    setSelectedPlace,
    products,
    sellers,
    setCurrentView,
    setSearchQuery,
  } = useApp();

  const { isSaveDataOrSlow } = useNetworkProfile();
  const pageSize = isSaveDataOrSlow ? 6 : 12;

  const [inPlaceSearch, setInPlaceSearch] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<string>('Todas');
  const [visibleCount, setVisibleCount] = useState<number>(pageSize);

  const activePlaces = useMemo(
    () => places.filter((p) => p.active).sort((a, b) => a.order - b.order),
    [places]
  );

  const currentPlaceInfo = useMemo(
    () => activePlaces.find((p) => p.slug === selectedPlace) || null,
    [activePlaces, selectedPlace]
  );

  const placeProducts = useMemo(() => {
    if (!currentPlaceInfo) return [];
    return products.filter((prod) => {
      if (!isProductPubliclyVisible(prod)) return false;
      if (prod.placeSlug !== currentPlaceInfo.slug) return false;
      if (selectedCategory !== 'Todas' && prod.category !== selectedCategory) return false;
      if (inPlaceSearch.trim()) {
        const q = inPlaceSearch.toLowerCase();
        return (
          prod.title.toLowerCase().includes(q) ||
          prod.description.toLowerCase().includes(q) ||
          prod.sellerName.toLowerCase().includes(q) ||
          prod.category.toLowerCase().includes(q)
        );
      }
      return true;
    });
  }, [currentPlaceInfo, products, selectedCategory, inPlaceSearch]);

  useEffect(() => {
    setVisibleCount(pageSize);
  }, [currentPlaceInfo?.slug, selectedCategory, inPlaceSearch, pageSize]);

  const visiblePlaceProducts = useMemo(
    () => placeProducts.slice(0, visibleCount),
    [placeProducts, visibleCount]
  );
  const hasMorePlaceProducts = visibleCount < placeProducts.length;

  const placeSellers = useMemo(() => {
    if (!currentPlaceInfo) return [];
    const sellerIds = new Set(
      products
        .filter((p) => isProductPubliclyVisible(p) && p.placeSlug === currentPlaceInfo.slug)
        .map((p) => p.sellerId)
    );
    return sellers.filter((s) => sellerIds.has(s.id));
  }, [currentPlaceInfo, products, sellers]);

  const handleOpenPlace = (slug: string) => {
    setSelectedPlace(slug);
    setSelectedCategory('Todas');
    setInPlaceSearch('');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  // 1. PORTAL VIEW: Choose a Place of Market
  if (!currentPlaceInfo) {
    return (
      <div className="bg-app text-primary py-8 sm:py-12 px-4 sm:px-6">
        <div className="max-w-7xl mx-auto space-y-8">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 border-b border-theme pb-6">
            <div className="space-y-2">
              <button
                type="button"
                onClick={() => setCurrentView('home')}
                className="inline-flex items-center gap-1.5 font-sans text-xs font-semibold text-[#FF7900] hover:underline"
              >
                <ArrowLeft className="w-4 h-4" />
                Voltar às 3 Portas
              </button>
              <h1 className="font-sans text-2xl sm:text-4xl font-extrabold tracking-tight text-primary">
                ENCONTRA O TEU PLACE.
              </h1>
              <p className="font-sans text-sm sm:text-base text-secondary">
                Escolhe um espaço e começa a descobrir produtos verificados em Angola.
              </p>
            </div>

            <button
              type="button"
              onClick={() => {
                setSearchQuery('');
                setSelectedPlace(null);
                setCurrentView('explore');
              }}
              className="btn-accent min-h-[44px] px-5 py-2.5 rounded-xl font-sans text-sm inline-flex items-center justify-center gap-2 shrink-0"
            >
              <SlidersHorizontal className="w-4 h-4" />
              Explorar todos os produtos
            </button>
          </div>

          {/* Grid of Places of Market — 100% Vivid Full-Color Photos */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5 sm:gap-6">
            {activePlaces.map((place, index) => {
              const count = products.filter(
                (p) => isProductPubliclyVisible(p) && p.placeSlug === place.slug
              ).length;
              return (
                <m.article
                  key={place.slug}
                  initial={{ opacity: 0, y: 16 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.28, delay: index * 0.04 }}
                  whileHover={{ y: -4 }}
                  onClick={() => handleOpenPlace(place.slug)}
                  className="group relative cursor-pointer rounded-2xl overflow-hidden border border-theme hover:border-[#FF7900] min-h-[270px] sm:min-h-[310px] flex flex-col justify-end shadow-md transition-colors"
                >
                  {/* Full color sharp photo — ZERO white overlay */}
                  <OptimizedImage
                    src={place.bannerImage}
                    alt={place.name}
                    sizes="(max-width: 639px) 92vw, (max-width: 1023px) 46vw, 32vw"
                    className="absolute inset-0 w-full h-full object-cover transition-transform duration-700 group-hover:scale-105"
                  />

                  {/* Subtle dark bottom gradient only for high contrast */}
                  <div className="absolute inset-0 bg-gradient-to-t from-black via-black/55 to-transparent" />

                  <div className="absolute top-3.5 right-3.5">
                    <span className="px-2.5 py-1 rounded-lg bg-black/80 border border-white/15 text-xs font-sans font-bold text-[#FF7900] tabular-nums">
                      {count} {count === 1 ? 'artigo' : 'artigos'}
                    </span>
                  </div>

                  <div className="relative z-10 p-5 space-y-2.5">
                    <div>
                      <h2 className="font-sans text-xl sm:text-2xl font-extrabold text-white">
                        {place.name}
                      </h2>
                      <p className="font-sans text-xs sm:text-sm text-[#D0D0D0] line-clamp-2 mt-1">
                        {place.tagline}
                      </p>
                    </div>

                    <div className="pt-1 flex items-center justify-between gap-2">
                      <span className="btn-accent px-4 py-2 rounded-xl font-sans text-xs inline-flex items-center gap-1.5">
                        <span>Entrar no Place</span>
                        <ArrowRight className="w-3.5 h-3.5 transition-transform group-hover:translate-x-1" />
                      </span>
                    </div>
                  </div>
                </m.article>
              );
            })}
          </div>
        </div>
      </div>
    );
  }

  // 2. INSIDE SPECIFIC PLACE VIEW
  return (
    <div className="bg-app text-primary pb-14">
      {/* Compact Vivid Place Banner */}
      <section className="relative min-h-[210px] sm:min-h-[250px] flex items-end overflow-hidden border-b border-theme">
        <OptimizedImage
          src={currentPlaceInfo.bannerImage}
          alt={currentPlaceInfo.name}
          priority="hero"
          sizes="100vw"
          className="absolute inset-0 w-full h-full object-cover"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-black via-black/70 to-black/25" />

        <div className="relative z-10 max-w-7xl mx-auto w-full px-4 sm:px-6 py-6 sm:py-8 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <button
              type="button"
              onClick={() => setSelectedPlace(null)}
              className="inline-flex items-center gap-2 px-3 py-1.5 rounded-xl bg-black/75 border border-white/20 text-xs font-sans font-semibold text-white hover:border-[#FF7900]"
            >
              <ArrowLeft className="w-4 h-4 text-[#FF7900]" />
              Todos os Places
            </button>

            <button
              type="button"
              onClick={() => setCurrentView('explore')}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-black/75 border border-white/20 text-xs font-sans font-semibold text-[#FF7900] hover:bg-black"
            >
              Filtros Avançados
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>

          <div>
            <h1 className="font-sans text-2xl sm:text-4xl font-extrabold text-white">
              {currentPlaceInfo.name}
            </h1>
            <p className="font-sans text-sm sm:text-base text-[#D0D0D0] max-w-2xl mt-1">
              {currentPlaceInfo.description}
            </p>
          </div>
        </div>
      </section>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 pt-6 space-y-8">
        {/* Search & Category Tabs inside Place */}
        <div className="space-y-4">
          <div className="relative max-w-md">
            <Search className="w-4 h-4 text-muted absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={inPlaceSearch}
              onChange={(e) => setInPlaceSearch(e.target.value)}
              placeholder={`Pesquisar em ${currentPlaceInfo.name}...`}
              className="w-full h-11 pl-10 pr-9 rounded-xl bg-surface-secondary border border-theme text-sm text-primary placeholder:text-muted focus:outline-none focus:border-[#FF7900]"
            />
            {inPlaceSearch && (
              <button
                type="button"
                onClick={() => setInPlaceSearch('')}
                aria-label="Limpar pesquisa no Place"
                className="absolute right-3 top-1/2 -translate-y-1/2 text-muted hover:text-primary"
              >
                <X className="w-4 h-4" />
              </button>
            )}
          </div>

          <div className="flex items-center gap-2 overflow-x-auto pb-1">
            {['Todas', ...currentPlaceInfo.categoryList].map((cat) => {
              const active = selectedCategory === cat;
              return (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setSelectedCategory(cat)}
                  className={`px-3.5 py-2 rounded-xl font-sans text-xs font-semibold whitespace-nowrap border transition-colors ${
                    active
                      ? 'bg-[#FF7900] text-[#111111] border-[#FF7900]'
                      : 'bg-surface-secondary text-secondary border-theme hover:text-primary hover:border-[#FF7900]/60'
                  }`}
                >
                  {cat}
                </button>
              );
            })}
          </div>
        </div>

        {/* Sellers Strip */}
        {placeSellers.length > 0 && (
          <section className="space-y-3">
            <h2 className="font-sans text-sm font-bold text-primary uppercase tracking-wider flex items-center gap-2">
              <Store className="w-4 h-4 text-[#FF7900]" />
              Lojas em {currentPlaceInfo.name}
            </h2>
            <div className="flex gap-3 overflow-x-auto pb-1">
              {placeSellers.map((seller) => {
                const initials = seller.storeName
                  .split(' ')
                  .slice(0, 2)
                  .map((s) => s[0])
                  .join('')
                  .toUpperCase();
                return (
                  <div
                    key={seller.id}
                    className="min-w-[230px] p-3.5 rounded-2xl bg-surface border border-theme flex items-center gap-3"
                  >
                    <div className="w-11 h-11 rounded-xl bg-[#FF7900]/15 text-[#FF7900] border border-[#FF7900]/30 flex items-center justify-center font-sans text-sm font-extrabold shrink-0">
                      {initials}
                    </div>
                    <div className="min-w-0">
                      <div className="flex items-center gap-1.5">
                        <p className="font-sans text-sm font-bold text-primary truncate">
                          {seller.storeName}
                        </p>
                        {seller.isOfficial && (
                          <ShieldCheck className="w-3.5 h-3.5 text-[#FF7900] shrink-0" />
                        )}
                      </div>
                      <div className="flex items-center gap-2 font-sans text-xs text-muted mt-0.5">
                        <span className="inline-flex items-center gap-0.5 text-[#FF7900] font-semibold tabular-nums">
                          <Star className="w-3 h-3 fill-current" />
                          {seller.rating}
                        </span>
                        <span>•</span>
                        <span className="inline-flex items-center gap-0.5 truncate">
                          <MapPin className="w-3 h-3" />
                          {seller.location}
                        </span>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </section>
        )}

        {/* Products Grid */}
        <section className="space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="font-sans text-lg sm:text-xl font-bold text-primary">
              Produtos disponíveis ({placeProducts.length})
            </h2>
          </div>

          {placeProducts.length === 0 ? (
            <div className="p-10 rounded-2xl bg-surface border border-theme text-center space-y-3">
              <p className="font-sans text-base font-bold text-primary">
                Nenhum artigo encontrado neste filtro.
              </p>
              <p className="font-sans text-sm text-secondary">
                Experimenta selecionar outra categoria ou limpar a pesquisa.
              </p>
              <button
                type="button"
                onClick={() => {
                  setSelectedCategory('Todas');
                  setInPlaceSearch('');
                }}
                className="btn-accent px-5 py-2.5 rounded-xl text-sm"
              >
                Ver todos em {currentPlaceInfo.name}
              </button>
            </div>
          ) : (
            <div className="space-y-6">
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4 sm:gap-5">
                {visiblePlaceProducts.map((product, idx) => (
                  <ProductCard
                    key={product.id}
                    product={product}
                    index={idx}
                    showPlaceBadge={false}
                  />
                ))}
              </div>
              {hasMorePlaceProducts && (
                <div className="flex justify-center pt-2">
                  <button
                    type="button"
                    onClick={() => setVisibleCount((prev) => prev + pageSize)}
                    className="px-6 py-2.5 rounded-xl bg-surface-secondary border border-theme hover:border-[#FF7900] font-sans text-xs sm:text-sm font-bold text-primary transition-colors tabular-nums"
                  >
                    Carregar mais produtos ({placeProducts.length - visiblePlaceProducts.length} restantes)
                  </button>
                </div>
              )}
            </div>
          )}
        </section>
      </div>
    </div>
  );
};

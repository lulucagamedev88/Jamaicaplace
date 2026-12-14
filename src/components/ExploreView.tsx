import React, { useState, useMemo, useEffect } from 'react';
import { useApp } from '../context/AppContext';
import { ProductCard } from './ProductCard';
import { ProductCondition } from '../types';
import { useNetworkProfile } from '../utils/network';
import { isProductPubliclyVisible } from '../lib/productsRepository';
import {
  SlidersHorizontal,
  X,
  Search,
  RotateCcw,
  ArrowLeft,
} from 'lucide-react';
import { AnimatePresence, m } from 'motion/react';

export const ExploreView: React.FC = () => {
  const {
    products,
    places,
    selectedPlace,
    setSelectedPlace,
    searchQuery,
    setSearchQuery,
    setCurrentView,
  } = useApp();

  const { isSaveDataOrSlow } = useNetworkProfile();
  const pageSize = isSaveDataOrSlow ? 6 : 12;

  const [mobileFiltersOpen, setMobileFiltersOpen] = useState(false);
  const [selectedCondition, setSelectedCondition] = useState<'all' | ProductCondition>('all');
  const [sellerType, setSellerType] = useState<'all' | 'official' | 'independent'>('all');
  const [maxPrice, setMaxPrice] = useState<string>('');
  const [sortBy, setSortBy] = useState<'recent' | 'price-asc' | 'price-desc'>('recent');
  const [visibleCount, setVisibleCount] = useState<number>(pageSize);

  const activePlaces = useMemo(
    () => places.filter((p) => p.active).sort((a, b) => a.order - b.order),
    [places]
  );

  const activeFiltersCount = useMemo(() => {
    let count = 0;
    if (selectedPlace) count++;
    if (selectedCondition !== 'all') count++;
    if (sellerType !== 'all') count++;
    if (maxPrice.trim()) count++;
    return count;
  }, [selectedPlace, selectedCondition, sellerType, maxPrice]);

  const filteredProducts = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();
    const maxPriceNum = maxPrice ? Number(maxPrice) : Infinity;

    const result = products.filter((prod) => {
      if (!isProductPubliclyVisible(prod)) return false;
      if (selectedPlace && prod.placeSlug !== selectedPlace) return false;
      if (selectedCondition !== 'all' && prod.condition !== selectedCondition) return false;
      if (sellerType === 'official' && !prod.isOfficial) return false;
      if (sellerType === 'independent' && prod.isOfficial) return false;
      if (!Number.isNaN(maxPriceNum) && maxPriceNum > 0 && prod.price > maxPriceNum) return false;
      if (query) {
        const placeName = places.find((p) => p.slug === prod.placeSlug)?.name.toLowerCase() || '';
        return (
          prod.title.toLowerCase().includes(query) ||
          prod.description.toLowerCase().includes(query) ||
          prod.category.toLowerCase().includes(query) ||
          prod.sellerName.toLowerCase().includes(query) ||
          prod.location.toLowerCase().includes(query) ||
          placeName.includes(query)
        );
      }
      return true;
    });

    if (sortBy === 'price-asc') {
      return [...result].sort((a, b) => a.price - b.price);
    }
    if (sortBy === 'price-desc') {
      return [...result].sort((a, b) => b.price - a.price);
    }
    return [...result].sort(
      (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
    );
  }, [products, places, selectedPlace, selectedCondition, sellerType, maxPrice, searchQuery, sortBy]);

  useEffect(() => {
    setVisibleCount(pageSize);
  }, [selectedPlace, selectedCondition, sellerType, maxPrice, searchQuery, sortBy, pageSize]);

  const visibleProducts = useMemo(
    () => filteredProducts.slice(0, visibleCount),
    [filteredProducts, visibleCount]
  );
  const hasMoreProducts = visibleCount < filteredProducts.length;

  const clearAllFilters = () => {
    setSelectedPlace(null);
    setSelectedCondition('all');
    setSellerType('all');
    setMaxPrice('');
    setSearchQuery('');
    setSortBy('recent');
  };

  const FiltersPanelContent = () => (
    <div className="space-y-5">
      {/* Place Filter */}
      <div className="space-y-2">
        <label className="block font-sans text-xs font-bold text-primary uppercase tracking-wider">
          Place of Market
        </label>
        <div className="space-y-1.5">
          <button
            type="button"
            onClick={() => setSelectedPlace(null)}
            className={`w-full text-left px-3 py-2 rounded-xl font-sans text-xs font-semibold border transition-colors ${
              !selectedPlace
                ? 'bg-[#FF7900] text-[#111111] border-[#FF7900]'
                : 'bg-surface-secondary text-secondary border-theme hover:text-primary'
            }`}
          >
            Todos os Places
          </button>
          {activePlaces.map((place) => (
            <button
              key={place.slug}
              type="button"
              onClick={() => setSelectedPlace(place.slug)}
              className={`w-full text-left px-3 py-2 rounded-xl font-sans text-xs font-semibold border transition-colors ${
                selectedPlace === place.slug
                  ? 'bg-[#FF7900] text-[#111111] border-[#FF7900]'
                  : 'bg-surface-secondary text-secondary border-theme hover:text-primary'
              }`}
            >
              {place.name}
            </button>
          ))}
        </div>
      </div>

      {/* Seller Type */}
      <div className="space-y-2">
        <label className="block font-sans text-xs font-bold text-primary uppercase tracking-wider">
          Tipo de Vendedor
        </label>
        <div className="grid grid-cols-3 gap-1.5">
          {[
            { id: 'all', label: 'Todos' },
            { id: 'official', label: 'Oficial' },
            { id: 'independent', label: 'Indep.' },
          ].map((opt) => (
            <button
              key={opt.id}
              type="button"
              onClick={() => setSellerType(opt.id as 'all' | 'official' | 'independent')}
              className={`px-2 py-2 rounded-xl font-sans text-xs font-semibold border transition-colors ${
                sellerType === opt.id
                  ? 'bg-[#FF7900] text-[#111111] border-[#FF7900]'
                  : 'bg-surface-secondary text-secondary border-theme hover:text-primary'
              }`}
            >
              {opt.label}
            </button>
          ))}
        </div>
      </div>

      {/* Condition */}
      <div className="space-y-2">
        <label className="block font-sans text-xs font-bold text-primary uppercase tracking-wider">
          Estado do Artigo
        </label>
        <select
          value={selectedCondition}
          onChange={(e) => setSelectedCondition(e.target.value as 'all' | ProductCondition)}
          className="w-full h-10 px-3 rounded-xl bg-surface-secondary border border-theme font-sans text-sm text-primary focus:outline-none focus:border-[#FF7900]"
        >
          <option value="all">Qualquer estado</option>
          <option value="novo">Novo</option>
          <option value="como-novo">Como novo</option>
          <option value="bom-estado">Bom estado</option>
        </select>
      </div>

      {/* Max Price */}
      <div className="space-y-2">
        <label className="block font-sans text-xs font-bold text-primary uppercase tracking-wider">
          Preço Máximo (Kz)
        </label>
        <input
          type="number"
          min={0}
          step={5000}
          value={maxPrice}
          onChange={(e) => setMaxPrice(e.target.value)}
          placeholder="Ex: 500000"
          className="w-full h-10 px-3 rounded-xl bg-surface-secondary border border-theme font-sans text-sm text-primary placeholder:text-muted focus:outline-none focus:border-[#FF7900]"
        />
      </div>

      <button
        type="button"
        onClick={clearAllFilters}
        className="w-full h-10 rounded-xl border border-theme bg-surface-secondary hover:border-[#FF7900] font-sans text-xs font-semibold text-primary flex items-center justify-center gap-2 transition-colors"
      >
        <RotateCcw className="w-3.5 h-3.5" />
        Limpar todos os filtros
      </button>
    </div>
  );

  return (
    <div className="bg-app text-primary py-6 sm:py-10 px-4 sm:px-6">
      <div className="max-w-7xl mx-auto space-y-6">
        {/* Top Bar */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-theme pb-5">
          <div className="space-y-1">
            <button
              type="button"
              onClick={() => setCurrentView('places')}
              className="inline-flex items-center gap-1.5 font-sans text-xs font-semibold text-[#FF7900] hover:underline"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              Voltar aos Places of Market
            </button>
            <h1 className="font-sans text-2xl sm:text-3xl font-extrabold text-primary">
              Explorar Catálogo
            </h1>
            <p className="font-sans text-sm text-secondary tabular-nums">
              {filteredProducts.length}{' '}
              {filteredProducts.length === 1 ? 'produto encontrado' : 'produtos encontrados'}
              {searchQuery ? ` para "${searchQuery}"` : ''}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            {/* Mobile Filter Toggle */}
            <button
              type="button"
              onClick={() => setMobileFiltersOpen((prev) => !prev)}
              className="lg:hidden h-10 px-3.5 rounded-xl bg-surface-secondary border border-theme font-sans text-xs font-bold text-primary inline-flex items-center gap-2"
            >
              <SlidersHorizontal className="w-4 h-4 text-[#FF7900]" />
              Filtros
              {activeFiltersCount > 0 && (
                <span className="px-1.5 py-0.5 rounded-full bg-[#FF7900] text-[#111111] text-[10px] tabular-nums">
                  {activeFiltersCount}
                </span>
              )}
            </button>

            {/* Sort */}
            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as 'recent' | 'price-asc' | 'price-desc')}
              aria-label="Ordenar produtos"
              className="h-10 px-3 rounded-xl bg-surface-secondary border border-theme font-sans text-xs sm:text-sm font-semibold text-primary focus:outline-none focus:border-[#FF7900]"
            >
              <option value="recent">Mais recentes</option>
              <option value="price-asc">Menor preço (Kz)</option>
              <option value="price-desc">Maior preço (Kz)</option>
            </select>
          </div>
        </div>

        {/* Collapsible Mobile Filter Panel */}
        <AnimatePresence>
          {mobileFiltersOpen && (
            <m.div
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: 'auto' }}
              exit={{ opacity: 0, height: 0 }}
              className="lg:hidden overflow-hidden"
            >
              <div className="p-4 rounded-2xl bg-surface border border-theme space-y-4">
                <div className="flex items-center justify-between">
                  <span className="font-sans text-sm font-bold text-primary">
                    Filtrar Resultados
                  </span>
                  <button
                    type="button"
                    onClick={() => setMobileFiltersOpen(false)}
                    className="p-1 text-muted hover:text-primary"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>
                <FiltersPanelContent />
              </div>
            </m.div>
          )}
        </AnimatePresence>

        {/* Main Content Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-[260px_1fr] gap-6 items-start">
          {/* Desktop Sidebar */}
          <aside className="hidden lg:block sticky top-24 p-5 rounded-2xl bg-surface border border-theme">
            <FiltersPanelContent />
          </aside>

          {/* Products Area */}
          <div>
            {filteredProducts.length === 0 ? (
              <div className="p-10 sm:p-14 rounded-2xl bg-surface border border-theme text-center space-y-3">
                <Search className="w-10 h-10 text-muted mx-auto" />
                <h2 className="font-sans text-lg font-bold text-primary">
                  Nenhum produto corresponde aos filtros atuais
                </h2>
                <p className="font-sans text-sm text-secondary max-w-md mx-auto">
                  Limpa a pesquisa ou ajusta o Place selecionado para ver mais artigos disponíveis.
                </p>
                <button
                  type="button"
                  onClick={clearAllFilters}
                  className="btn-accent px-5 py-2.5 rounded-xl text-sm inline-flex items-center gap-2 mt-2"
                >
                  <RotateCcw className="w-4 h-4" />
                  Limpar Filtros
                </button>
              </div>
            ) : (
              <div className="space-y-6">
                <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-4 sm:gap-5">
                  {visibleProducts.map((product, idx) => (
                    <ProductCard key={product.id} product={product} index={idx} />
                  ))}
                </div>
                {hasMoreProducts && (
                  <div className="flex justify-center pt-2">
                    <button
                      type="button"
                      onClick={() => setVisibleCount((prev) => prev + pageSize)}
                      className="px-6 py-2.5 rounded-xl bg-surface-secondary border border-theme hover:border-[#FF7900] font-sans text-xs sm:text-sm font-bold text-primary transition-colors tabular-nums"
                    >
                      Carregar mais produtos ({filteredProducts.length - visibleProducts.length} restantes)
                    </button>
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

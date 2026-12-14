import React from 'react';
import { Product } from '../types';
import { useApp } from '../context/AppContext';
import { OptimizedImage } from './OptimizedImage';
import { Heart, ShoppingCart, ShieldCheck, MapPin, Package } from 'lucide-react';
import { m } from 'motion/react';

interface ProductCardProps {
  product: Product;
  index?: number;
  showPlaceBadge?: boolean;
}

export const ProductCard: React.FC<ProductCardProps> = React.memo(({
  product,
  index = 0,
  showPlaceBadge = true,
}) => {
  const {
    favorites,
    toggleFavorite,
    addToCart,
    setSelectedProduct,
    setCurrentView,
    places,
  } = useApp();

  const isFav = favorites.includes(product.id);
  const place = places.find((p) => p.slug === product.placeSlug);
  const outOfStock = product.stock <= 0;

  const openDetail = () => {
    setSelectedProduct(product);
    setCurrentView('product-detail');
  };

  const handleAddToCart = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (outOfStock) return;
    addToCart(product, 1);
  };

  const handleToggleFav = (e: React.MouseEvent) => {
    e.stopPropagation();
    toggleFavorite(product.id);
  };

  const discount =
    product.originalPrice && product.originalPrice > product.price
      ? Math.round(((product.originalPrice - product.price) / product.originalPrice) * 100)
      : 0;

  return (
    <m.article
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.25, delay: Math.min(index * 0.04, 0.2) }}
      whileHover={{ y: -3 }}
      onClick={openDetail}
      className="group cursor-pointer rounded-2xl bg-surface border border-theme overflow-hidden flex flex-col justify-between transition-colors hover:border-[#FF7900]/70"
    >
      {/* Image Section */}
      <div className="relative aspect-[4/3] w-full bg-surface-secondary overflow-hidden">
        {product.images[0] ? (
          <OptimizedImage
            src={product.images[0]}
            alt={product.title}
            sizes="(max-width: 639px) 92vw, (max-width: 1023px) 46vw, 300px"
            fallbackIcon={<Package className="w-10 h-10" />}
            className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
          />
        ) : (
          <div className="w-full h-full flex items-center justify-center text-muted">
            <Package className="w-10 h-10" />
          </div>
        )}

        {/* Top badges */}
        <div className="absolute top-2.5 left-2.5 right-2.5 flex items-start justify-between gap-2">
          <div className="flex flex-wrap gap-1.5">
            {product.isOfficial ? (
              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[11px] font-bold bg-[#FF7900] text-[#111111] shadow-sm">
                <ShieldCheck className="w-3 h-3" />
                Oficial
              </span>
            ) : (
              <span className="inline-flex items-center px-2 py-0.5 rounded-md text-[11px] font-semibold bg-black/75 text-white border border-white/15">
                Independente
              </span>
            )}
            {discount > 0 && (
              <span className="inline-flex items-center px-2 py-0.5 rounded-md text-[11px] font-bold bg-black/80 text-[#FF7900]">
                -{discount}%
              </span>
            )}
          </div>

          <m.button
            type="button"
            whileTap={{ scale: 0.85 }}
            onClick={handleToggleFav}
            aria-label={isFav ? 'Remover dos favoritos' : 'Adicionar aos favoritos'}
            className={`w-9 h-9 rounded-full flex items-center justify-center transition-colors shadow-sm ${
              isFav
                ? 'bg-[#FF7900] text-[#111111]'
                : 'bg-black/70 text-white hover:bg-black/90'
            }`}
          >
            <Heart className={`w-4 h-4 ${isFav ? 'fill-current' : ''}`} />
          </m.button>
        </div>

        {outOfStock && (
          <div className="absolute inset-0 bg-black/65 flex items-center justify-center">
            <span className="px-3 py-1 rounded-lg bg-[#111111] border border-white/20 text-white text-xs font-bold uppercase tracking-wider">
              Esgotado
            </span>
          </div>
        )}
      </div>

      {/* Body */}
      <div className="p-3.5 sm:p-4 flex flex-col flex-1 justify-between gap-3">
        <div className="space-y-1.5">
          {showPlaceBadge && (
            <div className="flex items-center justify-between gap-2 text-[11px] font-medium text-muted">
              <span className="truncate text-[#FF7900] font-semibold">
                {place?.name || product.category}
              </span>
              <span className="inline-flex items-center gap-1 shrink-0">
                <MapPin className="w-3 h-3" />
                <span className="truncate max-w-[90px]">{product.location}</span>
              </span>
            </div>
          )}

          <h3 className="font-sans text-sm sm:text-[15px] font-bold text-primary line-clamp-2 leading-snug group-hover:text-[#FF7900] transition-colors">
            {product.title}
          </h3>

          <p className="font-sans text-xs text-secondary truncate">
            {product.sellerName}
          </p>
        </div>

        <div className="space-y-2.5 pt-2 border-t border-theme">
          <div className="flex items-baseline justify-between gap-2">
            <div className="flex flex-col">
              <span className="font-sans text-base sm:text-lg font-extrabold text-[#FF7900] tabular-nums">
                {product.price.toLocaleString('pt-AO')} Kz
              </span>
              {product.originalPrice && product.originalPrice > product.price && (
                <span className="font-sans text-xs text-muted line-through tabular-nums">
                  {product.originalPrice.toLocaleString('pt-AO')} Kz
                </span>
              )}
            </div>
            <span className="font-sans text-[11px] font-medium text-muted tabular-nums">
              {product.stock > 0 ? `${product.stock} disp.` : 'Sem stock'}
            </span>
          </div>

          <button
            type="button"
            disabled={outOfStock}
            onClick={handleAddToCart}
            className="btn-accent w-full min-h-[40px] px-3 py-2 rounded-xl font-sans text-xs sm:text-sm flex items-center justify-center gap-2"
          >
            <ShoppingCart className="w-4 h-4 shrink-0" />
            <span>{outOfStock ? 'Indisponível' : 'Adicionar ao Carrinho'}</span>
          </button>
        </div>
      </div>
    </m.article>
  );
});

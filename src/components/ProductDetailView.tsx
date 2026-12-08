import React, { useState, useMemo } from 'react';
import { useApp } from '../context/AppContext';
import { ProductCard } from './ProductCard';
import {
  ArrowLeft,
  Heart,
  ShoppingCart,
  ShieldCheck,
  MapPin,
  Truck,
  Star,
  Plus,
  Minus,
  MessageSquare,
  ZoomIn,
  X,
  CheckCircle2,
} from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';

export const ProductDetailView: React.FC = () => {
  const {
    selectedProduct,
    products,
    sellers,
    places,
    reviews,
    favorites,
    toggleFavorite,
    addToCart,
    setCartDrawerOpen,
    addReview,
    currentUser,
    setCurrentView,
    showToast,
  } = useApp();

  // Always read live product from products state so stock updates immediately
  const product = useMemo(
    () => products.find((p) => p.id === selectedProduct?.id) || selectedProduct || products[0],
    [products, selectedProduct]
  );

  const [qty, setQty] = useState(1);
  const [zoomOpen, setZoomOpen] = useState(false);
  const [contactOpen, setContactOpen] = useState(false);
  const [contactText, setContactText] = useState('');
  const [reviewRating, setReviewRating] = useState(5);
  const [reviewComment, setReviewComment] = useState('');

  if (!product) {
    return (
      <div className="max-w-3xl mx-auto py-16 px-4 text-center space-y-4">
        <p className="font-sans text-lg font-bold text-primary">Produto não encontrado.</p>
        <button
          type="button"
          onClick={() => setCurrentView('places')}
          className="btn-accent px-5 py-2.5 rounded-xl text-sm"
        >
          Explorar Produtos
        </button>
      </div>
    );
  }

  const place = places.find((p) => p.slug === product.placeSlug);
  const seller = sellers.find((s) => s.id === product.sellerId);
  const productReviews = reviews.filter((r) => r.productId === product.id);
  const relatedProducts = products
    .filter((p) => p.placeSlug === product.placeSlug && p.id !== product.id)
    .slice(0, 4);

  const isFav = favorites.includes(product.id);
  const outOfStock = product.stock <= 0;

  const conditionLabels = {
    novo: 'Novo',
    'como-novo': 'Como Novo',
    'bom-estado': 'Bom Estado',
  };

  const handleAdd = () => {
    if (outOfStock) return;
    const res = addToCart(product, qty);
    if (res.success) {
      setCartDrawerOpen(true);
    }
  };

  const handleBuyNow = () => {
    if (outOfStock) return;
    const res = addToCart(product, qty);
    if (res.success) {
      setCurrentView('cart');
    }
  };

  const handleReviewSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!reviewComment.trim()) return;
    addReview({
      productId: product.id,
      userId: currentUser.id,
      userName: currentUser.name,
      rating: reviewRating,
      comment: reviewComment.trim(),
    });
    setReviewComment('');
    setReviewRating(5);
  };

  const handleContactSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!contactText.trim()) return;
    setContactText('');
    setContactOpen(false);
    showToast(`Mensagem enviada para ${product.sellerName}!`);
  };

  const sellerInitials = product.sellerName
    .split(' ')
    .slice(0, 2)
    .map((w) => w[0])
    .join('')
    .toUpperCase();

  return (
    <div className="bg-app text-primary pb-28 md:pb-14">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 pt-5 sm:pt-8 space-y-10">
        {/* Breadcrumb / Back */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <button
            type="button"
            onClick={() => setCurrentView('places')}
            className="inline-flex items-center gap-2 font-sans text-sm font-semibold text-secondary hover:text-[#FF7900] transition-colors"
          >
            <ArrowLeft className="w-4 h-4" />
            Voltar a {place?.name || 'Produtos'}
          </button>

          <span className="font-sans text-xs font-semibold text-[#FF7900]">
            {place?.name} • {product.category}
          </span>
        </div>

        {/* Product Top Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-10 items-start">
          {/* Left: Product Image */}
          <div className="lg:col-span-6 space-y-3">
            <div
              onClick={() => setZoomOpen(true)}
              className="group relative aspect-[4/3] sm:aspect-square rounded-2xl overflow-hidden bg-surface border border-theme cursor-zoom-in"
            >
              <img
                src={product.images[0]}
                alt={product.title}
                className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
              />
              <span className="absolute bottom-3 right-3 px-3 py-1.5 rounded-xl bg-black/75 text-white font-sans text-xs font-semibold inline-flex items-center gap-1.5">
                <ZoomIn className="w-3.5 h-3.5 text-[#FF7900]" />
                Ampliar
              </span>
            </div>
          </div>

          {/* Right: Details & Purchase */}
          <div className="lg:col-span-6 space-y-6">
            <div className="space-y-3">
              {/* Seller & Condition Badges */}
              <div className="flex flex-wrap items-center gap-2">
                {product.isOfficial ? (
                  <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-[#FF7900] text-[#111111] font-sans text-xs font-bold">
                    <ShieldCheck className="w-3.5 h-3.5" />
                    Vendedor Oficial
                  </span>
                ) : (
                  <span className="inline-flex items-center px-2.5 py-1 rounded-lg bg-surface-secondary border border-theme text-primary font-sans text-xs font-semibold">
                    Vendedor Independente
                  </span>
                )}
                <span className="px-2.5 py-1 rounded-lg bg-surface-secondary border border-theme text-secondary font-sans text-xs font-semibold">
                  Estado: {conditionLabels[product.condition]}
                </span>
              </div>

              {/* Product Name — Always high contrast White in Night / Dark in Day */}
              <h1 className="font-sans text-2xl sm:text-3xl font-extrabold text-primary leading-tight">
                {product.title}
              </h1>

              {/* Price */}
              <div className="flex items-baseline gap-3 pt-1">
                <span className="font-sans text-3xl sm:text-4xl font-extrabold text-[#FF7900] tabular-nums">
                  {product.price.toLocaleString('pt-AO')} Kz
                </span>
                {product.originalPrice && product.originalPrice > product.price && (
                  <span className="font-sans text-base text-muted line-through tabular-nums">
                    {product.originalPrice.toLocaleString('pt-AO')} Kz
                  </span>
                )}
              </div>
            </div>

            {/* Description */}
            <div className="p-4 sm:p-5 rounded-2xl bg-surface border border-theme space-y-2">
              <h2 className="font-sans text-xs font-bold text-muted uppercase tracking-wider">
                Descrição do Produto
              </h2>
              <p className="font-sans text-sm sm:text-base text-secondary leading-relaxed">
                {product.description}
              </p>
            </div>

            {/* Logistics & Stock */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="p-3.5 rounded-xl bg-surface border border-theme flex items-center gap-3">
                <MapPin className="w-5 h-5 text-[#FF7900] shrink-0" />
                <div>
                  <p className="font-sans text-xs text-muted">Localização</p>
                  <p className="font-sans text-sm font-bold text-primary">{product.location}</p>
                </div>
              </div>
              <div className="p-3.5 rounded-xl bg-surface border border-theme flex items-center gap-3">
                <Truck className="w-5 h-5 text-[#FF7900] shrink-0" />
                <div>
                  <p className="font-sans text-xs text-muted">Entrega</p>
                  <p className="font-sans text-sm font-bold text-primary">
                    {product.deliveryMethod === 'jamaicaplace'
                      ? 'Entrega Jamaicaplace Express'
                      : 'Gerida pelo Vendedor'}
                  </p>
                </div>
              </div>
            </div>

            {/* Purchase Box */}
            <div className="p-4 sm:p-5 rounded-2xl bg-surface-secondary border border-theme space-y-4">
              <div className="flex items-center justify-between gap-4">
                <div>
                  <p className="font-sans text-xs text-muted">Disponibilidade</p>
                  <p className="font-sans text-sm font-bold text-primary tabular-nums">
                    {outOfStock ? 'Esgotado' : `${product.stock} unidades em stock`}
                  </p>
                </div>

                {/* Quantity Selector */}
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    disabled={qty <= 1 || outOfStock}
                    onClick={() => setQty((q) => Math.max(1, q - 1))}
                    aria-label="Reduzir quantidade"
                    className="w-10 h-10 rounded-xl bg-surface border border-theme text-primary flex items-center justify-center hover:border-[#FF7900] disabled:opacity-40"
                  >
                    <Minus className="w-4 h-4" />
                  </button>
                  <span className="w-8 text-center font-sans text-base font-bold text-primary tabular-nums">
                    {qty}
                  </span>
                  <button
                    type="button"
                    disabled={qty >= product.stock || outOfStock}
                    onClick={() => setQty((q) => Math.min(product.stock, q + 1))}
                    aria-label="Aumentar quantidade"
                    className="w-10 h-10 rounded-xl bg-surface border border-theme text-primary flex items-center justify-center hover:border-[#FF7900] disabled:opacity-40"
                  >
                    <Plus className="w-4 h-4" />
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <button
                  type="button"
                  disabled={outOfStock}
                  onClick={handleAdd}
                  className="btn-accent min-h-[48px] px-5 py-3 rounded-xl font-sans text-sm flex items-center justify-center gap-2"
                >
                  <ShoppingCart className="w-4 h-4" />
                  <span>{outOfStock ? 'Sem Stock' : 'Adicionar ao Carrinho'}</span>
                </button>

                <div className="flex gap-2">
                  <button
                    type="button"
                    disabled={outOfStock}
                    onClick={handleBuyNow}
                    className="flex-1 min-h-[48px] px-4 py-3 rounded-xl bg-surface border border-theme hover:border-[#FF7900] font-sans text-sm font-bold text-primary transition-colors disabled:opacity-40"
                  >
                    Comprar Agora
                  </button>
                  <button
                    type="button"
                    onClick={() => toggleFavorite(product.id)}
                    aria-label="Guardar nos favoritos"
                    className={`w-12 min-h-[48px] rounded-xl border flex items-center justify-center transition-colors ${
                      isFav
                        ? 'bg-[#FF7900] text-[#111111] border-[#FF7900]'
                        : 'bg-surface border-theme text-primary hover:border-[#FF7900]'
                    }`}
                  >
                    <Heart className={`w-5 h-5 ${isFav ? 'fill-current' : ''}`} />
                  </button>
                </div>
              </div>
            </div>

            {/* Seller Card */}
            <div className="p-4 sm:p-5 rounded-2xl bg-surface border border-theme flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div className="flex items-center gap-3.5">
                <div className="w-12 h-12 rounded-xl bg-[#FF7900]/15 border border-[#FF7900]/30 text-[#FF7900] flex items-center justify-center font-sans text-base font-extrabold shrink-0">
                  {sellerInitials}
                </div>
                <div>
                  <p className="font-sans text-sm font-bold text-primary">
                    {product.sellerName}
                  </p>
                  <div className="flex items-center gap-2 font-sans text-xs text-secondary mt-0.5">
                    {seller && (
                      <span className="inline-flex items-center gap-1 text-[#FF7900] font-bold tabular-nums">
                        <Star className="w-3.5 h-3.5 fill-current" />
                        {seller.rating} ({seller.reviewsCount} avaliações)
                      </span>
                    )}
                    <span>•</span>
                    <span>{seller?.location || product.location}</span>
                  </div>
                </div>
              </div>

              <button
                type="button"
                onClick={() => setContactOpen(true)}
                className="h-10 px-4 rounded-xl bg-surface-secondary border border-theme hover:border-[#FF7900] font-sans text-xs font-bold text-primary inline-flex items-center justify-center gap-2 shrink-0 transition-colors"
              >
                <MessageSquare className="w-4 h-4 text-[#FF7900]" />
                Contactar Vendedor
              </button>
            </div>
          </div>
        </div>

        {/* Reviews Section */}
        <section className="grid grid-cols-1 lg:grid-cols-12 gap-6 pt-6 border-t border-theme">
          <div className="lg:col-span-7 space-y-4">
            <h2 className="font-sans text-xl font-bold text-primary">
              Avaliações de Clientes ({productReviews.length})
            </h2>
            {productReviews.length === 0 ? (
              <div className="p-6 rounded-2xl bg-surface border border-theme text-secondary font-sans text-sm">
                Este produto ainda não tem avaliações. Sê o primeiro a partilhar a tua opinião!
              </div>
            ) : (
              <div className="space-y-3">
                {productReviews.map((rev) => (
                  <div key={rev.id} className="p-4 rounded-2xl bg-surface border border-theme space-y-2">
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-sans text-sm font-bold text-primary">{rev.userName}</span>
                      <span className="font-sans text-xs text-muted">{rev.date}</span>
                    </div>
                    <div className="flex items-center gap-1 text-[#FF7900]">
                      {Array.from({ length: rev.rating }).map((_, i) => (
                        <Star key={i} className="w-3.5 h-3.5 fill-current" />
                      ))}
                    </div>
                    <p className="font-sans text-sm text-secondary">{rev.comment}</p>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="lg:col-span-5">
            <form
              onSubmit={handleReviewSubmit}
              className="p-5 rounded-2xl bg-surface border border-theme space-y-4"
            >
              <h3 className="font-sans text-base font-bold text-primary">
                Escrever Avaliação
              </h3>
              <div className="flex items-center gap-2">
                {[1, 2, 3, 4, 5].map((star) => (
                  <button
                    key={star}
                    type="button"
                    onClick={() => setReviewRating(star)}
                    className={`p-1.5 rounded-lg transition-colors ${
                      star <= reviewRating ? 'text-[#FF7900]' : 'text-muted'
                    }`}
                  >
                    <Star className={`w-5 h-5 ${star <= reviewRating ? 'fill-current' : ''}`} />
                  </button>
                ))}
              </div>
              <textarea
                rows={3}
                value={reviewComment}
                onChange={(e) => setReviewComment(e.target.value)}
                placeholder="Conta como foi a tua experiência com este produto..."
                className="w-full p-3 rounded-xl bg-surface-secondary border border-theme font-sans text-sm text-primary placeholder:text-muted focus:outline-none focus:border-[#FF7900]"
              />
              <button
                type="submit"
                className="btn-accent w-full min-h-[44px] rounded-xl font-sans text-sm flex items-center justify-center gap-2"
              >
                <CheckCircle2 className="w-4 h-4" />
                Publicar Avaliação
              </button>
            </form>
          </div>
        </section>

        {/* Related Products */}
        {relatedProducts.length > 0 && (
          <section className="space-y-4 pt-6 border-t border-theme">
            <h2 className="font-sans text-xl font-bold text-primary">
              Mais em {place?.name || 'outros Places'}
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              {relatedProducts.map((rel, idx) => (
                <ProductCard key={rel.id} product={rel} index={idx} />
              ))}
            </div>
          </section>
        )}
      </div>

      {/* Mobile Sticky Bottom Action Bar */}
      <div className="md:hidden fixed bottom-0 inset-x-0 z-30 bg-surface/95 backdrop-blur-md border-t border-theme px-4 py-3 pb-[calc(0.75rem+env(safe-area-inset-bottom))] flex items-center justify-between gap-3">
        <div className="min-w-0">
          <p className="font-sans text-[11px] text-muted truncate">{product.title}</p>
          <p className="font-sans text-base font-extrabold text-[#FF7900] tabular-nums">
            {product.price.toLocaleString('pt-AO')} Kz
          </p>
        </div>
        <button
          type="button"
          disabled={outOfStock}
          onClick={handleAdd}
          className="btn-accent min-h-[44px] px-4 py-2.5 rounded-xl font-sans text-xs shrink-0 flex items-center gap-1.5"
        >
          <ShoppingCart className="w-4 h-4" />
          <span>{outOfStock ? 'Esgotado' : 'Adicionar'}</span>
        </button>
      </div>

      {/* Image Zoom Lightbox */}
      <AnimatePresence>
        {zoomOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setZoomOpen(false)}
            className="fixed inset-0 z-50 bg-black/90 flex items-center justify-center p-4"
          >
            <button
              type="button"
              onClick={() => setZoomOpen(false)}
              aria-label="Fechar ampliação"
              className="absolute top-4 right-4 w-11 h-11 rounded-full bg-white/10 text-white flex items-center justify-center"
            >
              <X className="w-6 h-6" />
            </button>
            <img
              src={product.images[0]}
              alt={product.title}
              className="max-w-full max-h-[85vh] rounded-2xl object-contain"
            />
          </motion.div>
        )}
      </AnimatePresence>

      {/* Contact Seller Modal */}
      <AnimatePresence>
        {contactOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 bg-black/70 flex items-center justify-center p-4"
          >
            <motion.form
              initial={{ scale: 0.96, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.96, opacity: 0 }}
              onSubmit={handleContactSubmit}
              className="w-full max-w-md p-5 rounded-2xl bg-surface border border-theme space-y-4 shadow-2xl"
            >
              <div className="flex items-center justify-between">
                <h3 className="font-sans text-base font-bold text-primary">
                  Contactar {product.sellerName}
                </h3>
                <button
                  type="button"
                  onClick={() => setContactOpen(false)}
                  className="text-muted hover:text-primary"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
              <textarea
                rows={4}
                required
                value={contactText}
                onChange={(e) => setContactText(e.target.value)}
                placeholder={`Olá, tenho uma dúvida sobre "${product.title}"...`}
                className="w-full p-3 rounded-xl bg-surface-secondary border border-theme font-sans text-sm text-primary placeholder:text-muted focus:outline-none focus:border-[#FF7900]"
              />
              <button
                type="submit"
                className="btn-accent w-full min-h-[44px] rounded-xl font-sans text-sm"
              >
                Enviar Mensagem
              </button>
            </motion.form>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};

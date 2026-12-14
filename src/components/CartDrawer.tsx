import React from 'react';
import { useApp } from '../context/AppContext';
import { AnimatePresence, m } from 'motion/react';
import { OptimizedImage } from './OptimizedImage';
import { X, ShoppingBag, Trash2, Plus, Minus, ArrowRight } from 'lucide-react';

export const CartDrawer: React.FC = () => {
  const {
    cart,
    cartDrawerOpen,
    setCartDrawerOpen,
    updateCartQuantity,
    removeFromCart,
    setCurrentView,
    requireAuth,
  } = useApp();

  const subtotal = cart.reduce((sum, item) => sum + item.product.price * item.quantity, 0);
  const totalUnits = cart.reduce((sum, item) => sum + item.quantity, 0);

  const handleGoToCheckout = () => {
    setCartDrawerOpen(false);
    if (
      !requireAuth({
        type: 'checkout',
        label: 'Avançar para o Checkout e finalizar encomenda',
      })
    ) {
      return;
    }
    setCurrentView('cart');
  };

  return (
    <AnimatePresence>
      {cartDrawerOpen && (
        <>
          {/* Backdrop */}
          <m.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
            onClick={() => setCartDrawerOpen(false)}
            className="fixed inset-0 z-50 bg-black/60 backdrop-blur-[2px]"
          />

          {/* Slide-over panel */}
          <m.aside
            initial={{ x: '100%' }}
            animate={{ x: 0 }}
            exit={{ x: '100%' }}
            transition={{ type: 'spring', stiffness: 360, damping: 34 }}
            className="fixed top-0 right-0 bottom-0 z-50 w-full max-w-md bg-surface border-l border-theme flex flex-col shadow-2xl"
            aria-label="Carrinho de compras"
          >
            {/* Header */}
            <div className="p-4 sm:p-5 border-b border-theme flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-xl bg-[#FF7900]/15 text-[#FF7900] flex items-center justify-center">
                  <ShoppingBag className="w-5 h-5" />
                </div>
                <div>
                  <h2 className="font-sans text-base font-bold text-primary">
                    Carrinho de Compras
                  </h2>
                  <p className="font-sans text-xs text-muted tabular-nums">
                    {totalUnits} {totalUnits === 1 ? 'artigo' : 'artigos'} selecionados
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setCartDrawerOpen(false)}
                aria-label="Fechar carrinho"
                className="w-10 h-10 rounded-xl border border-theme flex items-center justify-center text-secondary hover:text-primary hover:bg-surface-secondary transition-colors"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Items */}
            <div className="flex-1 overflow-y-auto p-4 sm:p-5 space-y-3">
              {cart.length === 0 ? (
                <div className="h-full flex flex-col items-center justify-center text-center py-12 px-4">
                  <ShoppingBag className="w-12 h-12 text-muted mb-3" />
                  <p className="font-sans text-base font-semibold text-primary">
                    O seu carrinho está vazio
                  </p>
                  <p className="font-sans text-sm text-secondary mt-1 mb-5">
                    Explore os Places of Market e adicione produtos de vários vendedores num só pedido.
                  </p>
                  <button
                    type="button"
                    onClick={() => {
                      setCartDrawerOpen(false);
                      setCurrentView('places');
                    }}
                    className="btn-accent px-5 py-2.5 rounded-xl text-sm"
                  >
                    Explorar Places
                  </button>
                </div>
              ) : (
                cart.map((item) => (
                  <div
                    key={item.product.id}
                    className="p-3 rounded-xl bg-surface-secondary border border-theme flex gap-3"
                  >
                    <OptimizedImage
                      src={item.product.images[0]}
                      alt={item.product.title}
                      width={64}
                      height={64}
                      sizes="64px"
                      className="w-16 h-16 rounded-lg object-cover shrink-0 bg-surface"
                    />
                    <div className="flex-1 min-w-0 flex flex-col justify-between">
                      <div>
                        <p className="font-sans text-sm font-bold text-primary truncate">
                          {item.product.title}
                        </p>
                        <p className="font-sans text-xs text-muted truncate">
                          Vendido por: {item.product.sellerName}
                        </p>
                      </div>

                      <div className="flex items-center justify-between gap-2 mt-2">
                        <span className="font-sans text-sm font-bold text-[#FF7900] tabular-nums">
                          {(item.product.price * item.quantity).toLocaleString('pt-AO')} Kz
                        </span>

                        <div className="flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => updateCartQuantity(item.product.id, item.quantity - 1)}
                            aria-label="Diminuir quantidade"
                            className="w-7 h-7 rounded-lg border border-theme bg-surface flex items-center justify-center text-primary hover:border-[#FF7900]"
                          >
                            <Minus className="w-3.5 h-3.5" />
                          </button>
                          <span className="w-7 text-center font-sans text-xs font-bold text-primary tabular-nums">
                            {item.quantity}
                          </span>
                          <button
                            type="button"
                            disabled={item.quantity >= item.product.stock}
                            onClick={() => updateCartQuantity(item.product.id, item.quantity + 1)}
                            aria-label="Aumentar quantidade"
                            className="w-7 h-7 rounded-lg border border-theme bg-surface flex items-center justify-center text-primary hover:border-[#FF7900] disabled:opacity-40"
                          >
                            <Plus className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => removeFromCart(item.product.id)}
                            aria-label="Remover artigo"
                            className="w-7 h-7 rounded-lg text-muted hover:text-red-500 flex items-center justify-center ml-1"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                    </div>
                  </div>
                ))
              )}
            </div>

            {/* Footer */}
            {cart.length > 0 && (
              <div className="p-4 sm:p-5 border-t border-theme bg-surface-secondary space-y-3 pb-[calc(1rem+env(safe-area-inset-bottom))]">
                <div className="flex items-center justify-between">
                  <span className="font-sans text-sm text-secondary">Subtotal dos artigos</span>
                  <span className="font-sans text-lg font-extrabold text-primary tabular-nums">
                    {subtotal.toLocaleString('pt-AO')} Kz
                  </span>
                </div>
                <p className="font-sans text-xs text-muted">
                  Portes de envio calculados por vendedor no checkout.
                </p>
                <button
                  type="button"
                  onClick={handleGoToCheckout}
                  className="btn-accent w-full min-h-[46px] px-4 py-3 rounded-xl font-sans text-sm flex items-center justify-center gap-2"
                >
                  <span>Avançar para o Checkout</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
              </div>
            )}
          </m.aside>
        </>
      )}
    </AnimatePresence>
  );
};

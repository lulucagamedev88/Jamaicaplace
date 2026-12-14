import React from 'react';
import { useApp } from '../context/AppContext';
import { ProductCard } from './ProductCard';
import { OptimizedImage } from './OptimizedImage';
import { Heart, Gavel, ArrowRight, ShoppingBag } from 'lucide-react';

export const FavoritesView: React.FC = () => {
  const {
    products,
    auctions,
    favorites,
    favoriteAuctions,
    toggleFavoriteAuction,
    setSelectedAuctionId,
    setCurrentView,
    currentUser,
    openAuthModal,
  } = useApp();

  if (!currentUser.isAuthenticated) {
    return (
      <div className="bg-app text-primary py-14 px-4 text-center max-w-lg mx-auto space-y-4">
        <Heart className="w-12 h-12 text-[#FF7900] mx-auto" />
        <h1 className="font-sans text-2xl font-extrabold text-primary">
          Guarde os seus produtos favoritos
        </h1>
        <p className="font-sans text-sm text-secondary">
          Crie uma conta gratuita ou inicie sessão para acompanhar produtos e licitações em Quem Dá Mais?.
        </p>
        <div className="flex flex-wrap justify-center gap-3 pt-1">
          <button
            type="button"
            onClick={() =>
              openAuthModal('register', {
                type: 'navigate',
                targetView: 'favorites',
                label: 'Aceder aos seus Favoritos',
              })
            }
            className="btn-accent px-5 py-2.5 rounded-xl text-sm"
          >
            Criar Conta / Entrar
          </button>
          <button
            type="button"
            onClick={() => setCurrentView('places')}
            className="px-5 py-2.5 rounded-xl bg-surface-secondary border border-theme font-sans text-sm font-bold text-primary"
          >
            Explorar Produtos
          </button>
        </div>
      </div>
    );
  }

  const favProducts = products.filter((p) => favorites.includes(p.id));
  const favAuctionsList = auctions.filter((a) => favoriteAuctions.includes(a.id));

  return (
    <div className="bg-app text-primary py-8 sm:py-12 px-4 sm:px-6">
      <div className="max-w-7xl mx-auto space-y-10">
        <div className="border-b border-theme pb-5">
          <h1 className="font-sans text-2xl sm:text-3xl font-extrabold text-primary flex items-center gap-2.5">
            <Heart className="w-6 h-6 text-[#FF7900] fill-current" />
            Meus Favoritos
          </h1>
          <p className="font-sans text-sm text-secondary mt-1">
            Artigos guardados nos Places of Market e licitações acompanhadas em Quem Dá Mais?.
          </p>
        </div>

        {/* Favorite Products */}
        <section className="space-y-4">
          <h2 className="font-sans text-lg font-bold text-primary">
            Produtos Guardados ({favProducts.length})
          </h2>

          {favProducts.length === 0 ? (
            <div className="p-8 rounded-2xl bg-surface border border-theme text-center space-y-3">
              <ShoppingBag className="w-10 h-10 text-muted mx-auto" />
              <p className="font-sans text-sm text-secondary">
                Ainda não guardaste nenhum produto nos favoritos.
              </p>
              <button
                type="button"
                onClick={() => setCurrentView('places')}
                className="btn-accent px-5 py-2.5 rounded-xl text-xs"
              >
                Explorar Places
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-5">
              {favProducts.map((prod, idx) => (
                <ProductCard key={prod.id} product={prod} index={idx} />
              ))}
            </div>
          )}
        </section>

        {/* Favorite Auctions */}
        <section className="space-y-4 pt-4 border-t border-theme">
          <h2 className="font-sans text-lg font-bold text-primary flex items-center gap-2">
            <Gavel className="w-5 h-5 text-[#FF7900]" />
            Licitações em Quem Dá Mais? ({favAuctionsList.length})
          </h2>

          {favAuctionsList.length === 0 ? (
            <div className="p-8 rounded-2xl bg-surface border border-theme text-center space-y-3">
              <p className="font-sans text-sm text-secondary">
                Nenhuma licitação guardada nos favoritos.
              </p>
              <button
                type="button"
                onClick={() => setCurrentView('auctions')}
                className="btn-accent px-5 py-2.5 rounded-xl text-xs"
              >
                Ver Licitações Ativas
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {favAuctionsList.map((auc) => (
                <div
                  key={auc.id}
                  className="p-4 rounded-2xl bg-surface border border-theme flex flex-col justify-between gap-4"
                >
                  <div className="flex gap-3">
                    <OptimizedImage
                      src={auc.images[0]}
                      alt={auc.title}
                      width={80}
                      height={80}
                      sizes="80px"
                      className="w-20 h-20 rounded-xl object-cover shrink-0"
                    />
                    <div className="min-w-0 flex-1">
                      <span className="font-sans text-[11px] font-bold text-[#FF7900]">
                        {auc.category}
                      </span>
                      <h3 className="font-sans text-sm font-bold text-primary line-clamp-2">
                        {auc.title}
                      </h3>
                      <p className="font-sans text-sm font-extrabold text-[#FF7900] mt-1 tabular-nums">
                        {auc.currentBid.toLocaleString('pt-AO')} Kz
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => toggleFavoriteAuction(auc.id)}
                      aria-label="Remover licitação dos favoritos"
                      className="w-8 h-8 rounded-lg bg-[#FF7900]/15 text-[#FF7900] flex items-center justify-center shrink-0"
                    >
                      <Heart className="w-4 h-4 fill-current" />
                    </button>
                  </div>

                  <button
                    type="button"
                    onClick={() => {
                      setSelectedAuctionId(auc.id);
                      setCurrentView('auctions');
                    }}
                    className="btn-accent w-full min-h-[40px] rounded-xl font-sans text-xs flex items-center justify-center gap-1.5"
                  >
                    <span>Acompanhar Licitação</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                </div>
              ))}
            </div>
          )}
        </section>
      </div>
    </div>
  );
};

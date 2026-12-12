import React from 'react';
import { useApp } from '../context/AppContext';
import { BrandLogo } from './BrandLogo';
import { motion } from 'motion/react';
import { ShoppingBag, Store, Gavel, ArrowRight, Sparkles } from 'lucide-react';

export const HomeView: React.FC = () => {
  const {
    setCurrentView,
    setSelectedPlace,
    setSellTargetPlace,
    places,
    products,
    auctions,
    currentUser,
    requireAuth,
    openAuthModal,
  } = useApp();

  const activePlacesCount = places.filter((p) => p.active).length;
  const liveAuctionsCount = auctions.filter((a) => a.status === 'ACTIVE').length;

  const doors = [
    {
      id: 'buy',
      number: '01',
      title: 'COMPRAR PRODUTOS',
      subtitle: `${activePlacesCount} Places of Market • ${products.length} artigos`,
      description:
        'Entra nos espaços comerciais organizados por categoria, compara lojas oficiais e independentes e compra com segurança.',
      cta: 'Entrar para Comprar',
      image: '/src/assets/images/jam_tech_place_1796720484217.jpg',
      icon: ShoppingBag,
      action: () => {
        setSelectedPlace(null);
        setCurrentView('places');
      },
    },
    {
      id: 'sell',
      number: '02',
      title: 'VENDER',
      subtitle: 'Lojas oficiais e vendedores independentes',
      description:
        'Escolhe o Place ideal para os teus produtos, ativa a tua loja em minutos e gere encomendas num painel completo.',
      cta: 'Começar a Vender',
      image: '/src/assets/images/jam_fashion_place_1796720486358.jpg',
      icon: Store,
      action: () => {
        if (
          !requireAuth({
            type: 'navigate',
            targetView: 'sell',
            sellTargetPlace: null,
            label: 'Ativar loja e publicar produtos em Vender',
          })
        ) {
          return;
        }
        setSellTargetPlace(null);
        setCurrentView('sell');
      },
    },
    {
      id: 'auctions',
      number: '03',
      title: 'QUEM DÁ MAIS?',
      subtitle: `${liveAuctionsCount} licitações ativas agora`,
      description:
        'Participa nas licitações ascendentes em tempo real, acompanha ofertas com transparência e arremata oportunidades únicas.',
      cta: 'Entrar em Quem Dá Mais?',
      image: '/src/assets/images/jam_hero_market_1796720486008.jpg',
      icon: Gavel,
      action: () => {
        setCurrentView('auctions');
      },
    },
  ];

  return (
    <div className="bg-app text-primary min-h-[calc(100vh-4rem)] py-8 sm:py-12 px-4 sm:px-6">
      <div className="max-w-7xl mx-auto space-y-8 sm:space-y-12">
        {/* Portal Intro */}
        <motion.section
          initial={{ opacity: 0, y: 14 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.3 }}
          className="text-center max-w-2xl mx-auto space-y-4"
        >
          <div className="flex justify-center">
            <BrandLogo variant="vertical" size="lg" />
          </div>

          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-surface-secondary border border-theme text-xs font-sans font-semibold text-[#FF7900]">
            <Sparkles className="w-3.5 h-3.5" />
            <span>Marketplace Multi-Vendedor de Angola</span>
          </div>

          <h1 className="font-sans text-2xl sm:text-4xl font-extrabold tracking-tight text-primary">
            O QUE DESEJAS FAZER HOJE?
          </h1>

          <p className="font-sans text-sm sm:text-base text-secondary leading-relaxed">
            Escolhe uma das três portas principais para explorar os Places of Market, abrir a tua loja ou licitar no Quem Dá Mais?.
          </p>
        </motion.section>

        {/* Three Main Entry Doors */}
        <section
          className="grid grid-cols-1 lg:grid-cols-3 gap-5 sm:gap-6"
          aria-label="Áreas principais do Jamaicaplace"
        >
          {doors.map((door, idx) => {
            const Icon = door.icon;
            return (
              <motion.div
                key={door.id}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.32, delay: idx * 0.08 }}
                whileHover={{ y: -4 }}
                whileTap={{ scale: 0.99 }}
                onClick={door.action}
                role="button"
                tabIndex={0}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    door.action();
                  }
                }}
                className="group relative cursor-pointer rounded-3xl overflow-hidden border border-theme hover:border-[#FF7900] min-h-[340px] sm:min-h-[420px] flex flex-col justify-end shadow-lg transition-colors focus:outline-none focus:ring-2 focus:ring-[#FF7900]"
              >
                {/* Vivid Full-Color Cover Photo — Zero white fade */}
                <img
                  src={door.image}
                  alt={door.title}
                  className="absolute inset-0 w-full h-full object-cover transition-transform duration-700 group-hover:scale-105"
                />

                {/* Dark bottom gradient scrim solely for crisp white text readability */}
                <div className="absolute inset-0 bg-gradient-to-t from-black via-black/65 to-black/15" />

                {/* Top Badge */}
                <div className="absolute top-4 left-4 right-4 flex items-center justify-between gap-2">
                  <span className="px-3 py-1 rounded-xl bg-black/75 border border-white/15 text-xs font-sans font-bold text-[#FF7900] tabular-nums">
                    PORTA {door.number}
                  </span>
                  <div className="w-10 h-10 rounded-xl bg-[#FF7900] text-[#111111] flex items-center justify-center shadow-md">
                    <Icon className="w-5 h-5" />
                  </div>
                </div>

                {/* Bottom Content */}
                <div className="relative z-10 p-5 sm:p-6 space-y-3">
                  <div>
                    <p className="font-sans text-xs font-semibold text-[#FF7900] uppercase tracking-wider mb-1">
                      {door.subtitle}
                    </p>
                    <h2 className="font-sans text-xl sm:text-2xl font-extrabold text-white tracking-tight">
                      {door.title}
                    </h2>
                  </div>

                  <p className="font-sans text-sm text-[#D0D0D0] leading-relaxed">
                    {door.description}
                  </p>

                  <div className="pt-2">
                    <span className="btn-accent w-full min-h-[46px] px-4 py-3 rounded-xl font-sans text-sm flex items-center justify-between">
                      <span>{door.cta}</span>
                      <ArrowRight className="w-4 h-4 transition-transform group-hover:translate-x-1" />
                    </span>
                  </div>
                </div>
              </motion.div>
            );
          })}
        </section>

        {/* Quick secondary shortcuts */}
        <section className="flex flex-wrap items-center justify-center gap-3 pt-2">
          <button
            type="button"
            onClick={() => setCurrentView('explore')}
            className="px-4 py-2.5 rounded-xl bg-surface-secondary border border-theme hover:border-[#FF7900] font-sans text-xs sm:text-sm font-semibold text-primary transition-colors"
          >
            Ver todos os produtos ({products.length})
          </button>
          <button
            type="button"
            onClick={() => {
              if (currentUser.isAuthenticated) {
                setCurrentView('account');
              } else {
                openAuthModal('register');
              }
            }}
            className="px-4 py-2.5 rounded-xl bg-surface-secondary border border-theme hover:border-[#FF7900] font-sans text-xs sm:text-sm font-semibold text-primary transition-colors"
          >
            {currentUser.isAuthenticated ? 'Minha Conta & Encomendas' : 'Criar Conta ou Entrar'}
          </button>
        </section>
      </div>
    </div>
  );
};

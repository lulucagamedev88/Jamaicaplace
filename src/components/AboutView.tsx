import React from 'react';
import { useApp } from '../context/AppContext';
import { BrandLogo } from './BrandLogo';
import { ShoppingBag, Store, Gavel, ShieldCheck, Globe } from 'lucide-react';

export const AboutView: React.FC = () => {
  const { setCurrentView } = useApp();

  return (
    <div className="bg-app text-primary py-10 sm:py-16 px-4 sm:px-6">
      <div className="max-w-5xl mx-auto space-y-12">
        {/* Hero */}
        <section className="text-center space-y-4">
          <div className="flex justify-center">
            <BrandLogo variant="vertical" size="lg" />
          </div>
          <h1 className="font-sans text-2xl sm:text-4xl font-extrabold text-primary">
            O Marketplace Multi-Vendedor de Angola
          </h1>
          <p className="font-sans text-sm sm:text-base text-secondary max-w-2xl mx-auto leading-relaxed">
            O Jamaicaplace liga compradores, lojas oficiais e vendedores independentes em espaços comerciais organizados — os <strong>Places of Market</strong> — e oferece licitações transparentes em tempo real através do módulo <strong>Quem Dá Mais?</strong>.
          </p>
        </section>

        {/* Three Pillars */}
        <section className="grid grid-cols-1 md:grid-cols-3 gap-5">
          {[
            {
              title: 'Comprar Produtos',
              desc: 'Navega por espaços dedicados como Tech Place, Fashion Place, Home Place, Auto Place, Beauty Place, Sports Place e Market Finds.',
              icon: ShoppingBag,
              action: () => setCurrentView('places'),
              cta: 'Explorar Places',
            },
            {
              title: 'Vender no Marketplace',
              desc: 'Ativa a tua loja, publica produtos com fotografias e stock controlado e acompanha encomendas por vendedor.',
              icon: Store,
              action: () => setCurrentView('sell'),
              cta: 'Abrir Loja',
            },
            {
              title: 'Quem Dá Mais?',
              desc: 'Sistema oficial de licitação ascendente com contagem regressiva, incremento mínimo e histórico aberto de ofertas.',
              icon: Gavel,
              action: () => setCurrentView('auctions'),
              cta: 'Ver Licitações',
            },
          ].map((item) => {
            const Icon = item.icon;
            return (
              <div
                key={item.title}
                className="p-6 rounded-2xl bg-surface border border-theme flex flex-col justify-between gap-4"
              >
                <div className="space-y-3">
                  <div className="w-11 h-11 rounded-xl bg-[#FF7900]/15 text-[#FF7900] flex items-center justify-center">
                    <Icon className="w-5 h-5" />
                  </div>
                  <h2 className="font-sans text-lg font-bold text-primary">{item.title}</h2>
                  <p className="font-sans text-sm text-secondary leading-relaxed">{item.desc}</p>
                </div>
                <button
                  type="button"
                  onClick={item.action}
                  className="btn-accent w-full min-h-[42px] rounded-xl text-xs"
                >
                  {item.cta}
                </button>
              </div>
            );
          })}
        </section>

        {/* Attribution & Trust */}
        <section className="p-6 sm:p-8 rounded-3xl bg-surface-secondary border border-theme flex flex-col sm:flex-row items-start sm:items-center justify-between gap-6">
          <div className="space-y-2">
            <div className="inline-flex items-center gap-2 font-sans text-xs font-bold text-[#FF7900]">
              <ShieldCheck className="w-4 h-4" />
              <span>Transparência & Engenharia</span>
            </div>
            <h2 className="font-sans text-xl font-extrabold text-primary">
              Projeto desenvolvido por Lulucagamedev
            </h2>
            <p className="font-sans text-sm text-secondary max-w-xl">
              Concebido para o mercado angolano em Kwanzas (AOA/Kz), com suporte nativo a Day Mode e Night Mode, pesquisa unificada e experiência responsiva para desktop e Android.
            </p>
          </div>
          <div className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-surface border border-theme font-sans text-xs font-bold text-primary shrink-0">
            <Globe className="w-4 h-4 text-[#FF7900]" />
            <span>Angola • Kz / AOA</span>
          </div>
        </section>
      </div>
    </div>
  );
};

import React from 'react';
import { useApp } from '../context/AppContext';
import { BrandLogo } from './BrandLogo';
import { isAndroidCapacitorApp } from '../utils/platform';
import { Download, MapPin, ShieldCheck } from 'lucide-react';

const ANDROID_RELEASES_URL = 'https://github.com/lulucagamedev88/Jamaicaplace/releases/latest';

export const Footer: React.FC = () => {
  const { setCurrentView, goToHome, setSelectedPlace, places, requireAuth } = useApp();
  const isAndroidApp = isAndroidCapacitorApp();

  const navigate = (view: string, placeSlug?: string) => {
    if (view === 'home') {
      goToHome();
      return;
    }
    if (view === 'sell') {
      if (
        !requireAuth({
          type: 'navigate',
          targetView: 'sell',
          sellTargetPlace: null,
          label: 'Publicar ou gerir os seus anúncios em Vender',
        })
      ) {
        return;
      }
    } else if (view === 'favorites') {
      if (
        !requireAuth({
          type: 'navigate',
          targetView: 'favorites',
          label: 'Aceder aos seus artigos e licitações favoritas',
        })
      ) {
        return;
      }
    } else if (view === 'messages') {
      if (
        !requireAuth({
          type: 'navigate',
          targetView: 'messages',
          label: 'Aceder às suas conversas em Mensagens',
        })
      ) {
        return;
      }
    }

    if (placeSlug) {
      setSelectedPlace(placeSlug);
    } else if (view === 'places') {
      setSelectedPlace(null);
    }
    setCurrentView(view);
  };

  if (isAndroidApp) {
    return (
      <footer className="bg-surface-secondary border-t border-theme text-primary py-5 pb-[calc(1.25rem+env(safe-area-inset-bottom))]">
        <div className="max-w-7xl mx-auto px-4 text-center">
          <p className="font-sans text-xs text-muted tracking-wide">
            Desenvolvido por{' '}
            <span className="font-semibold text-[#FF7900]">LulucaGameDev</span> · © 2026
          </p>
        </div>
      </footer>
    );
  }

  return (
    <footer className="bg-surface-secondary border-t border-theme text-primary pt-12 pb-[calc(2.5rem+env(safe-area-inset-bottom))]">
      <div className="max-w-7xl mx-auto px-4 sm:px-6">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-8 pb-10 border-b border-theme">
          {/* Brand Column */}
          <div className="space-y-4">
            <BrandLogo
              variant="vertical"
              size="md"
              className="!items-start text-left"
              onClick={() => navigate('home')}
            />
            <p className="font-sans text-sm text-secondary leading-relaxed">
              O marketplace multi-vendedor de Angola organizado por Places of Market, vendas diretas e licitações em tempo real.
            </p>
            <div className="inline-flex items-center gap-2 text-xs font-sans font-semibold text-[#FF7900]">
              <MapPin className="w-4 h-4" />
              <span>Luanda, Angola • Kwanza (Kz / AOA)</span>
            </div>
          </div>

          {/* Áreas Principais */}
          <div>
            <h3 className="font-sans text-sm font-bold text-primary uppercase tracking-wider mb-4">
              Áreas Principais
            </h3>
            <ul className="space-y-2.5 font-sans text-sm">
              <li>
                <button
                  type="button"
                  onClick={() => navigate('places')}
                  className="text-secondary hover:text-[#FF7900] transition-colors"
                >
                  Comprar Produtos (Places)
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => navigate('explore')}
                  className="text-secondary hover:text-[#FF7900] transition-colors"
                >
                  Explorar Catálogo Completo
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => navigate('sell')}
                  className="text-secondary hover:text-[#FF7900] transition-colors"
                >
                  Vender no Jamaicaplace
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => navigate('auctions')}
                  className="text-secondary hover:text-[#FF7900] transition-colors"
                >
                  Quem Dá Mais? (Licitações)
                </button>
              </li>
            </ul>
          </div>

          {/* Places of Market */}
          <div>
            <h3 className="font-sans text-sm font-bold text-primary uppercase tracking-wider mb-4">
              Places of Market
            </h3>
            <ul className="space-y-2.5 font-sans text-sm">
              {places
                .filter((p) => p.active)
                .slice(0, 5)
                .map((place) => (
                  <li key={place.slug}>
                    <button
                      type="button"
                      onClick={() => navigate('places', place.slug)}
                      className="text-secondary hover:text-[#FF7900] transition-colors"
                    >
                      {place.name}
                    </button>
                  </li>
                ))}
            </ul>
          </div>

          {/* Conta & Suporte */}
          <div>
            <h3 className="font-sans text-sm font-bold text-primary uppercase tracking-wider mb-4">
              Conta & Plataforma
            </h3>
            <ul className="space-y-2.5 font-sans text-sm">
              <li>
                <button
                  type="button"
                  onClick={() => navigate('account')}
                  className="text-secondary hover:text-[#FF7900] transition-colors"
                >
                  Minha Conta
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => navigate('messages')}
                  className="text-secondary hover:text-[#FF7900] transition-colors"
                >
                  Mensagens (Chat)
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => navigate('favorites')}
                  className="text-secondary hover:text-[#FF7900] transition-colors"
                >
                  Meus Favoritos
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => navigate('cart')}
                  className="text-secondary hover:text-[#FF7900] transition-colors"
                >
                  Carrinho & Checkout
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => navigate('about')}
                  className="text-secondary hover:text-[#FF7900] transition-colors"
                >
                  Sobre o Jamaicaplace
                </button>
              </li>
              <li>
                <a
                  href={ANDROID_RELEASES_URL}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-2 font-semibold text-[#FF7900] hover:underline transition-colors"
                  aria-label="Abrir página de versões para descarregar a aplicação Android"
                >
                  <Download className="w-4 h-4" />
                  Descarregar App Android
                </a>
              </li>
            </ul>

            <div className="mt-5 p-3 rounded-xl bg-surface border border-theme flex items-center gap-2.5">
              <ShieldCheck className="w-5 h-5 text-[#FF7900] shrink-0" />
              <span className="font-sans text-xs text-secondary">
                Pagamentos em modo Sandbox/Teste para validação segura.
              </span>
            </div>
          </div>
        </div>

        <div className="pt-6 flex flex-col sm:flex-row items-center justify-between gap-3 font-sans text-xs text-muted">
          <p>© {new Date().getFullYear()} Jamaicaplace. Todos os direitos reservados.</p>
          <p className="font-semibold text-secondary">
            Desenvolvido por <span className="text-[#FF7900]">Lulucagamedev</span>
          </p>
        </div>
      </div>
    </footer>
  );
};

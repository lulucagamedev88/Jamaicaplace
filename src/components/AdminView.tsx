import React, { useState, useEffect } from 'react';
import { useApp } from '../context/AppContext';
import { OrderStatus } from '../types';
import { OptimizedImage } from './OptimizedImage';
import {
  Shield,
  LayoutGrid,
  Package,
  Gavel,
  ShoppingBag,
  Plus,
  Trash2,
  Power,
  PauseCircle,
  PlayCircle,
  Ban,
} from 'lucide-react';

type AdminTab = 'overview' | 'places' | 'products' | 'auctions' | 'orders';

export const AdminView: React.FC = () => {
  const {
    userRole,
    setUserRole,
    places,
    addPlace,
    togglePlaceActive,
    products,
    refreshProducts,
    deleteProduct,
    auctions,
    updateAuctionStatus,
    orders,
    updateOrderStatus,
    setCurrentView,
    setSelectedAuctionId,
  } = useApp();

  const [tab, setTab] = useState<AdminTab>('overview');
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  useEffect(() => {
    if (userRole === 'admin' && (tab === 'overview' || tab === 'products')) {
      void refreshProducts();
    }
  }, [userRole, tab, refreshProducts]);

  // New Place Form
  const [newPlaceName, setNewPlaceName] = useState('');
  const [newPlaceTagline, setNewPlaceTagline] = useState('');
  const [newPlaceSellTagline, setNewPlaceSellTagline] = useState('');

  if (userRole !== 'admin') {
    return (
      <div className="bg-app text-primary py-16 px-4 text-center max-w-xl mx-auto space-y-4">
        <Shield className="w-12 h-12 text-[#FF7900] mx-auto" />
        <h1 className="font-sans text-2xl font-extrabold text-primary">
          Acesso Restrito ao Administrador
        </h1>
        <p className="font-sans text-sm text-secondary">
          Ativa o perfil de Administrador para gerir Places of Market, produtos, licitações e encomendas.
        </p>
        <div className="flex justify-center gap-3">
          <button
            type="button"
            onClick={() => setUserRole('admin')}
            className="btn-accent px-5 py-2.5 rounded-xl text-sm"
          >
            Ativar Modo Admin
          </button>
          <button
            type="button"
            onClick={() => setCurrentView('home')}
            className="px-5 py-2.5 rounded-xl bg-surface-secondary border border-theme font-sans text-sm font-bold text-primary"
          >
            Voltar ao Início
          </button>
        </div>
      </div>
    );
  }

  const handleAddPlace = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newPlaceName.trim()) return;
    const slug = newPlaceName
      .trim()
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-');
    addPlace({
      slug,
      name: newPlaceName.trim(),
      tagline: newPlaceTagline.trim() || 'Espaço comercial especializado',
      sellTagline: newPlaceSellTagline.trim() || `Vender em ${newPlaceName.trim()}`,
      description: newPlaceTagline.trim() || 'Espaço comercial gerido no Jamaicaplace.',
      bannerImage: '/src/assets/images/jam_hero_market_1796720486008.jpg',
      accentColor: '#FF7900',
      categoryList: ['Destaques', 'Novidades', 'Outros'],
      active: true,
    });
    setNewPlaceName('');
    setNewPlaceTagline('');
    setNewPlaceSellTagline('');
  };

  return (
    <div className="bg-app text-primary py-8 sm:py-12 px-4 sm:px-6">
      <div className="max-w-7xl mx-auto space-y-8">
        {/* Header */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-theme pb-5">
          <div>
            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-[#FF7900]/15 text-[#FF7900] font-sans text-xs font-bold mb-2">
              <Shield className="w-3.5 h-3.5" />
              Administração Central
            </span>
            <h1 className="font-sans text-2xl sm:text-3xl font-extrabold text-primary">
              Painel Administrativo Jamaicaplace
            </h1>
          </div>

          <div className="flex flex-wrap gap-2">
            {(
              [
                { id: 'overview', label: 'Resumo' },
                { id: 'places', label: `Places (${places.length})` },
                { id: 'products', label: `Produtos (${products.length})` },
                { id: 'auctions', label: `Quem Dá Mais? (${auctions.length})` },
                { id: 'orders', label: `Pedidos (${orders.length})` },
              ] as { id: AdminTab; label: string }[]
            ).map((t) => (
              <button
                key={t.id}
                type="button"
                onClick={() => setTab(t.id)}
                className={`px-3.5 py-2 rounded-xl font-sans text-xs font-bold border transition-colors ${
                  tab === t.id
                    ? 'bg-[#FF7900] text-[#111111] border-[#FF7900]'
                    : 'bg-surface-secondary text-secondary border-theme hover:text-primary'
                }`}
              >
                {t.label}
              </button>
            ))}
          </div>
        </div>

        {/* OVERVIEW */}
        {tab === 'overview' && (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {[
              {
                label: 'Places Ativos',
                value: places.filter((p) => p.active).length,
                icon: LayoutGrid,
              },
              { label: 'Produtos Publicados', value: products.length, icon: Package },
              {
                label: 'Licitações Ativas',
                value: auctions.filter((a) => a.status === 'ACTIVE').length,
                icon: Gavel,
              },
              { label: 'Pedidos Registados', value: orders.length, icon: ShoppingBag },
            ].map((stat) => {
              const Icon = stat.icon;
              return (
                <div
                  key={stat.label}
                  className="p-5 rounded-2xl bg-surface border border-theme flex items-center justify-between"
                >
                  <div>
                    <p className="font-sans text-xs text-muted">{stat.label}</p>
                    <p className="font-sans text-3xl font-extrabold text-[#FF7900] tabular-nums mt-1">
                      {stat.value}
                    </p>
                  </div>
                  <div className="w-12 h-12 rounded-2xl bg-[#FF7900]/15 text-[#FF7900] flex items-center justify-center">
                    <Icon className="w-6 h-6" />
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {/* PLACES MANAGEMENT */}
        {tab === 'places' && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            <form
              onSubmit={handleAddPlace}
              className="lg:col-span-4 p-5 rounded-2xl bg-surface border border-theme space-y-4"
            >
              <h2 className="font-sans text-base font-bold text-primary flex items-center gap-2">
                <Plus className="w-4 h-4 text-[#FF7900]" />
                Criar Novo Place of Market
              </h2>
              <input
                type="text"
                required
                value={newPlaceName}
                onChange={(e) => setNewPlaceName(e.target.value)}
                placeholder="Nome (ex: Gaming Place)"
                className="w-full h-10 px-3 rounded-xl bg-surface-secondary border border-theme font-sans text-sm text-primary"
              />
              <input
                type="text"
                required
                value={newPlaceTagline}
                onChange={(e) => setNewPlaceTagline(e.target.value)}
                placeholder="Descrição curta para compradores"
                className="w-full h-10 px-3 rounded-xl bg-surface-secondary border border-theme font-sans text-sm text-primary"
              />
              <input
                type="text"
                value={newPlaceSellTagline}
                onChange={(e) => setNewPlaceSellTagline(e.target.value)}
                placeholder="Chamada para vendedores (Opcional)"
                className="w-full h-10 px-3 rounded-xl bg-surface-secondary border border-theme font-sans text-sm text-primary"
              />
              <button type="submit" className="btn-accent w-full min-h-[42px] rounded-xl text-sm">
                Adicionar Place
              </button>
            </form>

            <div className="lg:col-span-8 space-y-3">
              {places.map((pl) => (
                <div
                  key={pl.slug}
                  className="p-4 rounded-2xl bg-surface border border-theme flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                >
                  <div>
                    <div className="flex items-center gap-2">
                      <h3 className="font-sans text-base font-bold text-primary">{pl.name}</h3>
                      <span
                        className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                          pl.active
                            ? 'bg-emerald-500/15 text-emerald-400'
                            : 'bg-red-500/15 text-red-400'
                        }`}
                      >
                        {pl.active ? 'Ativo' : 'Desativado'}
                      </span>
                    </div>
                    <p className="font-sans text-xs text-secondary mt-0.5">{pl.tagline}</p>
                  </div>

                  <button
                    type="button"
                    onClick={() => togglePlaceActive(pl.slug)}
                    className="h-9 px-3.5 rounded-xl bg-surface-secondary border border-theme hover:border-[#FF7900] font-sans text-xs font-bold text-primary inline-flex items-center gap-1.5 self-start sm:self-center"
                  >
                    <Power className="w-3.5 h-3.5 text-[#FF7900]" />
                    {pl.active ? 'Desativar' : 'Ativar'}
                  </button>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* PRODUCTS MODERATION */}
        {tab === 'products' && (
          <div className="space-y-3">
            {products.map((prod) => (
              <div
                key={prod.id}
                className="p-4 rounded-2xl bg-surface border border-theme flex flex-col sm:flex-row sm:items-center justify-between gap-3"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <OptimizedImage
                    src={prod.images[0]}
                    alt={prod.title}
                    width={56}
                    height={56}
                    sizes="56px"
                    className="w-14 h-14 rounded-xl object-cover shrink-0"
                  />
                  <div className="min-w-0">
                    <div className="flex items-center gap-2 min-w-0">
                      <h3 className="font-sans text-sm font-bold text-primary truncate">
                        {prod.title}
                      </h3>
                      {(prod.active === false ||
                        (prod.status &&
                          prod.status !== 'published' &&
                          prod.status !== 'approved')) && (
                        <span className="px-1.5 py-0.5 rounded bg-amber-500/15 text-amber-400 font-sans text-[10px] font-bold shrink-0">
                          {prod.status || 'inativo'}
                        </span>
                      )}
                    </div>
                    <p className="font-sans text-xs text-secondary">
                      {prod.sellerName} •{' '}
                      <strong className="text-[#FF7900] tabular-nums">
                        {prod.price.toLocaleString('pt-AO')} Kz
                      </strong>{' '}
                      • Stock: {prod.stock}
                    </p>
                  </div>
                </div>
                {confirmDeleteId === prod.id ? (
                  <div className="flex items-center gap-2 self-start sm:self-center">
                    <button
                      type="button"
                      onClick={() => {
                        void deleteProduct(prod.id);
                        setConfirmDeleteId(null);
                      }}
                      className="h-9 px-3.5 rounded-xl bg-red-600 font-sans text-xs font-bold text-white inline-flex items-center gap-1.5"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      Confirmar
                    </button>
                    <button
                      type="button"
                      onClick={() => setConfirmDeleteId(null)}
                      className="h-9 px-3 rounded-xl bg-surface-secondary border border-theme font-sans text-xs font-bold text-primary"
                    >
                      Cancelar
                    </button>
                  </div>
                ) : (
                  <button
                    type="button"
                    onClick={() => setConfirmDeleteId(prod.id)}
                    className="h-9 px-3.5 rounded-xl bg-red-500/10 border border-red-500/30 font-sans text-xs font-bold text-red-400 inline-flex items-center gap-1.5 self-start sm:self-center"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    Remover
                  </button>
                )}
              </div>
            ))}
          </div>
        )}

        {/* AUCTIONS MANAGEMENT */}
        {tab === 'auctions' && (
          <div className="space-y-3">
            <div className="flex justify-end">
              <button
                type="button"
                onClick={() => setCurrentView('auctions')}
                className="btn-accent px-4 py-2 rounded-xl text-xs"
              >
                Ir para Criar Licitação em Quem Dá Mais?
              </button>
            </div>
            {auctions.map((auc) => (
              <div
                key={auc.id}
                className="p-4 rounded-2xl bg-surface border border-theme flex flex-col md:flex-row md:items-center justify-between gap-4"
              >
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <span className="px-2 py-0.5 rounded bg-[#FF7900]/15 text-[#FF7900] font-sans text-[11px] font-bold">
                      {auc.status}
                    </span>
                    <h3 className="font-sans text-sm font-bold text-primary truncate">
                      {auc.title}
                    </h3>
                  </div>
                  <p className="font-sans text-xs text-secondary mt-1 tabular-nums">
                    Oferta atual: {auc.currentBid.toLocaleString('pt-AO')} Kz • {auc.bidsCount} ofertas
                  </p>
                </div>

                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      setSelectedAuctionId(auc.id);
                      setCurrentView('auctions');
                    }}
                    className="h-9 px-3 rounded-xl bg-surface-secondary border border-theme text-xs font-bold text-primary"
                  >
                    Abrir
                  </button>
                  <button
                    type="button"
                    onClick={() => updateAuctionStatus(auc.id, 'ACTIVE')}
                    className="h-9 px-3 rounded-xl bg-surface-secondary border border-theme text-xs font-bold text-emerald-400 inline-flex items-center gap-1"
                  >
                    <PlayCircle className="w-3.5 h-3.5" />
                    Ativar
                  </button>
                  <button
                    type="button"
                    onClick={() => updateAuctionStatus(auc.id, 'SUSPENDED')}
                    className="h-9 px-3 rounded-xl bg-surface-secondary border border-theme text-xs font-bold text-amber-400 inline-flex items-center gap-1"
                  >
                    <PauseCircle className="w-3.5 h-3.5" />
                    Suspender
                  </button>
                  <button
                    type="button"
                    onClick={() => updateAuctionStatus(auc.id, 'CANCELLED')}
                    className="h-9 px-3 rounded-xl bg-surface-secondary border border-theme text-xs font-bold text-red-400 inline-flex items-center gap-1"
                  >
                    <Ban className="w-3.5 h-3.5" />
                    Cancelar
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}

        {/* ORDERS MANAGEMENT */}
        {tab === 'orders' && (
          <div className="space-y-4">
            {orders.map((ord) => (
              <div
                key={ord.id}
                className="p-4 sm:p-5 rounded-2xl bg-surface border border-theme space-y-3"
              >
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-theme pb-2.5">
                  <div>
                    <p className="font-sans text-sm font-bold text-primary">
                      {ord.id} — {ord.customerName}
                    </p>
                    <p className="font-sans text-xs text-muted">{ord.phone}</p>
                  </div>
                  <span className="font-sans text-sm font-extrabold text-[#FF7900] tabular-nums">
                    {ord.totalAmount.toLocaleString('pt-AO')} Kz
                  </span>
                </div>

                {ord.subOrders.map((sub) => (
                  <div
                    key={sub.sellerId}
                    className="flex flex-wrap items-center justify-between gap-3 text-xs font-sans"
                  >
                    <span className="text-secondary">
                      Vendedor: <strong className="text-primary">{sub.sellerName}</strong>
                    </span>
                    <select
                      value={sub.status}
                      onChange={(e) =>
                        updateOrderStatus(ord.id, sub.sellerId, e.target.value as OrderStatus)
                      }
                      className="h-8 px-2.5 rounded-lg bg-surface-secondary border border-theme text-xs font-bold text-primary"
                    >
                      <option value="aguardando-pagamento">Aguardando Pagamento</option>
                      <option value="pago">Pago</option>
                      <option value="em-preparacao">Em Preparação</option>
                      <option value="enviado">Enviado</option>
                      <option value="entregue">Entregue</option>
                      <option value="cancelado">Cancelado</option>
                    </select>
                  </div>
                ))}
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};

import React, { useState, useEffect } from 'react';
import { useApp } from '../context/AppContext';
import { OrderStatus } from '../types';
import { AdminTeamView } from './AdminTeamView';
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
  LogOut,
} from 'lucide-react';

type AdminTab = 'overview' | 'places' | 'products' | 'auctions' | 'orders' | 'team';

export const AdminView: React.FC = () => {
  const {
    userRole,
    currentUser,
    loginWithEmail,
    logoutUser,
    addProduct,
    showToast,
    places,
    addPlace,
    togglePlaceActive,
    products,
    refreshProducts,
    deleteProduct,
    auctions,
    createAuction,
    updateAuctionStatus,
    orders,
    updateOrderStatus,
  } = useApp();

  const [tab, setTab] = useState<AdminTab>('overview');
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [adminEmail, setAdminEmail] = useState('');
  const [adminPassword, setAdminPassword] = useState('');
  const [loginError, setLoginError] = useState('');
  const [isLoggingIn, setIsLoggingIn] = useState(false);
  const [newProductTitle, setNewProductTitle] = useState('');
  const [newProductPrice, setNewProductPrice] = useState('');
  const [newProductStock, setNewProductStock] = useState('1');
  const [newProductPlace, setNewProductPlace] = useState('tech-place');
  const [newProductCategory, setNewProductCategory] = useState('Geral');
  const [isCreatingProduct, setIsCreatingProduct] = useState(false);
  const [newAuctionProductId, setNewAuctionProductId] = useState('');
  const [newAuctionTitle, setNewAuctionTitle] = useState('');
  const [newAuctionDescription, setNewAuctionDescription] = useState('');
  const [newAuctionCategory, setNewAuctionCategory] = useState('Tecnologia');
  const [newAuctionPlaceSlug, setNewAuctionPlaceSlug] = useState(
    () => places.find((place) => place.slug === 'tech-place')?.slug || places[0]?.slug || 'market-finds'
  );
  const [newAuctionStartingPrice, setNewAuctionStartingPrice] = useState('100000');
  const [newAuctionMinIncrement, setNewAuctionMinIncrement] = useState('5000');
  const [newAuctionReservePrice, setNewAuctionReservePrice] = useState('');
  const [newAuctionDurationHours, setNewAuctionDurationHours] = useState('48');
  const [newAuctionPaymentHours, setNewAuctionPaymentHours] = useState('48');
  const [isCreatingAuction, setIsCreatingAuction] = useState(false);

  useEffect(() => {
    if (userRole === 'admin' && (tab === 'overview' || tab === 'products')) {
      void refreshProducts();
    }
  }, [userRole, tab, refreshProducts]);

  // New Place Form
  const [newPlaceName, setNewPlaceName] = useState('');
  const [newPlaceTagline, setNewPlaceTagline] = useState('');
  const [newPlaceSellTagline, setNewPlaceSellTagline] = useState('');

  const isPlatformOwner = Boolean(currentUser.isPlatformOwner);
  const hasPermission = (permission: string) =>
    isPlatformOwner || Boolean(currentUser.adminPermissions?.includes(permission));
  const canViewArea = (viewPermission: string, managePermission: string) =>
    hasPermission(viewPermission) || hasPermission(managePermission);

  const availableTabs: { id: AdminTab; label: string }[] = [
    { id: 'overview', label: 'Resumo' },
    ...(canViewArea('places.view', 'places.manage') ? [{ id: 'places' as const, label: 'Places (' + places.length + ')' }] : []),
    ...(canViewArea('products.view', 'products.manage') ? [{ id: 'products' as const, label: 'Produtos (' + products.length + ')' }] : []),
    ...(canViewArea('auctions.view', 'auctions.manage') ? [{ id: 'auctions' as const, label: 'Quem Dá Mais? (' + auctions.length + ')' }] : []),
    ...(canViewArea('orders.view', 'orders.manage') ? [{ id: 'orders' as const, label: 'Pedidos (' + orders.length + ')' }] : []),
    ...(isPlatformOwner ? [{ id: 'team' as const, label: 'Equipa ADM' }] : []),
  ];

  useEffect(() => {
    if (!availableTabs.some((item) => item.id === tab)) {
      setTab(availableTabs[0]?.id || 'overview');
    }
  }, [tab, currentUser.adminPermissions, currentUser.isPlatformOwner]);

  if (userRole !== 'admin') {
    const isAuthenticated = currentUser.isAuthenticated;
    const handleAdminLogin = async (event: React.FormEvent) => {
      event.preventDefault();
      setLoginError('');
      setIsLoggingIn(true);
      const result = await loginWithEmail(adminEmail, adminPassword);
      setIsLoggingIn(false);
      if (!result.success) setLoginError('Credenciais inválidas ou conta sem acesso administrativo.');
    };
    return (
      <div className="min-h-screen bg-app text-primary flex items-center justify-center px-4 py-12">
        <form onSubmit={handleAdminLogin} className="w-full max-w-md rounded-2xl border border-theme bg-surface p-7 space-y-5 shadow-xl">
          <div className="text-center space-y-2">
            <Shield className="w-12 h-12 text-[#FF7900] mx-auto" />
            <p className="text-xs font-bold tracking-widest text-[#FF7900]">JAMAICAPLACE ADM</p>
            <h1 className="font-sans text-2xl font-extrabold text-primary">Acesso administrativo</h1>
            <p className="font-sans text-sm text-secondary">Entrada exclusiva para contas administrativas autorizadas.</p>
          </div>
          {isAuthenticated ? (
            <div className="space-y-4 text-center">
              <p className="text-sm text-secondary">Esta conta não tem autorização para utilizar o painel administrativo.</p>
              <button type="button" onClick={logoutUser} className="w-full min-h-11 rounded-xl border border-theme bg-surface-secondary text-sm font-bold">Terminar sessão</button>
            </div>
          ) : (
            <>
              <label className="block space-y-1.5">
                <span className="text-xs font-bold text-secondary">Email administrativo</span>
                <input type="email" required autoComplete="username" value={adminEmail} onChange={(event) => setAdminEmail(event.target.value)} className="w-full h-11 px-3 rounded-xl bg-surface-secondary border border-theme text-primary" />
              </label>
              <label className="block space-y-1.5">
                <span className="text-xs font-bold text-secondary">Palavra-passe</span>
                <input type="password" required autoComplete="current-password" value={adminPassword} onChange={(event) => setAdminPassword(event.target.value)} className="w-full h-11 px-3 rounded-xl bg-surface-secondary border border-theme text-primary" />
              </label>
              {loginError && <p role="alert" className="text-sm text-red-400">{loginError}</p>}
              <button type="submit" disabled={isLoggingIn} className="btn-accent w-full min-h-11 rounded-xl text-sm font-bold">{isLoggingIn ? 'A validar...' : 'Entrar no ADM'}</button>
            </>
          )}
        </form>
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

  const handleAuctionProductSelect = (productId: string) => {
    setNewAuctionProductId(productId);
    const linked = products.find((product) => product.id === productId);
    if (!linked) return;
    setNewAuctionTitle(linked.title);
    setNewAuctionDescription(linked.description);
    setNewAuctionPlaceSlug(linked.placeSlug);
    setNewAuctionCategory(linked.category || 'Outras');
    setNewAuctionStartingPrice(String(Math.max(1000, Math.round(linked.price * 0.6))));
  };

  const handleCreateAuction = async (event: React.FormEvent) => {
    event.preventDefault();
    const startingPrice = Number(newAuctionStartingPrice);
    const minIncrement = Number(newAuctionMinIncrement);
    const durationHours = Number(newAuctionDurationHours);
    const paymentHours = Number(newAuctionPaymentHours);

    if (newAuctionTitle.trim().length < 3 || newAuctionDescription.trim().length < 5) {
      showToast('Indica um título e uma descrição válidos para a licitação.');
      return;
    }
    if (!Number.isFinite(startingPrice) || startingPrice < 1000 ||
        !Number.isFinite(minIncrement) || minIncrement < 500 ||
        !Number.isFinite(durationHours) || durationHours < 1 ||
        !Number.isFinite(paymentHours) || paymentHours < 1) {
      showToast('Verifica os valores mínimos, a duração e o prazo de pagamento.');
      return;
    }

    const linked = products.find((product) => product.id === newAuctionProductId);
    const now = Date.now();
    setIsCreatingAuction(true);
    const result = await createAuction({
      title: newAuctionTitle.trim(),
      description: newAuctionDescription.trim(),
      category: newAuctionCategory,
      placeSlug: newAuctionPlaceSlug,
      images: linked?.images?.length
        ? linked.images
        : ['/src/assets/images/jam_hero_market_1796720486008.jpg'],
      startingPrice,
      minIncrement,
      reservePrice: newAuctionReservePrice.trim() ? Number(newAuctionReservePrice) : undefined,
      startTime: new Date(now).toISOString(),
      endTime: new Date(now + durationHours * 3600000).toISOString(),
      status: 'ACTIVE',
      paymentDeadlineHours: paymentHours,
    });
    setIsCreatingAuction(false);

    if (result.success) {
      setNewAuctionProductId('');
      setNewAuctionTitle('');
      setNewAuctionDescription('');
      setNewAuctionCategory('Tecnologia');
      setNewAuctionStartingPrice('100000');
      setNewAuctionMinIncrement('5000');
      setNewAuctionReservePrice('');
      setNewAuctionDurationHours('48');
      setNewAuctionPaymentHours('48');
    }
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

          <div className="flex flex-wrap items-center gap-2">
            <span className="text-xs text-secondary mr-2">{currentUser.email}</span>
            {currentUser.adminJobTitle && <span className="text-[11px] text-[#FF7900] font-semibold">{currentUser.adminJobTitle}</span>}
            <a href="https://jamaicaplace.rg-vando.workers.dev/" className="h-9 px-3 rounded-xl border border-theme bg-surface-secondary text-xs font-bold inline-flex items-center">Plataforma pública</a>
            <button type="button" onClick={logoutUser} className="h-9 px-3 rounded-xl border border-theme bg-surface-secondary text-xs font-bold inline-flex items-center gap-1.5"><LogOut className="w-3.5 h-3.5" />Sair</button>
            {availableTabs.map((t) => (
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
                permission: 'places.view',
              },
              { label: 'Produtos Publicados', value: products.length, icon: Package, permission: 'products.view' },
              {
                label: 'Licitações Ativas',
                value: auctions.filter((a) => a.status === 'ACTIVE').length,
                icon: Gavel,
                permission: 'auctions.view',
              },
              { label: 'Pedidos Registados', value: orders.length, icon: ShoppingBag, permission: 'orders.view' },
            ].filter((stat) => !('permission' in stat) || hasPermission(stat.permission)).map((stat) => {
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
        {tab === 'places' && canViewArea('places.view', 'places.manage') && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            {hasPermission('places.manage') && <form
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
            </form>}

            <div className={hasPermission('places.manage') ? 'lg:col-span-8 space-y-3' : 'lg:col-span-12 space-y-3'}>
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

                  {hasPermission('places.manage') && <button
                    type="button"
                    onClick={() => togglePlaceActive(pl.slug)}
                    className="h-9 px-3.5 rounded-xl bg-surface-secondary border border-theme hover:border-[#FF7900] font-sans text-xs font-bold text-primary inline-flex items-center gap-1.5 self-start sm:self-center"
                  >
                    <Power className="w-3.5 h-3.5 text-[#FF7900]" />
                    {pl.active ? 'Desativar' : 'Ativar'}
                  </button>}
                </div>
              ))}
            </div>
          </div>
        )}

        {/* PRODUCTS MODERATION */}
        {tab === 'products' && canViewArea('products.view', 'products.manage') && (
          <div className="space-y-4">
            {hasPermission('products.manage') && <form onSubmit={async (event) => {
              event.preventDefault();
              if (!newProductTitle.trim() || Number(newProductPrice) <= 0) return;
              setIsCreatingProduct(true);
              const result = await addProduct({
                title: newProductTitle.trim(), description: 'Produto oficial JamaicaPlace.',
                price: Number(newProductPrice), category: newProductCategory, placeSlug: newProductPlace,
                condition: 'novo', images: [], stock: Math.max(1, Number(newProductStock) || 1),
                sellerId: currentUser.id, sellerName: 'JamaicaPlace Oficial', isOfficial: true,
                location: 'Luanda', deliveryMethod: 'jamaicaplace', status: 'published', active: true,
              });
              setIsCreatingProduct(false);
              if (result.success) { setNewProductTitle(''); setNewProductPrice(''); setNewProductStock('1'); showToast('Venda oficial criada.'); }
            }} className="rounded-2xl border border-theme bg-surface p-5 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
              <div className="sm:col-span-2 lg:col-span-2">
                <label className="block text-xs font-bold text-secondary mb-1">Nome do produto</label>
                <input required minLength={3} maxLength={180} value={newProductTitle} onChange={(event) => setNewProductTitle(event.target.value)} className="w-full h-10 px-3 rounded-xl bg-surface-secondary border border-theme text-sm text-primary" />
              </div>
              <div>
                <label className="block text-xs font-bold text-secondary mb-1">Preço (Kz)</label>
                <input required type="number" min="1" value={newProductPrice} onChange={(event) => setNewProductPrice(event.target.value)} className="w-full h-10 px-3 rounded-xl bg-surface-secondary border border-theme text-sm text-primary" />
              </div>
              <div>
                <label className="block text-xs font-bold text-secondary mb-1">Stock</label>
                <input required type="number" min="1" value={newProductStock} onChange={(event) => setNewProductStock(event.target.value)} className="w-full h-10 px-3 rounded-xl bg-surface-secondary border border-theme text-sm text-primary" />
              </div>
              <div>
                <label className="block text-xs font-bold text-secondary mb-1">Place</label>
                <select value={newProductPlace} onChange={(event) => setNewProductPlace(event.target.value)} className="w-full h-10 px-3 rounded-xl bg-surface-secondary border border-theme text-sm text-primary">{places.filter((place) => place.active).map((place) => <option key={place.slug} value={place.slug}>{place.name}</option>)}</select>
              </div>
              <div>
                <label className="block text-xs font-bold text-secondary mb-1">Categoria</label>
                <input value={newProductCategory} onChange={(event) => setNewProductCategory(event.target.value)} className="w-full h-10 px-3 rounded-xl bg-surface-secondary border border-theme text-sm text-primary" />
              </div>
              <div className="sm:col-span-2 lg:col-span-4 flex items-end">
                <button type="submit" disabled={isCreatingProduct} className="btn-accent min-h-10 px-5 rounded-xl text-sm font-bold">{isCreatingProduct ? 'A publicar...' : 'Criar venda oficial'}</button>
              </div>
            </form>}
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
                {hasPermission('products.manage') && (confirmDeleteId === prod.id ? (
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
                ))}
              </div>
            ))}
            </div>
          </div>
        )}

        {/* AUCTIONS MANAGEMENT */}
        {tab === 'auctions' && canViewArea('auctions.view', 'auctions.manage') && (
          <div className="space-y-4">
            {hasPermission('auctions.manage') && <form onSubmit={handleCreateAuction} className="p-5 rounded-2xl bg-surface border border-theme space-y-4">
              <div>
                <h2 className="font-sans text-base font-bold text-primary flex items-center gap-2">
                  <Plus className="w-4 h-4 text-[#FF7900]" />
                  Criar nova licitação
                </h2>
                <p className="font-sans text-xs text-secondary mt-1">
                  Publica artigos oficiais em «Quem Dá Mais?». Apenas a administração pode criar e gerir licitações.
                </p>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-3">
                <label className="block space-y-1">
                  <span className="text-xs font-bold text-secondary">Associar produto existente (opcional)</span>
                  <select value={newAuctionProductId} onChange={(event) => handleAuctionProductSelect(event.target.value)} className="w-full h-10 px-3 rounded-xl bg-surface-secondary border border-theme text-sm text-primary">
                    <option value="">Criar artigo personalizado</option>
                    {products.map((product) => <option key={product.id} value={product.id}>{product.title}</option>)}
                  </select>
                </label>

                <label className="block space-y-1">
                  <span className="text-xs font-bold text-secondary">Nome da licitação</span>
                  <input required minLength={3} maxLength={180} value={newAuctionTitle} onChange={(event) => setNewAuctionTitle(event.target.value)} placeholder="Ex.: Smartphone premium" className="w-full h-10 px-3 rounded-xl bg-surface-secondary border border-theme text-sm text-primary" />
                </label>

                <label className="block space-y-1 md:col-span-2 xl:col-span-1">
                  <span className="text-xs font-bold text-secondary">Categoria</span>
                  <select value={newAuctionCategory} onChange={(event) => setNewAuctionCategory(event.target.value)} className="w-full h-10 px-3 rounded-xl bg-surface-secondary border border-theme text-sm text-primary">
                    {['Tecnologia', 'Moda', 'Casa', 'Automóveis', 'Beleza', 'Desporto', 'Outras'].map((category) => <option key={category} value={category}>{category}</option>)}
                  </select>
                </label>

                <label className="block space-y-1 md:col-span-2 xl:col-span-3">
                  <span className="text-xs font-bold text-secondary">Descrição</span>
                  <textarea required minLength={5} maxLength={2000} rows={3} value={newAuctionDescription} onChange={(event) => setNewAuctionDescription(event.target.value)} placeholder="Descreve o artigo e as suas condições." className="w-full p-3 rounded-xl bg-surface-secondary border border-theme text-sm text-primary resize-y" />
                </label>

                <label className="block space-y-1">
                  <span className="text-xs font-bold text-secondary">Place associado</span>
                  <select required value={newAuctionPlaceSlug} onChange={(event) => setNewAuctionPlaceSlug(event.target.value)} className="w-full h-10 px-3 rounded-xl bg-surface-secondary border border-theme text-sm text-primary">
                    {places.map((place) => <option key={place.slug} value={place.slug}>{place.name}</option>)}
                  </select>
                </label>

                <label className="block space-y-1">
                  <span className="text-xs font-bold text-secondary">Preço inicial (Kz)</span>
                  <input required type="number" min={1000} step={1} value={newAuctionStartingPrice} onChange={(event) => setNewAuctionStartingPrice(event.target.value)} className="w-full h-10 px-3 rounded-xl bg-surface-secondary border border-theme text-sm text-primary" />
                </label>

                <label className="block space-y-1">
                  <span className="text-xs font-bold text-secondary">Incremento mínimo (Kz)</span>
                  <input required type="number" min={500} step={1} value={newAuctionMinIncrement} onChange={(event) => setNewAuctionMinIncrement(event.target.value)} className="w-full h-10 px-3 rounded-xl bg-surface-secondary border border-theme text-sm text-primary" />
                </label>

                <label className="block space-y-1">
                  <span className="text-xs font-bold text-secondary">Preço de reserva (opcional)</span>
                  <input type="number" min={1000} step={1} value={newAuctionReservePrice} onChange={(event) => setNewAuctionReservePrice(event.target.value)} className="w-full h-10 px-3 rounded-xl bg-surface-secondary border border-theme text-sm text-primary" />
                </label>

                <label className="block space-y-1">
                  <span className="text-xs font-bold text-secondary">Duração (horas)</span>
                  <input required type="number" min={1} max={720} value={newAuctionDurationHours} onChange={(event) => setNewAuctionDurationHours(event.target.value)} className="w-full h-10 px-3 rounded-xl bg-surface-secondary border border-theme text-sm text-primary" />
                </label>

                <label className="block space-y-1">
                  <span className="text-xs font-bold text-secondary">Prazo para pagamento (horas)</span>
                  <input required type="number" min={1} max={720} value={newAuctionPaymentHours} onChange={(event) => setNewAuctionPaymentHours(event.target.value)} className="w-full h-10 px-3 rounded-xl bg-surface-secondary border border-theme text-sm text-primary" />
                </label>
              </div>

              <div className="flex justify-end">
                <button type="submit" disabled={isCreatingAuction} className="btn-accent min-h-10 px-5 rounded-xl text-sm font-bold inline-flex items-center gap-2">
                  <Plus className="w-4 h-4" />
                  {isCreatingAuction ? 'A criar licitação...' : 'Publicar licitação'}
                </button>
              </div>
            </form>}

            <div className="space-y-3">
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

                {hasPermission('auctions.manage') && <div className="flex flex-wrap gap-2">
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
                </div>}
              </div>
            ))}
            {auctions.length === 0 && (
              <div className="p-6 rounded-2xl bg-surface border border-theme text-center text-sm text-secondary">
                Ainda não existem licitações registadas.
              </div>
            )}
            </div>
          </div>
        )}

        {/* ORDERS MANAGEMENT */}
        {tab === 'orders' && canViewArea('orders.view', 'orders.manage') && (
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
                    {hasPermission('orders.manage') ? <select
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
                    </select> : <span className="text-xs text-secondary">{sub.status}</span>}
                  </div>
                ))}
              </div>
            ))}
          </div>
        )}

        {tab === 'team' && isPlatformOwner && <AdminTeamView />}
      </div>
    </div>
  );
};

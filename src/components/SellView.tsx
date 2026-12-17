import React, { useState, useMemo } from 'react';
import { useApp } from '../context/AppContext';
import { OrderStatus, Product, ProductCondition } from '../types';
import { OptimizedImage } from './OptimizedImage';
import { compressUploadedImage } from '../utils/imageCompression';
import {
  Store,
  PlusCircle,
  Package,
  Truck,
  ArrowLeft,
  ArrowRight,
  Upload,
  Edit3,
  Trash2,
  X,
  CheckCircle2,
  MessageSquare,
} from 'lucide-react';
import { AnimatePresence, m } from 'motion/react';

type SellTab = 'places' | 'publish' | 'my-products' | 'orders';
const MAX_UPLOAD_SIZE_BYTES = 2 * 1024 * 1024;

const PRESET_IMAGES = [
  { label: 'Tech / Eletrónica', url: '/src/assets/images/jam_tech_place_1796720484217.jpg' },
  { label: 'Moda / Vestuário', url: '/src/assets/images/jam_fashion_place_1796720486358.jpg' },
  { label: 'Casa / Mercado Geral', url: '/src/assets/images/jam_hero_market_1796720486008.jpg' },
];

export const SellView: React.FC = () => {
  const {
    places,
    sellTargetPlace,
    setSellTargetPlace,
    products,
    orders,
    currentUser,
    activateSellerAccount,
    addProduct,
    updateProduct,
    deleteProduct,
    updateOrderStatus,
    setCurrentView,
    showToast,
    openAuthModal,
    totalUnreadMessages,
  } = useApp();

  const [activeTab, setActiveTab] = useState<SellTab>(
    sellTargetPlace ? 'publish' : 'places'
  );
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  // Seller activation form
  const [storeNameInput, setStoreNameInput] = useState(currentUser.storeName || '');
  const [storeLocationInput, setStoreLocationInput] = useState(
    currentUser.storeLocation || 'Luanda'
  );

  // Publish / Edit Form
  const activePlaces = useMemo(
    () => places.filter((p) => p.active).sort((a, b) => a.order - b.order),
    [places]
  );

  const selectedPlaceObj = useMemo(
    () => activePlaces.find((p) => p.slug === (sellTargetPlace || 'tech-place')) || activePlaces[0],
    [activePlaces, sellTargetPlace]
  );

  const [editingProduct, setEditingProduct] = useState<Product | null>(null);
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [price, setPrice] = useState('');
  const [originalPrice, setOriginalPrice] = useState('');
  const [stock, setStock] = useState('5');
  const [condition, setCondition] = useState<ProductCondition>('novo');
  const [category, setCategory] = useState('');
  const [location, setLocation] = useState(currentUser.storeLocation || 'Luanda');
  const [deliveryMethod, setDeliveryMethod] = useState<'jamaicaplace' | 'seller-managed'>(
    'jamaicaplace'
  );
  const [imageUrl, setImageUrl] = useState(PRESET_IMAGES[0].url);
  const [isPublishing, setIsPublishing] = useState(false);

  const mySellerId = currentUser.role === 'admin' ? 'seller-official' : currentUser.id;
  const myProducts = useMemo(
    () =>
      products.filter(
        (p) =>
          p.sellerId === mySellerId ||
          (currentUser.storeName && p.sellerName === currentUser.storeName)
      ),
    [products, mySellerId, currentUser.storeName]
  );

  const myOrders = useMemo(
    () =>
      orders.filter((ord) =>
        ord.subOrders.some(
          (sub) =>
            sub.sellerId === mySellerId ||
            (currentUser.storeName && sub.sellerName === currentUser.storeName)
        )
      ),
    [orders, mySellerId, currentUser.storeName]
  );

  const handleChooseSellPlace = (slug: string) => {
    setSellTargetPlace(slug);
    const placeObj = activePlaces.find((p) => p.slug === slug);
    setCategory(placeObj?.categoryList[0] || '');
    setImageUrl(placeObj?.bannerImage || PRESET_IMAGES[0].url);
    setActiveTab('publish');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      showToast('Selecione apenas um ficheiro de imagem válido.');
      return;
    }
    if (file.size > MAX_UPLOAD_SIZE_BYTES) {
      showToast('A imagem excede 2 MB. Escolha uma imagem mais leve.');
      return;
    }
    try {
      const compressed = await compressUploadedImage(file, 960, 0.8);
      setImageUrl(compressed);
    } catch {
      const reader = new FileReader();
      reader.onload = () => {
        if (typeof reader.result === 'string') {
          setImageUrl(reader.result);
        }
      };
      reader.onerror = () => {
        showToast('Não foi possível ler a imagem selecionada.');
      };
      reader.readAsDataURL(file);
    }
  };

  const handlePublish = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isPublishing) return;
    const targetSlug = sellTargetPlace || selectedPlaceObj?.slug || 'tech-place';
    const targetCategory = category || selectedPlaceObj?.categoryList[0] || 'Geral';

    setIsPublishing(true);
    try {
      const result = await addProduct({
        title: title.trim(),
        description: description.trim(),
        price: Math.max(100, Number(price) || 1000),
        originalPrice: originalPrice ? Number(originalPrice) : undefined,
        category: targetCategory,
        placeSlug: targetSlug,
        condition,
        images: [imageUrl],
        stock: Math.max(1, Number(stock) || 1),
        sellerId: mySellerId,
        sellerName: currentUser.storeName || currentUser.name,
        isOfficial: currentUser.role === 'admin',
        location: location.trim() || 'Luanda',
        deliveryMethod,
        status: 'published',
        active: true,
      });

      if (result.success) {
        setTitle('');
        setDescription('');
        setPrice('');
        setOriginalPrice('');
        setStock('5');
        setActiveTab('my-products');
      }
    } finally {
      setIsPublishing(false);
    }
  };

  const handleSaveEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingProduct) return;
    const result = await updateProduct(editingProduct);
    if (result.success) {
      setEditingProduct(null);
    }
  };

  if (!currentUser.isAuthenticated) {
    return (
      <div className="bg-app text-primary py-14 px-4 text-center max-w-lg mx-auto space-y-4">
        <Store className="w-12 h-12 text-[#FF7900] mx-auto" />
        <h1 className="font-sans text-2xl font-extrabold text-primary">
          Crie uma conta para vender no Jamaicaplace
        </h1>
        <p className="font-sans text-sm text-secondary">
          Para publicar artigos, ativar a sua loja e gerir vendas precisa de estar registado ou iniciar sessão.
        </p>
        <div className="flex flex-wrap justify-center gap-3 pt-1">
          <button
            type="button"
            onClick={() =>
              openAuthModal('register', {
                type: 'navigate',
                targetView: 'sell',
                label: 'Publicar produtos e gerir loja em Vender',
              })
            }
            className="btn-accent px-5 py-2.5 rounded-xl text-sm"
          >
            Criar Conta / Entrar
          </button>
          <button
            type="button"
            onClick={() => setCurrentView('home')}
            className="px-5 py-2.5 rounded-xl bg-surface-secondary border border-theme font-sans text-sm font-bold text-primary"
          >
            Continuar como visitante
          </button>
        </div>
      </div>
    );
  }

  if (currentUser.role === 'admin') {
    return (
      <div className="bg-app text-primary min-h-[55vh] flex items-center justify-center px-4 py-12">
        <div className="max-w-md text-center space-y-3">
          <Store className="w-10 h-10 text-[#FF7900] mx-auto" />
          <h1 className="text-xl font-extrabold text-primary">Área reservada a vendedores</h1>
          <p className="text-sm text-secondary">Esta área destina-se apenas à publicação e gestão dos anúncios da própria loja.</p>
        </div>
      </div>
    );
  }

  return (
    <div className="bg-app text-primary py-8 sm:py-12 px-4 sm:px-6">
      <div className="max-w-7xl mx-auto space-y-8">
        {/* Header */}
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 border-b border-theme pb-6">
          <div className="space-y-2">
            <button
              type="button"
              onClick={() => setCurrentView('home')}
              className="inline-flex items-center gap-1.5 font-sans text-xs font-semibold text-[#FF7900] hover:underline"
            >
              <ArrowLeft className="w-4 h-4" />
              Voltar às 3 Portas
            </button>
            <h1 className="font-sans text-2xl sm:text-4xl font-extrabold text-primary">
              Vender no Jamaicaplace
            </h1>
            <p className="font-sans text-sm sm:text-base text-secondary">
              Escolhe o Place certo para o teu negócio ou gere os teus produtos e encomendas.
            </p>
          </div>

          {/* Navigation Tabs */}
          <div className="flex flex-wrap gap-2">
            {(
              [
                { id: 'places', label: 'Escolher Place', icon: Store },
                { id: 'publish', label: 'Publicar Produto', icon: PlusCircle },
                { id: 'my-products', label: `Meus Produtos (${myProducts.length})`, icon: Package },
                { id: 'orders', label: `Vendas (${myOrders.length})`, icon: Truck },
              ] as { id: SellTab; label: string; icon: typeof Store }[]
            ).map((t) => {
              const Icon = t.icon;
              const active = activeTab === t.id;
              return (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => setActiveTab(t.id)}
                  className={`px-3.5 py-2.5 rounded-xl font-sans text-xs font-bold inline-flex items-center gap-1.5 border transition-colors ${
                    active
                      ? 'bg-[#FF7900] text-[#111111] border-[#FF7900]'
                      : 'bg-surface-secondary text-secondary border-theme hover:text-primary'
                  }`}
                >
                  <Icon className="w-4 h-4" />
                  <span>{t.label}</span>
                </button>
              );
            })}
            <button
              type="button"
              onClick={() => setCurrentView('messages')}
              className="px-3.5 py-2.5 rounded-xl font-sans text-xs font-bold inline-flex items-center gap-1.5 border bg-surface-secondary text-primary border-theme hover:border-[#FF7900] transition-colors"
            >
              <MessageSquare className="w-4 h-4 text-[#FF7900]" />
              <span>Mensagens</span>
              {totalUnreadMessages > 0 && (
                <span className="px-1.5 py-0.5 rounded-full bg-[#FF7900] text-[#111111] text-[10px] font-extrabold tabular-nums">
                  {totalUnreadMessages}
                </span>
              )}
            </button>
          </div>
        </div>

        {/* 1. 7 PLACES SELL CARDS */}
        {activeTab === 'places' && (
          <section className="space-y-5">
            <div>
              <h2 className="font-sans text-xl font-bold text-primary">
                Onde queres vender hoje?
              </h2>
              <p className="font-sans text-sm text-secondary mt-1">
                Seleciona a categoria comercial para abrir o formulário pré-configurado.
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
              {activePlaces.map((place, idx) => (
                <m.div
                  key={place.slug}
                  initial={{ opacity: 0, y: 14 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.25, delay: idx * 0.04 }}
                  whileHover={{ y: -3 }}
                  onClick={() => handleChooseSellPlace(place.slug)}
                  className="group relative cursor-pointer rounded-2xl overflow-hidden border border-theme hover:border-[#FF7900] min-h-[240px] flex flex-col justify-end"
                >
                  <OptimizedImage
                    src={place.bannerImage}
                    alt={place.name}
                    sizes="(max-width: 639px) 92vw, (max-width: 1023px) 46vw, 400px"
                    className="absolute inset-0 w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-black via-black/65 to-black/15" />
                  <div className="relative z-10 p-5 space-y-2.5">
                    <span className="inline-block px-2.5 py-0.5 rounded-md bg-black/75 border border-white/15 font-sans text-[11px] font-bold text-[#FF7900]">
                      {place.name}
                    </span>
                    <h3 className="font-sans text-lg font-extrabold text-white">
                      {place.sellTagline}
                    </h3>
                    <span className="btn-accent inline-flex items-center gap-1.5 px-4 py-2 rounded-xl font-sans text-xs">
                      <span>Publicar em {place.name}</span>
                      <ArrowRight className="w-3.5 h-3.5" />
                    </span>
                  </div>
                </m.div>
              ))}
            </div>
          </section>
        )}

        {/* 2. PUBLISH PRODUCT (with Seller Activation Gate) */}
        {activeTab === 'publish' && (
          <section className="max-w-3xl mx-auto">
            {!currentUser.isSellerActive ? (
              <form
                onSubmit={async (e) => {
                  e.preventDefault();
                  if (!storeNameInput.trim()) return;
                  await activateSellerAccount(storeNameInput.trim(), storeLocationInput.trim() || 'Luanda');
                }}
                className="p-6 sm:p-8 rounded-2xl bg-surface border border-theme space-y-5"
              >
                <div className="space-y-1">
                  <span className="px-2.5 py-1 rounded-lg bg-[#FF7900]/15 text-[#FF7900] font-sans text-xs font-bold">
                    Ativação Rápida de Loja
                  </span>
                  <h2 className="font-sans text-xl font-extrabold text-primary pt-1">
                    Ativa a tua conta de vendedor no Jamaicaplace
                  </h2>
                  <p className="font-sans text-sm text-secondary">
                    Define o nome da tua loja e a cidade de operação para começares a publicar.
                  </p>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block font-sans text-xs font-bold text-secondary mb-1.5">
                      Nome da Loja *
                    </label>
                    <input
                      type="text"
                      required
                      value={storeNameInput}
                      onChange={(e) => setStoreNameInput(e.target.value)}
                      placeholder="Ex: Luanda Tech Store"
                      className="w-full h-11 px-3.5 rounded-xl bg-surface-secondary border border-theme font-sans text-sm text-primary"
                    />
                  </div>
                  <div>
                    <label className="block font-sans text-xs font-bold text-secondary mb-1.5">
                      Localização *
                    </label>
                    <input
                      type="text"
                      required
                      value={storeLocationInput}
                      onChange={(e) => setStoreLocationInput(e.target.value)}
                      placeholder="Ex: Luanda, Talatona"
                      className="w-full h-11 px-3.5 rounded-xl bg-surface-secondary border border-theme font-sans text-sm text-primary"
                    />
                  </div>
                </div>

                <button
                  type="submit"
                  className="btn-accent min-h-[46px] px-6 py-3 rounded-xl font-sans text-sm inline-flex items-center gap-2"
                >
                  <CheckCircle2 className="w-4 h-4" />
                  Ativar Conta de Vendedor
                </button>
              </form>
            ) : (
              <form
                onSubmit={handlePublish}
                className="p-5 sm:p-8 rounded-2xl bg-surface border border-theme space-y-5"
              >
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-theme pb-4">
                  <div>
                    <h2 className="font-sans text-xl font-extrabold text-primary">
                      Novo Anúncio em {selectedPlaceObj?.name}
                    </h2>
                    <p className="font-sans text-xs text-muted">
                      Loja ativa: {currentUser.storeName || currentUser.name}
                    </p>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block font-sans text-xs font-bold text-secondary mb-1.5">
                      Place of Market *
                    </label>
                    <select
                      value={selectedPlaceObj?.slug || 'tech-place'}
                      onChange={(e) => {
                        setSellTargetPlace(e.target.value);
                        const p = activePlaces.find((pl) => pl.slug === e.target.value);
                        if (p?.categoryList[0]) setCategory(p.categoryList[0]);
                      }}
                      className="w-full h-11 px-3 rounded-xl bg-surface-secondary border border-theme font-sans text-sm text-primary"
                    >
                      {activePlaces.map((p) => (
                        <option key={p.slug} value={p.slug}>
                          {p.name}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="block font-sans text-xs font-bold text-secondary mb-1.5">
                      Categoria *
                    </label>
                    <select
                      value={category || selectedPlaceObj?.categoryList[0] || ''}
                      onChange={(e) => setCategory(e.target.value)}
                      className="w-full h-11 px-3 rounded-xl bg-surface-secondary border border-theme font-sans text-sm text-primary"
                    >
                      {(selectedPlaceObj?.categoryList || ['Geral']).map((cat) => (
                        <option key={cat} value={cat}>
                          {cat}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                <div>
                  <label className="block font-sans text-xs font-bold text-secondary mb-1.5">
                    Título do Produto *
                  </label>
                  <input
                    type="text"
                    required
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                    placeholder="Ex: Auriculares Bluetooth Cancelamento de Ruído"
                    className="w-full h-11 px-3.5 rounded-xl bg-surface-secondary border border-theme font-sans text-sm text-primary"
                  />
                </div>

                <div>
                  <label className="block font-sans text-xs font-bold text-secondary mb-1.5">
                    Descrição Detalhada *
                  </label>
                  <textarea
                    rows={4}
                    required
                    value={description}
                    onChange={(e) => setDescription(e.target.value)}
                    placeholder="Especificações, estado, garantia e condições..."
                    className="w-full p-3.5 rounded-xl bg-surface-secondary border border-theme font-sans text-sm text-primary"
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                  <div>
                    <label className="block font-sans text-xs font-bold text-secondary mb-1.5">
                      Preço (Kz) *
                    </label>
                    <input
                      type="number"
                      required
                      min={100}
                      value={price}
                      onChange={(e) => setPrice(e.target.value)}
                      placeholder="45000"
                      className="w-full h-11 px-3.5 rounded-xl bg-surface-secondary border border-theme font-sans text-sm text-primary"
                    />
                  </div>
                  <div>
                    <label className="block font-sans text-xs font-bold text-secondary mb-1.5">
                      Preço Anterior (Opcional)
                    </label>
                    <input
                      type="number"
                      min={100}
                      value={originalPrice}
                      onChange={(e) => setOriginalPrice(e.target.value)}
                      placeholder="55000"
                      className="w-full h-11 px-3.5 rounded-xl bg-surface-secondary border border-theme font-sans text-sm text-primary"
                    />
                  </div>
                  <div>
                    <label className="block font-sans text-xs font-bold text-secondary mb-1.5">
                      Stock Disponível *
                    </label>
                    <input
                      type="number"
                      required
                      min={1}
                      value={stock}
                      onChange={(e) => setStock(e.target.value)}
                      className="w-full h-11 px-3.5 rounded-xl bg-surface-secondary border border-theme font-sans text-sm text-primary"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                  <div>
                    <label className="block font-sans text-xs font-bold text-secondary mb-1.5">
                      Estado
                    </label>
                    <select
                      value={condition}
                      onChange={(e) => setCondition(e.target.value as ProductCondition)}
                      className="w-full h-11 px-3 rounded-xl bg-surface-secondary border border-theme font-sans text-sm text-primary"
                    >
                      <option value="novo">Novo</option>
                      <option value="como-novo">Como novo</option>
                      <option value="bom-estado">Bom estado</option>
                    </select>
                  </div>
                  <div>
                    <label className="block font-sans text-xs font-bold text-secondary mb-1.5">
                      Localização
                    </label>
                    <input
                      type="text"
                      required
                      value={location}
                      onChange={(e) => setLocation(e.target.value)}
                      className="w-full h-11 px-3.5 rounded-xl bg-surface-secondary border border-theme font-sans text-sm text-primary"
                    />
                  </div>
                  <div>
                    <label className="block font-sans text-xs font-bold text-secondary mb-1.5">
                      Entrega
                    </label>
                    <select
                      value={deliveryMethod}
                      onChange={(e) =>
                        setDeliveryMethod(e.target.value as 'jamaicaplace' | 'seller-managed')
                      }
                      className="w-full h-11 px-3 rounded-xl bg-surface-secondary border border-theme font-sans text-sm text-primary"
                    >
                      <option value="jamaicaplace">Entrega Jamaicaplace</option>
                      <option value="seller-managed">Entrega pelo Vendedor</option>
                    </select>
                  </div>
                </div>

                {/* Image Picker / Upload */}
                <div className="space-y-3">
                  <label className="block font-sans text-xs font-bold text-secondary">
                    Fotografia do Produto
                  </label>
                  <div className="flex flex-wrap items-center gap-3">
                    <OptimizedImage
                      src={imageUrl}
                      alt="Pré-visualização"
                      width={80}
                      height={80}
                      sizes="80px"
                      className="w-20 h-20 rounded-xl object-cover border border-theme"
                    />
                    <label className="cursor-pointer h-10 px-4 rounded-xl bg-surface-secondary border border-theme hover:border-[#FF7900] font-sans text-xs font-bold text-primary inline-flex items-center gap-2">
                      <Upload className="w-4 h-4 text-[#FF7900]" />
                      Carregar Imagem
                      <input
                        type="file"
                        accept="image/*"
                        onChange={handleFileUpload}
                        className="hidden"
                      />
                    </label>
                    <div className="flex flex-wrap gap-1.5">
                      {PRESET_IMAGES.map((img) => (
                        <button
                          key={img.label}
                          type="button"
                          onClick={() => setImageUrl(img.url)}
                          className={`px-2.5 py-1.5 rounded-lg border font-sans text-[11px] font-semibold ${
                            imageUrl === img.url
                              ? 'border-[#FF7900] text-[#FF7900]'
                              : 'border-theme text-muted hover:text-primary'
                          }`}
                        >
                          {img.label}
                        </button>
                      ))}
                    </div>
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={isPublishing}
                  className="btn-accent w-full min-h-[48px] rounded-xl font-sans text-sm disabled:opacity-60"
                >
                  {isPublishing ? 'A publicar artigo...' : 'Publicar Produto no Marketplace'}
                </button>
              </form>
            )}
          </section>
        )}

        {/* 3. MY PRODUCTS */}
        {activeTab === 'my-products' && (
          <section className="space-y-4">
            {myProducts.length === 0 ? (
              <div className="p-10 rounded-2xl bg-surface border border-theme text-center space-y-3">
                <Package className="w-10 h-10 text-muted mx-auto" />
                <p className="font-sans text-base font-bold text-primary">
                  Ainda não tens produtos publicados.
                </p>
                <button
                  type="button"
                  onClick={() => setActiveTab('places')}
                  className="btn-accent px-5 py-2.5 rounded-xl text-sm"
                >
                  Publicar Primeiro Artigo
                </button>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {myProducts.map((prod) => (
                  <div
                    key={prod.id}
                    className="p-4 rounded-2xl bg-surface border border-theme flex flex-col justify-between gap-4"
                  >
                    <div className="flex gap-3">
                      <OptimizedImage
                        src={prod.images[0]}
                        alt={prod.title}
                        width={80}
                        height={80}
                        sizes="80px"
                        className="w-20 h-20 rounded-xl object-cover shrink-0"
                      />
                      <div className="min-w-0">
                        <p className="font-sans text-xs font-semibold text-[#FF7900]">
                          {places.find((p) => p.slug === prod.placeSlug)?.name}
                        </p>
                        <h3 className="font-sans text-sm font-bold text-primary line-clamp-2">
                          {prod.title}
                        </h3>
                        <p className="font-sans text-sm font-extrabold text-[#FF7900] mt-1 tabular-nums">
                          {prod.price.toLocaleString('pt-AO')} Kz
                        </p>
                        <p className="font-sans text-xs text-muted tabular-nums">
                          Stock: {prod.stock} un.
                        </p>
                      </div>
                    </div>

                    <div className="flex gap-2 pt-3 border-t border-theme">
                      {confirmDeleteId === prod.id ? (
                        <>
                          <button
                            type="button"
                            onClick={() => {
                              void deleteProduct(prod.id);
                              setConfirmDeleteId(null);
                            }}
                            className="flex-1 h-9 px-3 rounded-xl bg-red-600 text-white font-sans text-xs font-bold inline-flex items-center justify-center gap-1"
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
                        </>
                      ) : (
                        <>
                          <button
                            type="button"
                            onClick={() => setEditingProduct(prod)}
                            className="flex-1 h-9 rounded-xl bg-surface-secondary border border-theme hover:border-[#FF7900] font-sans text-xs font-bold text-primary inline-flex items-center justify-center gap-1.5"
                          >
                            <Edit3 className="w-3.5 h-3.5" />
                            Editar
                          </button>
                          <button
                            type="button"
                            onClick={() => setConfirmDeleteId(prod.id)}
                            className="h-9 px-3 rounded-xl bg-red-500/10 border border-red-500/30 font-sans text-xs font-bold text-red-400 inline-flex items-center justify-center gap-1"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                            Remover
                          </button>
                        </>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </section>
        )}

        {/* 4. SELLER ORDERS */}
        {activeTab === 'orders' && (
          <section className="space-y-4">
            {myOrders.length === 0 ? (
              <div className="p-10 rounded-2xl bg-surface border border-theme text-center">
                <p className="font-sans text-base font-bold text-primary">
                  Ainda não recebeste encomendas para os teus artigos.
                </p>
              </div>
            ) : (
              <div className="space-y-4">
                {myOrders.map((ord) => (
                  <div
                    key={ord.id}
                    className="p-5 rounded-2xl bg-surface border border-theme space-y-4"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2 border-b border-theme pb-3">
                      <div>
                        <p className="font-sans text-sm font-bold text-primary">
                          Pedido {ord.id} • {ord.customerName}
                        </p>
                        <p className="font-sans text-xs text-muted">
                          {ord.address.street}, {ord.address.city} ({ord.phone})
                        </p>
                      </div>
                      <span className="font-sans text-xs text-muted">
                        {new Date(ord.createdAt).toLocaleDateString('pt-AO')}
                      </span>
                    </div>

                    {ord.subOrders
                      .filter(
                        (s) =>
                          s.sellerId === mySellerId ||
                          (currentUser.storeName && s.sellerName === currentUser.storeName)
                      )
                      .map((sub) => (
                        <div
                          key={sub.sellerId}
                          className="flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                        >
                          <div className="space-y-1">
                            {sub.items.map((item) => (
                              <p key={item.productId} className="font-sans text-sm text-secondary">
                                <span className="font-bold text-primary tabular-nums">
                                  {item.quantity}x
                                </span>{' '}
                                {item.title}
                              </p>
                            ))}
                            <p className="font-sans text-sm font-bold text-[#FF7900] tabular-nums">
                              Subtotal: {sub.subtotal.toLocaleString('pt-AO')} Kz
                            </p>
                          </div>

                          <div className="flex items-center gap-2">
                            <label className="font-sans text-xs text-muted">Estado:</label>
                            <select
                              value={sub.status}
                              onChange={(e) =>
                                updateOrderStatus(
                                  ord.id,
                                  sub.sellerId,
                                  e.target.value as OrderStatus
                                )
                              }
                              className="h-9 px-3 rounded-xl bg-surface-secondary border border-theme font-sans text-xs font-bold text-primary"
                            >
                              <option value="aguardando-pagamento">Aguardando Pagamento</option>
                              <option value="pago">Pago</option>
                              <option value="em-preparacao">Em Preparação</option>
                              <option value="enviado">Enviado</option>
                              <option value="entregue">Entregue</option>
                              <option value="cancelado">Cancelado</option>
                            </select>
                          </div>
                        </div>
                      ))}
                  </div>
                ))}
              </div>
            )}
          </section>
        )}
      </div>

      {/* Edit Product Modal */}
      <AnimatePresence>
        {editingProduct && (
          <m.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 bg-black/75 flex items-center justify-center p-4"
          >
            <m.form
              initial={{ scale: 0.96, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.96, opacity: 0 }}
              onSubmit={handleSaveEdit}
              className="w-full max-w-md bg-surface border border-theme rounded-2xl p-5 space-y-4"
            >
              <div className="flex items-center justify-between">
                <h3 className="font-sans text-base font-bold text-primary">Editar Produto</h3>
                <button
                  type="button"
                  onClick={() => setEditingProduct(null)}
                  className="text-muted hover:text-primary"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
              <div>
                <label className="block font-sans text-xs font-bold text-secondary mb-1">
                  Título
                </label>
                <input
                  type="text"
                  required
                  value={editingProduct.title}
                  onChange={(e) =>
                    setEditingProduct({ ...editingProduct, title: e.target.value })
                  }
                  className="w-full h-10 px-3 rounded-xl bg-surface-secondary border border-theme text-sm text-primary"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-sans text-xs font-bold text-secondary mb-1">
                    Preço (Kz)
                  </label>
                  <input
                    type="number"
                    required
                    min={100}
                    value={editingProduct.price}
                    onChange={(e) =>
                      setEditingProduct({ ...editingProduct, price: Number(e.target.value) })
                    }
                    className="w-full h-10 px-3 rounded-xl bg-surface-secondary border border-theme text-sm text-primary"
                  />
                </div>
                <div>
                  <label className="block font-sans text-xs font-bold text-secondary mb-1">
                    Stock
                  </label>
                  <input
                    type="number"
                    required
                    min={0}
                    value={editingProduct.stock}
                    onChange={(e) =>
                      setEditingProduct({ ...editingProduct, stock: Number(e.target.value) })
                    }
                    className="w-full h-10 px-3 rounded-xl bg-surface-secondary border border-theme text-sm text-primary"
                  />
                </div>
              </div>
              <button
                type="submit"
                className="btn-accent w-full min-h-[44px] rounded-xl font-sans text-sm"
              >
                Guardar Alterações
              </button>
            </m.form>
          </m.div>
        )}
      </AnimatePresence>
    </div>
  );
};

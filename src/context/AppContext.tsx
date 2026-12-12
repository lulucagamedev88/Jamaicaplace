import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import {
  Product,
  Seller,
  Auction,
  CartItem,
  Order,
  OrderStatus,
  UserProfile,
  UserReview,
  NotificationItem,
  PlaceSlug,
  ThemePreference,
  AuctionStatus,
  PlaceOfMarketInfo,
} from '../types';
import { supabase } from '../lib/supabase';
import {
  INITIAL_PRODUCTS,
  INITIAL_SELLERS,
  INITIAL_AUCTIONS,
  INITIAL_REVIEWS,
  PLACES_OF_MARKET,
} from '../data/seedData';

interface AppContextType {
  currentView: string;
  setCurrentView: (view: string) => void;
  selectedPlace: PlaceSlug | null;
  setSelectedPlace: (slug: PlaceSlug | null) => void;
  sellTargetPlace: PlaceSlug | null;
  setSellTargetPlace: (slug: PlaceSlug | null) => void;
  selectedProduct: Product | null;
  setSelectedProduct: (product: Product | null) => void;
  selectedAuctionId: string | null;
  setSelectedAuctionId: (id: string | null) => void;

  places: PlaceOfMarketInfo[];
  products: Product[];
  sellers: Seller[];
  auctions: Auction[];
  cart: CartItem[];
  cartDrawerOpen: boolean;
  setCartDrawerOpen: (open: boolean) => void;
  toastMessage: string | null;
  showToast: (msg: string) => void;

  favorites: string[];
  favoriteAuctions: string[];
  orders: Order[];
  reviews: UserReview[];
  notifications: NotificationItem[];
  currentUser: UserProfile;

  // Cart & Favorites
  addToCart: (product: Product, quantity?: number) => { success: boolean; message: string };
  removeFromCart: (productId: string) => void;
  updateCartQuantity: (productId: string, quantity: number) => void;
  clearCart: () => void;
  toggleFavorite: (productId: string) => void;
  toggleFavoriteAuction: (auctionId: string) => void;

  // Products & Seller
  addProduct: (productOmitId: Omit<Product, 'id' | 'createdAt'>) => void;
  updateProduct: (product: Product) => void;
  deleteProduct: (productId: string) => void;
  activateSellerAccount: (storeName: string, storeLocation: string) => void;

  // Places Management (Admin)
  addPlace: (place: Omit<PlaceOfMarketInfo, 'order'>) => void;
  updatePlace: (place: PlaceOfMarketInfo) => void;
  togglePlaceActive: (slug: PlaceSlug) => void;

  // Auctions ("Quem Dá Mais?")
  createAuction: (auctionData: Omit<Auction, 'id' | 'currentBid' | 'bidsCount' | 'createdAt' | 'bids'>) => void;
  placeBid: (auctionId: string, amount: number) => { success: boolean; message: string };
  updateAuctionStatus: (auctionId: string, status: AuctionStatus) => void;
  markAuctionPaid: (auctionId: string) => void;

  // Orders & Reviews
  createOrder: (orderData: Omit<Order, 'id' | 'createdAt' | 'paymentStatus'>) => { success: boolean; order?: Order; message?: string };
  updateOrderStatus: (orderId: string, sellerId: string, status: OrderStatus) => void;
  addReview: (review: Omit<UserReview, 'id' | 'date'>) => void;

  // Notifications & Auth/Profile
  markNotificationAsRead: (id: string) => void;
  markAllNotificationsAsRead: () => void;
  updateUserProfile: (updates: Partial<UserProfile>) => void;
  signUp: (name: string, email: string, password: string) => Promise<{ success: boolean; message: string }>;
  signIn: (email: string, password: string) => Promise<{ success: boolean; message: string }>;
  logoutUser: () => Promise<void>;
  authLoading: boolean;

  userRole: 'customer' | 'seller' | 'admin';
  setUserRole: (role: 'customer' | 'seller' | 'admin') => void;
  searchQuery: string;
  setSearchQuery: (q: string) => void;

  themePreference: ThemePreference;
  setThemePreference: (pref: ThemePreference) => void;
}

const AppContext = createContext<AppContextType | undefined>(undefined);

export const AppProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [currentView, setCurrentViewState] = useState<string>('home');
  const [selectedPlace, setSelectedPlace] = useState<PlaceSlug | null>(null);
  const [sellTargetPlace, setSellTargetPlace] = useState<PlaceSlug | null>(null);
  const [selectedProduct, setSelectedProduct] = useState<Product | null>(null);
  const [selectedAuctionId, setSelectedAuctionId] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [cartDrawerOpen, setCartDrawerOpen] = useState<boolean>(false);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  const showToast = useCallback((msg: string) => {
    setToastMessage(msg);
    setTimeout(() => {
      setToastMessage((prev) => (prev === msg ? null : prev));
    }, 3000);
  }, []);

  const setCurrentView = useCallback((view: string) => {
    setCurrentViewState(view);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  const [places, setPlaces] = useState<PlaceOfMarketInfo[]>(() => {
    const saved = localStorage.getItem('jam_places_v2');
    return saved ? JSON.parse(saved) : PLACES_OF_MARKET;
  });

  const [products, setProducts] = useState<Product[]>(() => {
    const saved = localStorage.getItem('jam_products_v2');
    return saved ? JSON.parse(saved) : INITIAL_PRODUCTS;
  });

  const [sellers, setSellers] = useState<Seller[]>(() => {
    const saved = localStorage.getItem('jam_sellers_v2');
    return saved ? JSON.parse(saved) : INITIAL_SELLERS;
  });

  const [auctions, setAuctions] = useState<Auction[]>(() => {
    const saved = localStorage.getItem('jam_auctions_v2');
    return saved ? JSON.parse(saved) : INITIAL_AUCTIONS;
  });

  const [cart, setCart] = useState<CartItem[]>(() => {
    const saved = localStorage.getItem('jam_cart_v2');
    return saved ? JSON.parse(saved) : [];
  });

  const [favorites, setFavorites] = useState<string[]>(() => {
    const saved = localStorage.getItem('jam_favorites_v2');
    return saved ? JSON.parse(saved) : ['prod-1', 'prod-3'];
  });

  const [favoriteAuctions, setFavoriteAuctions] = useState<string[]>(() => {
    const saved = localStorage.getItem('jam_favorite_auctions_v2');
    return saved ? JSON.parse(saved) : ['auc-1'];
  });

  const [orders, setOrders] = useState<Order[]>(() => {
    const saved = localStorage.getItem('jam_orders_v2');
    return saved
      ? JSON.parse(saved)
      : [
          {
            id: 'JAM-2026-9841',
            userId: 'user-1',
            customerName: 'Manuel Domingos',
            email: 'manuel.domingos@gmail.com',
            phone: '+244 923 456 789',
            address: {
              street: 'Rua Major Kanhangulo 142',
              city: 'Luanda',
              province: 'Luanda',
            },
            subOrders: [
              {
                sellerId: 'seller-official',
                sellerName: 'Jamaicaplace Oficial',
                items: [
                  {
                    productId: 'prod-1',
                    title: 'Smartphone Pro Max 5G (256GB)',
                    price: 680000,
                    quantity: 1,
                    image: '/src/assets/images/jam_tech_place_1796720484217.jpg',
                    sellerId: 'seller-official',
                    sellerName: 'Jamaicaplace Oficial',
                  },
                ],
                subtotal: 680000,
                deliveryFee: 2500,
                status: 'enviado',
              },
            ],
            totalAmount: 682500,
            paymentMethod: 'multicaixa-express',
            paymentStatus: 'sandbox-teste',
            createdAt: '2026-12-05T10:30:00Z',
          },
        ];
  });

  const [reviews, setReviews] = useState<UserReview[]>(() => {
    const saved = localStorage.getItem('jam_reviews_v2');
    return saved ? JSON.parse(saved) : INITIAL_REVIEWS;
  });

  const [notifications, setNotifications] = useState<NotificationItem[]>(() => {
    const saved = localStorage.getItem('jam_notifications_v2');
    return saved
      ? JSON.parse(saved)
      : [
          {
            id: 'notif-1',
            title: 'Licitação Vencida em "Quem Dá Mais?"',
            message: 'Parabéns! Venceu a licitação "Obra de Arte Contemporânea Angolana". Avance para o pagamento dentro do prazo.',
            timestamp: '06/12/2026 09:00',
            read: false,
            type: 'auction',
          },
        ];
  });

  const guestUser: UserProfile = {
    id: '',
    name: 'Visitante',
    email: '',
    phone: '',
    role: 'customer',
    isAuthenticated: false,
    isSellerActive: false,
    avatar: '',
    themePreference: 'system',
    addresses: [],
    favorites: [],
    favoriteAuctions: [],
  };
  const [currentUser, setCurrentUser] = useState<UserProfile>(guestUser);
  const [authLoading, setAuthLoading] = useState(true);
  const [userRole, setUserRoleState] = useState<'customer' | 'seller' | 'admin'>('customer');

  const applySupabaseUser = useCallback(async (authUser: { id: string; email?: string; user_metadata?: Record<string, any> } | null) => {
    if (!authUser) {
      setCurrentUser(guestUser);
      setUserRoleState('customer');
      setAuthLoading(false);
      return;
    }
    let profile: any = null;
    if (supabase) {
      const { data } = await supabase
        .from('profiles')
        .select('display_name, phone, avatar_url, role')
        .eq('id', authUser.id)
        .maybeSingle();
      profile = data;
    }
    const role = (profile?.role || 'customer') as 'customer' | 'seller' | 'admin';
    setCurrentUser((prev) => ({
      ...guestUser,
      id: authUser.id,
      name: profile?.display_name || authUser.user_metadata?.full_name || authUser.email?.split('@')[0] || 'Utilizador',
      email: authUser.email || '',
      phone: profile?.phone || '',
      avatar: profile?.avatar_url || '',
      role,
      isAuthenticated: true,
      isSellerActive: role === 'seller' || role === 'admin',
      themePreference: prev.themePreference || 'system',
    }));
    setUserRoleState(role);
    setAuthLoading(false);
  }, []);
  const [themePreference, setThemePreferenceState] = useState<ThemePreference>(() => {
    const savedGuestTheme = localStorage.getItem('jam_theme_pref') as ThemePreference | null;
    return currentUser.isAuthenticated ? currentUser.themePreference : savedGuestTheme || 'system';
  });

  const setUserRole = (role: 'customer' | 'seller' | 'admin') => {
    setUserRoleState(role);
    setCurrentUser((prev) => ({ ...prev, role }));
  };

  useEffect(() => {
    if (!supabase) {
      setAuthLoading(false);
      return;
    }
    let mounted = true;
    supabase.auth.getSession().then(({ data, error }) => {
      if (!mounted) return;
      if (error) {
        setAuthLoading(false);
        return;
      }
      void applySupabaseUser(data.session?.user ?? null);
    });
    const { data: listener } = supabase.auth.onAuthStateChange((_event, session) => {
      if (mounted) void applySupabaseUser(session?.user ?? null);
    });
    return () => {
      mounted = false;
      listener.subscription.unsubscribe();
    };
  }, [applySupabaseUser]);

  // Theme Sync (with OS media listener when 'system')
  useEffect(() => {
    const root = document.documentElement;
    const applyTheme = (isDark: boolean) => {
      if (isDark) {
        root.classList.add('dark');
      } else {
        root.classList.remove('dark');
      }
    };

    const mediaQuery = window.matchMedia('(prefers-color-scheme: dark)');

    const update = () => {
      if (themePreference === 'night') applyTheme(true);
      else if (themePreference === 'day') applyTheme(false);
      else applyTheme(mediaQuery.matches);
    };

    update();
    mediaQuery.addEventListener('change', update);
    return () => mediaQuery.removeEventListener('change', update);
  }, [themePreference]);

  const setThemePreference = (pref: ThemePreference) => {
    setThemePreferenceState(pref);
    localStorage.setItem('jam_theme_pref', pref);
    if (currentUser.isAuthenticated) {
      setCurrentUser((prev) => ({ ...prev, themePreference: pref }));
    }
  };

  // Sync LocalStorage
  useEffect(() => { localStorage.setItem('jam_places_v2', JSON.stringify(places)); }, [places]);
  useEffect(() => { localStorage.setItem('jam_products_v2', JSON.stringify(products)); }, [products]);
  useEffect(() => { localStorage.setItem('jam_sellers_v2', JSON.stringify(sellers)); }, [sellers]);
  useEffect(() => { localStorage.setItem('jam_auctions_v2', JSON.stringify(auctions)); }, [auctions]);
  useEffect(() => { localStorage.setItem('jam_cart_v2', JSON.stringify(cart)); }, [cart]);
  useEffect(() => { localStorage.setItem('jam_favorites_v2', JSON.stringify(favorites)); }, [favorites]);
  useEffect(() => { localStorage.setItem('jam_favorite_auctions_v2', JSON.stringify(favoriteAuctions)); }, [favoriteAuctions]);
  useEffect(() => { localStorage.setItem('jam_orders_v2', JSON.stringify(orders)); }, [orders]);
  useEffect(() => { localStorage.setItem('jam_reviews_v2', JSON.stringify(reviews)); }, [reviews]);
  useEffect(() => { localStorage.setItem('jam_notifications_v2', JSON.stringify(notifications)); }, [notifications]);
  // Authentication is owned by Supabase; never persist demo credentials or a fake signed-in user locally.\n  useEffect(() => { if (!currentUser.isAuthenticated) localStorage.removeItem('jam_current_user_v2'); }, [currentUser.isAuthenticated]);

  // Auction lifecycle checker (scheduled -> active, active -> ended, payment deadline -> payment_expired)
  useEffect(() => {
    const timer = setInterval(() => {
      const now = new Date();
      setAuctions((prevAuctions) => {
        let changed = false;
        const next = prevAuctions.map((auc) => {
          if (auc.status === 'SCHEDULED' && new Date(auc.startTime) <= now && new Date(auc.endTime) > now) {
            changed = true;
            return { ...auc, status: 'ACTIVE' as AuctionStatus };
          }
          if (auc.status === 'ACTIVE' && new Date(auc.endTime) <= now) {
            changed = true;
            if (auc.bids && auc.bids.length > 0) {
              const sortedBids = [...auc.bids].sort((a, b) => {
                if (b.amount !== a.amount) return b.amount - a.amount;
                return new Date(a.timestamp).getTime() - new Date(b.timestamp).getTime();
              });
              const winningBid = sortedBids[0];
              const deadline = new Date(now.getTime() + auc.paymentDeadlineHours * 3600000).toISOString();

              setNotifications((nPrev) => [
                {
                  id: `notif-${Date.now()}-${Math.random()}`,
                  title: 'Licitação Encerrada ("Quem Dá Mais?")',
                  message: `A licitação "${auc.title}" terminou. Vencedor: ${winningBid.userName} (${winningBid.amount.toLocaleString()} Kz).`,
                  timestamp: new Date().toLocaleString(),
                  read: false,
                  type: 'auction',
                },
                ...nPrev,
              ]);

              return {
                ...auc,
                status: 'ENDED' as AuctionStatus,
                winnerId: winningBid.userId,
                winnerName: winningBid.userName,
                paymentDeadlineTimestamp: deadline,
              };
            }
            return { ...auc, status: 'ENDED_NO_WINNER' as AuctionStatus };
          }
          if (auc.status === 'ENDED' && auc.paymentDeadlineTimestamp && new Date(auc.paymentDeadlineTimestamp) <= now) {
            changed = true;
            return { ...auc, status: 'PAYMENT_EXPIRED' as AuctionStatus };
          }
          return auc;
        });
        return changed ? next : prevAuctions;
      });
    }, 1000);

    return () => clearInterval(timer);
  }, []);

  const addToCart = (product: Product, quantity: number = 1) => {
    if (product.stock <= 0) {
      showToast('Este artigo está esgotado.');
      return { success: false, message: 'Artigo sem stock disponível.' };
    }

    const existing = cart.find((item) => item.product.id === product.id);
    const currentQty = existing ? existing.quantity : 0;
    if (currentQty + quantity > product.stock) {
      showToast(`Stock máximo disponível: ${product.stock} unidades.`);
      return { success: false, message: `Stock máximo disponível: ${product.stock}` };
    }

    setCart((prev) => {
      const found = prev.find((item) => item.product.id === product.id);
      if (found) {
        return prev.map((item) =>
          item.product.id === product.id ? { ...item, quantity: item.quantity + quantity } : item
        );
      }
      return [...prev, { product, quantity }];
    });
    showToast(`${product.title} adicionado ao carrinho`);
    return { success: true, message: 'Adicionado ao carrinho' };
  };

  const removeFromCart = (productId: string) => {
    setCart((prev) => prev.filter((item) => item.product.id !== productId));
  };

  const updateCartQuantity = (productId: string, quantity: number) => {
    if (quantity <= 0) {
      removeFromCart(productId);
      return;
    }
    setCart((prev) =>
      prev.map((item) => {
        if (item.product.id === productId) {
          const capped = Math.min(quantity, item.product.stock);
          return { ...item, quantity: capped };
        }
        return item;
      })
    );
  };

  const clearCart = () => setCart([]);

  const toggleFavorite = (productId: string) => {
    const isFav = favorites.includes(productId);
    setFavorites((prev) => (isFav ? prev.filter((id) => id !== productId) : [...prev, productId]));
    showToast(isFav ? 'Removido dos favoritos' : 'Guardado nos favoritos');
  };

  const toggleFavoriteAuction = (auctionId: string) => {
    setFavoriteAuctions((prev) =>
      prev.includes(auctionId) ? prev.filter((id) => id !== auctionId) : [...prev, auctionId]
    );
  };

  const addProduct = (productData: Omit<Product, 'id' | 'createdAt'>) => {
    const newProduct: Product = {
      ...productData,
      id: `prod-${Date.now()}`,
      createdAt: new Date().toISOString().split('T')[0],
    };
    setProducts((prev) => [newProduct, ...prev]);
    showToast('Artigo publicado com sucesso!');
  };

  const updateProduct = (updated: Product) => {
    setProducts((prev) => prev.map((p) => (p.id === updated.id ? updated : p)));
    showToast('Artigo atualizado.');
  };

  const deleteProduct = (productId: string) => {
    setProducts((prev) => prev.filter((p) => p.id !== productId));
    showToast('Artigo removido.');
  };

  const activateSellerAccount = (storeName: string, storeLocation: string) => {
    setCurrentUser((prev) => ({
      ...prev,
      isSellerActive: true,
      storeName,
      storeLocation,
      role: prev.role === 'admin' ? 'admin' : 'seller',
    }));
    if (userRole === 'customer') setUserRoleState('seller');
    setSellers((prev) => {
      if (prev.some((s) => s.id === currentUser.id)) return prev;
      return [
        ...prev,
        {
          id: currentUser.id,
          name: currentUser.name,
          storeName,
          avatar: '',
          rating: 5.0,
          reviewsCount: 0,
          location: storeLocation,
          isOfficial: false,
          joinedDate: 'Dez 2026',
          phone: currentUser.phone,
          email: currentUser.email,
        },
      ];
    });
    showToast('Conta de vendedor ativada!');
  };

  const addPlace = (place: Omit<PlaceOfMarketInfo, 'order'>) => {
    setPlaces((prev) => [...prev, { ...place, order: prev.length + 1 }]);
    showToast(`Place "${place.name}" criado.`);
  };

  const updatePlace = (updated: PlaceOfMarketInfo) => {
    setPlaces((prev) => prev.map((p) => (p.slug === updated.slug ? updated : p)));
    showToast(`Place "${updated.name}" atualizado.`);
  };

  const togglePlaceActive = (slug: PlaceSlug) => {
    setPlaces((prev) => prev.map((p) => (p.slug === slug ? { ...p, active: !p.active } : p)));
  };

  const createAuction = (auctionData: Omit<Auction, 'id' | 'currentBid' | 'bidsCount' | 'createdAt' | 'bids'>) => {
    const newAuction: Auction = {
      ...auctionData,
      id: `auc-${Date.now()}`,
      currentBid: auctionData.startingPrice,
      bidsCount: 0,
      createdAt: new Date().toISOString(),
      bids: [],
    };
    setAuctions((prev) => [newAuction, ...prev]);
    showToast('Licitação publicada em "Quem Dá Mais?"');
  };

  const placeBid = (auctionId: string, amount: number) => {
    if (!currentUser.isAuthenticated) {
      return { success: false, message: 'Inicie sessão na sua conta para participar nas licitações.' };
    }
    const auction = auctions.find((a) => a.id === auctionId);
    if (!auction) return { success: false, message: 'Licitação não encontrada.' };
    if (auction.status !== 'ACTIVE') return { success: false, message: 'Esta licitação não está ativa.' };
    if (new Date(auction.endTime).getTime() <= Date.now()) {
      return { success: false, message: 'O prazo desta licitação já terminou.' };
    }

    const minRequired = auction.bidsCount === 0 ? auction.startingPrice : auction.currentBid + auction.minIncrement;
    if (amount < minRequired) {
      return { success: false, message: `A oferta mínima exigida é de ${minRequired.toLocaleString()} Kz.` };
    }

    const previousLeaderId = auction.winnerId;

    const newBid = {
      id: `b-${Date.now()}`,
      auctionId,
      userId: currentUser.id,
      userName: currentUser.name,
      amount,
      timestamp: new Date().toISOString(),
    };

    setAuctions((prev) =>
      prev.map((a) =>
        a.id === auctionId
          ? {
              ...a,
              currentBid: amount,
              bidsCount: a.bidsCount + 1,
              winnerName: currentUser.name,
              winnerId: currentUser.id,
              bids: [newBid, ...a.bids],
            }
          : a
      )
    );

    setNotifications((prev) => [
      {
        id: `notif-${Date.now()}`,
        title: previousLeaderId && previousLeaderId !== currentUser.id
          ? 'Nova Oferta Registada em "Quem Dá Mais?"'
          : 'Oferta Aceite em "Quem Dá Mais?"',
        message: `A sua oferta de ${amount.toLocaleString()} Kz em "${auction.title}" é agora a maior oferta.`,
        timestamp: new Date().toLocaleString(),
        read: false,
        type: 'auction',
      },
      ...prev,
    ]);

    showToast(`Oferta de ${amount.toLocaleString()} Kz registada!`);
    return { success: true, message: 'Oferta colocada com sucesso!' };
  };

  const updateAuctionStatus = (auctionId: string, status: AuctionStatus) => {
    setAuctions((prev) => prev.map((a) => (a.id === auctionId ? { ...a, status } : a)));
    showToast(`Estado da licitação alterado para ${status}.`);
  };

  const markAuctionPaid = (auctionId: string) => {
    setAuctions((prev) => prev.map((a) => (a.id === auctionId ? { ...a, status: 'COMPLETED' } : a)));
    setNotifications((prev) => [
      {
        id: `notif-${Date.now()}`,
        title: 'Pagamento de Licitação Registado (Sandbox)',
        message: 'A liquidação da licitação foi registada em modo de teste.',
        timestamp: new Date().toLocaleString(),
        read: false,
        type: 'auction',
      },
      ...prev,
    ]);
  };

  const createOrder = (orderData: Omit<Order, 'id' | 'createdAt' | 'paymentStatus'>) => {
    // Validate stock before placing order
    for (const item of cart) {
      const liveProd = products.find((p) => p.id === item.product.id);
      if (liveProd && item.quantity > liveProd.stock) {
        return {
          success: false,
          message: `Stock insuficiente para "${item.product.title}". Disponível: ${liveProd.stock}.`,
        };
      }
    }

    const sellerMap = new Map<string, { sellerName: string; items: any[]; subtotal: number }>();

    cart.forEach((cartItem) => {
      const sellerId = cartItem.product.sellerId;
      const sellerName = cartItem.product.sellerName;
      if (!sellerMap.has(sellerId)) {
        sellerMap.set(sellerId, { sellerName, items: [], subtotal: 0 });
      }
      const entry = sellerMap.get(sellerId)!;
      entry.items.push({
        productId: cartItem.product.id,
        title: cartItem.product.title,
        price: cartItem.product.price,
        quantity: cartItem.quantity,
        image: cartItem.product.images[0] || '',
        sellerId,
        sellerName,
      });
      entry.subtotal += cartItem.product.price * cartItem.quantity;
    });

    const subOrders = Array.from(sellerMap.entries()).map(([sellerId, data]) => ({
      sellerId,
      sellerName: data.sellerName,
      items: data.items,
      subtotal: data.subtotal,
      deliveryFee: 2500,
      status: 'aguardando-pagamento' as OrderStatus,
    }));

    const newOrder: Order = {
      ...orderData,
      id: `JAM-2026-${Math.floor(1000 + Math.random() * 9000)}`,
      subOrders,
      paymentStatus: 'sandbox-teste',
      createdAt: new Date().toISOString(),
    };

    // Decrement stock for marketplace products
    setProducts((prev) =>
      prev.map((prod) => {
        const bought = cart.find((c) => c.product.id === prod.id);
        if (bought) {
          return { ...prod, stock: Math.max(0, prod.stock - bought.quantity) };
        }
        return prod;
      })
    );

    setOrders((prev) => [newOrder, ...prev]);
    clearCart();

    setNotifications((prev) => [
      {
        id: `notif-${Date.now()}`,
        title: 'Pedido Registado (Ambiente Sandbox)',
        message: `O seu pedido ${newOrder.id} foi registado com sucesso em modo de teste.`,
        timestamp: new Date().toLocaleString(),
        read: false,
        type: 'order',
      },
      ...prev,
    ]);

    return { success: true, order: newOrder };
  };

  const updateOrderStatus = (orderId: string, sellerId: string, status: OrderStatus) => {
    setOrders((prev) =>
      prev.map((order) => {
        if (order.id === orderId) {
          const updatedSubOrders = order.subOrders.map((sub) =>
            sub.sellerId === sellerId ? { ...sub, status } : sub
          );
          return { ...order, subOrders: updatedSubOrders };
        }
        return order;
      })
    );
    showToast(`Estado do envio atualizado para "${status}".`);
  };

  const addReview = (reviewData: Omit<UserReview, 'id' | 'date'>) => {
    const newRev: UserReview = {
      ...reviewData,
      id: `rev-${Date.now()}`,
      date: new Date().toISOString().split('T')[0],
    };
    setReviews((prev) => [newRev, ...prev]);
    showToast('Avaliação publicada!');
  };

  const markNotificationAsRead = (id: string) => {
    setNotifications((prev) => prev.map((n) => (n.id === id ? { ...n, read: true } : n)));
  };

  const markAllNotificationsAsRead = () => {
    setNotifications((prev) => prev.map((n) => ({ ...n, read: true })));
  };

  const updateUserProfile = (updates: Partial<UserProfile>) => {
    setCurrentUser((prev) => ({ ...prev, ...updates }));
    if (supabase && currentUser.isAuthenticated) {
      const profileUpdates: { display_name?: string; phone?: string | null; avatar_url?: string | null } = {};
      if (typeof updates.name === 'string') profileUpdates.display_name = updates.name.trim();
      if (typeof updates.phone === 'string') profileUpdates.phone = updates.phone.trim() || null;
      if (typeof updates.avatar === 'string') profileUpdates.avatar_url = updates.avatar || null;
      void supabase.from('profiles').update(profileUpdates).eq('id', currentUser.id)
        .then(({ error }) => { if (error) showToast(`Não foi possível guardar o perfil: ${error.message}`); else showToast('Perfil atualizado!'); });
    } else {
      showToast('Perfil atualizado nesta sessão. Inicia sessão para guardar na conta.');
    }
  };

  const signUp = async (name: string, email: string, password: string) => {
    if (!supabase) return { success: false, message: 'A ligação ao Supabase ainda não está configurada.' };
    const { data, error } = await supabase.auth.signUp({
      email: email.trim().toLowerCase(),
      password,
      options: {
        data: { full_name: name.trim() },
        emailRedirectTo: window.location.origin,
      },
    });
    if (error) return { success: false, message: error.message };
    if (data.session?.user) await applySupabaseUser(data.session.user);
    return {
      success: true,
      message: data.session ? 'Conta criada e sessão iniciada.' : 'Conta criada. Verifica o teu email para confirmares o registo antes de iniciares sessão.',
    };
  };

  const signIn = async (email: string, password: string) => {
    if (!supabase) return { success: false, message: 'A ligação ao Supabase ainda não está configurada.' };
    const { data, error } = await supabase.auth.signInWithPassword({
      email: email.trim().toLowerCase(),
      password,
    });
    if (error) return { success: false, message: error.message };
    await applySupabaseUser(data.user);
    return { success: true, message: 'Sessão iniciada com sucesso.' };
  };

  const logoutUser = async () => {
    if (supabase) {
      const { error } = await supabase.auth.signOut();
      if (error) {
        showToast(error.message);
        return;
      }
    }
    setCurrentUser(guestUser);
    setUserRoleState('customer');
    showToast('Sessão terminada.');
  };

  return (
    <AppContext.Provider
      value={{
        currentView,
        setCurrentView,
        selectedPlace,
        setSelectedPlace,
        sellTargetPlace,
        setSellTargetPlace,
        selectedProduct,
        setSelectedProduct,
        selectedAuctionId,
        setSelectedAuctionId,
        places,
        products,
        sellers,
        auctions,
        cart,
        cartDrawerOpen,
        setCartDrawerOpen,
        toastMessage,
        showToast,
        favorites,
        favoriteAuctions,
        orders,
        reviews,
        notifications,
        currentUser,
        addToCart,
        removeFromCart,
        updateCartQuantity,
        clearCart,
        toggleFavorite,
        toggleFavoriteAuction,
        addProduct,
        updateProduct,
        deleteProduct,
        activateSellerAccount,
        addPlace,
        updatePlace,
        togglePlaceActive,
        createAuction,
        placeBid,
        updateAuctionStatus,
        markAuctionPaid,
        createOrder,
        updateOrderStatus,
        addReview,
        markNotificationAsRead,
        markAllNotificationsAsRead,
        updateUserProfile,
        signUp,
        signIn,
        logoutUser,
        authLoading,
        userRole,
        setUserRole,
        searchQuery,
        setSearchQuery,
        themePreference,
        setThemePreference,
      }}
    >
      {children}
    </AppContext.Provider>
  );
};

export const useApp = () => {
  const context = useContext(AppContext);
  if (!context) throw new Error('useApp must be used within AppProvider');
  return context;
};

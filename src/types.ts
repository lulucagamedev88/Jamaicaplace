export type ProductCondition = 'novo' | 'como-novo' | 'bom-estado';

export type PlaceSlug =
  | 'tech-place'
  | 'fashion-place'
  | 'home-place'
  | 'auto-place'
  | 'beauty-place'
  | 'sports-place'
  | 'market-finds'
  | string;

export type AuctionStatus =
  | 'DRAFT'
  | 'SCHEDULED'
  | 'ACTIVE'
  | 'SUSPENDED'
  | 'ENDED'
  | 'ENDED_NO_WINNER'
  | 'PAYMENT_PENDING'
  | 'PAYMENT_EXPIRED'
  | 'COMPLETED'
  | 'CANCELLED';

export interface Seller {
  id: string;
  name: string;
  storeName: string;
  avatar: string;
  rating: number;
  reviewsCount: number;
  location: string;
  isOfficial: boolean;
  joinedDate: string;
  phone: string;
  email: string;
}

export type ProductModerationStatus =
  | 'published'
  | 'pending'
  | 'approved'
  | 'rejected'
  | 'archived';

export interface Product {
  id: string;
  title: string;
  description: string;
  price: number;
  originalPrice?: number;
  category: string;
  placeSlug: PlaceSlug;
  condition: ProductCondition;
  images: string[];
  stock: number;
  sellerId: string;
  sellerName: string;
  isOfficial: boolean;
  location: string;
  deliveryMethod: 'jamaicaplace' | 'seller-managed';
  createdAt: string;
  featured?: boolean;
  status?: ProductModerationStatus;
  active?: boolean;
}

export interface AuctionBid {
  id: string;
  auctionId: string;
  userId: string;
  userName: string;
  amount: number;
  timestamp: string;
}

export interface Auction {
  id: string;
  title: string;
  description: string;
  category: string;
  placeSlug: PlaceSlug;
  images: string[];
  startingPrice: number;
  currentBid: number;
  minIncrement: number;
  reservePrice?: number;
  startTime: string;
  endTime: string;
  createdAt: string;
  status: AuctionStatus;
  bidsCount: number;
  winnerId?: string;
  winnerName?: string;
  paymentDeadlineHours: number;
  paymentDeadlineTimestamp?: string;
  bids: AuctionBid[];
}

export interface CartItem {
  product: Product;
  quantity: number;
}

export interface OrderItem {
  productId: string;
  title: string;
  price: number;
  quantity: number;
  image: string;
  sellerId: string;
  sellerName: string;
}

export type OrderStatus =
  | 'pendente'
  | 'aguardando-pagamento'
  | 'pago'
  | 'em-preparacao'
  | 'enviado'
  | 'entregue'
  | 'cancelado';

export interface SubOrder {
  sellerId: string;
  sellerName: string;
  items: OrderItem[];
  subtotal: number;
  deliveryFee: number;
  status: OrderStatus;
}

export interface Order {
  id: string;
  userId: string;
  customerName: string;
  email: string;
  phone: string;
  address: {
    street: string;
    city: string;
    province: string;
    notes?: string;
  };
  subOrders: SubOrder[];
  totalAmount: number;
  paymentMethod: 'multicaixa-express' | 'multicaixa-ref' | 'unitel-money' | 'sandbox-card';
  paymentStatus: 'pendente' | 'confirmado' | 'sandbox-teste' | 'falhou';
  createdAt: string;
}

export interface UserReview {
  id: string;
  productId: string;
  userId: string;
  userName: string;
  rating: number;
  comment: string;
  date: string;
}

export type ThemePreference = 'day' | 'night' | 'system';

export interface UserProfile {
  id: string;
  name: string;
  email: string;
  phone: string;
  role: 'customer' | 'seller' | 'admin';
  isAuthenticated: boolean;
  isPlatformOwner?: boolean;
  adminJobTitle?: string;
  adminPermissions?: string[];
  mustSetAdminPassword?: boolean;
  isSellerActive: boolean;
  storeName?: string;
  storeLocation?: string;
  avatar?: string;
  themePreference: ThemePreference;
  addresses: {
    id: string;
    street: string;
    city: string;
    province: string;
    isDefault: boolean;
  }[];
  favorites: string[];
  favoriteAuctions: string[];
}

export interface NotificationItem {
  id: string;
  title: string;
  message: string;
  timestamp: string;
  read: boolean;
  type: 'order' | 'auction' | 'seller' | 'system';
}

export interface PlaceOfMarketInfo {
  slug: PlaceSlug;
  name: string;
  tagline: string;
  sellTagline: string;
  description: string;
  bannerImage: string;
  accentColor: string;
  categoryList: string[];
  active: boolean;
  order: number;
}

export type AuthMode = 'register' | 'login';

export interface RegisteredAccount {
  id: string;
  name: string;
  email: string;
  phone: string;
  role: 'customer' | 'seller' | 'admin';
  isSellerActive: boolean;
  storeName?: string;
  storeLocation?: string;
}

export type PendingAuthAction =
  | {
      type: 'navigate';
      targetView: string;
      label: string;
      sellTargetPlace?: PlaceSlug | null;
    }
  | {
      type: 'toggle-favorite-product';
      productId: string;
      label: string;
    }
  | {
      type: 'toggle-favorite-auction';
      auctionId: string;
      label: string;
    }
  | {
      type: 'open-contact-seller';
      productId: string;
      label: string;
    }
  | {
      type: 'submit-review';
      productId: string;
      rating: number;
      comment: string;
      label: string;
    }
  | {
      type: 'place-bid';
      auctionId: string;
      amount: number;
      label: string;
    }
  | {
      type: 'open-chat-widget';
      label: string;
    }
  | {
      type: 'open-notifications';
      label: string;
    }
  | {
      type: 'checkout';
      label: string;
    };

export interface ResumedAuthFeedback {
  actionType: PendingAuthAction['type'];
  targetId?: string;
  success: boolean;
  message: string;
  timestamp: number;
}

export interface ChatMessage {
  id: string;
  conversationId: string;
  senderId: string;
  senderName: string;
  text: string;
  createdAt: string;
}

export interface ChatConversation {
  id: string;
  productId: string;
  productTitle: string;
  productPrice: number;
  productImage: string;
  buyerId: string;
  buyerName: string;
  sellerId: string;
  sellerName: string;
  lastMessageText: string;
  lastMessageAt: string;
  unreadForBuyer: number;
  unreadForSeller: number;
  messages: ChatMessage[];
}

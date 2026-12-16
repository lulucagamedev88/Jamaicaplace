import React, { useState, useEffect, useMemo } from 'react';
import { useApp } from '../context/AppContext';
import { Auction, AuctionStatus } from '../types';
import { OptimizedImage } from './OptimizedImage';
import {
  Gavel,
  Clock,
  Heart,
  Plus,
  Search,
  Trophy,
  AlertTriangle,
  CheckCircle2,
  X,
  ArrowLeft,
  Shield,
  PauseCircle,
  Ban,
  PlayCircle,
} from 'lucide-react';
import { AnimatePresence, m } from 'motion/react';

function useCountdown(targetIso?: string) {
  const [now, setNow] = useState(() => Date.now());

  useEffect(() => {
    if (!targetIso) return;
    const id = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(id);
  }, [targetIso]);

  if (!targetIso) {
    return { expired: true, label: '00:00:00', msLeft: 0 };
  }

  const diff = new Date(targetIso).getTime() - now;
  if (diff <= 0) {
    return { expired: true, label: 'Encerrada', msLeft: 0 };
  }

  const days = Math.floor(diff / 86400000);
  const hours = Math.floor((diff % 86400000) / 3600000);
  const mins = Math.floor((diff % 3600000) / 60000);
  const secs = Math.floor((diff % 60000) / 1000);

  const pad = (n: number) => String(n).padStart(2, '0');
  const label =
    days > 0
      ? `${days}d ${pad(hours)}h ${pad(mins)}m`
      : `${pad(hours)}:${pad(mins)}:${pad(secs)}`;

  return { expired: false, label, msLeft: diff };
}

const statusMeta: Record<AuctionStatus, { label: string; colorClass: string }> = {
  DRAFT: { label: 'Rascunho', colorClass: 'bg-surface-secondary text-muted border-theme' },
  SCHEDULED: { label: 'Agendada', colorClass: 'bg-blue-500/15 text-blue-400 border-blue-500/30' },
  ACTIVE: { label: 'A decorrer', colorClass: 'bg-[#FF7900] text-[#111111] border-[#FF7900]' },
  SUSPENDED: { label: 'Suspensa', colorClass: 'bg-amber-500/15 text-amber-400 border-amber-500/30' },
  ENDED: { label: 'Encerrada', colorClass: 'bg-emerald-500/15 text-emerald-400 border-emerald-500/30' },
  ENDED_NO_WINNER: { label: 'Sem ofertas', colorClass: 'bg-surface-secondary text-muted border-theme' },
  PAYMENT_PENDING: { label: 'Aguarda pagamento', colorClass: 'bg-amber-500/15 text-amber-400 border-amber-500/30' },
  PAYMENT_EXPIRED: { label: 'Prazo expirado', colorClass: 'bg-red-500/15 text-red-400 border-red-500/30' },
  COMPLETED: { label: 'Concluída', colorClass: 'bg-emerald-500/20 text-emerald-400 border-emerald-500/30' },
  CANCELLED: { label: 'Cancelada', colorClass: 'bg-red-500/15 text-red-400 border-red-500/30' },
};

interface AuctionCardProps {
  auction: Auction;
  index: number;
  isFav: boolean;
  onToggleFav: (id: string) => void;
  onOpen: (id: string) => void;
}

const AuctionCard: React.FC<AuctionCardProps> = ({
  auction,
  index,
  isFav,
  onToggleFav,
  onOpen,
}) => {
  const countdown = useCountdown(
    auction.status === 'SCHEDULED' ? auction.startTime : auction.endTime
  );
  const badge = statusMeta[auction.status];
  const minNextBid =
    auction.bidsCount === 0
      ? auction.startingPrice
      : auction.currentBid + auction.minIncrement;

  return (
    <m.article
      initial={{ opacity: 0, y: 14 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.25, delay: Math.min(index * 0.05, 0.2) }}
      whileHover={{ y: -3 }}
      onClick={() => onOpen(auction.id)}
      className="group cursor-pointer rounded-2xl bg-surface border border-theme hover:border-[#FF7900]/70 overflow-hidden flex flex-col justify-between transition-colors"
    >
      <div className="relative aspect-[4/3] bg-surface-secondary overflow-hidden">
        <OptimizedImage
          src={auction.images[0]}
          alt={auction.title}
          sizes="(max-width: 639px) 92vw, (max-width: 1023px) 46vw, 32vw"
          className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-transparent to-black/25" />

        <div className="absolute top-3 left-3 right-3 flex items-center justify-between gap-2">
          <span
            className={`px-2.5 py-1 rounded-lg border font-sans text-[11px] font-bold ${badge.colorClass}`}
          >
            {badge.label}
          </span>
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onToggleFav(auction.id);
            }}
            aria-label="Favorito"
            className={`w-9 h-9 rounded-full flex items-center justify-center transition-colors ${
              isFav ? 'bg-[#FF7900] text-[#111111]' : 'bg-black/75 text-white hover:bg-black'
            }`}
          >
            <Heart className={`w-4 h-4 ${isFav ? 'fill-current' : ''}`} />
          </button>
        </div>

        <div className="absolute bottom-2.5 left-3 right-3 flex items-center justify-between gap-2 text-white">
          <span className="px-2 py-0.5 rounded-md bg-black/75 font-sans text-[11px] font-semibold">
            {auction.category}
          </span>
          <span className="px-2.5 py-1 rounded-lg bg-black/80 font-sans text-xs font-bold text-[#FF7900] inline-flex items-center gap-1.5 tabular-nums">
            <Clock className="w-3.5 h-3.5" />
            {auction.status === 'ACTIVE' || auction.status === 'SCHEDULED'
              ? countdown.label
              : badge.label}
          </span>
        </div>
      </div>

      <div className="p-4 space-y-3 flex-1 flex flex-col justify-between">
        <div>
          <h3 className="font-sans text-base font-bold text-primary line-clamp-2 group-hover:text-[#FF7900] transition-colors">
            {auction.title}
          </h3>
          <p className="font-sans text-xs text-muted mt-1 tabular-nums">
            {auction.bidsCount} {auction.bidsCount === 1 ? 'oferta registada' : 'ofertas registadas'}
            {auction.winnerName ? ` • Líder: ${auction.winnerName}` : ''}
          </p>
        </div>

        <div className="pt-3 border-t border-theme space-y-2.5">
          <div className="flex items-baseline justify-between gap-2">
            <div>
              <p className="font-sans text-[11px] text-muted">
                {auction.bidsCount === 0 ? 'Preço inicial' : 'Oferta atual'}
              </p>
              <p className="font-sans text-lg font-extrabold text-[#FF7900] tabular-nums">
                {auction.currentBid.toLocaleString('pt-AO')} Kz
              </p>
            </div>
            <div className="text-right">
              <p className="font-sans text-[11px] text-muted">Incremento mín.</p>
              <p className="font-sans text-xs font-bold text-primary tabular-nums">
                +{auction.minIncrement.toLocaleString('pt-AO')} Kz
              </p>
            </div>
          </div>

          <button
            type="button"
            className="btn-accent w-full min-h-[42px] px-4 py-2 rounded-xl font-sans text-xs sm:text-sm flex items-center justify-center gap-2"
          >
            <Gavel className="w-4 h-4" />
            <span>
              {auction.status === 'ACTIVE'
                ? `Licitar desde ${minNextBid.toLocaleString('pt-AO')} Kz`
                : 'Ver Detalhes da Licitação'}
            </span>
          </button>
        </div>
      </div>
    </m.article>
  );
};

interface AuctionDetailModalProps {
  auction: Auction;
  onClose: () => void;
}

const AuctionDetailModal: React.FC<AuctionDetailModalProps> = ({ auction, onClose }) => {
  const {
    placeBid,
    currentUser,
    userRole,
    updateAuctionStatus,
    markAuctionPaid,
    showToast,
    lastResumedFeedback,
    clearResumedFeedback,
  } = useApp();

  const countdown = useCountdown(
    auction.status === 'SCHEDULED' ? auction.startTime : auction.endTime
  );
  const paymentCountdown = useCountdown(auction.paymentDeadlineTimestamp);

  const minRequired =
    auction.bidsCount === 0
      ? auction.startingPrice
      : auction.currentBid + auction.minIncrement;

  const [bidAmount, setBidAmount] = useState<string>(String(minRequired));
  const [feedback, setFeedback] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);

  useEffect(() => {
    setBidAmount(String(minRequired));
  }, [minRequired]);

  useEffect(() => {
    if (
      lastResumedFeedback?.actionType === 'place-bid' &&
      lastResumedFeedback.targetId === auction.id
    ) {
      setFeedback({
        type: lastResumedFeedback.success ? 'ok' : 'err',
        text: lastResumedFeedback.message,
      });
      clearResumedFeedback();
    }
  }, [auction.id, clearResumedFeedback, lastResumedFeedback]);

  const isWinner =
    currentUser.isAuthenticated &&
    (auction.status === 'ENDED' || auction.status === 'PAYMENT_PENDING') &&
    auction.winnerId === currentUser.id;

  const handleBidSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const numeric = Number(bidAmount);
    if (Number.isNaN(numeric)) {
      setFeedback({ type: 'err', text: 'Indique um valor numérico válido.' });
      return;
    }
    const res = await placeBid(auction.id, numeric);
    setFeedback({ type: res.success ? 'ok' : 'err', text: res.message });
  };

  const badge = statusMeta[auction.status];

  return (
    <m.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="fixed inset-0 z-50 bg-black/75 backdrop-blur-xs flex items-end sm:items-center justify-center p-0 sm:p-4 overflow-y-auto"
    >
      <m.div
        initial={{ y: 24, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        exit={{ y: 24, opacity: 0 }}
        className="w-full max-w-3xl bg-surface border border-theme rounded-t-3xl sm:rounded-3xl overflow-hidden shadow-2xl max-h-[92vh] flex flex-col"
      >
        {/* Top Modal Header */}
        <div className="p-4 sm:p-5 border-b border-theme flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 min-w-0">
            <span className="px-2.5 py-1 rounded-lg bg-[#FF7900]/15 text-[#FF7900] font-sans text-xs font-bold shrink-0">
              Quem Dá Mais?
            </span>
            <span className={`px-2.5 py-1 rounded-lg border font-sans text-xs font-bold shrink-0 ${badge.colorClass}`}>
              {badge.label}
            </span>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Fechar janela de licitação"
            className="w-9 h-9 rounded-xl border border-theme bg-surface-secondary text-primary flex items-center justify-center hover:border-[#FF7900]"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Scrollable Content */}
        <div className="p-4 sm:p-6 overflow-y-auto space-y-6 pb-[calc(1.5rem+env(safe-area-inset-bottom))]">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-5 items-start">
            <OptimizedImage
              src={auction.images[0]}
              alt={auction.title}
              priority="hero"
              sizes="(max-width: 767px) 92vw, 420px"
              className="w-full aspect-[4/3] rounded-2xl object-cover border border-theme"
            />

            <div className="space-y-4">
              <div>
                <p className="font-sans text-xs font-semibold text-[#FF7900]">
                  {auction.category}
                </p>
                <h2 className="font-sans text-xl sm:text-2xl font-extrabold text-primary mt-1">
                  {auction.title}
                </h2>
              </div>

              <p className="font-sans text-sm text-secondary leading-relaxed">
                {auction.description}
              </p>

              <div className="grid grid-cols-2 gap-3 p-3.5 rounded-2xl bg-surface-secondary border border-theme">
                <div>
                  <p className="font-sans text-[11px] text-muted">Oferta Atual</p>
                  <p className="font-sans text-xl font-extrabold text-[#FF7900] tabular-nums">
                    {auction.currentBid.toLocaleString('pt-AO')} Kz
                  </p>
                </div>
                <div>
                  <p className="font-sans text-[11px] text-muted">Tempo Restante</p>
                  <p className="font-sans text-base font-bold text-primary tabular-nums flex items-center gap-1 mt-0.5">
                    <Clock className="w-4 h-4 text-[#FF7900]" />
                    {auction.status === 'ACTIVE' || auction.status === 'SCHEDULED'
                      ? countdown.label
                      : badge.label}
                  </p>
                </div>
                <div>
                  <p className="font-sans text-[11px] text-muted">Incremento Mínimo</p>
                  <p className="font-sans text-sm font-bold text-primary tabular-nums">
                    +{auction.minIncrement.toLocaleString('pt-AO')} Kz
                  </p>
                </div>
                <div>
                  <p className="font-sans text-[11px] text-muted">Líder Atual</p>
                  <p className="font-sans text-sm font-bold text-primary truncate">
                    {auction.winnerName || 'Sem ofertas ainda'}
                  </p>
                </div>
              </div>
            </div>
          </div>

          {/* Winner Checkout Block */}
          {isWinner && (
            <div className="p-4 sm:p-5 rounded-2xl bg-emerald-500/10 border border-emerald-500/35 space-y-3">
              <div className="flex items-start justify-between gap-3 flex-wrap">
                <div className="flex items-center gap-2.5">
                  <Trophy className="w-6 h-6 text-[#FF7900] shrink-0" />
                  <div>
                    <h3 className="font-sans text-base font-bold text-primary">
                      Parabéns! Venceu esta licitação
                    </h3>
                    <p className="font-sans text-xs text-secondary tabular-nums">
                      Prazo para pagamento: {paymentCountdown.label}
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    markAuctionPaid(auction.id);
                    showToast('Liquidação em modo Sandbox registada com sucesso!');
                  }}
                  className="btn-accent px-5 py-2.5 rounded-xl font-sans text-sm"
                >
                  PAGAR AGORA (SANDBOX)
                </button>
              </div>
            </div>
          )}

          {/* Contingency notice if payment expired */}
          {auction.status === 'PAYMENT_EXPIRED' && (
            <div className="p-4 rounded-2xl bg-red-500/10 border border-red-500/30 flex items-start gap-3">
              <AlertTriangle className="w-5 h-5 text-red-400 shrink-0 mt-0.5" />
              <div className="space-y-1">
                <p className="font-sans text-sm font-bold text-primary">
                  Prazo de Pagamento Expirado
                </p>
                <p className="font-sans text-xs text-secondary">
                  O vencedor não liquidou dentro do limite. O administrador pode reabrir a licitação ou contactar o segundo licitante.
                </p>
              </div>
            </div>
          )}

          {/* Active Bidding Form */}
          {auction.status === 'ACTIVE' && (
            <form
              onSubmit={handleBidSubmit}
              className="p-4 sm:p-5 rounded-2xl bg-surface-secondary border border-theme space-y-4"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h3 className="font-sans text-sm font-bold text-primary">
                  Colocar Nova Oferta
                </h3>
                <span className="font-sans text-xs text-muted tabular-nums">
                  Mínimo permitido: {minRequired.toLocaleString('pt-AO')} Kz
                </span>
              </div>

              <div className="flex flex-wrap gap-2">
                {[1, 2, 5].map((mult) => {
                  const quickVal =
                    (auction.bidsCount === 0 ? auction.startingPrice : auction.currentBid) +
                    auction.minIncrement * mult;
                  return (
                    <button
                      key={mult}
                      type="button"
                      onClick={() => setBidAmount(String(quickVal))}
                      className="px-3 py-1.5 rounded-xl bg-surface border border-theme hover:border-[#FF7900] font-sans text-xs font-bold text-primary tabular-nums transition-colors"
                    >
                      {quickVal.toLocaleString('pt-AO')} Kz
                    </button>
                  );
                })}
              </div>

              <div className="flex flex-col sm:flex-row gap-2.5">
                <input
                  type="number"
                  min={minRequired}
                  step={1000}
                  value={bidAmount}
                  onChange={(e) => setBidAmount(e.target.value)}
                  className="flex-1 h-12 px-4 rounded-xl bg-surface border border-theme font-sans text-base font-bold text-primary tabular-nums focus:outline-none focus:border-[#FF7900]"
                />
                <button
                  type="submit"
                  className="btn-accent h-12 px-6 rounded-xl font-sans text-sm flex items-center justify-center gap-2 shrink-0"
                >
                  <Gavel className="w-4 h-4" />
                  Confirmar Licitação
                </button>
              </div>

              {feedback && (
                <div
                  className={`p-3 rounded-xl font-sans text-xs font-semibold flex items-center gap-2 ${
                    feedback.type === 'ok'
                      ? 'bg-emerald-500/15 text-emerald-400'
                      : 'bg-red-500/15 text-red-400'
                  }`}
                >
                  {feedback.type === 'ok' ? (
                    <CheckCircle2 className="w-4 h-4 shrink-0" />
                  ) : (
                    <AlertTriangle className="w-4 h-4 shrink-0" />
                  )}
                  <span>{feedback.text}</span>
                </div>
              )}
            </form>
          )}

          {/* Admin Status Actions */}
          {userRole === 'admin' && (
            <div className="p-4 rounded-2xl bg-surface-secondary border border-[#FF7900]/40 space-y-3">
              <p className="font-sans text-xs font-bold text-[#FF7900] uppercase tracking-wider flex items-center gap-1.5">
                <Shield className="w-4 h-4" />
                Controlo Administrativo
              </p>
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => updateAuctionStatus(auction.id, 'ACTIVE')}
                  className="px-3 py-2 rounded-xl bg-surface border border-theme hover:border-[#FF7900] font-sans text-xs font-bold text-primary inline-flex items-center gap-1.5"
                >
                  <PlayCircle className="w-3.5 h-3.5 text-emerald-400" />
                  Ativar
                </button>
                <button
                  type="button"
                  onClick={() => updateAuctionStatus(auction.id, 'SUSPENDED')}
                  className="px-3 py-2 rounded-xl bg-surface border border-theme hover:border-[#FF7900] font-sans text-xs font-bold text-primary inline-flex items-center gap-1.5"
                >
                  <PauseCircle className="w-3.5 h-3.5 text-amber-400" />
                  Suspender
                </button>
                <button
                  type="button"
                  onClick={() => updateAuctionStatus(auction.id, 'CANCELLED')}
                  className="px-3 py-2 rounded-xl bg-surface border border-theme hover:border-red-500 font-sans text-xs font-bold text-red-400 inline-flex items-center gap-1.5"
                >
                  <Ban className="w-3.5 h-3.5" />
                  Cancelar
                </button>
              </div>
            </div>
          )}

          {/* Bid History */}
          <div className="space-y-3">
            <h3 className="font-sans text-sm font-bold text-primary uppercase tracking-wider">
              Histórico de Ofertas ({auction.bids.length})
            </h3>
            {auction.bids.length === 0 ? (
              <p className="font-sans text-sm text-muted">
                Ainda sem ofertas. Seja o primeiro a licitar!
              </p>
            ) : (
              <div className="divide-y divide-[var(--border-default)] rounded-2xl border border-theme overflow-hidden">
                {auction.bids.map((bid, idx) => (
                  <div
                    key={bid.id}
                    className={`p-3.5 flex items-center justify-between gap-3 ${
                      idx === 0 ? 'bg-[#FF7900]/10' : 'bg-surface'
                    }`}
                  >
                    <div>
                      <p className="font-sans text-sm font-bold text-primary">
                        {bid.userName}{' '}
                        {idx === 0 && (
                          <span className="ml-1.5 px-2 py-0.5 rounded bg-[#FF7900] text-[#111111] text-[10px] font-bold">
                            Mais Alta
                          </span>
                        )}
                      </p>
                      <p className="font-sans text-xs text-muted">
                        {new Date(bid.timestamp).toLocaleString('pt-AO')}
                      </p>
                    </div>
                    <span className="font-sans text-sm sm:text-base font-extrabold text-[#FF7900] tabular-nums">
                      {bid.amount.toLocaleString('pt-AO')} Kz
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </m.div>
    </m.div>
  );
};

export const AuctionsView: React.FC = () => {
  const {
    auctions,
    products,
    places,
    selectedAuctionId,
    setSelectedAuctionId,
    favoriteAuctions,
    toggleFavoriteAuction,
    currentUser,
    userRole,
    createAuction,
    setCurrentView,
    openAuthModal,
  } = useApp();

  const [categoryFilter, setCategoryFilter] = useState('Todas');
  const [statusFilter, setStatusFilter] = useState('Todas');
  const [search, setSearch] = useState('');
  const [createModalOpen, setCreateModalOpen] = useState(false);

  // Admin Create Form State
  const [linkedProductId, setLinkedProductId] = useState('');
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [category, setCategory] = useState('Tecnologia');
  const [placeSlug, setPlaceSlug] = useState('tech-place');
  const [startingPrice, setStartingPrice] = useState('100000');
  const [minIncrement, setMinIncrement] = useState('5000');
  const [reservePrice, setReservePrice] = useState('');
  const [durationHours, setDurationHours] = useState('48');
  const [paymentHours, setPaymentHours] = useState('48');

  const categories = ['Todas', 'Tecnologia', 'Moda', 'Casa', 'Automóveis', 'Beleza', 'Desporto', 'Outras'];
  const statusTabs = ['Todas', 'A decorrer', 'A terminar em breve', 'Recém-publicadas', 'Encerradas'];

  const selectedAuction = useMemo(
    () => auctions.find((a) => a.id === selectedAuctionId) || null,
    [auctions, selectedAuctionId]
  );

  const filteredAuctions = useMemo(() => {
    const now = Date.now();
    return auctions.filter((auc) => {
      if (categoryFilter !== 'Todas' && auc.category !== categoryFilter) return false;
      if (search.trim()) {
        const q = search.toLowerCase();
        if (
          !auc.title.toLowerCase().includes(q) &&
          !auc.description.toLowerCase().includes(q)
        ) {
          return false;
        }
      }
      if (statusFilter === 'A decorrer') {
        return auc.status === 'ACTIVE' || auc.status === 'SCHEDULED';
      }
      if (statusFilter === 'A terminar em breve') {
        const left = new Date(auc.endTime).getTime() - now;
        return auc.status === 'ACTIVE' && left > 0 && left <= 86400000;
      }
      if (statusFilter === 'Recém-publicadas') {
        const age = now - new Date(auc.createdAt).getTime();
        return age <= 86400000 * 2;
      }
      if (statusFilter === 'Encerradas') {
        return ['ENDED', 'ENDED_NO_WINNER', 'COMPLETED', 'PAYMENT_EXPIRED', 'CANCELLED'].includes(
          auc.status
        );
      }
      return true;
    });
  }, [auctions, categoryFilter, statusFilter, search]);

  const handleSelectLinkedProduct = (prodId: string) => {
    setLinkedProductId(prodId);
    const p = products.find((item) => item.id === prodId);
    if (p) {
      setTitle(p.title);
      setDescription(p.description);
      setPlaceSlug(p.placeSlug);
      setStartingPrice(String(Math.round(p.price * 0.6)));
    }
  };

  const handleCreateAuction = async (e: React.FormEvent) => {
    e.preventDefault();
    const linked = products.find((p) => p.id === linkedProductId);
    const now = Date.now();
    const durMs = Math.max(1, Number(durationHours) || 24) * 3600000;
    await createAuction({
      title: title.trim(),
      description: description.trim(),
      category,
      placeSlug,
      images: linked?.images.length
        ? linked.images
        : ['/src/assets/images/jam_hero_market_1796720486008.jpg'],
      startingPrice: Math.max(1000, Number(startingPrice) || 50000),
      minIncrement: Math.max(500, Number(minIncrement) || 5000),
      reservePrice: reservePrice ? Number(reservePrice) : undefined,
      startTime: new Date(now).toISOString(),
      endTime: new Date(now + durMs).toISOString(),
      status: 'ACTIVE',
      paymentDeadlineHours: Math.max(1, Number(paymentHours) || 48),
    });
    setCreateModalOpen(false);
    setTitle('');
    setDescription('');
    setLinkedProductId('');
  };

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
            <div className="flex items-center gap-2.5">
              <div className="w-10 h-10 rounded-xl bg-[#FF7900] text-[#111111] flex items-center justify-center shrink-0">
                <Gavel className="w-5 h-5" />
              </div>
              <h1 className="font-sans text-2xl sm:text-4xl font-extrabold text-primary">
                Quem Dá Mais?
              </h1>
            </div>
            <p className="font-sans text-sm sm:text-base text-secondary">
              Sistema oficial de licitação ascendente do Jamaicaplace com encerramento automático.
            </p>
          </div>

          {userRole === 'admin' ? (
            <button
              type="button"
              onClick={() => setCreateModalOpen(true)}
              className="btn-accent min-h-[44px] px-5 py-2.5 rounded-xl font-sans text-sm inline-flex items-center justify-center gap-2 shrink-0"
            >
              <Plus className="w-4 h-4" />
              Nova Licitação
            </button>
          ) : currentUser.isAuthenticated ? (
            <button
              type="button"
              onClick={() => setCurrentView('account')}
              className="px-4 py-2.5 rounded-xl bg-surface-secondary border border-theme font-sans text-xs font-semibold text-secondary hover:border-[#FF7900] shrink-0"
            >
              Mudar para perfil Admin em Conta para gerir licitações
            </button>
          ) : (
            <button
              type="button"
              onClick={() => openAuthModal('register')}
              className="px-4 py-2.5 rounded-xl bg-surface-secondary border border-theme font-sans text-xs font-semibold text-[#FF7900] hover:border-[#FF7900] shrink-0"
            >
              Crie conta ou entre para licitar em tempo real
            </button>
          )}
        </div>

        {/* Filters */}
        <div className="space-y-4">
          <div className="flex flex-col sm:flex-row gap-3">
            <div className="relative flex-1 max-w-md">
              <Search className="w-4 h-4 text-muted absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Pesquisar em Quem Dá Mais?..."
                className="w-full h-11 pl-10 pr-4 rounded-xl bg-surface-secondary border border-theme text-sm text-primary placeholder:text-muted focus:outline-none focus:border-[#FF7900]"
              />
            </div>

            <div className="flex items-center gap-2 overflow-x-auto pb-1">
              {statusTabs.map((st) => (
                <button
                  key={st}
                  type="button"
                  onClick={() => setStatusFilter(st)}
                  className={`px-3.5 py-2 rounded-xl font-sans text-xs font-semibold whitespace-nowrap border transition-colors ${
                    statusFilter === st
                      ? 'bg-[#FF7900] text-[#111111] border-[#FF7900]'
                      : 'bg-surface-secondary text-secondary border-theme hover:text-primary'
                  }`}
                >
                  {st}
                </button>
              ))}
            </div>
          </div>

          {/* Categories */}
          <div className="flex items-center gap-2 overflow-x-auto pb-1">
            {categories.map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => setCategoryFilter(cat)}
                className={`px-3 py-1.5 rounded-lg font-sans text-xs font-semibold whitespace-nowrap border transition-colors ${
                  categoryFilter === cat
                    ? 'bg-surface border-[#FF7900] text-[#FF7900]'
                    : 'bg-surface border-theme text-muted hover:text-primary'
                }`}
              >
                {cat}
              </button>
            ))}
          </div>
        </div>

        {/* Grid */}
        {filteredAuctions.length === 0 ? (
          <div className="p-10 rounded-2xl bg-surface border border-theme text-center space-y-3">
            <Gavel className="w-10 h-10 text-muted mx-auto" />
            <p className="font-sans text-base font-bold text-primary">
              Nenhuma licitação encontrada para estes filtros.
            </p>
            <button
              type="button"
              onClick={() => {
                setCategoryFilter('Todas');
                setStatusFilter('Todas');
                setSearch('');
              }}
              className="btn-accent px-5 py-2.5 rounded-xl text-sm"
            >
              Ver todas as licitações
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
            {filteredAuctions.map((auction, idx) => (
              <AuctionCard
                key={auction.id}
                auction={auction}
                index={idx}
                isFav={favoriteAuctions.includes(auction.id)}
                onToggleFav={toggleFavoriteAuction}
                onOpen={setSelectedAuctionId}
              />
            ))}
          </div>
        )}
      </div>

      {/* Detail Modal */}
      <AnimatePresence>
        {selectedAuction && (
          <AuctionDetailModal
            auction={selectedAuction}
            onClose={() => setSelectedAuctionId(null)}
          />
        )}
      </AnimatePresence>

      {/* Admin Create Auction Modal */}
      <AnimatePresence>
        {createModalOpen && (
          <m.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 bg-black/75 flex items-center justify-center p-4 overflow-y-auto"
          >
            <m.form
              initial={{ scale: 0.96, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.96, opacity: 0 }}
              onSubmit={handleCreateAuction}
              className="w-full max-w-lg bg-surface border border-theme rounded-2xl p-5 sm:p-6 space-y-4 my-auto"
            >
              <div className="flex items-center justify-between">
                <h2 className="font-sans text-lg font-bold text-primary">
                  Criar Licitação — Quem Dá Mais?
                </h2>
                <button
                  type="button"
                  onClick={() => setCreateModalOpen(false)}
                  className="text-muted hover:text-primary"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              <div>
                <label className="block font-sans text-xs font-bold text-secondary mb-1">
                  Associar Produto Existente (Opcional)
                </label>
                <select
                  value={linkedProductId}
                  onChange={(e) => handleSelectLinkedProduct(e.target.value)}
                  className="w-full h-10 px-3 rounded-xl bg-surface-secondary border border-theme font-sans text-sm text-primary"
                >
                  <option value="">-- Novo item personalizado --</option>
                  {products.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.title} ({p.price.toLocaleString('pt-AO')} Kz)
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block font-sans text-xs font-bold text-secondary mb-1">
                  Nome da Licitação *
                </label>
                <input
                  type="text"
                  required
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="Ex: MacBook Pro M3 Selado"
                  className="w-full h-10 px-3 rounded-xl bg-surface-secondary border border-theme font-sans text-sm text-primary"
                />
              </div>

              <div>
                <label className="block font-sans text-xs font-bold text-secondary mb-1">
                  Descrição *
                </label>
                <textarea
                  rows={3}
                  required
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  className="w-full p-3 rounded-xl bg-surface-secondary border border-theme font-sans text-sm text-primary"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-sans text-xs font-bold text-secondary mb-1">
                    Categoria
                  </label>
                  <select
                    value={category}
                    onChange={(e) => setCategory(e.target.value)}
                    className="w-full h-10 px-3 rounded-xl bg-surface-secondary border border-theme font-sans text-sm text-primary"
                  >
                    {categories
                      .filter((c) => c !== 'Todas')
                      .map((c) => (
                        <option key={c} value={c}>
                          {c}
                        </option>
                      ))}
                  </select>
                </div>
                <div>
                  <label className="block font-sans text-xs font-bold text-secondary mb-1">
                    Place Associado
                  </label>
                  <select
                    value={placeSlug}
                    onChange={(e) => setPlaceSlug(e.target.value)}
                    className="w-full h-10 px-3 rounded-xl bg-surface-secondary border border-theme font-sans text-sm text-primary"
                  >
                    {places.map((p) => (
                      <option key={p.slug} value={p.slug}>
                        {p.name}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block font-sans text-xs font-bold text-secondary mb-1">
                    Base (Kz) *
                  </label>
                  <input
                    type="number"
                    required
                    min={1000}
                    value={startingPrice}
                    onChange={(e) => setStartingPrice(e.target.value)}
                    className="w-full h-10 px-3 rounded-xl bg-surface-secondary border border-theme font-sans text-sm text-primary"
                  />
                </div>
                <div>
                  <label className="block font-sans text-xs font-bold text-secondary mb-1">
                    Incremento (Kz)
                  </label>
                  <input
                    type="number"
                    required
                    min={500}
                    value={minIncrement}
                    onChange={(e) => setMinIncrement(e.target.value)}
                    className="w-full h-10 px-3 rounded-xl bg-surface-secondary border border-theme font-sans text-sm text-primary"
                  />
                </div>
                <div>
                  <label className="block font-sans text-xs font-bold text-secondary mb-1">
                    Duração (horas)
                  </label>
                  <input
                    type="number"
                    required
                    min={1}
                    value={durationHours}
                    onChange={(e) => setDurationHours(e.target.value)}
                    className="w-full h-10 px-3 rounded-xl bg-surface-secondary border border-theme font-sans text-sm text-primary"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-sans text-xs font-bold text-secondary mb-1">
                    Preço Reserva (Opcional)
                  </label>
                  <input
                    type="number"
                    value={reservePrice}
                    onChange={(e) => setReservePrice(e.target.value)}
                    placeholder="Opcional"
                    className="w-full h-10 px-3 rounded-xl bg-surface-secondary border border-theme font-sans text-sm text-primary"
                  />
                </div>
                <div>
                  <label className="block font-sans text-xs font-bold text-secondary mb-1">
                    Prazo Pagamento (h)
                  </label>
                  <input
                    type="number"
                    min={1}
                    value={paymentHours}
                    onChange={(e) => setPaymentHours(e.target.value)}
                    className="w-full h-10 px-3 rounded-xl bg-surface-secondary border border-theme font-sans text-sm text-primary"
                  />
                </div>
              </div>

              <button
                type="submit"
                className="btn-accent w-full min-h-[46px] rounded-xl font-sans text-sm"
              >
                Publicar Licitação
              </button>
            </m.form>
          </m.div>
        )}
      </AnimatePresence>
    </div>
  );
};

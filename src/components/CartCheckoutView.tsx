import React, { useState, useMemo, useEffect } from 'react';
import { useApp } from '../context/AppContext';
import { Order } from '../types';
import { OptimizedImage } from './OptimizedImage';
import {
  ShoppingBag,
  Trash2,
  Plus,
  Minus,
  CheckCircle2,
  AlertTriangle,
  ShieldCheck,
  ArrowLeft,
  CreditCard,
} from 'lucide-react';

export const CartCheckoutView: React.FC = () => {
  const {
    cart,
    updateCartQuantity,
    removeFromCart,
    currentUser,
    createOrder,
    setCurrentView,
    showToast,
    requireAuth,
  } = useApp();

  const defaultAddr = currentUser.addresses.find((a) => a.isDefault) || currentUser.addresses[0];

  const [customerName, setCustomerName] = useState(currentUser.name || '');
  const [phone, setPhone] = useState(currentUser.phone || '');
  const [email, setEmail] = useState(currentUser.email || '');
  const [street, setStreet] = useState(defaultAddr?.street || '');
  const [city, setCity] = useState(defaultAddr?.city || 'Luanda');
  const [province, setProvince] = useState(defaultAddr?.province || 'Luanda');
  const [notes, setNotes] = useState('');
  const [paymentMethod, setPaymentMethod] = useState<Order['paymentMethod']>('multicaixa-express');
  const [completedOrder, setCompletedOrder] = useState<Order | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  // Group cart items by seller for transparent multi-vendor delivery preview
  const sellerGroups = useMemo(() => {
    const map = new Map<string, { sellerName: string; items: typeof cart; subtotal: number }>();
    cart.forEach((item) => {
      const sid = item.product.sellerId;
      if (!map.has(sid)) {
        map.set(sid, { sellerName: item.product.sellerName, items: [], subtotal: 0 });
      }
      const group = map.get(sid)!;
      group.items.push(item);
      group.subtotal += item.product.price * item.quantity;
    });
    return Array.from(map.entries());
  }, [cart]);

  const itemsSubtotal = cart.reduce((sum, i) => sum + i.product.price * i.quantity, 0);
  const deliveryTotal = sellerGroups.length * 2500;
  const grandTotal = itemsSubtotal + deliveryTotal;

  useEffect(() => {
    if (!currentUser.isAuthenticated) return;
    if (!customerName && currentUser.name) setCustomerName(currentUser.name);
    if (!phone && currentUser.phone) setPhone(currentUser.phone);
    if (!email && currentUser.email) setEmail(currentUser.email);
  }, [currentUser.isAuthenticated, currentUser.name, currentUser.phone, currentUser.email, customerName, phone, email]);

  const handlePlaceOrder = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);

    if (
      !requireAuth({
        type: 'checkout',
        label: 'Confirmar e registar encomenda no Checkout',
      })
    ) {
      return;
    }

    const res = await createOrder({
      userId: currentUser.id,
      customerName: customerName.trim(),
      email: email.trim(),
      phone: phone.trim(),
      address: {
        street: street.trim(),
        city: city.trim(),
        province: province.trim(),
        notes: notes.trim() || undefined,
      },
      subOrders: [],
      totalAmount: grandTotal,
      paymentMethod,
    });

    if (!res.success) {
      setErrorMsg(res.message || 'Não foi possível concluir o pedido.');
      return;
    }

    if (res.order) {
      setCompletedOrder(res.order);
      showToast(`Pedido ${res.order.id} registado em modo Sandbox!`);
    }
  };

  if (completedOrder) {
    return (
      <div className="bg-app text-primary py-12 px-4 sm:px-6">
        <div className="max-w-2xl mx-auto p-6 sm:p-8 rounded-3xl bg-surface border border-theme space-y-6 text-center">
          <div className="w-16 h-16 rounded-2xl bg-[#FF7900]/15 text-[#FF7900] flex items-center justify-center mx-auto">
            <CheckCircle2 className="w-9 h-9" />
          </div>

          <div className="space-y-2">
            <span className="inline-block px-3 py-1 rounded-full bg-amber-500/15 border border-amber-500/30 font-sans text-xs font-bold text-amber-400">
              Ambiente Sandbox / Teste
            </span>
            <h1 className="font-sans text-2xl sm:text-3xl font-extrabold text-primary">
              Pedido Registado com Sucesso!
            </h1>
            <p className="font-sans text-sm text-secondary">
              Referência do Pedido:{' '}
              <strong className="text-[#FF7900] tabular-nums">{completedOrder.id}</strong>
            </p>
          </div>

          <div className="p-4 rounded-2xl bg-surface-secondary border border-theme text-left space-y-2 font-sans text-sm">
            <div className="flex justify-between">
              <span className="text-secondary">Cliente</span>
              <span className="font-bold text-primary">{completedOrder.customerName}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-secondary">Subpedidos por Loja</span>
              <span className="font-bold text-primary tabular-nums">
                {completedOrder.subOrders.length}
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-secondary">Total Estimado</span>
              <span className="font-extrabold text-[#FF7900] tabular-nums">
                {completedOrder.totalAmount.toLocaleString('pt-AO')} Kz
              </span>
            </div>
          </div>

          <div className="flex flex-col sm:flex-row gap-3 pt-2">
            <button
              type="button"
              onClick={() => setCurrentView('account')}
              className="btn-accent flex-1 min-h-[46px] rounded-xl font-sans text-sm"
            >
              Acompanhar na Minha Conta
            </button>
            <button
              type="button"
              onClick={() => setCurrentView('places')}
              className="flex-1 min-h-[46px] rounded-xl bg-surface-secondary border border-theme hover:border-[#FF7900] font-sans text-sm font-bold text-primary"
            >
              Continuar a Comprar
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="bg-app text-primary py-8 sm:py-12 px-4 sm:px-6">
      <div className="max-w-7xl mx-auto space-y-8">
        <div className="space-y-1 border-b border-theme pb-5">
          <button
            type="button"
            onClick={() => setCurrentView('places')}
            className="inline-flex items-center gap-1.5 font-sans text-xs font-semibold text-[#FF7900] hover:underline"
          >
            <ArrowLeft className="w-4 h-4" />
            Continuar a explorar Places
          </button>
          <h1 className="font-sans text-2xl sm:text-3xl font-extrabold text-primary">
            Carrinho & Finalização de Compra
          </h1>
        </div>

        {cart.length === 0 ? (
          <div className="p-10 sm:p-14 rounded-2xl bg-surface border border-theme text-center space-y-4">
            <ShoppingBag className="w-12 h-12 text-muted mx-auto" />
            <h2 className="font-sans text-lg font-bold text-primary">
              O seu carrinho está vazio
            </h2>
            <p className="font-sans text-sm text-secondary max-w-md mx-auto">
              Adiciona artigos dos diferentes Places of Market para simular uma compra multi-vendedor.
            </p>
            <button
              type="button"
              onClick={() => setCurrentView('places')}
              className="btn-accent px-6 py-3 rounded-xl text-sm"
            >
              Explorar Places of Market
            </button>
          </div>
        ) : (
          <form onSubmit={handlePlaceOrder} className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            {/* Left Column: Cart Groups + Shipping + Payment */}
            <div className="lg:col-span-7 space-y-6">
              {/* Items Grouped by Seller */}
              <div className="space-y-4">
                <h2 className="font-sans text-lg font-bold text-primary">
                  Artigos por Vendedor ({sellerGroups.length})
                </h2>
                {sellerGroups.map(([sellerId, group]) => (
                  <div
                    key={sellerId}
                    className="p-4 sm:p-5 rounded-2xl bg-surface border border-theme space-y-3"
                  >
                    <div className="flex items-center justify-between border-b border-theme pb-2.5">
                      <span className="font-sans text-sm font-bold text-[#FF7900]">
                        Loja: {group.sellerName}
                      </span>
                      <span className="font-sans text-xs text-muted tabular-nums">
                        Envio: 2.500 Kz
                      </span>
                    </div>
                    {group.items.map((item) => (
                      <div key={item.product.id} className="flex items-center gap-3 py-1">
                        <OptimizedImage
                          src={item.product.images[0]}
                          alt={item.product.title}
                          width={64}
                          height={64}
                          sizes="64px"
                          className="w-16 h-16 rounded-xl object-cover shrink-0"
                        />
                        <div className="flex-1 min-w-0">
                          <p className="font-sans text-sm font-bold text-primary truncate">
                            {item.product.title}
                          </p>
                          <p className="font-sans text-xs font-bold text-[#FF7900] tabular-nums">
                            {item.product.price.toLocaleString('pt-AO')} Kz / un.
                          </p>
                        </div>
                        <div className="flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() =>
                              updateCartQuantity(item.product.id, item.quantity - 1)
                            }
                            className="w-8 h-8 rounded-lg bg-surface-secondary border border-theme flex items-center justify-center text-primary"
                          >
                            <Minus className="w-3.5 h-3.5" />
                          </button>
                          <span className="w-6 text-center font-sans text-xs font-bold tabular-nums">
                            {item.quantity}
                          </span>
                          <button
                            type="button"
                            disabled={item.quantity >= item.product.stock}
                            onClick={() =>
                              updateCartQuantity(item.product.id, item.quantity + 1)
                            }
                            className="w-8 h-8 rounded-lg bg-surface-secondary border border-theme flex items-center justify-center text-primary disabled:opacity-40"
                          >
                            <Plus className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => removeFromCart(item.product.id)}
                            aria-label="Remover"
                            className="w-8 h-8 rounded-lg text-muted hover:text-red-400 flex items-center justify-center"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                ))}
              </div>

              {/* Delivery Details — Responsive 1-col on 320px, 2-col on sm+ */}
              <div className="p-4 sm:p-6 rounded-2xl bg-surface border border-theme space-y-4">
                <h2 className="font-sans text-lg font-bold text-primary">
                  Dados de Entrega em Angola
                </h2>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block font-sans text-xs font-bold text-secondary mb-1.5">
                      Nome Completo *
                    </label>
                    <input
                      type="text"
                      required
                      value={customerName}
                      onChange={(e) => setCustomerName(e.target.value)}
                      className="w-full h-11 px-3.5 rounded-xl bg-surface-secondary border border-theme font-sans text-sm text-primary"
                    />
                  </div>
                  <div>
                    <label className="block font-sans text-xs font-bold text-secondary mb-1.5">
                      Telemóvel *
                    </label>
                    <input
                      type="tel"
                      required
                      value={phone}
                      onChange={(e) => setPhone(e.target.value)}
                      placeholder="+244 923 000 000"
                      className="w-full h-11 px-3.5 rounded-xl bg-surface-secondary border border-theme font-sans text-sm text-primary"
                    />
                  </div>
                </div>

                <div>
                  <label className="block font-sans text-xs font-bold text-secondary mb-1.5">
                    Email *
                  </label>
                  <input
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className="w-full h-11 px-3.5 rounded-xl bg-surface-secondary border border-theme font-sans text-sm text-primary"
                  />
                </div>

                <div>
                  <label className="block font-sans text-xs font-bold text-secondary mb-1.5">
                    Endereço / Rua / Referência *
                  </label>
                  <input
                    type="text"
                    required
                    value={street}
                    onChange={(e) => setStreet(e.target.value)}
                    className="w-full h-11 px-3.5 rounded-xl bg-surface-secondary border border-theme font-sans text-sm text-primary"
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block font-sans text-xs font-bold text-secondary mb-1.5">
                      Município / Cidade *
                    </label>
                    <input
                      type="text"
                      required
                      value={city}
                      onChange={(e) => setCity(e.target.value)}
                      className="w-full h-11 px-3.5 rounded-xl bg-surface-secondary border border-theme font-sans text-sm text-primary"
                    />
                  </div>
                  <div>
                    <label className="block font-sans text-xs font-bold text-secondary mb-1.5">
                      Província *
                    </label>
                    <input
                      type="text"
                      required
                      value={province}
                      onChange={(e) => setProvince(e.target.value)}
                      className="w-full h-11 px-3.5 rounded-xl bg-surface-secondary border border-theme font-sans text-sm text-primary"
                    />
                  </div>
                </div>

                <div>
                  <label className="block font-sans text-xs font-bold text-secondary mb-1.5">
                    Notas de Entrega (Opcional)
                  </label>
                  <input
                    type="text"
                    value={notes}
                    onChange={(e) => setNotes(e.target.value)}
                    placeholder="Ex: Ligar ao chegar à portaria"
                    className="w-full h-11 px-3.5 rounded-xl bg-surface-secondary border border-theme font-sans text-sm text-primary"
                  />
                </div>
              </div>

              {/* Payment Method (Explicit Sandbox/Test Labeling) */}
              <div className="p-4 sm:p-6 rounded-2xl bg-surface border border-theme space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h2 className="font-sans text-lg font-bold text-primary flex items-center gap-2">
                    <CreditCard className="w-5 h-5 text-[#FF7900]" />
                    Método de Pagamento
                  </h2>
                  <span className="px-2.5 py-1 rounded-lg bg-amber-500/15 border border-amber-500/30 font-sans text-[11px] font-bold text-amber-400">
                    Modo Sandbox / Teste
                  </span>
                </div>

                <div className="p-3 rounded-xl bg-surface-secondary border border-theme font-sans text-xs text-secondary flex items-start gap-2">
                  <AlertTriangle className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
                  <span>
                    Nenhum débito bancário real é processado neste protótipo. Ao confirmar, o pedido é registado com estado <strong>Sandbox / Teste</strong>.
                  </span>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {[
                    { id: 'multicaixa-express', label: 'MULTICAIXA Express (Teste)' },
                    { id: 'multicaixa-ref', label: 'Referência MULTICAIXA (Teste)' },
                    { id: 'unitel-money', label: 'UNITEL Money (Teste)' },
                    { id: 'sandbox-card', label: 'Cartão Bancário (Sandbox)' },
                  ].map((pm) => {
                    const active = paymentMethod === pm.id;
                    return (
                      <button
                        key={pm.id}
                        type="button"
                        onClick={() => setPaymentMethod(pm.id as Order['paymentMethod'])}
                        className={`p-3.5 rounded-xl border text-left font-sans text-xs sm:text-sm font-bold transition-colors ${
                          active
                            ? 'bg-[#FF7900]/15 border-[#FF7900] text-[#FF7900]'
                            : 'bg-surface-secondary border-theme text-primary hover:border-[#FF7900]/60'
                        }`}
                      >
                        {pm.label}
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>

            {/* Right Column: Summary */}
            <aside className="lg:col-span-5 sticky top-24 p-5 sm:p-6 rounded-2xl bg-surface border border-theme space-y-5">
              <h2 className="font-sans text-lg font-bold text-primary border-b border-theme pb-3">
                Resumo do Pedido
              </h2>

              <div className="space-y-2.5 font-sans text-sm">
                <div className="flex justify-between text-secondary">
                  <span>Subtotal dos produtos</span>
                  <span className="font-semibold text-primary tabular-nums">
                    {itemsSubtotal.toLocaleString('pt-AO')} Kz
                  </span>
                </div>
                <div className="flex justify-between text-secondary">
                  <span>Portes ({sellerGroups.length} vendedores)</span>
                  <span className="font-semibold text-primary tabular-nums">
                    {deliveryTotal.toLocaleString('pt-AO')} Kz
                  </span>
                </div>
                <div className="pt-3 border-t border-theme flex justify-between items-baseline">
                  <span className="font-bold text-primary">Total a Pagar</span>
                  <span className="text-2xl font-extrabold text-[#FF7900] tabular-nums">
                    {grandTotal.toLocaleString('pt-AO')} Kz
                  </span>
                </div>
              </div>

              {errorMsg && (
                <div className="p-3 rounded-xl bg-red-500/15 border border-red-500/30 font-sans text-xs font-semibold text-red-400">
                  {errorMsg}
                </div>
              )}

              <button
                type="submit"
                className="btn-accent w-full min-h-[48px] px-5 py-3 rounded-xl font-sans text-sm flex items-center justify-center gap-2"
              >
                <ShieldCheck className="w-4 h-4" />
                Confirmar Pedido (Sandbox)
              </button>
            </aside>
          </form>
        )}
      </div>
    </div>
  );
};

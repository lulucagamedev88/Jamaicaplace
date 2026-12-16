import React, { useState, useEffect } from 'react';
import { useApp } from '../context/AppContext';
import { isSupabaseConfigured } from '../lib/supabase';
import { AnimatePresence, m } from 'motion/react';
import {
  X,
  UserPlus,
  LogIn,
  Lock,
  Sparkles,
  AlertCircle,
  ArrowRight,
} from 'lucide-react';

export const AuthGateModal: React.FC = () => {
  const {
    authModalOpen,
    authModalMode,
    setAuthModalMode,
    pendingAction,
    closeAuthModal,
    registerAccount,
    loginWithEmail,
    loginAsDemoUser,
  } = useApp();

  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);

  useEffect(() => {
    setError(null);
    setSuccessMessage(null);
  }, [authModalMode, authModalOpen]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSuccessMessage(null);

    if (password.length < 8) {
      setError('A palavra-passe deve ter pelo menos 8 caracteres.');
      return;
    }

    if (authModalMode === 'register') {
      const res = await registerAccount({ name, email, phone }, password);
      if (!res.success) {
        setError(res.message);
        return;
      }
      setSuccessMessage(res.message);
      setName('');
      setPhone('');
      setEmail('');
      setPassword('');
    } else {
      const res = await loginWithEmail(email, password);
      if (!res.success) {
        setError(res.message);
        return;
      }
      setEmail('');
      setPassword('');
    }
  };

  return (
    <AnimatePresence>
      {authModalOpen && (
        <m.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 z-50 bg-black/75 backdrop-blur-xs flex items-end sm:items-center justify-center p-0 sm:p-4 overflow-y-auto"
          role="dialog"
          aria-modal="true"
          aria-labelledby="auth-gate-title"
        >
          <m.div
            initial={{ y: 24, opacity: 0, scale: 0.98 }}
            animate={{ y: 0, opacity: 1, scale: 1 }}
            exit={{ y: 24, opacity: 0, scale: 0.98 }}
            transition={{ duration: 0.2 }}
            className="w-full max-w-md bg-surface border border-theme rounded-t-3xl sm:rounded-3xl overflow-hidden shadow-2xl max-h-[92vh] flex flex-col"
          >
            {/* Header */}
            <div className="p-5 border-b border-theme flex items-start justify-between gap-3">
              <div className="space-y-1">
                <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-md bg-[#FF7900]/15 text-[#FF7900] font-sans text-[11px] font-bold">
                  <Lock className="w-3 h-3" />
                  Acesso JamaicaPlace
                </span>
                <h2
                  id="auth-gate-title"
                  className="font-sans text-xl font-extrabold text-primary"
                >
                  {authModalMode === 'register'
                    ? 'Criar Conta Gratuita'
                    : 'Entrar na Sua Conta'}
                </h2>
              </div>

              <button
                type="button"
                onClick={closeAuthModal}
                aria-label="Continuar como visitante"
                className="w-9 h-9 rounded-xl bg-surface-secondary border border-theme text-secondary hover:text-primary flex items-center justify-center shrink-0"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Scrollable Body */}
            <div className="p-5 overflow-y-auto space-y-4 pb-[calc(1.25rem+env(safe-area-inset-bottom))]">
              {/* Pending Action Context Banner */}
              {pendingAction && (
                <div className="p-3.5 rounded-2xl bg-[#FF7900]/10 border border-[#FF7900]/40 space-y-1">
                  <p className="font-sans text-[11px] font-bold uppercase tracking-wider text-[#FF7900]">
                    Ação Pendente — Retoma Automática
                  </p>
                  <p className="font-sans text-xs sm:text-sm font-semibold text-primary">
                    {pendingAction.label}
                  </p>
                  <p className="font-sans text-xs text-secondary">
                    Assim que concluir o acesso, continuará exatamente de onde parou.
                  </p>
                </div>
              )}

              {/* Mode Switch Tabs */}
              <div className="grid grid-cols-2 gap-2 p-1 rounded-xl bg-surface-secondary border border-theme">
                <button
                  type="button"
                  onClick={() => setAuthModalMode('register')}
                  className={`py-2 px-3 rounded-lg font-sans text-xs font-bold inline-flex items-center justify-center gap-1.5 transition-colors ${
                    authModalMode === 'register'
                      ? 'bg-[#FF7900] text-[#111111]'
                      : 'text-secondary hover:text-primary'
                  }`}
                >
                  <UserPlus className="w-3.5 h-3.5" />
                  Criar Conta
                </button>
                <button
                  type="button"
                  onClick={() => setAuthModalMode('login')}
                  className={`py-2 px-3 rounded-lg font-sans text-xs font-bold inline-flex items-center justify-center gap-1.5 transition-colors ${
                    authModalMode === 'login'
                      ? 'bg-[#FF7900] text-[#111111]'
                      : 'text-secondary hover:text-primary'
                  }`}
                >
                  <LogIn className="w-3.5 h-3.5" />
                  Já tenho conta
                </button>
              </div>

              {successMessage && authModalMode === 'register' && (
                <div className="p-4 rounded-xl bg-[#FF7900]/10 border border-[#FF7900]/35 space-y-1.5" role="status" aria-live="polite">
                  <p className="font-sans text-sm font-bold text-primary">Conta criada — falta confirmar o email</p>
                  <p className="font-sans text-xs leading-relaxed text-secondary">{successMessage}</p>
                </div>
              )}

              <form onSubmit={handleSubmit} className="space-y-3.5">
                {authModalMode === 'register' && (
                  <>
                    <div>
                      <label className="block font-sans text-xs font-bold text-secondary mb-1">
                        Nome Completo *
                      </label>
                      <input
                        type="text"
                        required
                        value={name}
                        onChange={(e) => setName(e.target.value)}
                        placeholder="Ex: Ana Paula Costa"
                        className="w-full h-11 px-3.5 rounded-xl bg-surface-secondary border border-theme font-sans text-sm text-primary placeholder:text-muted focus:outline-none focus:border-[#FF7900]"
                      />
                    </div>
                    <div>
                      <label className="block font-sans text-xs font-bold text-secondary mb-1">
                        Telemóvel *
                      </label>
                      <input
                        type="tel"
                        required
                        value={phone}
                        onChange={(e) => setPhone(e.target.value)}
                        placeholder="+244 923 000 000"
                        className="w-full h-11 px-3.5 rounded-xl bg-surface-secondary border border-theme font-sans text-sm text-primary placeholder:text-muted focus:outline-none focus:border-[#FF7900]"
                      />
                    </div>
                  </>
                )}

                <div>
                  <label className="block font-sans text-xs font-bold text-secondary mb-1">
                    Email *
                  </label>
                  <input
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="seu.email@exemplo.com"
                    className="w-full h-11 px-3.5 rounded-xl bg-surface-secondary border border-theme font-sans text-sm text-primary placeholder:text-muted focus:outline-none focus:border-[#FF7900]"
                  />
                </div>

                <div>
                  <label className="block font-sans text-xs font-bold text-secondary mb-1">
                    Palavra-passe *
                  </label>
                  <input
                    type="password"
                    required
                    minLength={8}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Mínimo 8 caracteres"
                    className="w-full h-11 px-3.5 rounded-xl bg-surface-secondary border border-theme font-sans text-sm text-primary placeholder:text-muted focus:outline-none focus:border-[#FF7900]"
                  />
                </div>

                {error && (
                  <div className="p-3 rounded-xl bg-red-500/15 border border-red-500/30 flex items-start gap-2 font-sans text-xs font-semibold text-red-400">
                    <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                    <span>{error}</span>
                  </div>
                )}

                <button
                  type="submit"
                  className="btn-accent w-full min-h-[46px] px-4 py-2.5 rounded-xl font-sans text-sm flex items-center justify-center gap-2"
                >
                  <span>
                    {authModalMode === 'register'
                      ? pendingAction
                        ? 'Criar Conta e Continuar'
                        : 'Criar Conta'
                      : pendingAction
                      ? 'Entrar e Continuar'
                      : 'Iniciar Sessão'}
                  </span>
                  <ArrowRight className="w-4 h-4" />
                </button>
              </form>

              {/* Quick Demo Account Shortcut */}
              {!isSupabaseConfigured && <div className="pt-3 border-t border-theme space-y-2.5">
                <button
                  type="button"
                  onClick={() => loginAsDemoUser()}
                  className="w-full min-h-[42px] px-4 py-2 rounded-xl bg-surface-secondary border border-theme hover:border-[#FF7900] font-sans text-xs font-bold text-primary flex items-center justify-center gap-2 transition-colors"
                >
                  <Sparkles className="w-4 h-4 text-[#FF7900]" />
                  Entrar com Conta Demo (Manuel Domingos)
                </button>

                <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                  <button
                    type="button"
                    onClick={() =>
                      setAuthModalMode(
                        authModalMode === 'register' ? 'login' : 'register'
                      )
                    }
                    className="font-sans text-xs font-semibold text-[#FF7900] hover:underline"
                  >
                    {authModalMode === 'register'
                      ? 'Já tem conta? Iniciar Sessão'
                      : 'Ainda não tem conta? Registar-se'}
                  </button>

                  <button
                    type="button"
                    onClick={closeAuthModal}
                    className="font-sans text-xs font-semibold text-muted hover:text-primary"
                  >
                    Continuar como visitante
                  </button>
                </div>
              </div>}
            </div>
          </m.div>
        </m.div>
      )}
    </AnimatePresence>
  );
};

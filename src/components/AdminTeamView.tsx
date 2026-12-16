import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { supabase } from '../lib/supabase';
import { useApp } from '../context/AppContext';
import {
  BadgeCheck,
  BriefcaseBusiness,
  Check,
  ClipboardCopy,
  LoaderCircle,
  Mail,
  Pencil,
  RefreshCw,
  Shield,
  ShieldAlert,
  UserPlus,
  Users,
} from 'lucide-react';

type AdminPermission =
  | 'dashboard.view'
  | 'products.view'
  | 'products.manage'
  | 'places.view'
  | 'places.manage'
  | 'auctions.view'
  | 'auctions.manage'
  | 'orders.view'
  | 'orders.manage'
  | 'sellers.view'
  | 'sellers.manage'
  | 'users.view'
  | 'marketing.manage';

interface TeamMember {
  user_id: string;
  email: string;
  job_title: string;
  permissions: AdminPermission[];
  status: 'active' | 'suspended' | 'invited';
  is_owner: boolean;
  accepted_at: string | null;
  created_at: string;
}

interface TeamInvite {
  email: string;
  job_title: string;
  permissions: AdminPermission[];
  status: 'pending' | 'accepted' | 'revoked';
  accepted_at: string | null;
  created_at: string;
}

const PUBLIC_APP_URL = 'https://jamaicaplace.rg-vando.workers.dev/';

const PERMISSION_GROUPS: {
  title: string;
  items: { value: AdminPermission; label: string }[];
}[] = [
  {
    title: 'Painel',
    items: [{ value: 'dashboard.view', label: 'Consultar o resumo administrativo' }],
  },
  {
    title: 'Catálogo e Places',
    items: [
      { value: 'products.view', label: 'Consultar produtos' },
      { value: 'products.manage', label: 'Criar, editar e remover produtos' },
      { value: 'places.view', label: 'Consultar Places of Market' },
      { value: 'places.manage', label: 'Criar e gerir Places of Market' },
    ],
  },
  {
    title: 'Quem Dá Mais?',
    items: [
      { value: 'auctions.view', label: 'Consultar licitações' },
      { value: 'auctions.manage', label: 'Criar, ativar, suspender e cancelar licitações' },
    ],
  },
  {
    title: 'Encomendas e vendedores',
    items: [
      { value: 'orders.view', label: 'Consultar encomendas' },
      { value: 'orders.manage', label: 'Gerir estados das encomendas' },
      { value: 'sellers.view', label: 'Consultar vendedores' },
      { value: 'sellers.manage', label: 'Gerir vendedores' },
    ],
  },
  {
    title: 'Utilizadores e marketing',
    items: [
      { value: 'users.view', label: 'Consultar utilizadores' },
      { value: 'marketing.manage', label: 'Gerir conteúdos e ações de marketing' },
    ],
  },
];

function formatDate(value: string | null): string {
  if (!value) return 'Ainda não confirmado';
  const date = new Date(value);
  return Number.isNaN(date.getTime())
    ? '—'
    : date.toLocaleDateString('pt-AO', { day: '2-digit', month: 'short', year: 'numeric' });
}

function PermissionEditor({
  value,
  onChange,
}: {
  value: AdminPermission[];
  onChange: (next: AdminPermission[]) => void;
}) {
  const toggle = (permission: AdminPermission) => {
    if (permission === 'dashboard.view') return;
    onChange(
      value.includes(permission)
        ? value.filter((entry) => entry !== permission)
        : [...value, permission]
    );
  };

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
      {PERMISSION_GROUPS.map((group) => (
        <fieldset key={group.title} className="rounded-xl border border-theme bg-surface-secondary/60 p-3 space-y-2">
          <legend className="px-1 text-xs font-bold text-primary">{group.title}</legend>
          {group.items.map((item) => (
            <label key={item.value} className="flex items-start gap-2.5 text-xs text-secondary cursor-pointer">
              <input
                type="checkbox"
                checked={value.includes(item.value)}
                disabled={item.value === 'dashboard.view'}
                onChange={() => toggle(item.value)}
                className="mt-0.5 accent-[#FF7900]"
              />
              <span>{item.label}</span>
            </label>
          ))}
        </fieldset>
      ))}
    </div>
  );
}

export const AdminTeamView: React.FC = () => {
  const { currentUser, showToast } = useApp();
  const [members, setMembers] = useState<TeamMember[]>([]);
  const [invites, setInvites] = useState<TeamInvite[]>([]);
  const [email, setEmail] = useState('');
  const [jobTitle, setJobTitle] = useState('');
  const [permissions, setPermissions] = useState<AdminPermission[]>(['dashboard.view']);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editingTitle, setEditingTitle] = useState('');
  const [editingPermissions, setEditingPermissions] = useState<AdminPermission[]>(['dashboard.view']);
  const [workingId, setWorkingId] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  const refresh = useCallback(async () => {
    if (!supabase || !currentUser.isPlatformOwner) {
      setMembers([]);
      setInvites([]);
      setLoading(false);
      return;
    }

    setLoading(true);
    const [membersResult, invitesResult] = await Promise.all([
      supabase
        .from('admin_team_members')
        .select('user_id,email,job_title,permissions,status,is_owner,accepted_at,created_at')
        .order('created_at', { ascending: true }),
      supabase
        .from('admin_team_invites')
        .select('email,job_title,permissions,status,accepted_at,created_at')
        .order('created_at', { ascending: false }),
    ]);

    if (membersResult.error) showToast('Não foi possível carregar a equipa: ' + membersResult.error.message);
    else setMembers((membersResult.data || []) as TeamMember[]);

    if (invitesResult.error) showToast('Não foi possível carregar os convites: ' + invitesResult.error.message);
    else setInvites((invitesResult.data || []) as TeamInvite[]);

    setLoading(false);
  }, [currentUser.isPlatformOwner, showToast]);

  useEffect(() => {
    void refresh();
  }, [refresh]);

  const activeMembers = useMemo(() => members.filter((member) => member.status === 'active'), [members]);
  const pendingInvites = useMemo(() => invites.filter((invite) => invite.status === 'pending'), [invites]);

  const resetForm = () => {
    setEmail('');
    setJobTitle('');
    setPermissions(['dashboard.view']);
  };

  const handleCreateInvite = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!supabase || !currentUser.isPlatformOwner) return;

    const normalizedEmail = email.trim().toLowerCase();
    const normalizedTitle = jobTitle.trim();
    if (!normalizedEmail || !normalizedTitle || permissions.length === 0) {
      showToast('Preenche o email, o cargo e pelo menos uma permissão.');
      return;
    }
    if (!permissions.includes('dashboard.view')) {
      showToast('O acesso ao painel geral é obrigatório para todos os membros.');
      return;
    }

    setSubmitting(true);
    const existingInvite = invites.find((invite) => invite.email.toLowerCase() === normalizedEmail);
    let error: { message: string } | null = null;

    if (existingInvite?.status === 'revoked') {
      const result = await supabase
        .from('admin_team_invites')
        .update({
          job_title: normalizedTitle,
          permissions,
          status: 'pending',
          created_by: currentUser.id,
          accepted_user_id: null,
          accepted_at: null,
          updated_at: new Date().toISOString(),
        })
        .eq('email', normalizedEmail)
        .eq('status', 'revoked');
      error = result.error;
    } else if (existingInvite?.status === 'pending') {
      const result = await supabase
        .from('admin_team_invites')
        .update({
          job_title: normalizedTitle,
          permissions,
          updated_at: new Date().toISOString(),
        })
        .eq('email', normalizedEmail)
        .eq('status', 'pending');
      error = result.error;
    } else {
      const result = await supabase.from('admin_team_invites').insert({
        email: normalizedEmail,
        job_title: normalizedTitle,
        permissions,
        status: 'pending',
        created_by: currentUser.id,
      });
      error = result.error;
    }

    setSubmitting(false);
    if (error) {
      showToast(error.message.includes('duplicate key')
        ? 'Este email já foi adicionado à equipa.'
        : 'Não foi possível guardar o convite: ' + error.message);
      return;
    }

    resetForm();
    await refresh();

    const { data: inviteEmailResult, error: inviteEmailError } = await supabase.functions.invoke('admin-team-invite', {
      body: { email: normalizedEmail, jobTitle: normalizedTitle },
    });

    if (inviteEmailError) {
      showToast('Convite guardado, mas o email não foi enviado: ' + inviteEmailError.message);
      return;
    }

    showToast(typeof inviteEmailResult?.message === 'string'
      ? inviteEmailResult.message
      : 'Convite registado. A confirmação do email ativa o acesso administrativo.');
  };

  const beginEdit = (member: TeamMember) => {
    setEditingId(member.user_id);
    setEditingTitle(member.job_title);
    setEditingPermissions(member.permissions || ['dashboard.view']);
  };

  const saveEdit = async (member: TeamMember) => {
    if (!supabase || member.is_owner || !currentUser.isPlatformOwner) return;
    if (editingTitle.trim().length < 2 || editingPermissions.length === 0) {
      showToast('Indica um cargo válido e pelo menos uma permissão.');
      return;
    }

    setWorkingId(member.user_id);
    const { error } = await supabase
      .from('admin_team_members')
      .update({
        job_title: editingTitle.trim(),
        permissions: editingPermissions,
        updated_at: new Date().toISOString(),
      })
      .eq('user_id', member.user_id)
      .eq('is_owner', false);
    setWorkingId(null);

    if (error) {
      showToast('Não foi possível atualizar o membro: ' + error.message);
      return;
    }

    setEditingId(null);
    await refresh();
    showToast('Cargo e permissões atualizados.');
  };

  const changeMemberStatus = async (member: TeamMember) => {
    if (!supabase || member.is_owner || !currentUser.isPlatformOwner) return;
    const nextStatus = member.status === 'active' ? 'suspended' : 'active';
    const action = nextStatus === 'suspended' ? 'suspender' : 'reativar';
    if (!window.confirm('Confirmas ' + action + ' o acesso de ' + member.email + '?')) return;

    setWorkingId(member.user_id);
    const { error } = await supabase
      .from('admin_team_members')
      .update({ status: nextStatus, updated_at: new Date().toISOString() })
      .eq('user_id', member.user_id)
      .eq('is_owner', false);
    setWorkingId(null);

    if (error) {
      showToast('Não foi possível ' + action + ' o membro: ' + error.message);
      return;
    }
    await refresh();
    showToast(nextStatus === 'suspended' ? 'Acesso administrativo suspenso.' : 'Acesso administrativo reativado.');
  };

  const revokeInvite = async (invite: TeamInvite) => {
    if (!supabase || !currentUser.isPlatformOwner) return;
    if (!window.confirm('Revogar o convite de ' + invite.email + '?')) return;

    setWorkingId(invite.email);
    const { error } = await supabase
      .from('admin_team_invites')
      .update({ status: 'revoked', updated_at: new Date().toISOString() })
      .eq('email', invite.email)
      .eq('status', 'pending');
    setWorkingId(null);

    if (error) {
      showToast('Não foi possível revogar o convite: ' + error.message);
      return;
    }
    await refresh();
    showToast('Convite revogado.');
  };

  const copyPublicLink = async () => {
    try {
      await navigator.clipboard.writeText(PUBLIC_APP_URL);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      showToast('Copia este endereço para o novo membro: ' + PUBLIC_APP_URL);
    }
  };

  if (!currentUser.isPlatformOwner) {
    return (
      <div className="rounded-2xl border border-theme bg-surface p-6 text-sm text-secondary">
        A gestão da equipa está reservada ao administrador principal da plataforma.
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <section className="rounded-2xl border border-theme bg-surface p-5 sm:p-6 space-y-3">
        <div className="flex items-start gap-3">
          <div className="w-11 h-11 rounded-xl bg-[#FF7900]/15 text-[#FF7900] flex items-center justify-center shrink-0">
            <Shield className="w-5 h-5" />
          </div>
          <div className="min-w-0">
            <h2 className="text-lg font-bold text-primary">Equipa administrativa</h2>
            <p className="text-xs leading-relaxed text-secondary mt-1">
              Cria cargos personalizados e atribui apenas as áreas necessárias. O administrador principal mantém o controlo total da equipa e das definições de segurança.
            </p>
          </div>
          <button type="button" onClick={() => void refresh()} disabled={loading} className="ml-auto h-9 w-9 rounded-xl border border-theme bg-surface-secondary text-secondary flex items-center justify-center" aria-label="Atualizar equipa">
            <RefreshCw className={'w-4 h-4 ' + (loading ? 'animate-spin' : '')} />
          </button>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 pt-2">
          <div className="rounded-xl bg-surface-secondary border border-theme p-3">
            <p className="text-[11px] text-muted">Membros ativos</p>
            <p className="text-2xl font-extrabold text-[#FF7900] tabular-nums">{activeMembers.length}</p>
          </div>
          <div className="rounded-xl bg-surface-secondary border border-theme p-3">
            <p className="text-[11px] text-muted">Convites pendentes</p>
            <p className="text-2xl font-extrabold text-primary tabular-nums">{pendingInvites.length}</p>
          </div>
          <div className="rounded-xl bg-surface-secondary border border-theme p-3 col-span-2 sm:col-span-1">
            <p className="text-[11px] text-muted">Administrador principal</p>
            <p className="text-sm font-bold text-primary truncate">{currentUser.name}</p>
          </div>
        </div>
      </section>

      <section className="rounded-2xl border border-theme bg-surface p-5 sm:p-6 space-y-4">
        <div className="flex items-center gap-2">
          <UserPlus className="w-5 h-5 text-[#FF7900]" />
          <h3 className="text-base font-bold text-primary">Adicionar membro</h3>
        </div>
        <p className="text-xs text-secondary leading-relaxed">
          Introduz o email pessoal ou profissional que a pessoa vai utilizar na JamaicaPlace e define o cargo. Se já tiver uma conta confirmada, o acesso é ativado de imediato; caso contrário, o convite fica pendente até confirmar esse mesmo email.
        </p>

        <form onSubmit={handleCreateInvite} className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            <label className="space-y-1 block">
              <span className="text-xs font-bold text-secondary">Email do membro</span>
              <input type="email" required maxLength={254} value={email} onChange={(event) => setEmail(event.target.value)} placeholder="nome@empresa.com" className="w-full h-11 px-3 rounded-xl bg-surface-secondary border border-theme text-sm text-primary" />
            </label>
            <label className="space-y-1 block">
              <span className="text-xs font-bold text-secondary">Cargo na JamaicaPlace</span>
              <input type="text" required minLength={2} maxLength={120} value={jobTitle} onChange={(event) => setJobTitle(event.target.value)} placeholder="Ex.: Analista de Marketing Digital" className="w-full h-11 px-3 rounded-xl bg-surface-secondary border border-theme text-sm text-primary" />
            </label>
          </div>

          <div className="space-y-2">
            <div>
              <h4 className="text-xs font-bold text-primary">Permissões do cargo</h4>
              <p className="text-[11px] text-muted mt-0.5">A permissão de consulta do painel é obrigatória. Gestão da equipa e definições continuam reservadas ao fundador.</p>
            </div>
            <PermissionEditor value={permissions} onChange={setPermissions} />
          </div>

          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 border-t border-theme pt-4">
            <button type="button" onClick={() => void copyPublicLink()} className="inline-flex items-center gap-2 text-xs font-semibold text-secondary hover:text-primary">
              {copied ? <Check className="w-4 h-4 text-emerald-400" /> : <ClipboardCopy className="w-4 h-4" />}
              {copied ? 'Link copiado' : 'Copiar link de registo público'}
            </button>
            <button type="submit" disabled={submitting} className="btn-accent min-h-11 px-5 rounded-xl text-sm font-bold inline-flex items-center justify-center gap-2">
              {submitting ? <LoaderCircle className="w-4 h-4 animate-spin" /> : <UserPlus className="w-4 h-4" />}
              {submitting ? 'A guardar...' : 'Criar convite'}
            </button>
          </div>
        </form>
      </section>

      <section className="space-y-3">
        <div className="flex items-center justify-between gap-3">
          <h3 className="text-base font-bold text-primary flex items-center gap-2">
            <Users className="w-5 h-5 text-[#FF7900]" />
            Membros da equipa ({members.length})
          </h3>
          <span className="text-[11px] text-muted">Fundador e colaboradores</span>
        </div>

        {loading ? (
          <div className="p-8 rounded-2xl border border-theme bg-surface flex items-center justify-center gap-2 text-sm text-secondary">
            <LoaderCircle className="w-4 h-4 animate-spin" /> A carregar equipa...
          </div>
        ) : members.length === 0 ? (
          <div className="p-8 rounded-2xl border border-theme bg-surface text-sm text-secondary text-center">
            Ainda não existem membros administrativos.
          </div>
        ) : members.map((member) => (
          <article key={member.user_id} className="rounded-2xl border border-theme bg-surface p-4 sm:p-5 space-y-3">
            <div className="flex items-start gap-3">
              <div className="w-10 h-10 rounded-xl bg-surface-secondary border border-theme flex items-center justify-center text-[#FF7900] shrink-0">
                {member.is_owner ? <Shield className="w-5 h-5" /> : <BriefcaseBusiness className="w-5 h-5" />}
              </div>
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-2">
                  <h4 className="text-sm font-bold text-primary">{member.job_title}</h4>
                  {member.is_owner && <span className="rounded-md bg-[#FF7900]/15 text-[#FF7900] px-2 py-0.5 text-[10px] font-bold">Fundador</span>}
                  {!member.is_owner && (
                    <span className={'rounded-md px-2 py-0.5 text-[10px] font-bold ' + (member.status === 'active' ? 'bg-emerald-500/15 text-emerald-400' : 'bg-amber-500/15 text-amber-400')}>
                      {member.status === 'active' ? 'Ativo' : member.status === 'suspended' ? 'Suspenso' : 'Convite'}
                    </span>
                  )}
                </div>
                <p className="text-xs text-secondary truncate mt-1">{member.email}</p>
                <p className="text-[10px] text-muted mt-1">Desde {formatDate(member.accepted_at || member.created_at)}</p>
              </div>
              {!member.is_owner && (
                <div className="flex items-center gap-1">
                  <button type="button" onClick={() => beginEdit(member)} className="h-9 w-9 rounded-lg border border-theme bg-surface-secondary text-secondary hover:text-primary flex items-center justify-center" aria-label={'Editar ' + member.job_title}>
                    <Pencil className="w-4 h-4" />
                  </button>
                  <button type="button" onClick={() => void changeMemberStatus(member)} disabled={workingId === member.user_id} className="h-9 w-9 rounded-lg border border-theme bg-surface-secondary text-secondary hover:text-amber-400 flex items-center justify-center" aria-label={member.status === 'active' ? 'Suspender membro' : 'Reativar membro'}>
                    {workingId === member.user_id ? <LoaderCircle className="w-4 h-4 animate-spin" /> : member.status === 'active' ? <ShieldAlert className="w-4 h-4" /> : <BadgeCheck className="w-4 h-4" />}
                  </button>
                </div>
              )}
            </div>

            {editingId === member.user_id && (
              <div className="border-t border-theme pt-4 space-y-3">
                <label className="block space-y-1">
                  <span className="text-xs font-bold text-secondary">Cargo</span>
                  <input type="text" minLength={2} maxLength={120} value={editingTitle} onChange={(event) => setEditingTitle(event.target.value)} className="w-full h-10 px-3 rounded-xl bg-surface-secondary border border-theme text-sm text-primary" />
                </label>
                <PermissionEditor value={editingPermissions} onChange={setEditingPermissions} />
                <div className="flex justify-end gap-2">
                  <button type="button" onClick={() => setEditingId(null)} className="h-9 px-3 rounded-lg border border-theme text-xs font-bold text-secondary">Cancelar</button>
                  <button type="button" onClick={() => void saveEdit(member)} disabled={workingId === member.user_id} className="btn-accent h-9 px-4 rounded-lg text-xs font-bold inline-flex items-center gap-2">
                    {workingId === member.user_id && <LoaderCircle className="w-3.5 h-3.5 animate-spin" />}
                    Guardar alterações
                  </button>
                </div>
              </div>
            )}

            {member.permissions?.length > 0 && (
              <div className="flex flex-wrap gap-1.5 border-t border-theme pt-3">
                {member.permissions.map((permission) => (
                  <span key={permission} className="rounded-md bg-surface-secondary border border-theme px-2 py-1 text-[10px] text-secondary">
                    {permission}
                  </span>
                ))}
              </div>
            )}
          </article>
        ))}
      </section>

      {pendingInvites.length > 0 && (
        <section className="space-y-3">
          <h3 className="text-base font-bold text-primary flex items-center gap-2">
            <Mail className="w-5 h-5 text-[#FF7900]" />
            Convites pendentes ({pendingInvites.length})
          </h3>
          {pendingInvites.map((invite) => (
            <div key={invite.email} className="rounded-xl border border-theme bg-surface p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="min-w-0">
                <p className="text-sm font-bold text-primary">{invite.job_title}</p>
                <p className="text-xs text-secondary truncate">{invite.email}</p>
                <p className="text-[10px] text-amber-400 mt-1">À espera de registo ou confirmação deste email</p>
              </div>
              <button type="button" onClick={() => void revokeInvite(invite)} disabled={workingId === invite.email} className="h-9 px-3 rounded-lg border border-red-500/30 bg-red-500/10 text-red-400 text-xs font-bold">
                {workingId === invite.email ? 'A revogar...' : 'Revogar convite'}
              </button>
            </div>
          ))}
        </section>
      )}

      {invites.filter((invite) => invite.status === 'accepted').length > 0 && (
        <section className="rounded-xl border border-theme bg-surface p-4 space-y-2">
          <h3 className="text-xs font-bold text-primary">Convites ativados</h3>
          {invites.filter((invite) => invite.status === 'accepted').map((invite) => (
            <div key={invite.email} className="flex flex-wrap items-center justify-between gap-2 text-xs">
              <span className="text-secondary">{invite.email} — {invite.job_title}</span>
              <span className="text-emerald-400 inline-flex items-center gap-1"><Check className="w-3 h-3" /> Ativado</span>
            </div>
          ))}
        </section>
      )}
    </div>
  );
};

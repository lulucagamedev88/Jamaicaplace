import { createClient } from "npm:@supabase/supabase-js@2";

const PUBLIC_APP_URL = "https://jamaicaplace.rg-vando.workers.dev/";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
  "Content-Type": "application/json",
};

function jsonResponse(status: number, body: Record<string, unknown>): Response {
  return new Response(JSON.stringify(body), { status, headers: corsHeaders });
}

Deno.serve(async (request: Request) => {
  if (request.method === "OPTIONS") {
    return new Response("ok", { headers: corsHeaders });
  }

  if (request.method !== "POST") {
    return jsonResponse(405, { error: "Método não permitido." });
  }

  try {
    const authorization = request.headers.get("Authorization") || "";
    const accessToken = authorization.replace(/^Bearer\s+/i, "").trim();
    if (!accessToken) {
      return jsonResponse(401, { error: "Sessão administrativa não encontrada." });
    }

    const supabaseUrl = Deno.env.get("SUPABASE_URL");
    const secretKeysRaw = Deno.env.get("SUPABASE_SECRET_KEYS");
    const legacyServiceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");

    let serviceKey = legacyServiceKey || "";
    if (secretKeysRaw) {
      try {
        const secretKeys = JSON.parse(secretKeysRaw) as Record<string, string>;
        serviceKey = secretKeys.default || serviceKey;
      } catch {
        return jsonResponse(500, { error: "A configuração segura do Supabase é inválida." });
      }
    }

    if (!supabaseUrl || !serviceKey) {
      return jsonResponse(500, { error: "O serviço de convites não está configurado." });
    }

    const admin = createClient(supabaseUrl, serviceKey, {
      auth: { autoRefreshToken: false, persistSession: false },
    });

    const { data: authResult, error: authError } = await admin.auth.getUser(accessToken);
    const actor = authResult.user;
    if (authError || !actor) {
      return jsonResponse(401, { error: "A sessão expirou. Inicia sessão novamente." });
    }

    const { data: ownerMembership, error: ownerError } = await admin
      .from("admin_team_members")
      .select("is_owner,status")
      .eq("user_id", actor.id)
      .maybeSingle();

    if (ownerError) {
      return jsonResponse(500, { error: "Não foi possível validar as permissões administrativas." });
    }
    if (!ownerMembership?.is_owner || ownerMembership.status !== "active") {
      return jsonResponse(403, { error: "Apenas o administrador principal pode enviar convites." });
    }

    const body = await request.json().catch(() => ({})) as Record<string, unknown>;
    const email = typeof body.email === "string" ? body.email.trim().toLowerCase() : "";
    const jobTitle = typeof body.jobTitle === "string" ? body.jobTitle.trim() : "";

    if (!/^[A-Z0-9._%+\-]+@[A-Z0-9.\-]+\.[A-Z]{2,}$/i.test(email) || email.length > 254) {
      return jsonResponse(400, { error: "Indica um email válido." });
    }
    if (jobTitle.length < 2 || jobTitle.length > 120) {
      return jsonResponse(400, { error: "O cargo deve ter entre 2 e 120 caracteres." });
    }

    const { data: invite, error: inviteError } = await admin
      .from("admin_team_invites")
      .select("email,job_title,status")
      .eq("email", email)
      .maybeSingle();

    if (inviteError) {
      return jsonResponse(500, { error: "Não foi possível consultar o convite." });
    }

    const { data: acceptedMember, error: memberError } = await admin
      .from("admin_team_members")
      .select("status,job_title")
      .eq("email", email)
      .maybeSingle();

    if (memberError) {
      return jsonResponse(500, { error: "Não foi possível verificar a conta convidada." });
    }
    if (acceptedMember?.status === "active") {
      return jsonResponse(200, {
        status: "activated",
        message: "A conta existente já está ativa na equipa administrativa.",
      });
    }

    if (!invite || invite.status !== "pending" || invite.job_title !== jobTitle) {
      return jsonResponse(409, { error: "Guarda primeiro o convite e as permissões no painel administrativo." });
    }

    const { error: sendError } = await admin.auth.admin.inviteUserByEmail(email, {
      data: { full_name: email.split("@")[0], admin_team_invite: true, admin_job_title: jobTitle },
      redirectTo: PUBLIC_APP_URL,
    });

    if (!sendError) {
      return jsonResponse(200, {
        status: "sent",
        message: "Convite enviado por email. A ativação administrativa ocorre após a confirmação.",
      });
    }

    const inviteErrorText = sendError.message.toLowerCase();
    if (
      inviteErrorText.includes("already") ||
      inviteErrorText.includes("registered") ||
      inviteErrorText.includes("exists")
    ) {
      const { error: resendError } = await admin.auth.resend({
        type: "signup",
        email,
        options: { emailRedirectTo: PUBLIC_APP_URL },
      });

      if (!resendError) {
        return jsonResponse(200, {
          status: "confirmation_resent",
          message: "Este email já tinha um registo. Enviámos novamente a confirmação para o endereço indicado.",
        });
      }

      return jsonResponse(409, {
        error: "Este email já tem uma conta. A pessoa deve entrar ou concluir a confirmação de email na plataforma pública; depois o acesso administrativo será ativado automaticamente.",
      });
    }

    console.error("[admin-team-invite] Supabase invite failed:", sendError.message);
    return jsonResponse(502, { error: "Não foi possível enviar o email de convite. O convite ficou guardado no painel." });
  } catch (error) {
    console.error("[admin-team-invite] Unexpected error:", error);
    return jsonResponse(500, { error: "Ocorreu um erro ao enviar o convite." });
  }
});

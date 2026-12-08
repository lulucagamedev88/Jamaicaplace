# Jamaicaplace — Arquitetura de Produção, Segurança, Backups e Localização de Dados

> **Estado Atual (Verificado por Auditoria):** A aplicação React atual funciona em modo cliente com persistência local (`localStorage`) e pagamentos simulados (**Sandbox / Teste**). **Nenhum recurso Firebase de produção foi provisionado ainda**, aguardando a confirmação da região e do projeto Google Cloud pertencente ao proprietário.

---

## 1. Auditoria do Estado Atual vs. Infraestrutura Alvo

| Componente | Estado Atual no Repositório | Preparado Nesta Entrega | Ação Necessária do Proprietário |
| :--- | :--- | :--- | :--- |
| **Identidade (Firebase Auth)** | Simulação local (`currentUser` em `localStorage`), sem tokens reais. | Esquema `users` + `admins` e verificação `email_verified` nas regras. | Criar/ligar projeto Firebase próprio e ativar provedores (Google, Email/Password, MFA para Admins). |
| **Base de Dados (Cloud Firestore)** | Dados iniciais em `seedData.ts` e `localStorage`. | `firebase-blueprint.json`, `security_spec.md`, `firestore.rules` validadas com ESLint. | **Confirmar a região definitiva** (Secção 2) antes de provisionar a base de dados. |
| **Armazenamento (Cloud Storage)** | Imagens locais em `src/assets/images/` e DataURL em memória no upload. | `storage.rules` com bloqueio por defeito, limite de 5MB/10MB, validação MIME e isolamento KYC. | Ativar Cloud Storage no projeto Firebase na mesma região do Firestore. |
| **Backend Seguro (Cloud Functions v2)** | Sem servidor ativo (`server.ts` não configurado; lógica no cliente). | Modelo em `functions/src/index.ts` com RBAC, App Check, rate limiting, webhooks e auditoria. | Ativar plano **Blaze** no Google Cloud do proprietário para Cloud Functions v2 e Secret Manager. |
| **Pagamentos (Angola)** | Simulados com estado `sandbox-teste` no frontend. | Coleção `paymentTransactions` apenas de servidor (sem PAN/CVV) e webhook HMAC em `functions/src/index.ts`. | Contratar credenciais mercantis reais (EMIS / MULTICAIXA Express / UNITEL Money) e guardar segredos no Secret Manager. |
| **App Check & Rate Limiting** | Não configurados. | `enforceAppCheck: true` e limitador por UID no template de Cloud Functions. | Ativar Firebase App Check (reCAPTCHA Enterprise para Web + Play Integrity para Android). |
| **Backups e Recuperação** | Inexistentes (`localStorage` apenas no navegador). | Política completa de PITR, exportação automatizada, Object Lock e procedimento de restauro (Secção 5). | Criar bucket GCS de backups com retenção bloqueada e ativar Cloud Scheduler + PITR. |

---

## 2. Localização dos Dados — Comparação de Regiões Firebase

> **REGRA CRÍTICA:** A localização da base de dados Cloud Firestore **não pode ser alterada após a criação**. Nenhuma base de dados de produção deve ser criada antes de confirmar uma das opções abaixo.

| Região / Multi-Região | Localização Física | Vantagens para Angola & Expansão | Limitações / Pontos de Atenção | Recomendação |
| :--- | :--- | :--- | :--- | :--- |
| **`africa-south1`** | Joanesburgo, África do Sul | Menor latência geográfica para utilizadores em Angola e África Austral; compatível com Cloud Functions 2.ª geração (Cloud Run) e Cloud Storage regional. | Região única (sem failover multi-país automático); suporta apenas Cloud Functions 2nd Gen (não 1st Gen). | **Melhor para latência em Angola e custo regional.** |
| **`eur3`** *(Multi-Região)* | Europa (`europe-west1` Bélgica, `europe-west4` Países Baixos, `europe-north1` Finlândia) | Alta disponibilidade automática entre múltiplos data centers europeus; ideal para expansão europeia e resiliência máxima (SLA 99,999%). | Latência ligeiramente superior à de Joanesburgo a partir de Luanda; custo de armazenamento/escrita mais alto que região única. | **Melhor para alta disponibilidade e expansão internacional.** |
| **`europe-southwest1`** | Madrid, Espanha | Boa rota submarina via Península Ibérica para Angola (cabo SACS/WACS/2Africa); enquadramento RGPD europeu. | Região única; verificar paridade de serviços auxiliares face a `europe-west1`. | Alternativa equilibrada UE / Angola. |
| **`europe-west1`** | Saint-Ghislain, Bélgica | Região europeia mais madura do ecossistema Google Cloud; suporte completo a todas as integrações Firebase, Cloud Functions e ferramentas GCP. | Região única (embora de altíssima maturidade). | Alternativa estável na Europa Ocidental. |
| **`europe-west2` / `europe-west3`** | Londres / Frankfurt | Excelente infraestrutura financeira e conformidade europeia. | Sem vantagem de latência sobre Joanesburgo ou Madrid para tráfego angolano. | Apenas se exigido por parceiros UK/DE. |

### Decisão Necessária do Proprietário
Antes de executar o provisionamento definitivo, confirme:
1. Região escolhida para Firestore + Cloud Storage + Cloud Functions (ex.: **`africa-south1`** para menor latência em Angola ou **`eur3` / `europe-west1`** para resiliência multi-região / Europa).
2. ID do Projeto Firebase pertencente à sua conta Google (com Cloud Billing associado).

---

## 3. Propriedade, Controlo e Separação de Segredos

1. **Propriedade do Projeto**: O projeto Firebase de produção deve pertencer à conta Google corporativa do proprietário do Jamaicaplace (não a contas temporárias nem ao Starter Tier sem faturação), garantindo controlo total de IAM, faturação e exportações.
2. **Permissões IAM Mínimas**:
   - Conta do proprietário: `Owner` (protegida por 2FA / Chave de Segurança).
   - Contas de serviço aplicacionais: apenas `roles/datastore.user` e `roles/firebaseauth.viewer` conforme necessário. Nunca expor ficheiros JSON de conta de serviço no repositório.
3. **Gestão de Variáveis e Segredos**:
   - Variáveis públicas de browser (`.env.example`): `VITE_FIREBASE_*` e `VITE_FIREBASE_APPCHECK_RECAPTCHA_KEY` (protegidas por restrições de domínio HTTP Referrer e App Check).
   - Segredos privados (`PAYMENT_WEBHOOK_SECRET`, `MULTICAIXA_MERCHANT_ID`, `UNITEL_MONEY_CLIENT_SECRET`): exclusivamente no **Google Cloud Secret Manager** e lidos via `process.env` nas Cloud Functions / servidor.

---

## 4. Segurança, RBAC e Proteção de Dados Pessoais

1. **Isolamento de PII (Coleções Separadas)**:
   - Dados públicos operacionais em `/users/{uid}`, `/sellers/{sellerId}` e `/orders/{orderId}`.
   - Dados pessoais sensíveis (`email`, `phone`, morada completa, NIF, documentos de identidade) isolados em subcoleções `/private/info`, `/private/kyc` e `/private/delivery`.
2. **Controlo de Acesso por Funções (RBAC)**:
   - `customer`: leitura pública de catálogo; criação de pedidos apenas em estado `pendente`; licitação validada; leitura apenas dos próprios dados.
   - `seller`: gestão apenas dos seus próprios produtos (`sellerId == request.auth.uid`) e atualização de estado logístico das suas `subOrders` (sem acesso direto a `email`/`phone` fora de entregas autorizadas).
   - `admin`: gestão de Places, moderação de produtos e licitações; verificado no backend via `/admins/{uid}` e Custom Claims.
   - `superadmin`: único perfil autorizado a atribuir/revogar administradores (`setPlatformRole`) e eliminar registos críticos.
   - **Auto-elevação bloqueada**: `firestore.rules` proíbe `role != 'customer'` no registo e bloqueia alterações ao campo `role` ou escritas em `/admins` a partir do cliente.
3. **Autenticação Reforçada para Admins**: Exigir verificação de email (`email_verified == true`) e ativar MFA (TOTP / SMS) no Firebase Authentication Identity Platform para contas com privilégio administrativo.
4. **Pagamentos**: Nunca armazenar número completo de cartão, CVV ou senhas bancárias. Registar apenas `externalRef`, `provider`, `amount`, `currency: 'AOA'` e `status` validados via assinatura HMAC no webhook backend.

---

## 5. Estratégia de Backups, Retenção e Anti-Lock-In

1. **Point-in-Time Recovery (PITR)**: Ativar PITR no Cloud Firestore para recuperação minuto-a-minuto até 7 dias contra corrupção lógica ou eliminações acidentais.
2. **Backups Diários Automáticos em Cloud Storage Independente**:
   - Bucket dedicado em região compatível (ex.: `gs://jamaicaplace-backups-prod`) com **Uniform Bucket-Level Access**, **Object Versioning** e **Bucket Retention Policy (Bucket Lock)** de 30 a 90 dias para impedir eliminação acidental ou maliciosa.
   - Agendamento diário via Cloud Scheduler + Cloud Run/Functions executando:
     ```bash
     gcloud firestore export gs://jamaicaplace-backups-prod/$(date +%Y-%m-%d) \
       --project=<PROJECT_ID> \
       --database=<DATABASE_ID>
     ```
3. **Procedimento de Recuperação e Testes Periódicos**:
   - Criar um projeto isolado de staging (`jamaicaplace-restore-drill`) mensalmente e executar:
     ```bash
     gcloud firestore import gs://jamaicaplace-backups-prod/<DATA> \
       --project=jamaicaplace-restore-drill
     ```
   - Validar contagem de documentos, integridade de encomendas e leilões antes de aprovar o teste trimestral/mensal.
4. **Exportação Portátil (Anti-Vendor Lock-In)**:
   - Manter rotina semanal de exportação paralela para ficheiros JSON/NDJSON normalizados (`places.ndjson`, `products.ndjson`, `orders.ndjson`, `auctions.ndjson`) encriptados com KMS e descarregáveis para armazenamento externo do proprietário, garantindo migração viável para PostgreSQL/Cloud SQL caso necessário no futuro.

---

## 6. Testes Automatizados de Regras antes de Ir para Produção

Antes de ativar tráfego real, executar os testes das "Dirty Dozen" e matriz RBAC contra o emulador local:
```bash
npm install --save-dev @firebase/rules-unit-testing vitest
npx eslint firestore.rules
firebase emulators:exec --only firestore "npx vitest run firestore.rules.test.ts"
```
Só após todos os testes passarem com `0` falhas e o proprietário validar o projeto, App Check, faturação e região, a infraestrutura poderá ser declarada pronta para produção.

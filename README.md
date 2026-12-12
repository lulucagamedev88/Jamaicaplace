# Jamaicaplace

O **Jamaicaplace** é um marketplace multi-vendedor pensado para o mercado angolano (preços em Kwanzas — Kz/AOA), organizado em **Places of Market** especializados e equipado com um sistema de licitações ascendentes em tempo real (**Quem Dá Mais?**).

> **Modo Atual (DEMO MODE):** A aplicação corre integralmente no browser e em Android (via Capacitor) sem exigir serviços cloud pagos ou credenciais externas, utilizando persistência local (`localStorage`) e pagamentos simulados claramente identificados como **Sandbox / Teste**.

---

## Principais Funcionalidades

1. **Portal de Entrada — Três Portas Principais**
   - **Comprar Produtos**: Acesso direto aos **Places of Market** (`Tech Place`, `Fashion Place`, `Home Place`, `Auto Place`, `Beauty Place`, `Sports Place`, `Market Finds`) e catálogo completo com filtros combinados e pesquisa global.
   - **Vender**: Escolha do Place de venda, ativação rápida de loja, publicação/edição de produtos com imagem e gestão de encomendas por vendedor.
   - **Quem Dá Mais?**: Sistema de licitação ascendente com contagem regressiva, incremento mínimo, histórico transparente de ofertas, encerramento automático e gestão administrativa.
2. **Identidade Visual Day / Night**
   - **Night Mode**: Preto e laranja (`#000000`, `#111111`, `#FFFFFF`, `#FF7900`).
   - **Day Mode**: Branco e laranja (`#FFFFFF`, `#F5F5F5`, `#111111`, `#FF7900`).
   - Alternância direta na barra superior (Sol = Day Mode, Lua = Night Mode).
3. **Experiência Multi-Dispositivo (Web & Android)**
   - Interface responsiva testável de `320px` até desktop, com `CartDrawer`, barra fixa mobile nos detalhes de produto, suporte a `safe-area-inset` e respeito por `prefers-reduced-motion`.

---

## Tecnologias Utilizadas

- **Frontend**: React 19, TypeScript, Vite 8, Tailwind CSS v4
- **Animações e Ícones**: Motion (`motion/react`), Lucide React
- **Tipografia**: `DM Sans` (UI e conteúdos) + `Silkscreen` (marca e navegação principal)
- **Mobile Nativo**: Capacitor 7 (`@capacitor/android`, `SplashScreen`, `StatusBar`, `Keyboard`)
- **Preparação Cloud & Segurança** *(para publicação futura)*: Blueprint Firestore (`firebase-blueprint.json`), `firestore.rules`, `storage.rules`, testes de regras (`firestore.rules.test.ts`), modelo Cloud Functions v2 (`functions/src/index.ts`) e guia de infraestrutura (`docs/PRODUCTION_INFRASTRUCTURE.md`).

---

## Instalação e Desenvolvimento Web

### Pré-requisitos
- Node.js `>= 20`
- npm (ou bun)

### Passos
```bash
# 1. Instalar dependências
npm install

# 2. (Opcional) Copiar variáveis de ambiente de exemplo
cp .env.example .env

# 3. Iniciar servidor de desenvolvimento (porta 3000)
npm run dev

# 4. Verificar tipos TypeScript
npm run lint

# 5. Gerar build de produção web
npm run build
```

---

## Aplicação Android (Capacitor)

O projeto Android já está configurado com:
- **App Name**: `Jamaicaplace`
- **Package ID**: `com.jamaicaplace.app`
- **Ícone oficial e Splash Screen**: configurados em `android/app/src/main/res/`

### Sincronizar alterações web para Android
```bash
npm run cap:sync
```

### Abrir no Android Studio e gerar APK de teste (Debug APK)
Como o ambiente cloud de origem não inclui o Android SDK/JDK, gere o APK localmente na sua máquina com o **Android Studio** instalado:

1. Abra o projeto Android:
   ```bash
   npm run cap:android
   ```
   *(ou `npx cap open android` / abrir manualmente a pasta `android/` no Android Studio)*
2. Aguarde a sincronização do Gradle no Android Studio.
3. Para gerar o **Debug APK** via terminal:
   ```bash
   cd android
   ./gradlew assembleDebug
   ```
   *(No Windows: `gradlew.bat assembleDebug`)*
4. O ficheiro será gerado em:
   `android/app/build/outputs/apk/debug/app-debug.apk`
5. Para instalar num telemóvel Android ligado via USB (Depuração USB ativa):
   ```bash
   adb install android/app/build/outputs/apk/debug/app-debug.apk
   ```

---

## Variáveis de Ambiente (`.env.example`)

- **Modo DEMO Atual**: Funciona sem qualquer variável obrigatória preenchida.
- **Cliente Web (`VITE_*`)**: `VITE_FIREBASE_API_KEY`, `VITE_FIREBASE_AUTH_DOMAIN`, `VITE_FIREBASE_PROJECT_ID`, `VITE_FIREBASE_STORAGE_BUCKET`, `VITE_FIREBASE_MESSAGING_SENDER_ID`, `VITE_FIREBASE_APP_ID`, `VITE_FIREBASE_FIRESTORE_DATABASE_ID` e `VITE_FIREBASE_APPCHECK_RECAPTCHA_KEY` destinam-se exclusivamente à configuração pública do cliente Firebase quando a integração cloud for ativada.
- **Servidor / Cloud Functions (nunca prefixar com `VITE_`)**: `APP_URL`, `PAYMENT_WEBHOOK_SECRET`, `MULTICAIXA_MERCHANT_ID`, `UNITEL_MONEY_CLIENT_SECRET` e `BACKUP_EXPORT_BUCKET` devem permanecer apenas em segredos de servidor / Secret Manager.

---

## CI/CD e Qualidade (GitHub Actions)

- O repositório inclui o workflow `.github/workflows/android.yml` para build web (`bun run build`), sincronização Capacitor e geração de Debug APK.
- Verificações recomendadas em pipeline (sem necessidade de credenciais externas):
  ```bash
  npm ci
  npm run lint              # Verificação estrita TypeScript (tsc --noEmit)
  npm run build             # Build de produção Vite com code-splitting
  npx eslint firestore.rules # Validação das regras de segurança Firestore
  ```

---

## Estrutura do Repositório

```text
jamaicaplace/
├── android/                  # Projeto Android Studio (Capacitor 7)
├── docs/
│   ├── business/             # Pitch de negócio e Guia do Gestor
│   └── PRODUCTION_INFRASTRUCTURE.md
├── functions/                # Modelo de Cloud Functions v2 (produção futura)
├── public/assets/brand/      # Logótipo oficial pixel-pin
├── src/
│   ├── assets/images/        # Imagens locais do marketplace
│   ├── components/           # Páginas e componentes React (incl. ErrorBoundary)
│   ├── context/              # Estado global e lógica DEMO MODE (AppContext)
│   ├── data/                 # Dados iniciais do marketplace (seedData)
│   ├── App.tsx
│   ├── index.css
│   └── types.ts
├── capacitor.config.json
├── eslint.config.mjs
├── firebase-blueprint.json
├── firestore.rules
├── firestore.rules.test.ts
├── storage.rules
├── security_spec.md
├── .env.example
├── .gitignore
├── package.json
└── README.md
```

---

## Segurança e Privacidade

- Nenhuma chave privada, palavra-passe ou dado pessoal real está incluído neste repositório.
- O ficheiro `.env.example` contém apenas nomes de variáveis sem credenciais.
- Para publicação real em produção com Firebase, consulte [`docs/PRODUCTION_INFRASTRUCTURE.md`](docs/PRODUCTION_INFRASTRUCTURE.md).

---

**Desenvolvido por Lulucagamedev**

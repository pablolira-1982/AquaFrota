# AquaFrota — SaaS de Lavagem Automóvel & Gestão de Frotas

Plataforma SaaS responsiva em **Português de Portugal (PT-PT)** e **Euro (€ / EUR)** para gestão de centros de lavagem automóvel, agendamento online de clientes particulares e frotas B2B, controlo operacional em tempo real e análise financeira.

---

## Funcionalidades Principais

### Área Pública & Planos SaaS
- **Landing Page** responsiva com apresentação de serviços, tabela comparativa e planos de subscrição SaaS em EUR (faturação mensal e anual) atualizados em tempo real a partir do painel administrativo.
- **Avaliações Públicas** de lavagens concluídas (0 a 5 estrelas e comentários atribuídos ao funcionário).

### Área do Cliente & Frotas B2B
- **Registo e Perfil Completo (CRUD)**: Nome, Sobrenome, email, telemóvel, password 2x, método de pagamento preferido (`MB WAY`, `Multibanco`, `Cartão Bancário`, `Faturação Mensal Frota`), edição de dados e eliminação segura de conta.
- **Garagem & Frota B2B (CRUD)**: Gestão de múltiplas matrículas, tipologia de veículo (`Ligeiro`, `SUV / 4x4`, `Comercial`, `Motociclo`, `Pesado`), criação/edição/remoção de conta empresarial de frota com NIF e plafond mensal em EUR.
- **Agendamento Online**: Seleção de viatura(s) particular ou em lote (frota), pacote de lavagem, data, horário, aplicação de vouchers ou pontos de fidelidade.
- **Histórico, Avaliações & Fidelidade**: Acompanhamento de estado, avaliação pública (0–5 estrelas) por operador, acumulação de pontos, programa de indicação (`referralCode`) e emissão de vouchers.
- **Chat de Suporte ao Vivo**: Canal direto entre cliente e equipa operacional.

### Área Operacional & Administração (RBAC)
- **Painel Operacional por Baías**: Gestão do fluxo em tempo real (`Agendado` → `Em Espera` → `Em Lavagem` → `Acabamento` → `Concluído`), atribuição de baía e operador.
- **Inbox de Chat Integrado**: Atendimento em tempo real aos clientes com indicador de mensagens por ler.
- **Dashboard Financeiro**: Indicadores KPI, gráficos em **Pizza (Pie)**, **Linhas (Line)** e **Barras (Bar)** (Recharts) e exportação CSV.
- **Desempenho da Equipa**: Métricas individuais de volume de lavagens, receita gerada e média de estrelas por funcionário.
- **Gestão Administrativa Completa (CRUD)**:
  - **Funcionários & Equipa**: Criar, pesquisar, filtrar, editar dados/papéis (`client`, `staff`, `admin`)/especialidades, suspender e eliminar.
  - **Clientes**: Criar, pesquisar, filtrar (particulares/frotas), editar contactos/pagamento/pontos/frota e eliminar.
  - **Planos SaaS & Funcionalidades**: Criar, editar preços mensais/anuais em EUR, reordenar funcionalidades, destacar plano recomendado e controlar visibilidade na Landing Page.
  - **Frotas, Vouchers & Serviços**: Gestão de estado de frotas B2B, emissão de vouchers promocionais e CRUD do catálogo de lavagens.

---

## Stack Tecnológica

- **Frontend**: React 19, TypeScript, Vite 8, Tailwind CSS v4, Lucide React, Recharts
- **Backend / Persistência em Tempo Real**: Firebase Authentication + Cloud Firestore (`onSnapshot`) + regras auditadas com `@firebase/eslint-plugin-security-rules`
- **Esquema Relacional PostgreSQL**: Ficheiros `schema.sql` e `seeds.sql` incluídos na raiz para provisionamento ou migração SQL

---

## Pré-requisitos

- **Node.js** `>= 20.x` e **npm** `>= 10.x`
- Projeto **Firebase** (Authentication + Firestore)
- *(Opcional)* **PostgreSQL** `>= 14` caso pretenda carregar o esquema relacional (`schema.sql` e `seeds.sql`)

---

## Instalação de Dependências e Configuração

### 1. Clonar e instalar dependências

```bash
git clone <URL_DO_REPOSITORIO>
cd <PASTA_DO_PROJETO>
npm install
```

Se precisar instalar manualmente os pacotes principais e de desenvolvimento declarados no `package.json`:

```bash
# Dependências da aplicação
npm install react react-dom firebase recharts lucide-react express dotenv @google/genai @tailwindcss/vite @vitejs/plugin-react vite eslint @firebase/eslint-plugin-security-rules

# Dependências de desenvolvimento (TypeScript & tooling)
npm install -D typescript tsx esbuild autoprefixer tailwindcss @types/react @types/react-dom @types/node @types/express
```

### 2. Variáveis de Ambiente

Copie o ficheiro de exemplo e preencha os valores necessários:

```bash
cp .env.example .env
```

Variáveis definidas em `.env.example`:
- `GEMINI_API_KEY` — Chave API (caso utilize funcionalidades Gemini no servidor).
- `APP_URL` — URL pública da aplicação em execução.

> **Nota:** Nunca faça commit do ficheiro `.env`. O ficheiro `.gitignore` já está configurado para ignorar todos os `.env*` mantendo apenas `.env.example`.

### 3. Configuração do Firebase

1. Garanta que o ficheiro `firebase-applet-config.json` contém as credenciais do seu projeto Firebase e o campo `firestoreDatabaseId`.
2. No **Firebase Console → Authentication → Sign-in method**, ative os fornecedores **Google** e **Email/Password**.
3. Valide e publique as regras de segurança do Firestore:

```bash
npx eslint firestore.rules
```

*(Antes de partilhar a aplicação publicamente, reveja e ajuste o `firestore.rules` para o seu ambiente de produção.)*

### 4. Base de Dados PostgreSQL *(Opcional — `schema.sql` e `seeds.sql`)*

Caso pretenda criar a base de dados relacional em PostgreSQL com todas as tabelas, chaves estrangeiras, índices, triggers e dados iniciais:

```bash
createdb aquafrota
psql -U postgres -d aquafrota -f schema.sql
psql -U postgres -d aquafrota -f seeds.sql
```

---

## Scripts Disponíveis

| Comando | Descrição |
| :--- | :--- |
| `npm run dev` | Inicia o servidor de desenvolvimento Vite na porta `3000` (`http://localhost:3000`) |
| `npm run lint` | Executa a verificação de tipos TypeScript (`tsc --noEmit`) |
| `npx eslint firestore.rules` | Audita sintaxe e regras de segurança do Firestore |
| `npm run build` | Gera a build de produção otimizada na pasta `dist/` |
| `npm run preview` | Serve localmente a build gerada em `dist/` |
| `npm run clean` | Remove ficheiros temporários de build (`dist/` e `server.js`) |

---

## Estrutura do Projeto

```text
├── .env.example                 # Modelo de variáveis de ambiente
├── .gitignore                   # Regras de exclusão Git (node_modules, .env*, dist, logs)
├── eslint.config.mjs            # Configuração ESLint para Security Rules
├── firebase-blueprint.json      # Blueprint das coleções e schemas Firestore
├── firestore.rules              # Regras de segurança Firestore (RBAC e validações)
├── schema.sql                   # Esquema completo PostgreSQL (DDL, índices e triggers)
├── seeds.sql                    # Dados iniciais idempotentes para PostgreSQL
├── index.html                   # Entrada HTML principal
├── package.json                 # Dependências e scripts npm
├── vite.config.ts               # Configuração Vite + Tailwind CSS
└── src/
    ├── App.tsx                  # Orquestração de rotas, sessão e subscrições em tempo real
    ├── types.ts                 # Tipos TypeScript, planos padrão e utilitários EUR / PT-PT
    ├── lib/
    │   ├── firebase.ts          # Inicialização Firebase e tratamento estruturado de erros
    │   └── firestoreService.ts  # Operações CRUD, fluxos de lavagem, vouchers e suporte
    └── components/
        ├── LandingPage.tsx      # Página pública SaaS com planos dinâmicos e avaliações
        ├── AuthGate.tsx         # Registo (password 2x) e login (Google / Email)
        ├── ClientOverview.tsx   # Resumo do cliente
        ├── GarageFleetView.tsx  # CRUD de matrículas e contas de frota B2B
        ├── BookingWizard.tsx    # Agendamento online particular e em lote
        ├── WashHistoryReviews.tsx # Histórico e avaliações públicas (0–5 estrelas)
        ├── LoyaltyVouchersView.tsx # Pontos, indicações e geração de vouchers
        ├── ClientProfileSettings.tsx # Edição e eliminação de perfil do cliente
        ├── SupportChatDrawer.tsx # Chat de suporte ao vivo (cliente)
        ├── OpsQueueBoard.tsx    # Painel operacional em tempo real por baías
        ├── OpsSupportInbox.tsx  # Inbox de chat de suporte para funcionários/admin
        ├── AdminDashboard.tsx   # Dashboard financeiro (Pie, Line e Bar charts + CSV)
        ├── EmployeePerformanceView.tsx # Desempenho e avaliações por funcionário
        └── AdminManagementView.tsx # CRUD Clientes, Funcionários, Planos SaaS, Frotas e Serviços
```

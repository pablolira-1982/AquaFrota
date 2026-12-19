# AquaFrota — SaaS B2B para Gestão de Lavajatos

Plataforma SaaS responsiva em **Português de Portugal (PT-PT)** e **Euro (€ / EUR)** desenhada para **vender planos de subscrição a lavajatos independentes** de vários tipos (`Lavagem Manual`, `Auto-Lavagem / Pista`, `Centro de Detalhe & Estética`, `Lavagem Móvel / Domicílio`, `Estação de Frotas & Pesados` e `Lavagem Ecológica a Vapor`).

> **Importante:** Esta aplicação **não utiliza nem depende da Gemini AI API Key**.

---

## Arquitetura da Plataforma

### Painel Admin SaaS (`admin@aquafrota.com`)
- **Sem agendamentos nem operação de baías**: o Admin gere o negócio SaaS.
- **Dashboard SaaS**: MRR, ARR estimado, lavajatos ativos/em teste/pendentes, ARPU e gráficos de crescimento e receita por plano e tipo de lavajato.
- **Lavajatos Clientes (CRUD Manual)**: cadastro manual de negócios independentes, escolha do tipo de lavajato, plano, ciclo mensal/anual, desconto, estado e notas.
- **Planos & Funcionalidades**: criação e edição de planos em EUR refletidos na Landing Page.
- **Link de Indicação SaaS**: link exclusivo partilhável, percentagens de desconto (indicador/convidado), crédito por conversão em EUR e histórico de lavajatos indicados.
- **Chat de Suporte & Utilizadores**: atendimento aos lavajatos subscritores e gestão de contas.

### Painel do Cliente Lavajato (`demo@aquafrota.com`)
- **Resumo & Kanban Operacional**: acompanhamento das lavagens do próprio lavajato com **setas (`←` / `→`) e drag & drop com o rato**.
- **Novo Atendimento, Veículos & Frotas**: gestão de clientes, matrículas e frotas atendidas pelo lavajato.
- **Histórico & Avaliações**: recibos em EUR e classificações públicas (0 a 5 estrelas).
- **Vouchers de Desconto com Validade**: criação de cupões promocionais (% ou € fixo) com **data de validade**, limite de utilizações, ativação/desativação e eliminação.
- **Plano & Dados**: visualização do plano SaaS subscrito, dados do lavajato e preferências.

---

## Contas de Demonstração (Sandbox Local)

| Perfil | Email | Palavra-passe | Finalidade |
| :--- | :--- | :--- | :--- |
| **Admin SaaS** | `admin@aquafrota.com` | `Admin1234!` | Ver MRR, planos, lavajatos clientes e link de indicação |
| **Cliente Lavajato** | `demo@aquafrota.com` | `Demo1234!` | Ver Kanban, clientes e criar vouchers com validade |

> As contas de demonstração usam armazenamento local (`sessionStorage`) e não enfraquecem as regras reais do Firestore. Antes de lançar em produção pública, recomenda-se desativar ou remover o painel de acesso rápido de demonstração no ecrã de login.

---

## Instalação Rápida em Linux (Script Automatizado `install.sh`)

O ficheiro `install.sh` automatiza todo o processo em **Ubuntu / Debian**:
1. Atualiza pacotes e instala dependências (`curl`, `git`, `ufw`, `nginx`, `certbot`, `python3-certbot-nginx` e opcionalmente `fail2ban`).
2. Instala **Node.js 20 LTS** (caso não esteja instalado).
3. Pergunta interativamente:
   - **Domínio principal** — ex.: `meudominio.com`
   - **Domínio da API** — ex.: `api.meudominio.com`
   - **Email para SSL (Let's Encrypt)** — ex.: `admin@meudominio.com`
   - **Porta interna da API** — padrão `3000`
4. Cria o `.env` apenas com `APP_URL` e `VITE_API_URL` (**sem Gemini AI API Key**).
5. Executa `npm ci` / `npm install` e `npm run build`.
6. Configura o **Nginx** para servir o frontend (`dist/` com fallback SPA) em `meudominio.com` e fazer proxy reverso em `api.meudominio.com` com cabeçalhos de segurança e rate limiting.
7. Configura o firewall **UFW** (`OpenSSH` + `Nginx Full`) e emite o **certificado SSL HTTPS** via **Certbot**.

### Como executar

```bash
# 1. Clonar o repositório no servidor Linux
git clone <URL_DO_REPOSITORIO> /var/www/aquafrota
cd /var/www/aquafrota

# 2. Dar permissão de execução ao instalador
chmod +x install.sh

# 3. Executar como root / sudo
sudo ./install.sh
```

> **Pré-requisito de DNS:** antes de emitir o SSL automático, aponte os registos DNS `A` de `meudominio.com` e `api.meudominio.com` para o endereço IP público do seu servidor Linux.

---

## Instalação Manual Passo a Passo (Linux — Ubuntu / Debian)

Caso prefira executar cada etapa manualmente:

### 1. Instalar dependências do sistema

```bash
sudo apt-get update -y
sudo apt-get install -y curl ca-certificates gnupg git ufw nginx certbot python3-certbot-nginx fail2ban
```

### 2. Instalar Node.js 20 LTS e npm

```bash
curl -fsSL https://deb.nodesource.com/setup_20.x | sudo bash -
sudo apt-get install -y nodejs
node -v && npm -v
```

### 3. Instalar dependências do projeto e gerar build

```bash
cd /var/www/aquafrota
cp .env.example .env
nano .env   # Defina APP_URL="https://meudominio.com" e VITE_API_URL="https://api.meudominio.com"

npm ci      # ou: npm install
npm run lint
npm run build
```

### 4. Configurar Nginx (Frontend + API Proxy)

Crie `/etc/nginx/sites-available/meudominio.com.conf` apontando `root /var/www/aquafrota/dist;` com `try_files $uri $uri/ /index.html;` para rotas SPA, e `/etc/nginx/sites-available/api.meudominio.com.conf` com `proxy_pass http://127.0.0.1:3000;`.

```bash
sudo ln -s /etc/nginx/sites-available/meudominio.com.conf /etc/nginx/sites-enabled/
sudo ln -s /etc/nginx/sites-available/api.meudominio.com.conf /etc/nginx/sites-enabled/
sudo nginx -t
sudo systemctl reload nginx
```

### 5. Ativar Firewall (UFW) e Emitir SSL (Certbot)

```bash
sudo ufw allow OpenSSH
sudo ufw allow 'Nginx Full'
sudo ufw --force enable

sudo certbot --nginx -m admin@meudominio.com -d meudominio.com -d api.meudominio.com --redirect
```

### 6. Base de Dados PostgreSQL *(Opcional — `schema.sql` e `seeds.sql`)*

Se pretender carregar o esquema relacional PostgreSQL fornecido na raiz:

```bash
sudo apt-get install -y postgresql postgresql-contrib
createdb aquafrota
psql -U postgres -d aquafrota -f schema.sql
psql -U postgres -d aquafrota -f seeds.sql
```

---

## Como Obter as Credenciais do Firebase e Google OAuth 2.0

A autenticação real e a persistência em tempo real da aplicação usam **Firebase Authentication** e **Cloud Firestore**. Não é necessário nenhum chaveamento de IA / Gemini.

### Passo 1 — Criar ou selecionar o Projeto Firebase
1. Aceda à [Firebase Console](https://console.firebase.google.com/).
2. Clique em **Adicionar projeto** (ou abra o projeto existente).
3. Em **Definições do Projeto → Geral → Os seus apps**, clique no ícone **Web (`</>`)**, registe a aplicação (ex.: `AquaFrota Web`) e copie o objeto `firebaseConfig`.
4. Atualize o ficheiro `firebase-applet-config.json` na raiz com esses valores (`apiKey`, `authDomain`, `projectId`, `storageBucket`, `messagingSenderId`, `appId`, `firestoreDatabaseId`).

### Passo 2 — Ativar Cloud Firestore e Regras
1. Na Firebase Console, abra **Build → Firestore Database** e crie a base de dados (escolha a região mais próxima, ex.: `europe-west1` ou `eur3`).
2. Valide localmente as regras antes de publicar:
   ```bash
   npx eslint firestore.rules
   ```
3. Publique o ficheiro `firestore.rules` via **Firebase CLI**:
   ```bash
   npm install -g firebase-tools
   firebase login
   firebase deploy --only firestore:rules
   ```

### Passo 3 — Ativar Métodos de Autenticação no Firebase
1. Na Firebase Console, abra **Build → Authentication → Sign-in method**.
2. Ative **Google** (configure o email de suporte do projeto).
3. *(Opcional)* Ative **Email/Password** se quiser permitir registo/login direto por email e palavra-passe.
4. Em **Authentication → Settings → Authorized domains**, adicione os seus domínios:
   - `meudominio.com`
   - `api.meudominio.com`
   - `localhost` (apenas para desenvolvimento local)

### Passo 4 — Obter e Configurar o OAuth 2.0 Client ID no Google Cloud Console
1. Aceda à [Google Cloud Console](https://console.cloud.google.com/) e selecione o **mesmo projeto** do Firebase.
2. Vá a **APIs & Services → OAuth consent screen**:
   - Escolha o tipo de utilizador (veja a secção abaixo sobre **Admin apenas vs Clientes SaaS**).
   - Preencha: Nome da app (`AquaFrota`), Email de suporte, Domínio autorizado (`meudominio.com`), Política de Privacidade e Termos de Serviço.
3. Vá a **APIs & Services → Credentials → Create Credentials → OAuth client ID** (ou edite o cliente web criado automaticamente pelo Firebase):
   - **Tipo de aplicação**: `Web application`.
   - **Authorized JavaScript origins**:
     - `https://meudominio.com`
     - `https://www.meudominio.com`
     - `http://localhost:3000` *(apenas em desenvolvimento)*
   - **Authorized redirect URIs**:
     - `https://<SEU-PROJECT-ID>.firebaseapp.com/__/auth/handler`
     - `https://meudominio.com/__/auth/handler` *(caso use authDomain personalizado)*
4. Guarde as alterações. O **Client ID** fica automaticamente ligado ao fornecedor **Google** do Firebase Authentication. **Nunca** exponha o `Client Secret` no frontend (apps React/Vite SPA só usam o `firebaseConfig` público).

---

## OAuth 2.0: Deve ser Apenas para o ADMIN? Como Restringir Utilizadores?

Depende do modelo de acesso que pretende em produção:

### Cenário 1 — SaaS Aberto a Lavajatos Clientes *(Recomendado para vender planos)*
- **O OAuth NÃO deve ser exclusivo do Admin**: os proprietários de lavajatos também podem usar "Continuar com Google" para criar conta e aceder ao próprio painel.
- **Como manter o Admin seguro mesmo com OAuth aberto**:
  - No Google Cloud Console, defina o Ecrã de Consentimento como **External** e clique em **Publish App**.
  - A restrição de permissões é feita **no servidor (`firestore.rules`)**, não no ecrã de login:
    - Qualquer novo utilizador criado por OAuth recebe obrigatoriamente `role == 'client'` (verificado em `firestore.rules`).
    - Apenas o email bootstrap definido em `isBootstrapAdmin()` (ou um utilizador já promovido pelo Admin) tem permissão para aceder a coleções administrativas (`users`, `saasPlans`, gestão global).

### Cenário 2 — OAuth Exclusivo para o ADMIN *(Backoffice Fechado / Sem Auto-Registo)*
Use este modo se **somente você** (e administradores autorizados) deve entrar via Google OAuth, e os clientes de lavajato são **cadastrados manualmente por si**:
1. **No Google Cloud Console → OAuth consent screen**:
   - **Se usar Google Workspace da empresa**: selecione **Internal** — apenas emails `@suaempresa.com` conseguem autenticar.
   - **Se usar Gmail pessoal (`@gmail.com`)**: mantenha **External** em estado **Testing** e adicione **apenas os emails dos Admins** na lista **Test users** (limite de 100 contas). Outras contas Google são bloqueadas automaticamente antes mesmo de entrar na app.
2. **No `firestore.rules`**:
   - Restrinja o `allow create` de `/users/{userId}` para exigir `isAdmin()` ou uma allowlist explícita de emails verificados:
     ```javascript
     function isAllowedAdminEmail() {
       return request.auth.token.email_verified == true
         && request.auth.token.email in ['admin@suaempresa.com', 'pablowstl1982@gmail.com'];
     }
     ```
3. **No Firebase Console → Authentication → Settings → User actions**:
   - Desative **Enable create (sign-up)** se não quiser permitir auto-registo público; passe a criar/convidar contas manualmente pelo Admin.

### Cenário 3 — Modelo Híbrido *(Recomendado para B2B por Convite)*
- **Google OAuth**: restrito à equipa Admin (via `Internal` ou `Test users` + allowlist em `firestore.rules`).
- **Lavajatos Clientes**: autenticam via **Email/Password** criado manualmente pelo Admin após a venda do plano (com verificação de email obrigatória).

---

## Segurança e Hardening da Aplicação (Checklist Separada)

Para proteger o seu SaaS AquaFrota em produção, aplique todas as camadas abaixo:

### 1. Regras e Banco de Dados (`firestore.rules` / PostgreSQL)
- **Princípio do menor privilégio**: o `firestore.rules` deve manter `allow read, write: if false;` por omissão (default deny).
- **Verificação de email obrigatória**: todas as operações autenticadas exigem `request.auth.token.email_verified == true`.
- **Bloqueio de auto-promoção de papel**: um cliente nunca pode alterar o próprio campo `role` ou `isActive`.
- **Auditabilidade**: execute sempre `npx eslint firestore.rules` antes de publicar alterações às regras.
- **PostgreSQL (se usado)**: nunca guarde passwords em texto simples — use **Argon2id** ou **bcrypt** no backend, utilize queries parametrizadas e nunca exponha a porta `5432` para a internet.

### 2. Firebase App Check (Anti-Abuso e Bots)
- Ative o **Firebase App Check** (com **reCAPTCHA v3 / Enterprise**) na Firebase Console para garantir que apenas o domínio oficial `meudominio.com` consegue fazer chamadas ao Firestore e Authentication.

### 3. Servidor Linux & Rede
- **Firewall UFW**: mantenha abertas **apenas** as portas `22` (SSH), `80` (HTTP redirecionado) e `443` (HTTPS).
- **SSH seguro**: desative login por password (`PasswordAuthentication no`), use chaves SSH e considere alterar a porta ou restringir por IP.
- **Fail2Ban**: mantenha o serviço `fail2ban` ativo para bloquear tentativas repetidas de força bruta.
- **Atualizações automáticas**: ative `unattended-upgrades` no Ubuntu/Debian para receber patches críticos de segurança automaticamente.

### 4. Nginx, HTTPS e Cabeçalhos HTTP
- Force **HTTPS** com redirecionamento 301 e renovação automática do **Certbot** (`certbot.timer`).
- Mantenha ativos os cabeçalhos configurados pelo `install.sh`:
  - `Strict-Transport-Security` (HSTS)
  - `X-Frame-Options: SAMEORIGIN` (frontend) / `DENY` (API)
  - `X-Content-Type-Options: nosniff`
  - `Referrer-Policy: strict-origin-when-cross-origin`
  - `Permissions-Policy`
- Mantenha `server_tokens off;` e **rate limiting** (`limit_req_zone`) na rota `api.meudominio.com`.
- Bloqueie o acesso HTTP a ficheiros ocultos (`location ~ /\. { deny all; }`).

### 5. Segredos, Repositório Git e Modo Demo
- **Nunca** faça commit de `.env`, chaves privadas (`serviceAccountKey.json`), certificados ou dumps SQL reais (o `.gitignore` já protege `.env*`).
- **Remova/oculte as contas de demonstração** (`admin@aquafrota.com` / `demo@aquafrota.com`) do ecrã de login antes de publicar o produto final para clientes pagantes.
- **Restrinja a `apiKey` do Firebase** na Google Cloud Console (*Credentials → API key → Application restrictions → HTTP referrers*) permitindo apenas `https://meudominio.com/*`.
- Configure **backups regulares** (exportações automáticas do Firestore ou `pg_dump` encriptado para PostgreSQL) e alertas de faturação/quota no Google Cloud.

---

## Scripts Disponíveis

| Comando | Descrição |
| :--- | :--- |
| `npm run dev` | Servidor de desenvolvimento Vite na porta `3000` |
| `npm run lint` | Verificação de tipos TypeScript (`tsc --noEmit`) |
| `npx eslint firestore.rules` | Auditoria das regras de segurança Firestore |
| `npm run build` | Build de produção em `dist/` |
| `npm run preview` | Pré-visualização local da build |
| `npm run clean` | Limpeza de ficheiros temporários de build |

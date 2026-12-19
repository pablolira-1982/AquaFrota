#!/usr/bin/env bash
set -euo pipefail

# ==============================================================================
# AquaFrota SaaS — Script de Instalação Automatizada para Linux (Ubuntu/Debian)
# Instala dependências do sistema, Node.js, build Vite, Nginx, UFW e SSL Certbot.
# Não utiliza nem solicita Gemini AI API Key.
# ==============================================================================

BLUE='\033[0;34m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
RED='\033[0;31m'
NC='\033[0m'

info()    { echo -e "${BLUE}[INFO]${NC} $*"; }
success() { echo -e "${GREEN}[OK]${NC} $*"; }
warn()    { echo -e "${YELLOW}[AVISO]${NC} $*"; }
error()   { echo -e "${RED}[ERRO]${NC} $*" >&2; }

if [[ "${EUID}" -ne 0 ]]; then
  error "Execute este script como root (ou com sudo): sudo bash install.sh"
  exit 1
fi

if ! command -v apt-get >/dev/null 2>&1; then
  error "Este script suporta distribuições baseadas em Debian/Ubuntu (apt-get)."
  exit 1
fi

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
APP_DIR="${SCRIPT_DIR}"

echo ""
echo "=================================================================="
echo "  AquaFrota SaaS — Instalador Linux (Nginx + SSL + Dependências)  "
echo "=================================================================="
echo ""

# ------------------------------------------------------------------------------
# 1. Perguntas Interativas (Domínios, Email SSL e Porta Interna da API)
# ------------------------------------------------------------------------------
read -r -p "Qual é o domínio principal da aplicação? (ex.: meudominio.com): " APP_DOMAIN
APP_DOMAIN="$(echo "${APP_DOMAIN}" | tr -d '[:space:]' | tr '[:upper:]' '[:lower:]')"
if [[ -z "${APP_DOMAIN}" || ! "${APP_DOMAIN}" =~ ^[a-z0-9.-]+\.[a-z]{2,}$ ]]; then
  error "Domínio principal inválido. Exemplo válido: meudominio.com"
  exit 1
fi

read -r -p "Qual é o domínio da API? (ex.: api.${APP_DOMAIN}): " API_DOMAIN
API_DOMAIN="$(echo "${API_DOMAIN}" | tr -d '[:space:]' | tr '[:upper:]' '[:lower:]')"
if [[ -z "${API_DOMAIN}" ]]; then
  API_DOMAIN="api.${APP_DOMAIN}"
fi
if [[ ! "${API_DOMAIN}" =~ ^[a-z0-9.-]+\.[a-z]{2,}$ ]]; then
  error "Domínio da API inválido. Exemplo válido: api.meudominio.com"
  exit 1
fi

read -r -p "Qual é o email para gerar o certificado SSL (Let's Encrypt)? (ex.: admin@${APP_DOMAIN}): " SSL_EMAIL
SSL_EMAIL="$(echo "${SSL_EMAIL}" | tr -d '[:space:]')"
if [[ -z "${SSL_EMAIL}" || ! "${SSL_EMAIL}" =~ ^[^@[:space:]]+@[^@[:space:]]+\.[^@[:space:]]+$ ]]; then
  error "Email inválido. Exemplo válido: admin@meudominio.com"
  exit 1
fi

read -r -p "Porta interna da API/serviço Node (padrão: 3000): " API_PORT
API_PORT="${API_PORT:-3000}"
if [[ ! "${API_PORT}" =~ ^[0-9]+$ ]] || (( API_PORT < 1 || API_PORT > 65535 )); then
  error "Porta inválida. Use um número entre 1 e 65535."
  exit 1
fi

read -r -p "Ativar certificado SSL agora com Certbot? (Requer DNS já apontado) [S/n]: " RUN_CERTBOT
RUN_CERTBOT="${RUN_CERTBOT:-S}"

read -r -p "Configurar firewall UFW (OpenSSH + Nginx Full)? [S/n]: " SETUP_UFW
SETUP_UFW="${SETUP_UFW:-S}"

read -r -p "Instalar e ativar Fail2Ban (proteção extra SSH/Nginx)? [S/n]: " SETUP_FAIL2BAN
SETUP_FAIL2BAN="${SETUP_FAIL2BAN:-S}"

echo ""
info "Resumo da instalação:"
echo "  - Pasta do projeto : ${APP_DIR}"
echo "  - Domínio Frontend : https://${APP_DOMAIN}"
echo "  - Domínio API      : https://${API_DOMAIN} -> http://127.0.0.1:${API_PORT}"
echo "  - Email SSL        : ${SSL_EMAIL}"
echo "  - Gemini AI Key    : Não utilizada / Não configurada"
echo ""
read -r -p "Confirmar e iniciar instalação? [s/N]: " CONFIRM
if [[ ! "${CONFIRM}" =~ ^[sSyY]$ ]]; then
  warn "Instalação cancelada pelo utilizador."
  exit 0
fi

# ------------------------------------------------------------------------------
# 2. Atualização do Sistema e Dependências Linux
# ------------------------------------------------------------------------------
info "A atualizar pacotes do sistema e a instalar dependências base..."
export DEBIAN_FRONTEND=noninteractive
apt-get update -y
apt-get install -y curl ca-certificates gnupg git ufw nginx certbot python3-certbot-nginx

if [[ "${SETUP_FAIL2BAN}" =~ ^[sSyY]$ ]]; then
  info "A instalar Fail2Ban..."
  apt-get install -y fail2ban
  systemctl enable --now fail2ban
  success "Fail2Ban instalado e ativo."
fi

# ------------------------------------------------------------------------------
# 3. Node.js 20 LTS
# ------------------------------------------------------------------------------
NEED_NODE=1
if command -v node >/dev/null 2>&1; then
  NODE_MAJOR="$(node -v | sed -E 's/^v([0-9]+).*/\1/')"
  if (( NODE_MAJOR >= 20 )); then
    NEED_NODE=0
    success "Node.js $(node -v) já instalado."
  fi
fi

if (( NEED_NODE == 1 )); then
  info "A instalar Node.js 20 LTS via NodeSource..."
  curl -fsSL https://deb.nodesource.com/setup_20.x | bash -
  apt-get install -y nodejs
  success "Node.js $(node -v) e npm $(npm -v) instalados."
fi

# ------------------------------------------------------------------------------
# 4. Variáveis de Ambiente (.env) — SEM Gemini API Key
# ------------------------------------------------------------------------------
cd "${APP_DIR}"
if [[ ! -f ".env" ]]; then
  cat > .env <<EOF
APP_URL="https://${APP_DOMAIN}"
VITE_API_URL="https://${API_DOMAIN}"
EOF
  chmod 600 .env
  success "Ficheiro .env criado com APP_URL e VITE_API_URL."
else
  warn "Ficheiro .env já existe — a manter valores existentes (verifique APP_URL e VITE_API_URL)."
fi

# Garantir que firebase-applet-config.json existe (aviso caso falte)
if [[ ! -f "firebase-applet-config.json" ]]; then
  warn "firebase-applet-config.json não encontrado! Configure as credenciais do Firebase antes de usar em produção (ver README.md)."
fi

# ------------------------------------------------------------------------------
# 5. Instalação de Dependências Node.js & Build de Produção
# ------------------------------------------------------------------------------
info "A instalar dependências npm..."
if [[ -f "package-lock.json" ]]; then
  npm ci --no-audit --no-fund
else
  npm install --no-audit --no-fund
fi

info "A compilar build de produção (npm run build)..."
npm run build
success "Build concluída em ${APP_DIR}/dist"

# ------------------------------------------------------------------------------
# 6. Configuração do Nginx (Frontend SPA + Reverse Proxy API + Rate Limit)
# ------------------------------------------------------------------------------
info "A criar configuração Nginx para ${APP_DOMAIN} e ${API_DOMAIN}..."

RATE_LIMIT_CONF="/etc/nginx/conf.d/aquafrota_ratelimit.conf"
cat > "${RATE_LIMIT_CONF}" <<EOF
limit_req_zone \$binary_remote_addr zone=aquafrota_api_limit:10m rate=15r/s;
EOF

APP_CONF="/etc/nginx/sites-available/${APP_DOMAIN}.conf"
cat > "${APP_CONF}" <<EOF
server {
    listen 80;
    listen [::]:80;
    server_name ${APP_DOMAIN} www.${APP_DOMAIN};

    root ${APP_DIR}/dist;
    index index.html;

    server_tokens off;
    client_max_body_size 10m;

    # Cabeçalhos de segurança HTTP
    add_header X-Frame-Options "SAMEORIGIN" always;
    add_header X-Content-Type-Options "nosniff" always;
    add_header Referrer-Policy "strict-origin-when-cross-origin" always;
    add_header Permissions-Policy "geolocation=(), microphone=(), camera=()" always;
    add_header Strict-Transport-Security "max-age=31536000; includeSubDomains" always;

    # Compressão Gzip
    gzip on;
    gzip_vary on;
    gzip_min_length 1024;
    gzip_types text/plain text/css application/json application/javascript text/xml application/xml application/xml+rss image/svg+xml;

    # Cache longo para assets estáticos
    location ~* \.(js|css|png|jpg|jpeg|gif|ico|svg|woff|woff2|ttf|webp)$ {
        expires 30d;
        add_header Cache-Control "public, immutable";
        try_files \$uri =404;
    }

    # Bloquear acesso a ficheiros ocultos (.env, .git, etc.)
    location ~ /\. {
        deny all;
        access_log off;
        log_not_found off;
    }

    # Roteamento SPA
    location / {
        try_files \$uri \$uri/ /index.html;
    }
}
EOF

API_CONF="/etc/nginx/sites-available/${API_DOMAIN}.conf"
cat > "${API_CONF}" <<EOF
server {
    listen 80;
    listen [::]:80;
    server_name ${API_DOMAIN};

    server_tokens off;
    client_max_body_size 10m;

    # Cabeçalhos de segurança HTTP
    add_header X-Frame-Options "DENY" always;
    add_header X-Content-Type-Options "nosniff" always;
    add_header Referrer-Policy "strict-origin-when-cross-origin" always;
    add_header Strict-Transport-Security "max-age=31536000; includeSubDomains" always;

    location ~ /\. {
        deny all;
        access_log off;
        log_not_found off;
    }

    location / {
        limit_req zone=aquafrota_api_limit burst=30 nodelay;
        proxy_pass http://127.0.0.1:${API_PORT};
        proxy_http_version 1.1;
        proxy_set_header Upgrade \$http_upgrade;
        proxy_set_header Connection "upgrade";
        proxy_set_header Host \$host;
        proxy_set_header X-Real-IP \$remote_addr;
        proxy_set_header X-Forwarded-For \$proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto \$scheme;
        proxy_read_timeout 60s;
    }
}
EOF

ln -sf "${APP_CONF}" "/etc/nginx/sites-enabled/${APP_DOMAIN}.conf"
ln -sf "${API_CONF}" "/etc/nginx/sites-enabled/${API_DOMAIN}.conf"

# Remover default caso exista para evitar conflitos
if [[ -L "/etc/nginx/sites-enabled/default" ]]; then
  rm -f "/etc/nginx/sites-enabled/default"
fi

# Permissões de leitura para o Nginx aceder à pasta dist
chmod 755 "${APP_DIR}"
chmod -R 755 "${APP_DIR}/dist"

nginx -t
systemctl enable nginx
systemctl reload nginx
success "Nginx configurado e recarregado com sucesso."

# ------------------------------------------------------------------------------
# 7. Firewall UFW
# ------------------------------------------------------------------------------
if [[ "${SETUP_UFW}" =~ ^[sSyY]$ ]]; then
  info "A configurar firewall UFW..."
  ufw allow OpenSSH
  ufw allow 'Nginx Full'
  ufw --force enable
  success "UFW ativo (apenas OpenSSH e HTTP/HTTPS)."
fi

# ------------------------------------------------------------------------------
# 8. Certificado SSL Let's Encrypt com Certbot
# ------------------------------------------------------------------------------
if [[ "${RUN_CERTBOT}" =~ ^[sSyY]$ ]]; then
  info "A emitir certificados SSL via Let's Encrypt para ${APP_DOMAIN} e ${API_DOMAIN}..."
  if certbot --nginx \
      --non-interactive \
      --agree-tos \
      --redirect \
      -m "${SSL_EMAIL}" \
      -d "${APP_DOMAIN}" \
      -d "${API_DOMAIN}"; then
    systemctl enable --now certbot.timer >/dev/null 2>&1 || true
    success "Certificados SSL emitidos e renovação automática ativada!"
  else
    warn "Não foi possível emitir o SSL automaticamente (confirme se os registos DNS A de ${APP_DOMAIN} e ${API_DOMAIN} já apontam para este servidor)."
    warn "Depois de propagar o DNS, execute:"
    echo "  sudo certbot --nginx -m ${SSL_EMAIL} -d ${APP_DOMAIN} -d ${API_DOMAIN} --redirect"
  fi
else
  warn "SSL adiado. Quando o DNS estiver pronto, execute:"
  echo "  sudo certbot --nginx -m ${SSL_EMAIL} -d ${APP_DOMAIN} -d ${API_DOMAIN} --redirect"
fi

echo ""
echo "=================================================================="
success "Instalação concluída!"
echo "=================================================================="
echo "  App (Frontend) : https://${APP_DOMAIN}"
echo "  API (Proxy)    : https://${API_DOMAIN} -> 127.0.0.1:${API_PORT}"
echo "  SSL Email      : ${SSL_EMAIL}"
echo ""
echo "Próximos passos obrigatórios de segurança e Firebase:"
echo "  1. Adicione ${APP_DOMAIN} e ${API_DOMAIN} em Firebase Console"
echo "     -> Authentication -> Settings -> Authorized domains."
echo "  2. Adicione https://${APP_DOMAIN} em Google Cloud Console"
echo "     -> APIs & Services -> Credentials -> OAuth 2.0 Client ID."
echo "  3. Valide e publique firestore.rules:"
echo "     npx eslint firestore.rules"
echo "  4. Consulte o README.md (secções de OAuth 2.0 e Segurança)."
echo "=================================================================="

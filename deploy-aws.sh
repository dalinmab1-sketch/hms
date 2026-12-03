#!/usr/bin/env bash
# One-server AWS EC2 Ubuntu 24.04/26.04 LTS deployment script
set -euo pipefail

echo "=== 1. Installing Docker & Docker Compose ==="
if ! command -v docker &> /dev/null; then
  sudo apt-get update -y
  sudo apt-get install -y ca-certificates curl gnupg ufw
  curl -fsSL https://get.docker.com | sudo sh
  sudo usermod -aG docker "$USER"
fi

echo "=== 2. Configuring Firewall (SSH, HTTP, HTTPS) ==="
sudo ufw allow OpenSSH
sudo ufw allow 80/tcp
sudo ufw allow 443/tcp
sudo ufw --force enable

echo "=== 3. Preparing Environment File ==="
if [ ! -f .env ]; then
  cp .env.example .env
  sed -i "s|change_this_to_a_long_random_hex_string_64_chars|$(openssl rand -hex 32)|g" .env
  sed -i "s|change_this_to_another_long_random_hex_string_64_chars|$(openssl rand -hex 32)|g" .env
  echo "Generated .env with fresh JWT secrets. Please review POSTGRES_PASSWORD in .env."
fi

echo "=== 4. Building and Starting Full-Stack HMS ==="
docker compose up -d --build

echo "=== 5. Setting up Daily Backup Cron (02:00 AM UTC+7) ==="
chmod +x scripts/backup-db.sh
(crontab -l 2>/dev/null | grep -v "backup-db.sh"; echo "0 19 * * * $(pwd)/scripts/backup-db.sh >> /var/log/hms-backup.log 2>&1") | crontab -

echo "================================================="
echo "HMS is live! Open http://$(curl -s ifconfig.me) in your browser."
echo "Demo Login: manager / Hms@2026 (or dr.sophea, cashier, pharmacist, labtech, admin)"
echo "================================================="

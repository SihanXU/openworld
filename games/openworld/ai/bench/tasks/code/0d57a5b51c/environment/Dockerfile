FROM node:22-bookworm
RUN git clone https://github.com/SihanXU/openworld.git /app && cd /app && git checkout c1d733a1730a606fd21154fe992fca24ac0ca8cd && rm -rf .git && npm ci --ignore-scripts --no-audit --no-fund
WORKDIR /app

FROM node:22-bookworm
RUN git clone https://github.com/SihanXU/openworld.git /app && cd /app && git checkout f646005cc933f8ecdc2b412b90cb5f49d0cf321a && rm -rf .git && npm ci --ignore-scripts --no-audit --no-fund
WORKDIR /app

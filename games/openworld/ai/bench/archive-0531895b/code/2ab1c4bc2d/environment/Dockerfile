FROM node:22-bookworm
RUN git clone https://github.com/SihanXU/openworld.git /app && cd /app && git checkout 20eeb88a10091bd1bd855f843a5b61bd367c32b8 && rm -rf .git && npm ci --ignore-scripts --no-audit --no-fund
WORKDIR /app

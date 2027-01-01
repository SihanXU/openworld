FROM node:22-bookworm
RUN git clone https://github.com/SihanXU/openworld.git /app && cd /app && git checkout 6db2f23ed1be58d69fd32a8365332f34dee983e1 && rm -rf .git && npm ci --ignore-scripts --no-audit --no-fund
WORKDIR /app

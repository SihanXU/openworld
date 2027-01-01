FROM node:22-bookworm
RUN git clone https://github.com/SihanXU/openworld.git /app && cd /app && git checkout b812e3373f4b30e69f8999bb09398a0b6be062d4 && rm -rf .git && npm ci --ignore-scripts --no-audit --no-fund
WORKDIR /app

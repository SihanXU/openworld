FROM node:22-bookworm
RUN git clone https://github.com/SihanXU/openworld.git /app && cd /app && git checkout aaf9f22a10d5b5dd69d27ea23c1914bd1594fc46 && rm -rf .git && npm ci --ignore-scripts --no-audit --no-fund
WORKDIR /app

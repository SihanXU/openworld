FROM node:22-bookworm
RUN git clone https://github.com/SihanXU/openworld.git /app && cd /app && git checkout 134c875a427a574d9bdf4920f66a819d88384846 && rm -rf .git && npm ci --ignore-scripts --no-audit --no-fund
WORKDIR /app

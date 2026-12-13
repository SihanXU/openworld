FROM node:22-bookworm
RUN git clone https://github.com/SihanXU/openworld.git /app && cd /app && git checkout 1555f7590a2e229a83163214f39468542c1f5899 && rm -rf .git && npm ci --ignore-scripts --no-audit --no-fund
WORKDIR /app

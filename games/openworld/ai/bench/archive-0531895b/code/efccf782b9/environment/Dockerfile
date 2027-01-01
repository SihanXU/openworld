FROM node:22-bookworm
RUN git clone https://github.com/SihanXU/openworld.git /app && cd /app && git checkout 270988322be248ad1f0962295ae60a861a1e82ab && rm -rf .git && npm ci --ignore-scripts --no-audit --no-fund
WORKDIR /app

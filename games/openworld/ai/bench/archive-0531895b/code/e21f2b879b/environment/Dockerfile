FROM node:22-bookworm
RUN git clone https://github.com/SihanXU/openworld.git /app && cd /app && git checkout 7d0d0a3813be1731754ff9be92ecc54717d90d09 && rm -rf .git && npm ci --ignore-scripts --no-audit --no-fund
WORKDIR /app

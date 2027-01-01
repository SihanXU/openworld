FROM node:22-bookworm
RUN git clone https://github.com/SihanXU/openworld.git /app && cd /app && git checkout bfd28ca008f03ad21b299f54c2b2db73ae67d673 && rm -rf .git && npm ci --ignore-scripts --no-audit --no-fund
WORKDIR /app

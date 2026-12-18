FROM node:22-bookworm
RUN git clone https://github.com/SihanXU/openworld.git /app && cd /app && git checkout 6c6b8113a7a07901f02668dbe2dbd63617dab282 && rm -rf .git && npm ci --ignore-scripts --no-audit --no-fund
WORKDIR /app

FROM node:22-bookworm
RUN git clone https://github.com/SihanXU/openworld.git /app && cd /app && git checkout e9c047fe4f88204452fbc2b1d5d4201f18c6a606 && rm -rf .git && npm ci --ignore-scripts --no-audit --no-fund
WORKDIR /app

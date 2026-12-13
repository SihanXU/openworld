FROM node:22-bookworm
RUN git clone https://github.com/SihanXU/openworld.git /app && cd /app && git checkout 37f8aec109b72b18eafb8571bc30f6281a95576e && rm -rf .git && npm ci --ignore-scripts --no-audit --no-fund
WORKDIR /app

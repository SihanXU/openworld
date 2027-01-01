FROM node:22-bookworm
RUN git clone https://github.com/SihanXU/openworld.git /app && cd /app && git checkout 65fcba637d16df0f10a9ce43fcc9cef41a5148f1 && rm -rf .git && npm ci --ignore-scripts --no-audit --no-fund
WORKDIR /app

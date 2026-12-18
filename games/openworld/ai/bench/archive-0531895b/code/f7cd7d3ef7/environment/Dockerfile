FROM node:22-bookworm
RUN git clone https://github.com/SihanXU/openworld.git /app && cd /app && git checkout 7aa952b465ae5e728bece88a59255353a42476db && rm -rf .git && npm ci --ignore-scripts --no-audit --no-fund
WORKDIR /app

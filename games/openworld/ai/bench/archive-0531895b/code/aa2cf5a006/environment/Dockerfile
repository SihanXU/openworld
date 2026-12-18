FROM node:22-bookworm
RUN git clone https://github.com/SihanXU/openworld.git /app && cd /app && git checkout c3f609a0133d8b297df5a07aaa9d84fd3a3b23e0 && rm -rf .git && npm ci --ignore-scripts --no-audit --no-fund
WORKDIR /app

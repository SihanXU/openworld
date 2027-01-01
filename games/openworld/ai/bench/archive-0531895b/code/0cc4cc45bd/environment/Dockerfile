FROM node:22-bookworm
RUN git clone https://github.com/SihanXU/openworld.git /app && cd /app && git checkout 69bfe59c0fac5a18285a7dae85a37f2add5d6349 && rm -rf .git && npm ci --ignore-scripts --no-audit --no-fund
WORKDIR /app

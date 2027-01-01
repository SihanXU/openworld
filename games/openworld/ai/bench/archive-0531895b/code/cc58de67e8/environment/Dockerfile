FROM node:22-bookworm
RUN git clone https://github.com/SihanXU/openworld.git /app && cd /app && git checkout 2877db66793368f960189478f0f4ec5b814e5419 && rm -rf .git && npm ci --ignore-scripts --no-audit --no-fund
WORKDIR /app

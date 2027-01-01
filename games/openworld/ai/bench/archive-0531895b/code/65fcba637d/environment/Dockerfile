FROM node:22-bookworm
RUN git clone https://github.com/SihanXU/openworld.git /app && cd /app && git checkout 4b593ba5b9471f02fa7242aadd10f88b3a497b9d && rm -rf .git && npm ci --ignore-scripts --no-audit --no-fund
WORKDIR /app

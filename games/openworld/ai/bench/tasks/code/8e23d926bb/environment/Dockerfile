FROM node:22-bookworm
RUN git clone https://github.com/SihanXU/openworld.git /app && cd /app && git checkout a368212fa4cdfb581eaeeb0c45df96c4c6f0150d && rm -rf .git && npm ci --ignore-scripts --no-audit --no-fund
WORKDIR /app

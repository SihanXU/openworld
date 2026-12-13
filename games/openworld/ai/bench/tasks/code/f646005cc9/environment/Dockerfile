FROM node:22-bookworm
RUN git clone https://github.com/SihanXU/openworld.git /app && cd /app && git checkout 7dd6d0dc36ce730337653d87c8000165cdfd335d && rm -rf .git && npm ci --ignore-scripts --no-audit --no-fund
WORKDIR /app

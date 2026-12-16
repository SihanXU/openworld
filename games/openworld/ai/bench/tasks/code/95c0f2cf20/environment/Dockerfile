FROM node:22-bookworm
RUN git clone https://github.com/SihanXU/openworld.git /app && cd /app && git checkout 9e4a5a65e58a84437cf3630f4a5c1c57928d7fed && rm -rf .git && npm ci --ignore-scripts --no-audit --no-fund
WORKDIR /app

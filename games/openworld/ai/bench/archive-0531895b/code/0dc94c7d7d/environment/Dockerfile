FROM node:22-bookworm
RUN git clone https://github.com/SihanXU/openworld.git /app && cd /app && git checkout 3a0e7eddc9c5ada3a5513bc37489268f7e61886a && rm -rf .git && npm ci --ignore-scripts --no-audit --no-fund
WORKDIR /app

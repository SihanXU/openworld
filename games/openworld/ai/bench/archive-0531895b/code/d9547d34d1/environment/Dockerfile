FROM node:22-bookworm
RUN git clone https://github.com/SihanXU/openworld.git /app && cd /app && git checkout 6bec8399e1b8c78a96b0994f50f5e0abd63ada48 && rm -rf .git && npm ci --ignore-scripts --no-audit --no-fund
WORKDIR /app

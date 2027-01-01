FROM node:22-bookworm
RUN git clone https://github.com/SihanXU/openworld.git /app && cd /app && git checkout 8b92853d444ab684f3820ebc1781a5d13a06443e && rm -rf .git && npm ci --ignore-scripts --no-audit --no-fund
WORKDIR /app

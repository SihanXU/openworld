FROM node:22-bookworm
RUN git clone https://github.com/SihanXU/openworld.git /app && cd /app && git checkout afbe5ea4c3e737c58d3671424bfecf99aa823d22 && rm -rf .git && npm ci --ignore-scripts --no-audit --no-fund
WORKDIR /app

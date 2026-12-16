FROM node:22-bookworm
RUN git clone https://github.com/SihanXU/openworld.git /app && cd /app && git checkout 48568e44f196378bfa8e4e2214f6f9cceb7b8d7a && rm -rf .git && npm ci --ignore-scripts --no-audit --no-fund
WORKDIR /app

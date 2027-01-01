FROM node:22-bookworm
RUN git clone https://github.com/SihanXU/openworld.git /app && cd /app && git checkout b82cafa7fc30fb25dc8d54db0bdbb5ef652e3e23 && rm -rf .git && npm ci --ignore-scripts --no-audit --no-fund
WORKDIR /app

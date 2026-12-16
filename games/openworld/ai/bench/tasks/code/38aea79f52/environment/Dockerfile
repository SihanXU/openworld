FROM node:22-bookworm
RUN git clone https://github.com/SihanXU/openworld.git /app && cd /app && git checkout 41a810b67d998a9de863b5612c660a4fd521b697 && rm -rf .git && npm ci --ignore-scripts --no-audit --no-fund
WORKDIR /app

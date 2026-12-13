FROM node:22-bookworm
RUN git clone https://github.com/SihanXU/openworld.git /app && cd /app && git checkout 5e98b1ff4dc2cfc25e4c860612dc522bc344df9a && rm -rf .git && npm ci --ignore-scripts --no-audit --no-fund
WORKDIR /app

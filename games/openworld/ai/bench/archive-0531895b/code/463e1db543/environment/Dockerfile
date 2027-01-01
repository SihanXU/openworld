FROM node:22-bookworm
RUN git clone https://github.com/SihanXU/openworld.git /app && cd /app && git checkout db0c18c89e41c4283c33d06abc8fe33254cbdf15 && rm -rf .git && npm ci --ignore-scripts --no-audit --no-fund
WORKDIR /app

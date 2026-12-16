FROM node:22-bookworm
RUN git clone https://github.com/SihanXU/openworld.git /app && cd /app && git checkout 66823daf7a4f485acd6308407e2fb1f3e943a91a && rm -rf .git && npm ci --ignore-scripts --no-audit --no-fund
WORKDIR /app

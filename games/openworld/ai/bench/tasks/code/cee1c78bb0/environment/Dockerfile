FROM node:22-bookworm
RUN git clone https://github.com/SihanXU/openworld.git /app && cd /app && git checkout 47a24d477652d3de3ceda504f748537d1a4139dc && rm -rf .git && npm ci --ignore-scripts --no-audit --no-fund
WORKDIR /app

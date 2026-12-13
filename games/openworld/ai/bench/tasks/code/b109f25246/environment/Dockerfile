FROM node:22-bookworm
RUN git clone https://github.com/SihanXU/openworld.git /app && cd /app && git checkout b8fe04f0eac8bd9655dff132ce0896f681eb4d6c && rm -rf .git && npm ci --ignore-scripts --no-audit --no-fund
WORKDIR /app

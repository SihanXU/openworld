FROM node:22-bookworm
RUN git clone https://github.com/SihanXU/openworld.git /app && cd /app && git checkout 0b23f973b717238213eea91840a82875622b09ea && rm -rf .git && npm ci --ignore-scripts --no-audit --no-fund
WORKDIR /app

FROM node:22-bookworm
RUN git clone https://github.com/SihanXU/openworld.git /app && cd /app && git checkout 033e2df4b4b1ae3c95de9f03327a072b7dd99bed && rm -rf .git && npm ci --ignore-scripts --no-audit --no-fund
WORKDIR /app

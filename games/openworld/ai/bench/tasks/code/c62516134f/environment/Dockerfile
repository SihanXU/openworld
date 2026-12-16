FROM node:22-bookworm
RUN git clone https://github.com/SihanXU/openworld.git /app && cd /app && git checkout 14c7c4af8519cffc1a5a2bc1939c410ce4977ceb && rm -rf .git && npm ci --ignore-scripts --no-audit --no-fund
WORKDIR /app

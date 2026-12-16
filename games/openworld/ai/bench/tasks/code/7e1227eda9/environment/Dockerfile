FROM node:22-bookworm
RUN git clone https://github.com/SihanXU/openworld.git /app && cd /app && git checkout 686d72c7c15d9f4b77a4bd293ba893d17ed5eb9d && rm -rf .git && npm ci --ignore-scripts --no-audit --no-fund
WORKDIR /app

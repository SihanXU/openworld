FROM node:22-bookworm
RUN git clone https://github.com/SihanXU/openworld.git /app && cd /app && git checkout 447eae33d8bf4619c4f1b3fb917defe4828e16c6 && rm -rf .git && npm ci --ignore-scripts --no-audit --no-fund
WORKDIR /app

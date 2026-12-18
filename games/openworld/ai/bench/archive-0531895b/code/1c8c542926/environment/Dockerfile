FROM node:22-bookworm
RUN git clone https://github.com/SihanXU/openworld.git /app && cd /app && git checkout d6d6da9f239df1c47ee12db5f8b35f788d2e5b60 && rm -rf .git && npm ci --ignore-scripts --no-audit --no-fund
WORKDIR /app

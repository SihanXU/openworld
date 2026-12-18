FROM node:22-bookworm
RUN git clone https://github.com/SihanXU/openworld.git /app && cd /app && git checkout 6d1571286cf343ba55b03e04325d32375c04796f && rm -rf .git && npm ci --ignore-scripts --no-audit --no-fund
WORKDIR /app

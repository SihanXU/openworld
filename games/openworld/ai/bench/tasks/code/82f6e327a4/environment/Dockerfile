FROM node:22-bookworm
RUN git clone https://github.com/SihanXU/openworld.git /app && cd /app && git checkout 44bb146aaab70d1fcc7daa25893ad89d44400845 && rm -rf .git && npm ci --ignore-scripts --no-audit --no-fund
WORKDIR /app

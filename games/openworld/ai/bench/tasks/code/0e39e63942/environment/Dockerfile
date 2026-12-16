FROM node:22-bookworm
RUN git clone https://github.com/SihanXU/openworld.git /app && cd /app && git checkout afdc26ae6baa13fed4a0656884a99f69c58e040c && rm -rf .git && npm ci --ignore-scripts --no-audit --no-fund
WORKDIR /app

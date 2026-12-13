FROM node:22-bookworm
RUN git clone https://github.com/SihanXU/openworld.git /app && cd /app && git checkout dd93eac7a69adf7e4300a590489182fe9e2bb2f7 && rm -rf .git && npm ci --ignore-scripts --no-audit --no-fund
WORKDIR /app

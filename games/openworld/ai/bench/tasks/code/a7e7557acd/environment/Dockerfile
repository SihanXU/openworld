FROM node:22-bookworm
RUN git clone https://github.com/SihanXU/openworld.git /app && cd /app && git checkout ba4bc30cc90af40d662336b38503e5d72c32e906 && rm -rf .git && npm ci --ignore-scripts --no-audit --no-fund
WORKDIR /app

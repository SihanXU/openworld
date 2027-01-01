FROM node:22-bookworm
RUN git clone https://github.com/SihanXU/openworld.git /app && cd /app && git checkout fa45bcb6540d8bb40dc422fe28155b83597714c3 && rm -rf .git && npm ci --ignore-scripts --no-audit --no-fund
WORKDIR /app

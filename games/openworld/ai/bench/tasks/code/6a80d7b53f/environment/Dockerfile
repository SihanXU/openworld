FROM node:22-bookworm
RUN git clone https://github.com/SihanXU/openworld.git /app && cd /app && git checkout bba1ba755df27faf04b9a79fdb839395c5db1842 && rm -rf .git && npm ci --ignore-scripts --no-audit --no-fund
WORKDIR /app

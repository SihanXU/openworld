FROM node:22-bookworm
RUN git clone https://github.com/SihanXU/openworld.git /app && cd /app && git checkout 649e11358e42f0b43d147c43f153252e2fe43750 && rm -rf .git && npm ci --ignore-scripts --no-audit --no-fund
WORKDIR /app

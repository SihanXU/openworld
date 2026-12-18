FROM node:22-bookworm
RUN git clone https://github.com/SihanXU/openworld.git /app && cd /app && git checkout 39da65866eb89a7acb3406a7ae884835f4eaf3d4 && rm -rf .git && npm ci --ignore-scripts --no-audit --no-fund
WORKDIR /app

FROM node:22-bookworm
RUN git clone https://github.com/SihanXU/openworld.git /app && cd /app && git checkout 1033b8890366fa800dfcdf4408536fc940efa556 && rm -rf .git && npm ci --ignore-scripts --no-audit --no-fund
WORKDIR /app

FROM node:22-bookworm
RUN git clone https://github.com/SihanXU/openworld.git /app && cd /app && git checkout 5be394a0ee8b1c5d565051671a03692b3bd2c779 && rm -rf .git && npm ci --ignore-scripts --no-audit --no-fund
WORKDIR /app

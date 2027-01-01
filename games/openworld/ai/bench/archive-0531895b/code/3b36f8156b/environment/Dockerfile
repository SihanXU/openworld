FROM node:22-bookworm
RUN git clone https://github.com/SihanXU/openworld.git /app && cd /app && git checkout 6a97bb3ef2022092a74806a4e3dd31a4112cb18c && rm -rf .git && npm ci --ignore-scripts --no-audit --no-fund
WORKDIR /app

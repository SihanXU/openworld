FROM node:22-bookworm
RUN git clone https://github.com/SihanXU/openworld.git /app && cd /app && git checkout ba8142b4ca6b832d06d9d946f7031ce22534597f && rm -rf .git && npm ci --ignore-scripts --no-audit --no-fund
WORKDIR /app

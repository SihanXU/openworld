FROM node:22-bookworm
RUN git clone https://github.com/SihanXU/openworld.git /app && cd /app && git checkout 280ec5123864b2f7f6fb612894058691dc70714e && rm -rf .git && npm ci --ignore-scripts --no-audit --no-fund
WORKDIR /app

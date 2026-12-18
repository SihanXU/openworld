FROM node:22-bookworm
RUN git clone https://github.com/SihanXU/openworld.git /app && cd /app && git checkout 2cb23dcf48ead7b51f412ac54bc81c079e96a453 && rm -rf .git && npm ci --ignore-scripts --no-audit --no-fund
WORKDIR /app

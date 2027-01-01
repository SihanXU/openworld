FROM node:22-bookworm
RUN git clone https://github.com/SihanXU/openworld.git /app && cd /app && git checkout 125733aa188d5b83cdafafaa364ee801f0df6b5f && rm -rf .git && npm ci --ignore-scripts --no-audit --no-fund
WORKDIR /app

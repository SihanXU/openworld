FROM node:22-bookworm
RUN git clone https://github.com/SihanXU/openworld.git /app && cd /app && git checkout de32489ce54500f465929971d3e3eb21efb585f6 && rm -rf .git && npm ci --ignore-scripts --no-audit --no-fund
WORKDIR /app

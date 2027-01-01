FROM node:22-bookworm
RUN git clone https://github.com/SihanXU/openworld.git /app && cd /app && git checkout 3cdb1c3cfbc837177c15eac3a12d6fd7a6fa4809 && rm -rf .git && npm ci --ignore-scripts --no-audit --no-fund
WORKDIR /app

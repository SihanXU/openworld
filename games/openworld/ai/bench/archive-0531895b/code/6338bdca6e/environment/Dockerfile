FROM node:22-bookworm
RUN git clone https://github.com/SihanXU/openworld.git /app && cd /app && git checkout da9eacc430ea0626b2707ca3cac83735eba99313 && rm -rf .git && npm ci --ignore-scripts --no-audit --no-fund
WORKDIR /app

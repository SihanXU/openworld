FROM node:22-bookworm
RUN git clone https://github.com/SihanXU/openworld.git /app && cd /app && git checkout a2c9e0e5de96d7621751f4905a4491e5aeecdba9 && rm -rf .git && npm ci --ignore-scripts --no-audit --no-fund
WORKDIR /app

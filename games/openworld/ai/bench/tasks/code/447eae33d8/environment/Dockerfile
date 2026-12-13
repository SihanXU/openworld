FROM node:22-bookworm
RUN git clone https://github.com/SihanXU/openworld.git /app && cd /app && git checkout bff96415cf26942b99f8e25a771591a136c9fbd4 && rm -rf .git && npm ci --ignore-scripts --no-audit --no-fund
WORKDIR /app

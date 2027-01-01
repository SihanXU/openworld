FROM node:22-bookworm
RUN git clone https://github.com/SihanXU/openworld.git /app && cd /app && git checkout 121a1403cc891334f46ab8858ee9cda2d283273c && rm -rf .git games/openworld/ai/tasks games/openworld/tools/tasks packages/tools/tasks games/openworld/ai/bench/tasks && npm ci --ignore-scripts --no-audit --no-fund
WORKDIR /app

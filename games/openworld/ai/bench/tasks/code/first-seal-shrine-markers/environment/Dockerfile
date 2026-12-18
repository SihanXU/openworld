FROM node:22-bookworm
RUN git clone https://github.com/SihanXU/openworld.git /app && cd /app && git checkout 5a88af5284edaa52d20b6919a69222ed9f919935 && rm -rf .git games/openworld/ai/tasks games/openworld/tools/tasks packages/tools/tasks games/openworld/ai/bench/tasks && npm ci --ignore-scripts --no-audit --no-fund
WORKDIR /app

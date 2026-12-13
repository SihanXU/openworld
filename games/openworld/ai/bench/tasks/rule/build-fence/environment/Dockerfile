FROM node:22-bookworm AS source
RUN apt-get update && apt-get install -y --no-install-recommends git ca-certificates && rm -rf /var/lib/apt/lists/*
RUN git clone https://github.com/SihanXU/openworld.git /opt/openworld-bench && cd /opt/openworld-bench && git checkout 7ad959230d107f19416b529978c832d86ddb9fd2 && npm ci --no-audit --no-fund
COPY spec.json /tmp/env/spec.json
RUN cd /opt/openworld-bench && npx tsx games/openworld/ai/src/bench/cli.ts workspace --track rule --env /tmp/env --out /app

FROM node:22-bookworm-slim
COPY --from=source /app /app
COPY --from=source /opt/openworld-bench/packages /opt/openworld-bench/packages
COPY --from=source /opt/openworld-bench/node_modules /opt/openworld-bench/node_modules
COPY --from=source /opt/openworld-bench/package.json /opt/openworld-bench/package.json
COPY --from=source /opt/openworld-bench/tsconfig.base.json /opt/openworld-bench/tsconfig.base.json
COPY --from=source /opt/openworld-bench/games/openworld/ai/src/bench /opt/openworld-bench/games/openworld/ai/src/bench
COPY --from=source /opt/openworld-bench/games/openworld/ai/package.json /opt/openworld-bench/games/openworld/ai/package.json
WORKDIR /app

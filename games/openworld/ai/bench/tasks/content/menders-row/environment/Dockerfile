FROM node:22-bookworm AS source
RUN git clone https://github.com/SihanXU/openworld.git /opt/game && cd /opt/game && git checkout 8074b46afc8f92d757844f9462d590ae85940bfd && npm ci --no-audit --no-fund
FROM node:22-bookworm-slim
WORKDIR /opt/game
COPY --from=source /opt/game/node_modules ./node_modules
COPY --from=source /opt/game/package.json /opt/game/tsconfig.base.json ./
COPY --from=source /opt/game/packages/engine/package.json ./packages/engine/package.json
COPY --from=source /opt/game/packages/engine/src/ ./packages/engine/src/
COPY --from=source /opt/game/packages/modules/package.json ./packages/modules/package.json
COPY --from=source /opt/game/packages/modules/src/ ./packages/modules/src/
COPY --from=source /opt/game/games/openworld/content/package.json ./games/openworld/content/package.json
COPY --from=source /opt/game/games/openworld/content/src/ ./games/openworld/content/src/
WORKDIR /app
COPY workspace/ /app/

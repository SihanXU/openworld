FROM node:22-bookworm
RUN git clone https://github.com/SihanXU/openworld.git /app && cd /app && git checkout 115bca7ce72d1bdd474609ce53446cd82b3d7fed && rm -rf .git && npm ci --ignore-scripts --no-audit --no-fund
WORKDIR /app

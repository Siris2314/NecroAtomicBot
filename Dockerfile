FROM node:22-bookworm-slim

# python3 is only for the owner's !necro pythoneval command
RUN apt-get update \
  && apt-get install -y --no-install-recommends ca-certificates ffmpeg python3 \
  && rm -rf /var/lib/apt/lists/*

ENV NODE_ENV=production DATA_DIR=/data FFMPEG_PATH=/usr/bin/ffmpeg
WORKDIR /app

COPY package.json package-lock.json ./
# Only canvacord needs its install script, which downloads the pictures it draws on.
# ffmpeg-static would download a second copy of ffmpeg.
RUN npm ci --omit=dev --ignore-scripts \
  && npm rebuild canvacord \
  && test -d node_modules/canvacord/assets/images \
  && npm cache clean --force
COPY . .

# discord-backup wants to create this folder inside its own package when it loads
RUN mkdir -p /data node_modules/discord-backup/lib/backups \
  && chown -R node:node /data node_modules/discord-backup/lib/backups
USER node
VOLUME /data

CMD ["node", "webserver.js"]

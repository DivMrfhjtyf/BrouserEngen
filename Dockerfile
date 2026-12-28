FROM node:26.13.1-bookworm-slim

ARG BLENDER_VERSION=5.3.0
ARG BLENDER_ARCHIVE=blender-5.3.0-linux-x64.tar.xz

ENV NODE_ENV=production
WORKDIR /app

# Install Blender and its Linux runtime libraries in the same service as the queue worker.
RUN apt-get update && apt-get install -y --no-install-recommends \
    ca-certificates wget xz-utils \
    libx11-6 libxi6 libxrender1 libxxf86vm1 libxfixes3 libxkbcommon0 \
    libsm6 libice6 libgl1 libegl1 libglib2.0-0 libdbus-1-3 \
    libfontconfig1 libfreetype6 \
    && mkdir -p /opt/blender \
    && wget -q "https://download.blender.org/release/Blender5.3/${BLENDER_ARCHIVE}" -O /tmp/blender.tar.xz \
    && tar -xJf /tmp/blender.tar.xz -C /opt/blender --strip-components=1 \
    && rm /tmp/blender.tar.xz \
    && ln -s /opt/blender/blender /usr/local/bin/blender \
    && blender --version | head -n 1 \
    && rm -rf /var/lib/apt/lists/*

COPY package.json ./
RUN npm install --omit=dev

COPY src ./src
COPY public ./public
COPY views ./views

RUN mkdir -p /data/renders && chown -R node:node /app /data/renders
USER node

EXPOSE 3000
CMD ["npm", "start"]

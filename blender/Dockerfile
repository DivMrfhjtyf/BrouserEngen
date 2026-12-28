FROM debian:bookworm-slim

ARG BLENDER_VERSION=5.3.0
ARG BLENDER_ARCHIVE=blender-5.3.0-linux-x64.tar.xz

RUN apt-get update && apt-get install -y --no-install-recommends \
    ca-certificates \
    wget \
    xz-utils \
    libx11-6 \
    libxi6 \
    libxrender1 \
    libxxf86vm1 \
    libxfixes3 \
    libxkbcommon0 \
    libsm6 \
    libice6 \
    libgl1 \
    libegl1 \
    libglib2.0-0 \
    libdbus-1-3 \
    libfontconfig1 \
    libfreetype6 \
    && rm -rf /var/lib/apt/lists/*

RUN test "$(dpkg --print-architecture)" = "amd64" \
    && mkdir -p /opt/blender \
    && wget -q "https://download.blender.org/release/Blender5.3/${BLENDER_ARCHIVE}" -O /tmp/blender.tar.xz \
    && tar -xJf /tmp/blender.tar.xz -C /opt/blender --strip-components=1 \
    && rm /tmp/blender.tar.xz \
    && ln -s /opt/blender/blender /usr/local/bin/blender \
    && blender --version | head -n 1

RUN useradd --create-home --uid 10001 blender
USER blender
WORKDIR /work
ENTRYPOINT ["blender", "--background", "--factory-startup"]

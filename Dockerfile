# syntax=docker/dockerfile:1
# SvelteKit API instance (adapter-node) — runs on the Linux VPS alongside Strapi.
# See docs/DEPLOY_API_DOCKER.md and docs/done/PLAN_PROXY_SECURITY.md (stage 3).
#
# Build (from repo root, BuildKit required):
#   docker build --secret id=envfile,src=.env -t 1lev1/sveltekit-api:latest .
#
# The .env is mounted as a BuildKit secret so VITE_*/$env/static values are
# available to `vite build` WITHOUT being baked into any image layer.

# ---- Stage 1a: production node_modules ----
# Kept in its OWN stage so the runtime image's biggest layer (~240MB) is keyed
# on package*.json / .npmrc alone. Deriving it in the build stage (npm ci +
# `npm prune --omit=dev` after `COPY . .`) made it a fresh layer on EVERY code
# change — i.e. a full 240MB re-upload on each `docker push`. Now it is
# "Layer already exists" unless the lockfile actually moved.
FROM node:24-alpine AS prod-deps

WORKDIR /app

COPY package*.json .npmrc ./
# Runtime dependencies do not need development/build lifecycle scripts.
RUN --mount=type=cache,id=npm,target=/root/.npm \
    npm ci --omit=dev --ignore-scripts

# ---- Stage 1b: build ----
FROM node:24-alpine AS build

WORKDIR /app

# Stage 1b build dependencies and run npm ci
COPY package*.json .npmrc ./
# Shared npm tarball cache (both stages use id=npm). Not a layer, so it costs
# nothing in image size; it only skips the re-download when the lockfile moves.
RUN --mount=type=cache,id=npm,target=/root/.npm \
    npm ci

COPY . .

# ADAPTER is unset -> svelte.config.js falls back to adapter-node (out: build)
# Bump V8 heap: the vite build peaks past the default ~2GB old-space cap and OOMs.
RUN --mount=type=secret,id=envfile,target=/app/.env \
    NODE_OPTIONS=--max-old-space-size=8192 npm run build

# adapter-node copies static/ (~75MB: the 3d/*.glb models, logos, og images)
# into build/client with fresh mtimes, so it rode inside the ./build layer and
# was re-pushed on EVERY deploy (~100MB compressed — the .glb barely compress).
# Strip those copies here; the runtime stage takes static/ straight from the
# build context in its own layer, keyed on content, so it stays
# "Layer already exists" until a file in static/ actually changes.
RUN cd static && find . -type f -exec rm -f "../build/client/{}" \;

# ---- Stage 2: runtime ----
FROM node:24-alpine

WORKDIR /app

ENV NODE_ENV=production \
    PORT=3000 \
    # adapter-node defaults to 512kb; /api/upload proxies files to Strapi/Cloudinary
    BODY_SIZE_LIMIT=50M

# node_modules FIRST and from prod-deps: big + rarely changing, so it stays a
# cached/already-pushed layer while the small ./build layer churns above it.
COPY --from=prod-deps /app/node_modules ./node_modules
# static/ from the context (see the strip step in the build stage): unchanged
# files → cache hit → the same layer digest → nothing to upload.
COPY static ./build/client
COPY --from=build /app/build ./build
COPY --from=build /app/package.json ./

EXPOSE 3000

HEALTHCHECK --interval=30s --timeout=5s --start-period=15s --retries=3 \
    CMD node -e "require('http').get('http://localhost:3000/api/health', (r) => {process.exit(r.statusCode === 200 ? 0 : 1)})"

# Mount points for the named volumes in docker-compose.api.yml. A fresh named
# volume takes the owner of the directory it is mounted over — and a path the
# image does not have is created root-owned, which USER node cannot write.
RUN mkdir -p /data/space-docs /data/translate-state /data/growth-state && chown -R node:node /data

USER node

CMD ["node", "build"]

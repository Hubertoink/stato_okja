FROM postgres:16-alpine3.25 AS postgres-client

# Use GNU tools and a POSIX-compatible shell, without BusyBox applets.
FROM alpine:3.25 AS runner
RUN --mount=type=tmpfs,target=/var/cache/apk \
    apk update && apk upgrade \
    && apk add oils-for-unix-binsh coreutils tar gzip findutils diffutils flock \
        ca-certificates-bundle krb5-libs libldap libedit zstd-libs lz4-libs libssl3 libcrypto3 zlib \
    && apk del busybox \
    && test ! -e /bin/busybox

# Keep the complete APK inventory and omit the original BusyBox layer.
FROM scratch
COPY --from=runner / /
COPY --from=postgres-client /usr/local/bin/pg_dump /usr/local/bin/pg_restore /usr/local/bin/pg_isready /usr/local/bin/psql /usr/local/bin/
COPY --from=postgres-client /usr/local/lib/libpq.so.5 /usr/local/lib/

COPY --chmod=0555 backup/container-backup.sh /usr/local/bin/stato-container-backup
COPY --chmod=0555 backup/scheduler.sh /usr/local/bin/stato-backup-scheduler
RUN flock --version \
    && pg_dump --version && pg_restore --version && pg_isready --version && psql --version

ENTRYPOINT ["/bin/sh", "-lc"]
CMD ["/usr/local/bin/stato-backup-scheduler"]

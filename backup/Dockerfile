FROM postgres:16-trixie AS postgres-client

# Ship only the PostgreSQL 16 clients. Match the distribution of their shared libraries.
FROM debian:trixie-slim AS runner
RUN apt-get update -o APT::Update::Error-Mode=any \
  && apt-get upgrade -y --no-install-recommends \
  && apt-get install -y --no-install-recommends ca-certificates libpq5 libreadline8t64 liblz4-1 libzstd1 zlib1g util-linux \
  && rm -rf /var/lib/apt/lists/*
COPY --from=postgres-client /usr/lib/postgresql/16/bin/pg_dump /usr/lib/postgresql/16/bin/pg_restore /usr/lib/postgresql/16/bin/pg_isready /usr/lib/postgresql/16/bin/psql /usr/local/bin/

COPY backup/container-backup.sh /usr/local/bin/stato-container-backup
COPY backup/scheduler.sh /usr/local/bin/stato-backup-scheduler
RUN chmod 0555 /usr/local/bin/stato-backup-scheduler
RUN chmod 0555 /usr/local/bin/stato-container-backup \
  && pg_dump --version && pg_restore --version && pg_isready --version && psql --version

ENTRYPOINT ["/bin/sh", "-lc"]
CMD ["/usr/local/bin/stato-backup-scheduler"]

#!/bin/sh
# O nginx roda o que está em /docker-entrypoint.d antes de começar. O servidor do /api/ fica ao lado dele, com o usuário sem privilégios, e volta sozinho se cair.
(
  while true; do
    su -s /bin/sh nginx -c 'exec node /servidor/index.js'
    sleep 2
  done
) &

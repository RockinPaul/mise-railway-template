#!/bin/bash
# mise 2026.9.3 auto-approved config trust when CI was true, even in paranoid mode. 2026.10.9
# and later no longer do in paranoid mode, but still do with paranoid off (docs/ARTIFACTS.md).
# Refuse that implicit approval; do not silently change CI for child programs.
case "${CI:-false}" in
    ''|0|false|FALSE) ;;
    *) printf '%s\n' 'Workspace mise refuses CI auto-approval. Use env -u CI mise; launch CI-dependent programs with env -u CI mise exec -- env CI=true COMMAND.' >&2
       exit 1 ;;
esac

# Keep activation and regenerated shims on this guard; retain shim argv[0]. mise 2026.12.10 and
# later keep that argv[0] only when executed under another name, hence the workspace-mise link.
export __MISE_BIN=/usr/local/bin/mise
exec -a "$0" /usr/local/libexec/workspace-mise "$@"

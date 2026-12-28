# Deploy and Host Persistent mise Workspace on Railway

A private [Debian](https://www.debian.org/) Linux workspace with [mise](https://mise.jdx.dev/) for managing developer tools. [Node.js](https://nodejs.org/), [Python](https://www.python.org/), and [uv](https://docs.astral.sh/uv/) are ready on the first boot without runtime downloads. Connect through [Railway's managed SSH](https://docs.railway.com/cli/ssh) and keep your projects, installed runtimes, virtual environments, and settings across redeployments.

## About Hosting

The template deploys one `workspace` service on [Railway](https://railway.com/) with a **5000 MB persistent volume mounted at `/root`**, daily backups, and sleeping disabled. Initial limits are 2 vCPU and 2 GiB memory; increase them for larger workloads as your plan permits. These are resource caps, not reserved capacity or a monthly price estimate.

There is no public domain, exposed SSH daemon, browser terminal, or hosted IDE. No application password or AI-provider key is required. Your Railway account controls access. This is a trusted-owner workspace with root inside the container—not on Railway's host and not an untrusted multi-user sandbox.

## Common Use Cases

- Keep a development shell and repositories available independently of your laptop.
- Install and retain multiple language runtimes with mise.
- Work on Node.js and Python projects with persistent dependencies and virtual environments.
- Run trusted maintenance scripts and command-line tools.
- Keep work running in tmux while your SSH connection is disconnected.

## How to Use the Workspace

### 1. Deploy and connect from your computer

Deploy this template and wait for the `workspace` service to start. Install the [Railway CLI](https://docs.railway.com/guides/cli) **on your own computer**, then run locally:

```sh
mkdir -p railway-mise
cd railway-mise
railway login
railway link
railway ssh --service workspace
```

In `railway link`, select the project you just deployed and its `production` environment. You can also copy the exact SSH command from the service's Railway dashboard. See the [project-linking guide](https://docs.railway.com/cli/link).

### 2. Create a project inside the workspace

After SSH connects, these commands run **inside the remote workspace**:

```sh
cd /root/projects
mkdir my-project
cd my-project
node --version
python --version
uv --version
```

Keep repositories, dependencies, and generated files under `/root`. Clone your own repositories into `/root/projects`; private ones need your own Git credentials. SSH disconnects do not delete these files.

### 3. Select or install language runtimes

To pin the included Node version for the current project, or add another tool such as [Bun](https://bun.sh/) (not preinstalled) as a workspace-wide default:

```sh
mise use --pin node@24.21.0
mise use --global --pin bun@latest
```

Each command saves a concrete version; nothing upgrades on restart. Adding tools needs internet access. Use `mise ls` to see installed and selected versions, and [mise use](https://mise.jdx.dev/cli/use.html) for details. Interactive Bash activates mise automatically; use `mise exec -- COMMAND` in scripts. Automatic installation is disabled: install missing tools explicitly with `mise use` or `mise install`.

### 4. Use Python virtual environments and Node packages

For a Python project, run `python -m venv .venv` and `source .venv/bin/activate` inside its directory, then add packages with `uv pip install PACKAGE`. The `.venv` directory persists with the project. See [uv's environment guide](https://docs.astral.sh/uv/pip/environments/).

For Node, `npm init -y` creates a manifest and `npm install PACKAGE` adds a dependency. Keep the project and `node_modules` under `/root/projects`.

### 5. Keep commands running when you disconnect

Start or reattach a named [tmux](https://github.com/tmux/tmux/wiki) session with `tmux new-session -A -s work`. Press `Ctrl-b`, then `d`, to detach; run the same command after reconnecting to reattach. A Railway restart or redeploy ends running processes and tmux sessions.

### 6. Review project configuration before trusting it

Paranoid mode requires approval for project mise configuration, and renewed approval after changes. When a downloaded repository contains `mise.toml`, inspect it before running [mise trust](https://mise.jdx.dev/cli/trust.html) in that project. Do not blanket-trust `/root` or the whole projects tree; trust is permission to execute configuration, not a sandbox.

With paranoid mode off, the pinned mise release auto-approves trust when it inherits `CI=true`, so the launcher refuses mise commands in that environment. To run a CI-dependent program **after reviewing and trusting its project**, use `env -u CI mise exec -- env CI=true YOUR_COMMAND`.

### 7. Back up and recover your workspace

Check the volume's [Railway backup settings](https://docs.railway.com/volumes/backups) after deployment, take a manual backup before major changes, and push important code to Git. Backups include any credentials stored in the home directory, so restrict access to the project.

To restore, open the `workspace` service's **Backups** tab, pick a backup, click **Restore**, check in **Details** that the volume mounts at `/root`, then click **Deploy**. See Railway's [restore guide](https://docs.railway.com/volumes/backups#how-to-restore-a-backup).

If a shell profile breaks, start a clean shell from your computer with `railway ssh --service workspace -- /bin/bash --noprofile --norc`. If the service cannot start, check its logs and that the `/root` volume is attached and writable: bootstrap refuses an absent or unsafe mount rather than running on ephemeral storage.

## Dependencies for Persistent mise Workspace Hosting

### Deployment Dependencies

- [Railway](https://railway.com/): hosts the private service and supplies managed SSH, persistent storage, and backups.
- [Railway CLI](https://docs.railway.com/guides/cli): runs on your computer for authentication, project selection, and remote access.
- A Railway account with volume support. No database, Redis, web gateway, or external subscription is needed.

### Included Software

Starter versions are pinned in the image; they are the template's bundled versions, not necessarily the newest upstream releases.

- [Debian 13 slim](https://www.debian.org/) (Linux/amd64) with [mise 2026.12.20](https://mise.jdx.dev/), [Node.js 24.21.0](https://nodejs.org/) and npm, [Python 3.13.15](https://www.python.org/) from [python-build-standalone](https://github.com/astral-sh/python-build-standalone), and [uv 0.12.11](https://docs.astral.sh/uv/).
- [Git](https://git-scm.com/) and the OpenSSH client (no SSH server), [curl](https://curl.se/), [jq](https://jqlang.org/), [ripgrep](https://github.com/BurntSushi/ripgrep), [tmux](https://github.com/tmux/tmux/wiki), and [Tini](https://github.com/krallin/tini) as the init process.
- Debian's shell, core, process and archive utilities, plus build-essential, pkg-config and the OpenSSL, libffi and zlib headers for native extensions.

The [template repository](https://github.com/RockinPaul/mise-railway-template), its [Dockerfile](https://github.com/RockinPaul/mise-railway-template/blob/main/Dockerfile) and [artifact provenance](https://github.com/RockinPaul/mise-railway-template/blob/main/docs/ARTIFACTS.md) list every package and runtime checksum. Upstream projects keep their own licenses; this is an independent template, not an official mise or Railway distribution.

### Implementation Details: What Persists

Everything under `/root` is on the volume: `/root/projects` (repositories, dependencies, virtual environments), mise's global settings, installed runtimes and shims under `/root/.config/mise` and `/root/.local/share/mise`, caches, shell dotfiles and history.

First boot copies a prebuilt seed from the image into an empty home without downloading runtimes. Later boots preserve your files and version choices: they do not reinstall tools, upgrade packages, overwrite dotfiles, or run project hooks.

The operating system lives outside `/root`, so manual `apt install` changes disappear on replacement; add permanent packages to your fork's Dockerfile. Running processes, tmux sessions and `/tmp` do not persist. This is a container workspace, not a whole-OS virtual machine.

## Why Deploy Persistent mise Workspace on Railway

Railway provides managed access, storage, and deployment controls; this template adds a ready-to-use shell with predictable first boot and explicit tool upgrades. The [verification report](https://github.com/RockinPaul/mise-railway-template/blob/main/docs/VERIFICATION.md) covers offline Docker tests, Railway redeployments, a fresh template deployment, and restoring project files and a deleted runtime from backup.

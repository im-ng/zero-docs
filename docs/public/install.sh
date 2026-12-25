#!/bin/sh
# zero installer — fetch a prebuilt `zero` binary from GitHub Releases and install
# it to /usr/local/bin. POSIX sh; no bashisms.
#
# Usage:
#   curl -fsSL https://zerofmk.in/install.sh | sh
#   sh install.sh [VERSION]           # e.g. sh install.sh v0.5.5-rc1
#   ZERO_DRY_RUN=1 sh install.sh      # print actions without downloading
#
# Notes:
#   - Release assets currently exist for x86_64-linux and aarch64-linux only.
#   - Checksum files may name the archive with a `dist/` prefix, so we compare
#     the hash directly instead of relying on sha256sum -c's filename matching.

set -eu

REPO="im-ng/zero"
INSTALL_DIR="/usr/local/bin"
BIN_NAME="zero"
DRY_RUN="${ZERO_DRY_RUN:-0}"

# --- banner -----------------------------------------------------------------
if [ -t 1 ] && [ -z "${NO_COLOR:-}" ]; then
  printf 'zero\033[32m.\033[0m\n'
else
  echo "zero."
fi

# --- command availability ---------------------------------------------------
if ! command -v curl >/dev/null 2>&1; then
  echo "error: 'curl' is required but not found" >&2
  exit 1
fi

# --- platform detection -----------------------------------------------------
OS="$(uname -s)"
ARCH="$(uname -m)"

case "$OS" in
  Linux) PLATFORM_OS="linux" ;;
  Darwin)
    echo "error: no prebuilt macOS assets are published yet." >&2
    echo "       build zero from source with Zig 0.17.0: https://zerofmk.in/started" >&2
    exit 1
    ;;
  *)
    echo "error: unsupported OS: $OS (expected Linux or Darwin)" >&2
    exit 1
    ;;
esac

case "$ARCH" in
  x86_64|amd64) PLATFORM_ARCH="x86_64" ;;
  aarch64|arm64) PLATFORM_ARCH="aarch64" ;;
  *)
    echo "error: unsupported architecture: $ARCH" >&2
    exit 1
    ;;
esac

TARGET="${PLATFORM_ARCH}-${PLATFORM_OS}"

# --- version ---------------------------------------------------------------
VERSION="${1:-}"
if [ -z "$VERSION" ]; then
  RESP="$(curl -fsSL "https://api.github.com/repos/${REPO}/releases/latest" || true)"
  VERSION="$(printf '%s' "$RESP" | sed -n 's/.*"tag_name"[[:space:]]*:[[:space:]]*"\([^"]*\)".*/\1/p' | head -n1)"
  if [ -z "$VERSION" ]; then
    echo "error: could not determine latest version;" >&2
    echo "       pass a version explicitly, e.g. sh install.sh v0.5.5-rc1" >&2
    exit 1
  fi
fi

# --- urls ------------------------------------------------------------------
BASE_URL="https://github.com/${REPO}/releases/download/${VERSION}"
ARCHIVE="zero-${TARGET}.tar.gz"
SUM="zero-${TARGET}.tar.gz.sha256"
ARCHIVE_URL="${BASE_URL}/${ARCHIVE}"
SUM_URL="${BASE_URL}/${SUM}"

# --- dry run ----------------------------------------------------------------
if [ "$DRY_RUN" = "1" ]; then
  echo "zero installer (dry-run):"
  echo "  target:   $TARGET"
  echo "  version:  $VERSION"
  echo "  archive:  $ARCHIVE_URL"
  echo "  checksum: $SUM_URL"
  echo "  install:  $INSTALL_DIR/$BIN_NAME"
  exit 0
fi

# --- download ---------------------------------------------------------------
TMP="$(mktemp -d)"
trap 'rm -rf "$TMP"' EXIT

echo "zero installer:"
echo "  target:  $TARGET"
echo "  version: $VERSION"

echo "downloading $ARCHIVE_URL"
if ! curl -fsSL "$ARCHIVE_URL" -o "$TMP/$ARCHIVE"; then
  echo "error: could not download $ARCHIVE_URL" >&2
  echo "       release $VERSION may not have prebuilt binaries yet." >&2
  echo "       try another tag, e.g. sh install.sh v0.5.4" >&2
  exit 1
fi

echo "downloading $SUM_URL"
if ! curl -fsSL "$SUM_URL" -o "$TMP/$SUM"; then
  echo "error: could not download $SUM_URL" >&2
  exit 1
fi

# --- verify checksum --------------------------------------------------------
echo "verifying checksum"
EXPECTED="$(awk 'NF { print $1; exit }' "$TMP/$SUM")"
if [ -z "$EXPECTED" ]; then
  echo "error: empty checksum file" >&2
  exit 1
fi

if command -v sha256sum >/dev/null 2>&1; then
  ACTUAL="$(sha256sum "$TMP/$ARCHIVE" | awk '{ print $1 }')"
elif command -v shasum >/dev/null 2>&1; then
  ACTUAL="$(shasum -a 256 "$TMP/$ARCHIVE" | awk '{ print $1 }')"
else
  echo "error: neither sha256sum nor shasum available" >&2
  exit 1
fi

if [ "$EXPECTED" != "$ACTUAL" ]; then
  echo "error: checksum mismatch" >&2
  echo "  expected: $EXPECTED" >&2
  echo "  actual:   $ACTUAL" >&2
  exit 1
fi

# --- extract & install -------------------------------------------------------
tar -xzf "$TMP/$ARCHIVE" -C "$TMP"
BIN="$TMP/$BIN_NAME"
chmod +x "$BIN"

DEST="$INSTALL_DIR/$BIN_NAME"
echo "installing to $DEST"
if [ -w "$INSTALL_DIR" ]; then
  mv "$BIN" "$DEST"
else
  sudo mv "$BIN" "$DEST"
fi
chmod 755 "$DEST" 2>/dev/null || sudo chmod 755 "$DEST"

# --- done -------------------------------------------------------------------
if "$DEST" --version >/dev/null 2>&1; then
  echo "installed: $("$DEST" --version 2>/dev/null || echo "$BIN_NAME")"
else
  echo "warning: '$DEST --version' failed to run." >&2
  echo "  Older release builds may need OpenSSL (libssl/libcrypto):" >&2
  echo "  apt install libssl-dev    # Debian/Ubuntu" >&2
fi
echo "done."

#!/bin/bash
# ZenithBoard Launcher ⚡
cd "$(dirname "$0")"
ELECTRON_DISABLE_SANDBOX=1 ./node_modules/.bin/electron .

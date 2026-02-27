#!/bin/bash
# ZenithBoard Database Restore Script
# Restores from a backup file

set -e

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
PROJECT_DIR="$(dirname "$SCRIPT_DIR")"
DB_FILE="$PROJECT_DIR/server/zenithboard.db"
BACKUP_DIR="$PROJECT_DIR/backups"

# List available backups
echo "📁 Available backups:"
echo ""
BACKUPS=($(ls -1t "$BACKUP_DIR"/zenithboard_*.db 2>/dev/null))

if [ ${#BACKUPS[@]} -eq 0 ]; then
    echo "❌ No backups found in $BACKUP_DIR"
    exit 1
fi

for i in "${!BACKUPS[@]}"; do
    SIZE=$(du -h "${BACKUPS[$i]}" | cut -f1)
    NAME=$(basename "${BACKUPS[$i]}")
    echo "  [$((i+1))] $NAME ($SIZE)"
done

echo ""
read -p "Select backup to restore (1-${#BACKUPS[@]}) or 'q' to quit: " choice

if [ "$choice" = "q" ]; then
    echo "Cancelled."
    exit 0
fi

# Validate choice
if ! [[ "$choice" =~ ^[0-9]+$ ]] || [ "$choice" -lt 1 ] || [ "$choice" -gt ${#BACKUPS[@]} ]; then
    echo "❌ Invalid selection"
    exit 1
fi

SELECTED_BACKUP="${BACKUPS[$((choice-1))]}"

echo ""
echo "⚠️  This will OVERWRITE the current database!"
echo "   Restoring from: $(basename "$SELECTED_BACKUP")"
read -p "Are you sure? (y/N): " confirm

if [ "$confirm" != "y" ] && [ "$confirm" != "Y" ]; then
    echo "Cancelled."
    exit 0
fi

# Create a safety backup of current DB before restore
if [ -f "$DB_FILE" ]; then
    SAFETY_BACKUP="$BACKUP_DIR/zenithboard_pre-restore_$(date +"%Y-%m-%d_%H-%M-%S").db"
    cp "$DB_FILE" "$SAFETY_BACKUP"
    echo "📋 Safety backup created: $(basename "$SAFETY_BACKUP")"
fi

# Restore
cp "$SELECTED_BACKUP" "$DB_FILE"
echo "✅ Database restored from: $(basename "$SELECTED_BACKUP")"
echo ""
echo "⚡ Restart the server for changes to take effect."

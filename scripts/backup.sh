#!/bin/bash
# ZenithBoard Database Backup Script
# Creates timestamped backups of the SQLite database

set -e

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
PROJECT_DIR="$(dirname "$SCRIPT_DIR")"
DB_FILE="$PROJECT_DIR/server/zenithboard.db"
BACKUP_DIR="$PROJECT_DIR/backups"

# Create backup directory if it doesn't exist
mkdir -p "$BACKUP_DIR"

# Generate timestamp
TIMESTAMP=$(date +"%Y-%m-%d_%H-%M-%S")
BACKUP_FILE="$BACKUP_DIR/zenithboard_${TIMESTAMP}.db"

# Check if database exists
if [ ! -f "$DB_FILE" ]; then
    echo "❌ Database not found: $DB_FILE"
    exit 1
fi

# Create backup
cp "$DB_FILE" "$BACKUP_FILE"

# Calculate size
SIZE=$(du -h "$BACKUP_FILE" | cut -f1)

echo "✅ Backup created: $BACKUP_FILE ($SIZE)"

# Cleanup old backups (keep last 10)
BACKUP_COUNT=$(ls -1 "$BACKUP_DIR"/zenithboard_*.db 2>/dev/null | wc -l)
if [ "$BACKUP_COUNT" -gt 10 ]; then
    echo "🧹 Cleaning up old backups (keeping last 10)..."
    ls -1t "$BACKUP_DIR"/zenithboard_*.db | tail -n +11 | xargs rm -f
    echo "   Removed $(($BACKUP_COUNT - 10)) old backup(s)"
fi

# List recent backups
echo ""
echo "📁 Recent backups:"
ls -lht "$BACKUP_DIR"/zenithboard_*.db 2>/dev/null | head -5 | awk '{print "   " $9 " (" $5 ")"}'

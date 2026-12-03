#!/bin/bash
# usage: tr_chunk.sh <export.jsonl> <txt 1-based> <done.jsonl>
awk -F'|' '{n=$1-1;sub(/^[0-9]+\|/,"");print n"|"$0}' "$2" > "$2.0" && python3 /home/claude/v2/tools/tr_apply.py "$1" "$2.0" "$3"

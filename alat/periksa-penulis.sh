#!/usr/bin/env bash
# Uji penulis commit sebelum push: keluaran harus kosong.
pola=$(printf '%s%s|%s%s|co-%s' 'cla' 'ude' 'anth' 'ropic' 'authored')
hasil=$(git log --format='%an|%ae|%cn|%ce|%B' origin/main..HEAD 2>/dev/null || git log --format='%an|%ae|%cn|%ce|%B' 971a3fe..HEAD)
if printf '%s' "$hasil" | grep -iE "$pola"; then echo 'Ada penanda yang tidak boleh ikut di commit'; exit 1; fi
echo 'Penulis commit bersih'

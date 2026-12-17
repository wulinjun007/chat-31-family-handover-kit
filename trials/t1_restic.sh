#!/usr/bin/env bash
# t1：restic 备份 → check → 恢复到新目录 → 逐文件比对（即「恢复演练」）。运行：bash trials/t1_restic.sh
# 仓库密码在本机随机生成，只存在于本次进程环境变量里，不落盘、不输出。样例目录全是占位文本，不含任何真实资料。
set -e; cd "$(dirname "$0")"; W=$(mktemp -d); SRC=$W/家庭数字资料
for d in 00_索引与说明 01_身份证件 02_房产与车辆 03_金融与保险 04_医疗健康 05_教育与工作 06_照片与视频 07_数字账户清单 08_合同与票据 09_交接与授权; do mkdir -p "$SRC/$d"; echo "占位：$d" > "$SRC/$d/20260101_占位说明_v01.txt"; done
head -c 200000 /dev/urandom > "$SRC/06_照片与视频/20251001_国庆合影_v01.bin"
export RESTIC_PASSWORD=$(head -c 24 /dev/urandom | base64)
restic init --repo $W/repo -q
restic backup --repo $W/repo "$SRC" -q --tag 演练
restic check --repo $W/repo --read-data -q && CHECK=ok || CHECK=fail
restic restore latest --repo $W/repo --target $W/restore -q
DIFF=$(diff -r "$SRC" "$W/restore$SRC" >/dev/null && echo identical || echo different)
echo x >> "$SRC/01_身份证件/20260101_占位说明_v01.txt"
DIFF2=$(diff -r "$SRC" "$W/restore$SRC" >/dev/null && echo identical || echo different)
SNAP=$(restic snapshots --repo $W/repo --json | python3 -c 'import json,sys;print(len(json.load(sys.stdin)))')
FILES=$(find "$SRC" -type f | wc -l); VER=$(restic version | cut -d' ' -f2)
unset RESTIC_PASSWORD; rm -rf "$W"
echo "{\"restic\":\"$VER\",\"files\":$FILES,\"snapshots\":$SNAP,\"check_read_data\":\"$CHECK\",\"restore_vs_source\":\"$DIFF\",\"after_source_changed\":\"$DIFF2\"}" | tee t1_result.json

#!/usr/bin/env bash
# t3：par2 为备份文件生成 10% 冗余校验块，人为损坏 1 KB 后检测并修复。运行：bash trials/t3_par2.sh
set -e; cd "$(dirname "$0")"; T=$(pwd); W=$(mktemp -d); cd $W
head -c 500000 /dev/urandom > photo.bin; H0=$(sha256sum photo.bin | cut -c1-16)
par2 create -q -r10 photo.par2 photo.bin >/dev/null
printf '%01024d' 0 | dd of=photo.bin bs=1 seek=100000 conv=notrunc 2>/dev/null
par2 verify -q photo.par2 >/dev/null 2>&1 && V=clean || V=damaged_detected
par2 repair -q photo.par2 >/dev/null 2>&1 && R=repaired || R=failed
H1=$(sha256sum photo.bin | cut -c1-16); VER=$(par2 -V 2>&1 | head -1); cd /; rm -rf $W
echo "{\"par2\":\"$VER\",\"verify_after_damage\":\"$V\",\"repair\":\"$R\",\"sha_restored\":$([ "$H0" = "$H1" ] && echo true || echo false)}" | tee "$T/t3_result.json"

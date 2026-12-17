#!/usr/bin/env bash
# t2：age 加密「重要资料索引」CSV（索引本身不含密码），解密后比对哈希。运行：bash trials/t2_age.sh
set -e; cd "$(dirname "$0")"; W=$(mktemp -d)
printf '资料名称,类别,存放位置,官方工具状态,处理意愿\n房产证扫描件,02_房产与车辆,家用 NAS /02 与移动硬盘 A,不适用,留给配偶\n' > $W/index.csv
age-keygen -o $W/key.txt 2>/dev/null; PUB=$(grep -o 'age1[0-9a-z]*' $W/key.txt)
age -r "$PUB" -o $W/index.csv.age $W/index.csv
age -d -i $W/key.txt -o $W/back.csv $W/index.csv.age
A=$(sha256sum $W/index.csv | cut -c1-16); B=$(sha256sum $W/back.csv | cut -c1-16)
PLAIN=$(grep -c '房产证' $W/index.csv.age || true)
WRONG=$(age-keygen 2>/dev/null > $W/k2.txt; age -d -i $W/k2.txt $W/index.csv.age >/dev/null 2>&1 && echo opened || echo refused)
VER=$(age --version); rm -rf $W
echo "{\"age\":\"$VER\",\"roundtrip_sha_match\":$([ "$A" = "$B" ] && echo true || echo false),\"plaintext_in_ciphertext\":$PLAIN,\"wrong_key\":\"$WRONG\"}" | tee t2_result.json

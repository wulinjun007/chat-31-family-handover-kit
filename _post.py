# 渲染后修正：共享渲染器写死了「20 张」，本站只有 12 个仓库
import sys,os,glob
d=sys.argv[1]; n=len(glob.glob(os.path.join(d,'media/repos/*.svg')))
for f in ['index.html','report.md']:
    p=os.path.join(d,f); t=open(p).read().replace('展开 20 张仓库评分卡','展开 %d 张仓库评分卡'%n).replace('01.svg – 20.svg','01.svg – %02d.svg'%n)
    open(p,'w').write(t)
print('post ok',n)

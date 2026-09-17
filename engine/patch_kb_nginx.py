#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""在画布 nginx 配置里加 /kb/ 免登录静态路由（幂等，可重跑）。

在服务器上执行：python3 /tmp/patch_kb_nginx.py
"""
p = '/opt/infinite-canvas/nginx/default.conf'
s = open(p, encoding='utf-8').read()

if 'location ^~ /kb/' in s:
    print('already patched, skip')
    raise SystemExit(0)

block = '''
    # 老大知识库：免登录静态站（与 /show/ 同样处理）
    location ^~ /kb/ {
        alias /usr/share/nginx/canvas/kb/;
        index index.html;
        add_header Cache-Control "no-cache";
    }
'''

i = s.rstrip().rfind('}')
if i < 0:
    print('ERROR: no closing brace found')
    raise SystemExit(1)

s = s[:i] + block + s[i:]
open(p, 'w', encoding='utf-8').write(s)
print('patched ok')

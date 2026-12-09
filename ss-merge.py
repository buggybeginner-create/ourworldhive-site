import sys
# One-time merge: adds the Screen Share rules to firestore.rules and the Screen Share entry to marketplace.html
def rd(p):
    return open(p,encoding='utf-8',newline='').read()
def wr(p,t):
    open(p,'w',encoding='utf-8',newline='').write(t)

s=rd('firestore.rules')
add=rd('firestore-screenshare.rules')
k=add.index('// Join codes')
add='// ===== SCREEN SHARE (screenshare.html) =====\n'+add[k:].rstrip()+'\n'
assert add.count('{')==add.count('}'),'unbalanced braces in new rules'
if 'ss_groups' in s:
    print('rules already contain Screen Share')
else:
    t=s.rstrip()
    assert t.endswith('}'),'unexpected end of firestore.rules'
    u=t[:-1].rstrip()
    assert u.endswith('}'),'unexpected end of firestore.rules'
    ins=len(u)-1
    new=t[:ins]+add+t[ins:]+s[len(t):]
    assert new.count('{')==new.count('}'),'unbalanced braces after merge'
    assert new.startswith(s[:ins]) and new.endswith(s[ins:]),'existing rules would change'
    wr('firestore.rules',new)
    print('rules merged')

m=rd('marketplace.html')
entry=rd('ss-entry.html').strip()
if 'data-mk="scr"' in m:
    print('marketplace already has Screen Share')
else:
    k=m.index('data-mk="lb"')
    e=m.index('</li>',k)+5
    wr('marketplace.html',m[:e]+entry+m[e:])
    print('marketplace updated')

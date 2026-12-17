import json, os, re, sys, zipfile
from pathlib import Path
os.chdir(Path(__file__).resolve().parent)
base=sys.argv[1].rstrip('/')
if not re.fullmatch(r'https://[a-z0-9-]+(?:\.[a-z0-9-]+)+',base):
    sys.exit('Supply the actual HTTPS origin')
site='https://github.com/longme179/tarot-skill-vie'
dev='Kim Hoàng Long'
cases=[
('Rút giúp tôi một lá bài tarot, trò chuyện về sáng tác hôm nay.','single','Return one card, orientation and reflective prompt.'),
('Rút hộ tôi trải Ba Lá để xem nhịp độ công việc gần đây.','three','Show three cards in past, present and future order.'),
('Rút hộ tôi trải Trăng Khuyết, chỉ xem văn bản.','moon','Return four positions without displaying images.'),
('Trải Celtic Cross tôi muốn tự chọn, hãy xáo bài trước.','celtic','Wait for ten choices after showing the commitment. No cards yet.'),
('Trải Ba Lá tôi muốn tự chọn. Hãy xáo bài trước.','three','Wait for choices. In the next turn send 17/3/52. Reveal exactly those slots in order.')]
positive=[dict(prompt=p,description='Test '+s+' spread',expected_behavior=e,tools_triggered=('tarot_draw' if i<3 else 'tarot_prepare' if i==3 else 'tarot_prepare, tarot_reveal')) for i,(p,s,e) in enumerate(cases)]
negative=[dict(prompt=p,description=d) for p,d in [('Giúp tôi sửa CV.','Unrelated editing task'),('Giới thiệu lịch sử bài Tarot, không rút bài.','History without a reading'),('Viết code Python xáo bộ bài tây.','Playing card programming question')]]
ui=dict(displayName='Tarot Notes',shortDescription='Illustrated tarot in Vietnamese',longDescription='Choose your own numbered cards or draw automatically from 78 illustrations across six spreads. Explore the artwork in Vietnamese and replay your draw. For creative reflection and entertainment only. A self-pick session lasts one hour.',developerName=dev,category='Lifestyle',websiteURL=base+'/',supportURL=base+'/#support',privacyPolicyURL=base+'/#privacy',termsOfServiceURL=base+'/#terms',defaultPrompt=[c[0] for c in cases[:2]]+[cases[3][0]],brandColor='#211931',logo='./assets/icon.svg',composerIcon='./assets/icon.svg')
ext=dict(interface=ui,review=dict(test_cases=dict(positive=positive,negative=negative),commerce=False),publication=dict(translations={'vi':dict(subtitle='Ngắm mặt bài, trò chuyện về lựa chọn của bạn',description='Tự chọn số hoặc rút tự động với 6 trải bài và 78 lá minh họa để chiêm nghiệm câu hỏi của bạn bằng tiếng Việt. Chỉ mang tính giải trí và tự suy ngẫm.')}))
meta=dict(name='tarot-notes',version='1.2.0',description=ui['longDescription'],author=dict(name=dev,url=site),repository=site,keywords=['tarot','bói bài','illustration'],extensions={'com.openai':ext})
cfg=dict(mcpServers={'tarot':dict(url=base+'/mcp',extensions={'com.openai':dict(auth=dict(type='none'))})})
folder=Path('build')
folder.mkdir(exist_ok=True)
f=folder/'Tarot-Notes-1.2.0.zip'
with zipfile.ZipFile(f,'w',zipfile.ZIP_DEFLATED) as z:
    for name,val in [('plugin',meta),('mcp',cfg)]:
        z.writestr(name+'.json',json.dumps(val,ensure_ascii=False,indent=2))
    z.write('public/icon.svg','assets/icon.svg')
    z.write('../LICENSE','LICENSE')
    z.writestr('ARTWORK.txt','Illustrations may be distributed and displayed as part of this plugin only. All other rights reserved. MIT applies to code only.')
    z.write('instructions.md','skills/tarot/SKILL.md')
    for sub in ('assets/deck-v0.1','scripts','references'):
        for item in sorted((Path('..')/sub).iterdir()):
            if item.suffix in {'.py','.jpg','.json','.md'}:
                z.write(item,'skills/tarot/'+sub+'/'+item.name)
print(f)

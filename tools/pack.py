import numpy as np,cv2
from PIL import Image
for q in 'ab':
    L=np.fromfile(f'lv_{q}.raw',np.uint8).reshape(4096,4096,4);H=np.fromfile(f'hi_{q}.raw',np.uint8).reshape(1024,2048,4)
    o=np.zeros((3584,4096,4),np.uint8);o[:2048]=L[:2048]
    for k in range(4): o[2048+k*256:2304+k*256]=L[(4+k)*512+256:(5+k)*512]
    o[3072:3328,:2048]=H[:256];o[3072:3328,2048:]=H[256:512];o[3328:3584,:2048]=H[512:768];o[3328:3584,2048:]=H[768:]
    top=[L[(4+k)*512:(4+k)*512+256,:,3].max() for k in range(4)]
    im=Image.fromarray(o);im.save(f'cloud_{q}.webp',quality=82,alpha_quality=88,method=5,exact=True);print(q,o.shape,'cut above low ones',top)
    im.resize((2048,1792),Image.LANCZOS).save(f'cloud_{q}s.webp',quality=82,alpha_quality=88,method=5,exact=True)

// Great painted clouds. A few large masses, on them round heads, on those smaller ones, and so on five times, more of them where the
// light is. Every picture keeps how much light it would get from six sides, how deep it lies in a fold, and its outline as a soft
// field, so that the game can draw both, the edge and the tones, with a hard brush at any size and any hour.
#include <stdio.h>
#include <stdlib.h>
#include <math.h>
#include <string.h>
#include <omp.h>
typedef struct{float x,y,z,r,ax,ay,az,bx,by,bz;}S; // a: which way its parent faced, b: which way the mass faces
#define MAXP 2600000
static S *P; static int n; static unsigned rs; static float rnd(){rs=rs*1664525u+1013904223u;return (rs>>8)/16777216.f;}
static float cl(float a,float b,float x){return x<a?a:x>b?b:x;} static float ss(float a,float b,float x){x=cl(0,1,(x-a)/(b-a));return x*x*(3-2*x);}
static float hs(int x,int y){unsigned h=x*374761393u+y*668265263u;h=(h^(h>>13))*1274126177u;h^=h>>16;return (h&0xffffff)/16777216.f;}
static float vn(float x,float y){int X=floorf(x),Y=floorf(y);x-=X;y-=Y;x=x*x*(3-2*x);y=y*y*(3-2*y);return (hs(X,Y)*(1-x)+hs(X+1,Y)*x)*(1-y)+(hs(X,Y+1)*(1-x)+hs(X+1,Y+1)*x)*y;}
static void add(float x,float y,float z,float r){if(n<MAXP)P[n++]=(S){x,y,z,r,0,1,0,0,1,0};}
// heads on a head: spread evenly, pushed upwards, none where a neighbour already is
static void grow(int a,int b,int lv,int kids,float ratio,float var,float up,float sink,float minr){int m0=a;for(int i=a;i<b;i++){S p=P[i];if(p.r<minr)continue;int m=kids*(.8f+.4f*rnd());float ph=rnd()*6.28f;for(int k=0;k<m;k++){float v=1-2*(k+.5f)/m,th=k*2.39996f+ph;v+=(rnd()-.5f)*.35f;v=cl(-1,1,v+up*(1-fabsf(v)));th+=(rnd()-.5f)*.9f;float s=sqrtf(fmaxf(0,1-v*v)),dx=cosf(th)*s,dy=v,dz=sinf(th)*s;float big=vn(p.x*9+dx*1.7f+lv*7,p.y*9+dy*1.7f+dz*1.3f);float r=p.r*ratio*(1-var+2*var*rnd())*(.50f+1.0f*big*sqrtf(big)*1.15f);float q=p.r-r*sink;float x=p.x+dx*q,y=p.y+dy*q,z=p.z+dz*q;if(y<-r*.2f)continue;
  // hidden inside one of its aunts?
  int in=0;for(int j=i-26<m0?m0:i-26;j<i+27&&j<b;j++){if(j==i)continue;float X=x-P[j].x,Y=y-P[j].y,Z=z-P[j].z,R=P[j].r-r*1.05f;if(R>0&&X*X+Y*Y+Z*Z<R*R){in=1;break;}}if(in)continue;if(n<MAXP){S c={x,y,z,r,dx,dy,dz,p.bx,p.by,p.bz};if(lv==0){c.bx=dx;c.by=dy;c.bz=dz;}else if(lv>1){float w=lv==2?.42f:.22f;c.ax=p.ax*(1-w)+dx*w;c.ay=p.ay*(1-w)+dy*w;c.az=p.az*(1-w)+dz*w;}P[n++]=c;}}}}
static void col(float x,float z,float y0,float y1,float r0,float r1,int k,float lean,float wob){for(int i=0;i<k;i++){float t=k>1?i/(k-1.f):0;float r=r0+(r1-r0)*t;float an=i*2.4f+x*9;add(x+lean*t*t+cosf(an)*wob*r,y0+(y1-y0)*t,z+sinf(an)*wob*r,r*(.86f+.28f*rnd()));}}
// width of the picture 1; y from the flat foot
static void shape(int s){n=0;rs=77123+s*7919;
 if(s==0){ // the great tower, leaning a little, with a shoulder on either side
  col(.03f,0,.14f,.86f,.175f,.105f,9,.02f,.30f);col(-.13f,.03f,.12f,.62f,.15f,.09f,6,-.05f,.3f);col(.17f,-.03f,.11f,.50f,.14f,.085f,5,.05f,.3f);col(-.29f,.02f,.08f,.30f,.115f,.075f,4,-.03f,.3f);col(.31f,.02f,.07f,.24f,.10f,.065f,4,.03f,.3f);col(-.06f,.15f,.10f,.42f,.13f,.08f,5,0,.3f);col(.08f,-.16f,.10f,.44f,.13f,.08f,5,0,.3f);for(int i=0;i<10;i++)add(-.40f+.8f*i/9.f,.055f+.02f*rnd(),(rnd()-.5f)*.2f,.05f+.02f*rnd());}
 if(s==1){ // a broad one with three heads
  col(-.20f,0,.11f,.52f,.15f,.10f,6,-.02f,.3f);col(.02f,.04f,.12f,.70f,.16f,.105f,7,.03f,.3f);col(.22f,-.02f,.10f,.42f,.14f,.09f,5,.04f,.3f);col(-.36f,.02f,.07f,.20f,.09f,.06f,3,-.02f,.3f);col(.38f,0,.07f,.19f,.085f,.055f,3,.02f,.3f);col(-.08f,.17f,.09f,.34f,.12f,.08f,4,0,.3f);col(.10f,-.17f,.09f,.36f,.12f,.08f,4,0,.3f);for(int i=0;i<10;i++)add(-.42f+.84f*i/9.f,.05f+.02f*rnd(),(rnd()-.5f)*.2f,.045f+.02f*rnd());}
 if(s==2){ // a slender one, twice waisted
  col(0,0,.12f,.98f,.15f,.075f,12,.06f,.36f);col(-.10f,.05f,.10f,.46f,.13f,.08f,5,-.05f,.3f);col(.12f,-.04f,.10f,.36f,.12f,.075f,4,.04f,.3f);col(.04f,.02f,.60f,.74f,.13f,.11f,2,0,.3f);col(-.26f,0,.07f,.20f,.09f,.06f,3,-.02f,.3f);col(.27f,.02f,.06f,.16f,.08f,.05f,3,.02f,.3f);for(int i=0;i<8;i++)add(-.34f+.68f*i/7.f,.045f+.02f*rnd(),(rnd()-.5f)*.16f,.04f+.02f*rnd());}
 if(s==3){ // stairs: from low on the one side up to a head on the other
  for(int k=0;k<6;k++){float t=k/5.f;col(-.36f+.62f*t,(k&1?.05f:-.05f),.08f,.12f+.62f*t*t+.10f*t,.095f+.055f*t,.07f+.03f*t,3+k,.02f,.3f);}col(.36f,0,.08f,.26f,.11f,.07f,4,.02f,.3f);col(.10f,.15f,.08f,.26f,.11f,.07f,3,0,.3f);col(.16f,-.15f,.08f,.34f,.12f,.07f,4,0,.3f);for(int i=0;i<9;i++)add(-.44f+.88f*i/8.f,.045f+.015f*rnd(),(rnd()-.5f)*.2f,.04f+.02f*rnd());}
 if(s==4){ // a bank, long and low
  for(int k=0;k<13;k++){float x=-.40f+.80f*k/12.f,h=.10f+.15f*vn(k*.8f,3)+.07f*expf(-x*x*18);col(x,(rnd()-.5f)*.22f,.05f,h,.075f+.02f*rnd(),.05f+.02f*rnd(),2+(h>.17f),0,.3f);}for(int k=0;k<9;k++)add(-.34f+.68f*k/8.f,.055f,(rnd()-.5f)*.34f,.055f+.02f*rnd());}
 if(s==5){ // a flock of round ones, low
  for(int k=0;k<22;k++){float an=k*2.4f,d=.38f*sqrtf(k/22.f);col(cosf(an)*d,sinf(an)*d*.8f,.045f,.06f+.10f*rnd()*(1.1f-d*2),.065f+.025f*rnd(),.045f,2,0,.3f);}}
 if(s==6){ // one alone in the sky
  col(-.02f,0,.12f,.36f,.13f,.085f,5,.03f,.36f);col(-.18f,.02f,.09f,.22f,.10f,.065f,3,-.02f,.3f);col(.17f,-.02f,.09f,.25f,.105f,.065f,3,.03f,.3f);col(.31f,0,.06f,.10f,.06f,.045f,2,.01f,.3f);col(-.31f,0,.06f,.11f,.06f,.04f,2,-.01f,.3f);col(0,.12f,.08f,.2f,.09f,.06f,3,0,.3f);col(.04f,-.12f,.08f,.2f,.09f,.06f,3,0,.3f);}
 if(s==7){ // torn off: a few shreds on a line, thick in the middle, thin at the ends
  for(int q=0;q<7;q++){float X=-.40f+.8f*q/6.f+.05f*(rnd()-.5f),Y=.10f+.16f*vn(q*1.7f,5)+.03f*rnd(),l=.05f+.06f*rnd(),sl=.35f*(rnd()-.35f),R=.012f+.020f*rnd()*(1-fabsf(X)*1.6f);int m=9+rnd()*8;for(int k=0;k<m;k++){float t=k/(m-1.f)*2-1;add(X+t*l,Y+t*l*sl+.012f*(rnd()-.5f),(rnd()-.5f)*.04f,R*(1.05f-t*t*.85f)*(.6f+.7f*rnd()));}}}
 int a=0,b=n; float k=s==7?.6f:1;
 grow(a,b,0,23*k,.56f,.34f,.34f,.34f,.0f);a=b;b=n; grow(a,b,1,25*k,.49f,.38f,.28f,.38f,.006f);a=b;b=n; grow(a,b,2,19,.45f,.38f,.22f,.48f,.0045f);a=b;b=n; if(s!=7)grow(a,b,3,10,.46f,.3f,.18f,.52f,.0040f);}
static int CELL=512,SSM=2; static float Wd=1.16f;
typedef struct{float R[3],U[3],F[3];}V;
static V view(float az,float el){float ca=cosf(az),sa=sinf(az),ce=cosf(el),se=sinf(el);return (V){{ca,0,-sa},{-sa*se,ce,-ca*se},{-sa*ce,-se,-ca*ce}};}
#define DOT(a,b) ((a)[0]*(b)[0]+(a)[1]*(b)[1]+(a)[2]*(b)[2])
// paint all of it into a depth picture. u right, v up, w away; k: pixels to one
static void splat(V v,int W,int H,float k,float cx,float cy,float*Z,int*I,float foot){for(int i=0;i<W*H;i++){Z[i]=1e9;if(I)I[i]=-1;}
 #pragma omp parallel for schedule(static)
 for(int band=0;band<2;band++){int y0b=band*H/2,y1b=(band+1)*H/2;for(int i=0;i<n;i++){float p[3]={P[i].x,P[i].y,P[i].z};float u=DOT(v.R,p)*k+cx,w=cy-DOT(v.U,p)*k,d=DOT(v.F,p),r=P[i].r*k;int y0=ceilf(w-r),y1=floorf(w+r);if(y0<y0b)y0=y0b;if(y1>=y1b)y1=y1b-1;for(int y=y0;y<=y1;y++){float dy=y-w,q=r*r-dy*dy;if(q<=0)continue;float h=sqrtf(q);int x0=ceilf(u-h),x1=floorf(u+h);if(x0<0)x0=0;if(x1>=W)x1=W-1;for(int x=x0;x<=x1;x++){float dx=x-u,e=sqrtf(fmaxf(0,q-dx*dx)),z=d-e/k;int o=y*W+x;if(z<Z[o]){if(foot>-1){float wy=v.R[1]*(x-cx)/k+v.U[1]*(cy-y)/k+v.F[1]*z;if(wy<foot)continue;}Z[o]=z;if(I)I[o]=i;}}}}}}
static void blur(float*a,float*t,int W,int H,int r){for(int pass=0;pass<2;pass++){
  #pragma omp parallel for
  for(int y=0;y<H;y++){float s=0;float*A=a+y*W,*T=t+y*W;for(int x=-r;x<=r;x++)s+=A[x<0?0:x>=W?W-1:x];for(int x=0;x<W;x++){T[x]=s/(2*r+1);int p=x+r+1,m=x-r;s+=A[p>=W?W-1:p]-A[m<0?0:m];}}
  #pragma omp parallel for
  for(int x=0;x<W;x++){float s=0;for(int y=-r;y<=r;y++)s+=t[(y<0?0:y>=H?H-1:y)*W+x];for(int y=0;y<H;y++){a[y*W+x]=s/(2*r+1);int p=y+r+1,m=y-r;s+=t[(p>=H?H-1:p)*W+x]-t[(m<0?0:m)*W+x];}}}}
int main(int c,char**v0){ // cumulus out shapes views cell first-shape: writes raw floats? no: two RGBA pictures per run
 int s0=atoi(v0[2]),s1=atoi(v0[3]),nv=atoi(v0[4]);CELL=atoi(v0[5]);float el=atof(v0[6]),low=atof(v0[7]);SSM=CELL>=512?2:3;P=malloc(sizeof(S)*MAXP);int C=CELL,M=C*SSM,GW=C*nv,GH=C*(s1-s0);unsigned char*A=calloc(GW*(size_t)GH,4),*B=calloc(GW*(size_t)GH,4);
 size_t N=(size_t)M*M;float*Z=malloc(N*4),*t=malloc(N*4),*b1=malloc(N*4),*b2=malloc(N*4),*m1=malloc(N*4),*m2=malloc(N*4),*al=malloc(N*4);int*I=malloc(N*4);float*Q=malloc(N*4*8);const int LM=900;float*LZ[6];for(int i=0;i<6;i++)LZ[i]=malloc(LM*LM*4);
 static const float LD[6][3]={{1,0,0},{-1,0,0},{0,1,0},{0,-1,0},{0,0,1},{0,0,-1}};
 for(int s=s0;s<s1;s++){shape(s);V lv[6];float lk=LM/1.55f;for(int a=0;a<6;a++){V q;for(int i=0;i<3;i++)q.F[i]=-LD[a][i];if(a/2==1){float R[3]={1,0,0},U[3]={0,0,a==2?-1:1};memcpy(q.R,R,12);memcpy(q.U,U,12);}else{float U[3]={0,1,0};memcpy(q.U,U,12);q.R[0]=q.F[1]*0-q.F[2]*1;q.R[1]=0;q.R[2]=q.F[0]*1;}lv[a]=q;splat(q,LM,LM,lk,LM/2.f,a/2==1?LM/2.f:LM*.86f,LZ[a],0,-9);}
  for(int w=0;w<nv;w++){V q=view(w*6.2831853f/nv,el);float k=M/Wd,cx=M/2.f,cy=M*(1-.0172f)-0.f;if(low)cy=M*(1-low);splat(q,M,M,k,cx,cy,Z,I,.012f);
   for(size_t i=0;i<N;i++){int h=I[i]>=0;al[i]=h;m1[i]=m2[i]=h;b1[i]=b2[i]=h?Z[i]:0;}int r1=M/90,r2=M/26;blur(b1,t,M,M,r1);blur(m1,t,M,M,r1);blur(b2,t,M,M,r2);blur(m2,t,M,M,r2);
   #pragma omp parallel for schedule(dynamic,16)
   for(int y=0;y<M;y++)for(int x=0;x<M;x++){size_t o=(size_t)y*M+x;float*Y=Q+o*8;memset(Y,0,32);if(I[o]<0)continue;S p=P[I[o]];float u=(x-cx)/k,vv=(cy-y)/k,z=Z[o],X[3],nm[3];for(int i=0;i<3;i++)X[i]=q.R[i]*u+q.U[i]*vv+q.F[i]*z;nm[0]=(X[0]-p.x)/p.r;nm[1]=(X[1]-p.y)/p.r;nm[2]=(X[2]-p.z)/p.r;float nn[3]={nm[0]*.42f+p.ax*.54f+p.bx*.24f,nm[1]*.42f+p.ay*.54f+p.by*.24f,nm[2]*.42f+p.az*.54f+p.bz*.24f};float l=sqrtf(DOT(nn,nn))+1e-6f;for(int i=0;i<3;i++)nn[i]/=l;
    float f1=cl(0,1,(z-b1[o]/fmaxf(m1[o],.01f))*26),f2=cl(0,1,(z-b2[o]/fmaxf(m2[o],.01f))*9);float ao=1-cl(0,1,f1*.62f+f2*.62f);
    for(int a=0;a<6;a++){float nl=DOT(nn,LD[a]);float pu=DOT(lv[a].R,X)*lk+LM/2.f,pv=(a/2==1?LM/2.f:LM*.86f)-DOT(lv[a].U,X)*lk,pd=DOT(lv[a].F,X);float s1=0,s2=0;for(int j=0;j<14;j++){float an=j*2.4f+hs(x,y)*6.28f,rr=sqrtf((j+.5f)/14);for(int e=0;e<2;e++){float R=e?26:4.5f;int sx=pu+cosf(an)*rr*R,sy=pv+sinf(an)*rr*R;float zz=sx<0||sy<0||sx>=LM||sy>=LM?1e9:LZ[a][sy*LM+sx];float g=pd-zz;if(e)s2+=1-ss(.02f,.13f,g);else s1+=1-ss(.006f,.022f,g);}}s1/=14;s2/=14;Y[a]=(.62f*s1+.38f*s2)*ss(-.42f,.92f,nl)*(.55f+.45f*ao);}
    Y[6]=ao;Y[7]=1;}
   // down to the size of the cell
   for(size_t i=0;i<N;i++)b1[i]=al[i];blur(b1,t,M,M,SSM);for(size_t i=0;i<N;i++)b2[i]=al[i];blur(b2,t,M,M,M/34);
   float*D=malloc(C*C*9*4);for(int y=0;y<C;y++)for(int x=0;x<C;x++){float a[10]={0};for(int j=0;j<SSM;j++)for(int i=0;i<SSM;i++){size_t o=(size_t)(y*SSM+j)*M+x*SSM+i;for(int e=0;e<8;e++)a[e]+=Q[o*8+e];a[8]+=b1[o];a[9]+=b2[o];}float*d=D+(y*C+x)*9;int nn=SSM*SSM;for(int e=0;e<7;e++)d[e]=a[7]>0?a[e]/a[7]:-1;d[7]=a[8]/nn;d[8]=a[9]/nn;}
   // colour runs out over the edge, so that no dark seam can come in
   for(int it=0;it<10;it++){float*E=malloc(C*C*9*4);memcpy(E,D,C*C*9*4);for(int y=0;y<C;y++)for(int x=0;x<C;x++){float*d=D+(y*C+x)*9;if(d[0]>=0)continue;float a[7]={0};int m=0;for(int j=-1;j<2;j++)for(int i=-1;i<2;i++){int X=x+i,Y=y+j;if(X<0||Y<0||X>=C||Y>=C)continue;float*e=D+(Y*C+X)*9;if(e[0]<0)continue;m++;for(int g=0;g<7;g++)a[g]+=e[g];}if(m){float*e=E+(y*C+x)*9;for(int g=0;g<7;g++)e[g]=a[g]/m;}}memcpy(D,E,C*C*9*4);free(E);}
   for(int y=0;y<C;y++)for(int x=0;x<C;x++){float*d=D+(y*C+x)*9;size_t o=((size_t)((s-s0)*C+y)*GW+w*C+x)*4;for(int e=0;e<7;e++)if(d[e]<0)d[e]=.4f;
    #define E8(q) (unsigned char)(255*powf(cl(0,1,q),.75f)+.5f)
    A[o]=E8(d[0]);A[o+1]=E8(d[1]);A[o+2]=E8(d[2]);A[o+3]=(unsigned char)(255*cl(0,1,d[7])+.5f);B[o]=E8(d[4]);B[o+1]=E8(d[5]);B[o+2]=E8(d[6]);B[o+3]=(unsigned char)(40+215*cl(0,1,d[8]));}free(D);}
  fprintf(stderr,"shape %d: %d heads\n",s,n);}
 char f[256];snprintf(f,256,"%s_a.raw",v0[1]);FILE*h=fopen(f,"wb");fwrite(A,4,GW*(size_t)GH,h);fclose(h);snprintf(f,256,"%s_b.raw",v0[1]);h=fopen(f,"wb");fwrite(B,4,GW*(size_t)GH,h);fclose(h);fprintf(stderr,"%d x %d\n",GW,GH);return 0;}

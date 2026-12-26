"""Draws the Shell lesson in pencil, one step at a time. The picture is ours: nothing is traced or copied.

A shell is a tube that grows as it turns, so its shape is worked out in 3D. Light from the upper left gives the real light and shadow,
and strokes that follow the shell's ribs turn that into pencil on paper. The order of the steps is the one drawing lessons share:
light shapes, the real outline, one even grey for the shadow side, soft layers, and the darkest darks last.
See Arthur L. Guptill, "Sketching and Rendering in Pencil" (1922): https://archive.org/details/sketchingrenderi00guptuoft

Run:  .venv/bin/python scripts/draw_shell.py     (needs numpy, scipy and pillow, like cut_lessons.py)
Makes public/lessons/shell.webp, laid out like the other lessons, and public/lessons/shell-close.webp, a close look at each step.
"""
import numpy as np
from PIL import Image
from scipy import ndimage as nd

N = 1100

# The form. Every point of the tube, turned to the angle we want, then the nearest one kept for each spot in the picture.
TURNS=6.2; W=1.72; k=np.log(W)/(2*np.pi)
end_t=TURNS*2*np.pi; u=np.linspace(np.exp(-k*end_t),1,8200); th=(end_t+np.log(u)/k).astype(np.float32); ph=np.linspace(0,2*np.pi,2600,endpoint=False,dtype=np.float32)
T,P=np.meshgrid(th,ph,indexing="ij"); g=np.exp(k*(T-th[-1]))
ribs=0.030*np.cos(T*13); cords=0.0035*np.cos(P*18)
r=0.50*g*(1+ribs+cords)
D=0.40*g; drop=1.62*g
X=(D+r*np.cos(P)*0.98); Y=-(drop+r*np.sin(P)*-1.18)
end=np.deg2rad(20)
a=T-th[-1]+end; x=X*np.cos(a); z=X*np.sin(a); y=Y
tilt=np.deg2rad(-9); y,z=y*np.cos(tilt)-z*np.sin(tilt), y*np.sin(tilt)+z*np.cos(tilt)
lean=np.deg2rad(24); x,y=x*np.cos(lean)-y*np.sin(lean), x*np.sin(lean)+y*np.cos(lean)
def grad(A): return np.gradient(A,axis=0),np.gradient(A,axis=1)
xt,xp=grad(x);yt,yp=grad(y);zt,zp=grad(z)
n=np.stack([yt*zp-zt*yp,zt*xp-xt*zp,xt*yp-yt*xp],-1); n/=np.linalg.norm(n,axis=-1,keepdims=True)+1e-9
s=N*0.735/max(np.ptp(x),np.ptp(y)); px=((x-(x.max()+x.min())/2)*s+N*.475); py=(-(y-(y.max()+y.min())/2)*s+N*.465)
i=(np.round(py).astype(int)*N+np.round(px).astype(int)).ravel(); o=np.argsort(z.ravel(),kind="stable"); i=i[o]
def buf(A,f=0): B=np.full(N*N,f,np.float32); B[i]=A.ravel()[o]; return B.reshape(N,N)
Z=buf(z,-9); m=Z>-8; hole=nd.binary_closing(m,iterations=2)&~m
idx=nd.distance_transform_edt(~m,return_distances=False,return_indices=True); m=m|hole
f=lambda A,q=0: buf(A,q)[tuple(idx)]
Z=f(z,-9); nx,ny,nz=(-nd.median_filter(f(n[...,c]),3) for c in range(3))
Z=nd.median_filter(Z,3)

# Light and shadow.
d=dict(m=m); m=nd.binary_opening(m,iterations=1); Z=Z*s; T,P,g=f(T),f(P),f(g); n=np.stack([nx,ny,nz],-1)
inner=(n[...,2]<0)&m; inner=nd.binary_opening(nd.binary_closing(inner,iterations=3),iterations=3); n=np.where(inner[...,None],-n,n); n[...,2]=np.abs(n[...,2])
n=np.stack([nd.gaussian_filter(n[...,c],1.0) for c in range(3)],-1); n/=np.linalg.norm(n,axis=-1,keepdims=True)+1e-6
floor=np.percentile(Z[m],2)-6; H=np.where(m,Z,floor); yy,xx=np.mgrid[0:N,0:N].astype(np.float32)
def shade(L,steps=170,hop=3.0):          # what the light cannot reach
    q=np.zeros((N,N),bool); l=np.array(L)/np.hypot(L[0],L[1])
    for s in range(2,steps): 
        t=s*hop; sx=np.clip(xx+l[0]*t,0,N-1).astype(int); sy=np.clip(yy-l[1]*t,0,N-1).astype(int); q|=H[sy,sx]>H+l[2]*t+3
    return q
Ls=[(-.62+a,.60+b,.62+c) for a,b,c in [(0,0,0),(.12,-.06,.05),(-.1,.08,.08),(.05,.12,-.07),(-.06,-.1,.02),(.1,.05,.14)]]
blocked=np.mean([shade(L) for L in Ls],0); L=np.array(Ls[0]); L/=np.linalg.norm(L)
soft=nd.gaussian_filter(blocked,1.2); soft=np.where(inner,nd.gaussian_filter(blocked*inner,7)/(nd.gaussian_filter(inner.astype(float),7)+1e-3),soft)
lam=np.clip(np.einsum("ijk,k->ij",n,L),0,1)*np.where(m,1-.92*soft,0); bounce=np.clip(np.einsum("ijk,k->ij",n,np.array([.55,-.6,.35])/.88),0,1)
occ=sum(np.clip((nd.gaussian_filter(H,s)-H)/(s*1.5),0,1)*w for s,w in [(4,.35),(12,.45),(34,.45)])
light=np.clip(lam*1.12,0,1); dark=.05+.62*(1-light)**1.35; shadow=np.clip(1-light/.20,0,1)
dark=np.where(m,dark+.16*shadow*(1-bounce)-.13*shadow*bounce+.42*occ,0); edge=nd.distance_transform_edt(inner); dark=np.where(inner,np.clip(.30+.58*(1-np.exp(-edge/46))+.10*soft-.30*lam-.10*bounce,0,.93),dark)
hi=np.clip((lam-.90)/.10,0,1); dark=np.clip(dark-.10*hi,0,.98)
far=nd.distance_transform_edt(~m); b=nd.gaussian_filter(blocked,5); wide=nd.gaussian_filter(blocked,16)
ground=np.where(m,0,b*.62*np.exp(-far/30)+wide*.42*np.exp(-far/85)+b*.25*np.exp(-far/6)); ground=np.clip(ground,0,.93)

# Pencil. Ink sits on the tooth of the paper, in strokes.
rng=np.random.default_rng(11)
G=nd.gaussian_filter
def rank(a): o=np.argsort(a,axis=None); r=np.empty(a.size,np.float32); r[o]=np.linspace(0,1,a.size,dtype=np.float32); return r.reshape(a.shape)
tooth=rank(G(rng.standard_normal((N,N)),.75)+1.3*G(rng.standard_normal((N,N)),1.5))
# the way a hand would stroke: along the ribs on the shell, slanting on the table
ang=nd.distance_transform_edt(~m,return_distances=False,return_indices=True)
gy,gx=np.gradient(G(np.where(m,T,0),0)); bad=(np.hypot(gx,gy)>.12)|~m; gx,gy=np.where(bad,0,gx),np.where(bad,0,gy); a=np.arctan2(gx,-gy); w=(~bad).astype(float)
c2,s2=(G(np.cos(2*a)*w,7),G(np.sin(2*a)*w,7)); th=.5*np.arctan2(s2,c2); th=np.where(m,th,np.deg2rad(-38)); vx,vy=np.cos(th),np.sin(th)
def strokes(seed,L=26,grain=.8,dx=vx,dy=vy):
    q=np.random.default_rng(seed); n=G(q.standard_normal((N,N)),grain); acc=n.copy()
    for sgn in (1,-1):
        X,Y=xx.copy(),yy.copy(); px,py=dx*sgn,dy*sgn
        for k in range(L):
            X+=px;Y+=py; ix=np.clip(X,0,N-1).astype(int); iy=np.clip(Y,0,N-1).astype(int); ux,uy=dx[iy,ix],dy[iy,ix]; fl=np.where(ux*px+uy*py<0,-1,1); px,py=ux*fl,uy*fl; acc+=n[iy,ix]
    return rank(acc)
sA,sB,sC=strokes(1,30,1.0),strokes(2,22,.8),strokes(3,14,.7)
def lay(d,M,spread,s,k=.5): return np.where(d>.004,M*np.clip(d/M-((1-k)*tooth+k*s-.5)*spread*np.clip(d/M*6,0,1),0,1),0)
# lines
near=lambda E:nd.distance_transform_edt(~E); wob=[G(rng.standard_normal((N,N)),30) for _ in range(3)]; wob=[q/q.std() for q in wob]
def wavy(D,k=1.1): return nd.map_coordinates(D,[yy+wob[0]*k,xx+wob[1]*k],order=1,mode="nearest")
edge=m^nd.binary_erosion(m); jump=np.zeros_like(m)
for ax in (0,1): q=np.abs(np.diff(np.where(m,T,T[m].min()),axis=ax)); q=np.pad(q,[(0,1),(0,0)] if ax==0 else [(0,0),(0,1)]); jump|=(q>2.2)&nd.binary_erosion(m,iterations=2)
lab,k=nd.label(jump,np.ones((3,3))); size=nd.sum(jump,lab,range(1,k+1)); jump=np.isin(lab,1+np.flatnonzero(size>26)); lip=inner^nd.binary_erosion(inner)
Dc=wavy(near(edge|jump|lip)); press=np.clip(1+.22*wob[2],.55,1.4)
line=lambda D,w,d: d*np.exp(-(D/(w*press))**2)*(.62+.38*tooth)*np.clip(press,.6,1.2)
u=T*13-np.pi; gr=np.hypot(*np.gradient(np.where(m,T,0)))*13; phase=np.abs((u+np.pi)%(2*np.pi)-np.pi); Dr=np.where(m&~inner&(gr>1e-4)&(gr<.55),phase/np.maximum(gr,1e-4),99)
seam=near(edge|jump|lip); ribfade=np.clip((seam-3)/9,0,1)*np.clip(1.05-.35*np.abs(np.cos(P)),.3,1); ribs=wavy(Dr,.8)
def oval(cx,cy,a,b,r,off=0): X=(xx-cx)*np.cos(r)+(yy-cy)*np.sin(r); Y=-(xx-cx)*np.sin(r)+(yy-cy)*np.cos(r); q=np.hypot(X/a,Y/b); return np.abs(q-1)*min(a,b)*np.clip(q,.5,2)
def fit(M,k): y,x=np.nonzero(M); C=np.cov(x,y); e,v=np.linalg.eigh(C); return x.mean(),y.mean(),k*np.sqrt(e[1]),k*np.sqrt(e[0]),np.arctan2(v[1,1],v[0,1])
def seg(x0,y0,x1,y1): dx,dy=x1-x0,y1-y0; q=np.clip(((xx-x0)*dx+(yy-y0)*dy)/(dx*dx+dy*dy),0,1); return np.hypot(xx-x0-q*dx,yy-y0-q*dy)
end=T[m].max(); O=fit(inner,2.02); body=fit(m&~inner&(T>end-2.6*np.pi),1.93); tip=np.unravel_index(np.argmin(np.where(m,yy,1e9)),m.shape); tx,ty=tip[1],tip[0]
def tangents(E,px,py):
    a=np.linspace(0,2*np.pi,720); ex=E[0]+E[2]*np.cos(a)*np.cos(E[4])-E[3]*np.sin(a)*np.sin(E[4]); ey=E[1]+E[2]*np.cos(a)*np.sin(E[4])+E[3]*np.sin(a)*np.cos(E[4]); q=np.unwrap(np.arctan2(ey-py,ex-px)); i,j=q.argmin(),q.argmax(); return (ex[i],ey[i]),(ex[j],ey[j])
A,B=tangents(body,tx,ty); first=np.zeros((N,N),np.float32)
for D,w,dk in [(oval(*body),1.5,.34),(oval(body[0]+5,body[1]-3,body[2]*1.012,body[3]*.985,body[4]+.03),1.3,.2),(oval(*O),1.5,.34),(oval(O[0]-3,O[1]+4,O[2]*.985,O[3]*1.015,O[4]-.03),1.3,.2),(seg(tx-4,ty-10,*A),1.4,.32),(seg(tx+4,ty-10,*B),1.4,.32),(seg(tx-30*(body[0]-tx)/np.hypot(body[0]-tx,body[1]-ty),ty-30*(body[1]-ty)/np.hypot(body[0]-tx,body[1]-ty),tx+1.45*(body[0]-tx),ty+1.45*(body[1]-ty)),1.2,.2)]: first=np.maximum(first,line(wavy(D,1.6),w,dk))
out=line(Dc,1.45,.60); rib=line(ribs,1.5,.36)*ribfade
rim=np.minimum.reduce([xx,yy,N-1-xx,N-1-yy]); ground=ground*np.clip((rim-14)/110,0,1); tot=np.where(m,dark,ground); sh=np.where(inner,G(((dark>.44)&m).astype(float),2.2),G((G(np.where(m,dark,.45),11)>.45).astype(float),1.8)); gs=G((G(ground,8)>.13).astype(float),4)
t4=np.where(m,.34*sh,.30*gs); t5=np.where(m,np.maximum(.30*sh,np.clip(tot-.05,0,.64)),np.clip(tot,0,.50)); t6=np.clip(tot*1.10-.035,0,.96)
i1=first; i2=np.maximum(first*.30,out); i3=np.maximum(i2*np.where(first*.3>out,.4,1),rib)
i4=np.maximum(i3*.95,lay(t4,.60,1.05,sA)); i5=np.maximum(np.maximum(i3*.62,lay(t4*.8,.6,1.,sA)),lay(t5,.82,.80,sB)); 
lost=np.clip(.30+1.15*G(tot,3),.2,1); hi=np.clip((lam-.80)/.2,0,1)*m
i6=np.maximum(np.maximum(out*1.35*lost,rib*.45*(1-hi)),lay(t6,.985,.52,.55*sC+.45*sB)); i6=i6*(1-.55*hi)
paper=.985-.012*tooth; ink=np.array([.17,.17,.18])
def show(i): i=np.clip(G(i,.45),0,1)[...,None]; return (255*(paper[...,None]*(1-i)+ink*i)).clip(0,255).astype(np.uint8)

steps=(i1,i2,i3,i4,i5,i6); C=560
row=lambda J:np.concatenate([np.array(Image.fromarray((np.clip(j,0,1)*255).astype(np.uint8)).resize((C,C),Image.LANCZOS)) for j in J],1)
# The new lines of each step. Shading is shown whole, so it has none.
new=[steps[0]]+[np.clip(steps[k]-steps[k-1],0,1) if k<3 else np.zeros_like(steps[k]) for k in range(1,6)]
A=np.concatenate([row(steps),row(new)],0).astype(np.uint8)
Image.fromarray(np.dstack([np.full_like(A,46),np.full_like(A,45),np.full_like(A,46),A]),"RGBA").save("public/lessons/shell.webp",quality=50,alpha_quality=30,method=6)
# A close look at what each step should feel like: centre and size, in the drawing's own pixels.
close=[(690,455,230),(420,320,230),(330,560,250),(560,560,250),(470,470,250),(560,760,250)]
Image.fromarray(np.concatenate([np.array(Image.fromarray(show(steps[k])).crop((x-w//2,y-w//2,x+w//2,y+w//2)).resize((240,240),Image.LANCZOS)) for k,(x,y,w) in enumerate(close)],1)).convert("L").save("public/lessons/shell-close.webp",quality=62,method=6)

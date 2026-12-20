// Offline terrain projection. Compile on Linux with g++ -O3 -fopenmp tools/terrain.cpp -l:libwebp.so.7 -o /tmp/terrain
// Run from project root. The site only needs the compressed output.
#include <cmath>
#include <cstdint>
#include <cstdio>
#include <algorithm>
#include <vector>
#include <string>
using namespace std;
extern "C" size_t WebPEncodeRGBA(const uint8_t*,int,int,int,float,uint8_t**);
extern "C" void WebPFree(void*);
double sat(double v){return clamp(v,0.,1.);}
double rnd(int x,int z){unsigned n=x*971927u+z*328531u; n=(n^(n>>16))*0x7feb352d;n=(n^(n>>15))*0x846ca68b;return (n^(n>>16))*(1./2147483648.)-1;}
double mix(double a,double b,double t){return a+(b-a)*t;}
double noise(double x,double z){int i=floor(x),j=floor(z);x-=i;z-=j;x*=x*(3-2*x);z*=z*(3-2*z);return mix(mix(rnd(i,j),rnd(i+1,j),x),mix(rnd(i,j+1),rnd(i+1,j+1),x),z);}
double fbm(double x,double y,int n=8,double gain=.52){
 double f=0,a=1;
 for(int i=0;i<n;i++){f+=a*noise(x,y);a*=gain;double u=1.88*x+.79*y;y=1.88*y-.79*x;x=u;}
 return f;
}
struct C{double r,g,b;C operator*(double x){return {r*x,g*x,b*x};}C operator+(C v){return {r+v.r,g+v.g,b+v.b};}};
C blend(C a,C b,double f){return a*sat(1-f)+b*sat(f);}
struct Img{
 int w,h;vector<uint8_t> pixels;
 Img(int W,int H):w(W),h(H),pixels(w*h*4){}
 void put(int x,int y,C c){auto a=&pixels[(w*y+x)*4];a[0]=clamp(c.r,0.,255.);a[1]=clamp(c.g,0.,255.);a[2]=clamp(c.b,0.,255.);a[3]=255;}
 void save(string name,int q){uint8_t* ptr=nullptr;size_t sz=WebPEncodeRGBA(pixels.data(),w,h,w*4,q,&ptr);auto f=fopen(("public/art/"+name+".webp").c_str(),"wb");fwrite(ptr,1,sz,f);fclose(f);WebPFree(ptr);}
};
void sky(){
 Img img(2560,1600);
 for(int j=0;j<img.h;j++)for(int i=0;i<img.w;i++){
 double x=i/2560.,y=j/1600.,a=fbm(x*5,y*6,6),b=fbm(x*7+a*.55,y*55+a*2,7,.59);
 double light=exp(-pow((x-.65)*2.65,2)),f=y+.085*light+.027*a;
 C c=blend({6,16,36},{46,82,131},f*1.95);
 c=blend(c,{135,161,200},(f-.34)*3.85);
 c=blend(c,{255,174,138},(f-.495)*6.6);
 c=blend(c,{255,223,172},(f-.617)*9);
 c=blend(c,{245,195,177},(b-.19)*.54*sat((y-.245)*4)*sat((.69-y)*10));
 c=blend(c,{10,24,48},(.49-x)*1.17*sat(1.36-y));
 c=c+C{1,1,1}*(rnd(i,j)*4+a*2);
 img.put(i,j,c);}
 img.save("dawn",88);
}
int findAlpha(Img &img,int x){int y=0;while(y<img.h&&!img.pixels[(img.w*y+x)*4+3])y++;return y;}
void peak(int k){
 const int W=2560,H=900;
 Img img(W,H);
 int top[W];fill(top,top+W,H);
 double S=k*171.438+341;
 double grade[]={.82,1.06,.74,.7,.84,.53,.64,.72,.51,.54};
 C base[]={{36,58,97},{48,73,117},{57,84,132},{46,73,116},{38,68,112},{35,62,105},{26,47,82},{19,39,68},{13,29,52},{8,18,34}};
 for(int z=0;z<=2350;z++){
 double shadow=1e6,prev=0;
 for(int i=0;i<W;i++){
 double x=i-W/2,d=abs(x),r=hypot(x,z);
 double u=x-.65*z*tanh(x/160)+.17*z+42*noise(x*.006+S,z*.002)*sat(z*.01);
 double elev=(d*grade[k]+z*.89)*(.86+.14*cos(atan2(x,z)*5+.3))*.93;
 double rough=fbm(S+u/124,z/145.,8,.565);
 double valleys=abs(fbm(S+u/77,z/104.,7,.555));
 double y=elev+(rough*64+valleys*44-10)*sat(.035*r)*sat(.24+sqrt(r/510));
 y=max(y,.25*r);
 double dx=y-prev;prev=y;
 double sun=sat((shadow+1-y)*.35)*sat(.68-dx*.48);
 shadow=min(shadow+.68,y);
 int line=min(H,int(y));
 if(line>=H&&(z==0||top[i]>=H-1)){top[i]=H;continue;}line=min(line,H-1);
 double frost=sat(1.64-y/310+rough*.35-abs(dx)*.31+.25*rnd(i,z));
 double mist=sat((y-135)/440.0);
 double light=sat(.98-k*.151);
 C snow=blend({167,196,236},{255,201,153},sun*1.8);
 C rock=blend(base[k],{252,167,117},sun*.88);
 C face=blend(rock,snow,frost);
 face=blend(base[k],face,light*(1-mist*.96));
 face=blend(face,{135,168,212},mist*.28*light);
 face=face*(1+(.045*rnd(i,z)-.1*rough)*(.3+light));
 for(int b=z?top[i]:line;b<=line;b++)img.put(i,b,face);
 top[i]=line;
 }}
 for(int x=0;x<W;x++)for(int y=findAlpha(img,x);y<H;y++)if(!img.pixels[(y*W+x)*4+3])img.put(x,y,base[k]);img.save(to_string(k),k<4?82:73);
 FILE *file=fopen(("src/"+to_string(k)+".tmp").c_str(),"w");
 for(int i=0;i<W;i+=5)fprintf(file,"%d%s",findAlpha(img,i),i+5<W?",":"");
 fclose(file);
}
int main(){
 #pragma omp parallel for schedule(dynamic)
 for(int k=0;k<=10;k++){if(k==10)sky();else peak(k);}
 FILE* out=fopen("src/ridges.json","w");fputs("[",out);
 for(int k=0;k<10;k++){string name="src/"+to_string(k)+".tmp";FILE*f=fopen(name.c_str(),"r");fputs("[",out);int c;while((c=fgetc(f))!=EOF)fputc(c,out);fputs(k==9?"]]":"],",out);fclose(f);remove(name.c_str());}fclose(out);
}

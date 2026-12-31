/* Unit test for native/portable_host.c, linked unmodified with the actual
   Microsoft x64 ABI host object using a simulated Windows filesystem. */
#include <stdio.h>
#include <stdlib.h>
#include <string.h>
#include <assert.h>
typedef unsigned short W;
typedef unsigned int U;
typedef unsigned long long Z;
typedef void *H;
typedef struct { U cb; unsigned char reserved[100]; } START;
typedef struct { H process, thread; U pid, tid; } PROCESS;
#define MS __attribute__((ms_abi))
extern void MS start(void);
static int mode=0,shell=0,ran=0;
static W *copy(W *dst,const W *src){W *d=dst;while((*d++=*src++));return dst;}
static U length(const W* src){U n=0;while(src[n])n++;return n;}
static int eq(const W*a,const W*b){while(*a&&*a==*b){++a;++b;}return *a==*b;}
U MS GetModuleFileNameW(H h,W *s,U n){return length(copy(s,L"C:\\Family Photos\\GrowingUp.exe"));}
U MS GetFileAttributesW(const W *s){
    int ok=(mode==2||shell)&&(eq(s,L"D:\\Users\\A B\\GrowingUp\\AudioV1\\ready-v3")||
        eq(s,L"D:\\Users\\A B\\GrowingUp\\AudioV1\\app\\main.js")||
        eq(s,L"D:\\Users\\A B\\GrowingUp\\AudioV1\\node-v24.14.0-win-x64\\node.exe"));
    return ok?32:0xffffffff;
}
U MS GetEnvironmentVariableW(const W *name,W*s,U n){assert(eq(name,L"LOCALAPPDATA"));return length(copy(s,L"D:\\Users\\A B"));}
U MS SetEnvironmentVariableW(const W*a,const W*b){assert(eq(a,L"GU_PROGRAM")&&eq(b,L"C:\\Family Photos\\GrowingUp.exe"));return 1;}
U MS GetSystemDirectoryW(W*s,U n){return length(copy(s,L"C:\\Windows\\system32"));}
W* MS GetCommandLineW(void){return L"\"C:\\Family Photos\\GrowingUp.exe\" --threads 4 \"E:\\Family 👧 photos\"";}
H MS GetProcessHeap(void){return (H)1;}
H MS HeapAlloc(H h,U f,Z n){return calloc(1,n);}
U MS CreateProcessW(const W *file,W *cmd,H a,H b,U c,U d,H e,const W *s,START *st,PROCESS *pi){
    assert(st->cb==104); assert(!st->reserved[56]);
    if(eq(file,L"C:\\Windows\\system32\\WindowsPowerShell\\v1.0\\powershell.exe")){
        assert(!mode&&!shell&&length(cmd)>1800);
        shell++;
    } else {
        assert(GetFileAttributesW(file)==32);
        const W *expected=L"\"D:\\Users\\A B\\GrowingUp\\AudioV1\\node-v24.14.0-win-x64\\node.exe\" \"D:\\Users\\A B\\GrowingUp\\AudioV1\\app\\main.js\" --threads 4 \"E:\\Family 👧 photos\"";
        assert(eq(cmd,expected));
        ran++;
    }
    pi->process=(H)4; pi->thread=(H)5;return 1;
}
U MS WaitForSingleObject(H h,U f){assert(h==(H)4);return 0;}
U MS GetExitCodeProcess(H h,U *v){*v=0;return 1;}
U MS CloseHandle(H h){return 1;}
H MS GetStdHandle(U n){return NULL;}
U MS WriteConsoleW(H h,const W*s,U n,U*k,H e){abort();}
U MS ReadConsoleW(H h,W*s,U n,U*k,H e){abort();}
void MS ExitProcess(U code){assert(code==0&&ran==1&&shell==(!mode));printf("Host scenario %d passed, including UTF-16 path and CLI arguments\n",mode);exit(0);}
int main(int argc,char **argv){mode=atoi(argv[1]);start();}

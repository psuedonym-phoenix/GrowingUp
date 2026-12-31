/* Windows x64 host for offline builds made with GCC and GNU binutils.
   Equivalent to application.rs. Paths and arguments stay in UTF-16.
   Uses only documented Kernel32 APIs. No installer or runtime in the EXE. */
typedef unsigned short W;
typedef unsigned int U;
typedef unsigned long long Z;
typedef void *H;
typedef struct { U cb; unsigned char reserved[100]; } START;
typedef struct { H process, thread; U pid, tid; } PROCESS;
extern U GetModuleFileNameW(H,W*,U);
extern U GetFileAttributesW(const W*);
extern U GetEnvironmentVariableW(const W*,W*,U);
extern U GetSystemDirectoryW(W*,U);
extern W *GetCommandLineW(void);
extern H GetProcessHeap(void);
extern H HeapAlloc(H,U,Z);
extern U CreateProcessW(const W*,W*,H,H,U,U,H,const W*,START*,PROCESS*);
extern U WaitForSingleObject(H,U);
extern U GetExitCodeProcess(H,U*);
extern U CloseHandle(H);
extern H GetStdHandle(U);
extern U WriteConsoleW(H,const W*,U,U*,H);
extern U ReadConsoleW(H,W*,U,U*,H);
extern void ExitProcess(U) __attribute__((noreturn));
#include "setup.h"
#define CAP 32767
static U length(const W *s) {
    U i=0;
    while(s[i]) ++i;
    return i;
}
static void fail(void) {
    const W *msg=L"\r\nGrowing Up stopped. Check the message above. See the included guide for setup.\r\nPress Enter to close.\r\n";
    W line[2]; U n;
    WriteConsoleW(GetStdHandle(-12),msg,length(msg),&n,0);
    ReadConsoleW(GetStdHandle(-10),line,2,&n,0);
    ExitProcess(1);
}
static void append(W *dst,const W *src) {
    U i=length(dst);
    while(*src) {
        if(i>=CAP-1) fail();
        dst[i++]=*src++;
    }
    dst[i]=0;
}
static U file(W *dst,U base,const W *suffix) {
    dst[base]=0; append(dst,suffix);
    U attr=GetFileAttributesW(dst);
    return attr!=0xffffffff && !(attr&16);
}
static void run(const W *app,W *cmd) {
    START si __attribute__((aligned(8)))={0};
    PROCESS pi;
    U code=1;
    si.cb=sizeof si;
    if(!CreateProcessW(app,cmd,0,0,0,0,0,0,&si,&pi)) fail();
    CloseHandle(pi.thread);
    if(WaitForSingleObject(pi.process,0xffffffff)!=0) fail();
    if(!GetExitCodeProcess(pi.process,&code)) fail();
    CloseHandle(pi.process);
    if(code) fail();
}
static void quote(W *cmd,const W *path) {
    append(cmd,L"\""); append(cmd,path); append(cmd,L"\"");
}
extern U SetEnvironmentVariableW(const W*,const W*);
void start(void) {
    W *exe=HeapAlloc(GetProcessHeap(),8,5*CAP*sizeof(W));
    if(!exe) fail();
    W *node=exe+CAP,*cmd=node+CAP,*shell=cmd+CAP,*script=shell+CAP;
    U n=GetModuleFileNameW(0,exe,CAP);
    if(!n||n>=CAP||!SetEnvironmentVariableW(L"GU_PROGRAM",exe)) fail();
    n=GetEnvironmentVariableW(L"LOCALAPPDATA",node,CAP);
    if(!n||n>=CAP) fail();
    append(node,L"\\GrowingUp\\AudioV1\\");
    n=length(node);
    append(script,node);
    append(script,L"app\\main.js");
    if(!file(node,n,L"ready-v3") || !file(node,n,L"app\\main.js") ||
       !file(node,n,L"node-v24.14.0-win-x64\\node.exe")) {
        U size=GetSystemDirectoryW(shell,CAP);
        if(!size||size>=CAP) fail();
        append(shell,L"\\WindowsPowerShell\\v1.0\\powershell.exe");
        quote(cmd,shell);
        append(cmd,L" -NoProfile -NoLogo -NonInteractive -Command \"");
        append(cmd,first_run);
        append(cmd,L"\"");
        run(shell,cmd);
        if(!file(node,n,L"node-v24.14.0-win-x64\\node.exe")) fail();
    }
    W *arg=GetCommandLineW();
    U in_quotes=0;
    while(*arg && (in_quotes || (*arg!=' ' && *arg!='\t'))) {
        if(*arg=='"') in_quotes=!in_quotes;
        ++arg;
    }
    cmd[0]=0;
    quote(cmd,node);
    append(cmd,L" ");
    quote(cmd,script);
    append(cmd,arg);
    run(node,cmd);
    ExitProcess(0);
}

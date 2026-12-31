/* Exercise the exact GCC Microsoft x64 calling convention object before PE link. */
#include <assert.h>
#include <stdio.h>
#define MS __attribute__((ms_abi))
extern int MS gu_months(int,int);
extern int MS gu_match(const double *,const double *,int,int,int,double *,double,double);
extern void MS gu_path(const double *,const int *,int,double *,int *,int *);
int main(void) {
    assert(gu_months(20240229,20250228)==12);
    assert(gu_months(20240131,20240130)==-1);
    double rows[]={0,1, 0.8,0.6}, ref[]={1,0}, scores[2];
    assert(gu_match(rows,ref,2,1,2,scores,.48,.08)==1 && scores[1]==.8);
    rows[0]=.76;
    assert(gu_match(rows,ref,2,1,2,scores,.48,.08)==-1);
    double data[]={88,1,0,0,0,0, 90,1,.24,0,0,0, 92,1,0,0,0,0, 80,1,.34,0,0,0};
    int offs[]={0,2,4},links[4],result[2];
    double values[4];
    gu_path(data,offs,2,values,links,result);
    assert(result[0]==0&&result[1]==2);
    puts("Microsoft x64 ABI passed for date, face and timeline calculations");
    return 0;
}

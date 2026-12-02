package uz.oylikplus.connectedtest;
public final class NativeStyleCheck {
 static void check(boolean ok,String what){if(!ok)throw new AssertionError(what);}
 static double linear(double v){return v<=0.04045?v/12.92:Math.pow((v+0.055)/1.055,2.4);}
 static double lum(int c){return .2126*linear((c>>16&255)/255.0)+.7152*linear((c>>8&255)/255.0)+.0722*linear((c&255)/255.0);}
 static double contrast(int a,int b){double x=lum(a),y=lum(b);return (Math.max(x,y)+.05)/(Math.min(x,y)+.05);}
 public static void main(String[] args){
 for(boolean dark:new boolean[]{false,true})for(int bg:new int[]{NativeStyle.background(dark),NativeStyle.surface(dark)})for(int fg:new int[]{NativeStyle.ink(dark),NativeStyle.muted(dark),NativeStyle.accent(dark)})check(contrast(fg,bg)>=4.5,"contrast");
 check(contrast(0xffffffff,NativeStyle.CARD)>=4.5,"card contrast");
 check(NativeStyle.tab("ledger").equals("budget"),"ledger tab");check(NativeStyle.tab("protection").equals("budget"),"protection tab");check(NativeStyle.tab("payment-history").equals("payments"),"payment tab");check(NativeStyle.tab("pin-change").equals("profile"),"pin tab");check(NativeStyle.tab("home").equals("home"),"home tab");
 System.out.println("PASS native palette contrast and tab grouping");
 }
}

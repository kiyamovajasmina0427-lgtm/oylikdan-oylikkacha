package uz.oylikplus.connectedtest;
/** UI tokens and tab grouping; no Android runtime dependency. */
final class NativeStyle {
 static final int CARD=0xff17449a;
 static int ink(boolean d){return d?0xffedf5f0:0xff08234d;}
 static int accent(boolean d){return d?0xffa5c8ff:0xff17449a;}
 static int background(boolean d){return d?0xff101b30:0xfff5f7fa;}
 static int muted(boolean d){return d?0xffb1c7bd:0xff44566e;}
 static int surface(boolean d){return d?0xff192841:0xffffffff;}
 static int line(boolean d){return d?0xff3b506d:0xffd9e4ef;}
 static String tab(String screen){
 switch(screen){
 case "payments":case "cards":case "card-add":case "transfer":case "service-pay":case "payment-history":return "payments";
 case "profile":case "identity-profile":case "security-center":case "pin-change":case "settings":case "support":case "privacy":case "terms":return "profile";
 case "budget":case "ledger":case "income":case "calendar":case "goals":case "forecast":case "analytics":case "simulator":case "assistant":case "family":case "debt":case "contribution":case "protection":case "student-consent":case "help":case "education":case "tools":return "budget";
 default:return "home";
 }
 }
}

package uz.oylikplus.connectedtest;
/** UI tokens and tab grouping; no Android runtime dependency. */
final class NativeStyle {
 static final int CARD=0xff065f46;
 static int ink(boolean d){return d?0xffedf5f0:0xff112b29;}
 static int accent(boolean d){return d?0xff86e2bc:0xff065f46;}
 static int background(boolean d){return d?0xff101b18:0xfff5f8f7;}
 static int muted(boolean d){return d?0xffb1c7bd:0xff405b57;}
 static int surface(boolean d){return d?0xff192923:0xffffffff;}
 static int line(boolean d){return d?0xff3b554a:0xffdce7e1;}
 static String tab(String screen){
 switch(screen){
 case "payments":case "cards":case "card-add":case "transfer":case "service-pay":case "payment-history":return "payments";
 case "profile":case "identity-profile":case "security-center":case "pin-change":case "settings":case "support":case "privacy":case "terms":return "profile";
 case "budget":case "ledger":case "income":case "calendar":case "goals":case "forecast":case "analytics":case "simulator":case "assistant":case "family":case "debt":case "contribution":case "protection":case "help":case "education":case "tools":return "budget";
 default:return "home";
 }
 }
}

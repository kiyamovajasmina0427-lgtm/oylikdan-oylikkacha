package uz.oylikplus.connectedtest;

import android.app.Activity;
import android.os.Bundle;
import android.os.CancellationSignal;
import android.hardware.biometrics.BiometricManager;
import android.hardware.biometrics.BiometricPrompt;
import android.content.Context;
import android.graphics.Color;
import android.graphics.Typeface;
import android.graphics.drawable.GradientDrawable;
import android.text.InputType;
import android.view.*;
import android.view.inputmethod.InputMethodManager;
import android.widget.*;
import org.json.*;
import java.time.LocalDate;
import java.util.Locale;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;

/** Native Views, not WebView. Only the disposable loopback backend is permitted. */
public final class MainActivity extends Activity {
 private int INK,GREEN,BG,MUTED,SURFACE,LINE,ACCENT,CARD;
 private boolean dark=false;
 private void palette(){dark=getPreferences(MODE_PRIVATE).getBoolean("dark_mode",false);INK=NativeStyle.ink(dark);GREEN=NativeStyle.accent(dark);BG=NativeStyle.background(dark);MUTED=NativeStyle.muted(dark);SURFACE=NativeStyle.surface(dark);LINE=NativeStyle.line(dark);ACCENT=NativeStyle.accent(dark);CARD=NativeStyle.CARD;}
 private Api api;
 private boolean startupReady=false;
 private final ExecutorService worker=Executors.newSingleThreadExecutor();
 private LinearLayout root,body,bar;
 private TextView status;
 private volatile String workspace="";
 private String screen="login";
 private volatile JSONObject finance;
 private String workspaceType="PERSONAL";
 private boolean studentProfile=false;
 private JSONArray availableWorkspaces=new JSONArray();
 private boolean isStudent(){return studentProfile&&"PERSONAL".equals(workspaceType);}
 private boolean workspaceOwner(){return finance!=null&&"OWNER".equals(finance.optString("role"));}
 private String profileLabel(){return "FAMILY".equals(workspaceType)?(workspaceOwner()?"Oila · Administrator":"Oila · A’zo"):isStudent()?"Student · Sinov profili":"Shaxsiy";}
 private String accountName="",accountEmail="";
 private JSONObject policy;
 private boolean demoCardAdded=false;
 private final java.util.ArrayList<String> demoReceipts=new java.util.ArrayList<>();
 private boolean busy=false;
 private final SessionPin pin=new SessionPin();
 private final SessionBiometric biometric=new SessionBiometric();
 private long lockEpoch=0;
 private boolean foreground=false,locked=true,biometricEnabled=false;
 private CancellationSignal biometricSignal;
 private android.app.AlertDialog confirmation;
 private String resumeScreen="home";
 private boolean demoIdentityReviewed=false,demoPhoneReviewed=false;
 interface Work { void run() throws Exception; }
 @Override public void onCreate(Bundle state){
  super.onCreate(state);
  // Apply protection before constructing any screen or enabling authenticated actions.
  try {
   getWindow().addFlags(WindowManager.LayoutParams.FLAG_SECURE);
   if(android.os.Build.VERSION.SDK_INT>=31)getWindow().setHideOverlayWindows(true);
  } catch(RuntimeException|LinkageError e){startupBlocked("SEC-01",e);return;}
  try {
   palette();
   getWindow().setDecorFitsSystemWindows(false);
   configureSystemBars();
   api=new Api();
   pin.clear();biometric.clear();
   showWelcome();startupReady=true;
  } catch(RuntimeException|LinkageError e){startupBlocked("UI-01",e);}
 }
 private void startupBlocked(String code,Throwable failure){
  startupReady=false;locked=true;foreground=false;
  // Never display stack traces, credentials, account state or financial data.
  // The fixed diagnostic code is displayed only on the local error screen; no log output.
  LinearLayout safe=new LinearLayout(this);safe.setOrientation(LinearLayout.VERTICAL);
  int padding=dp(24);safe.setPadding(padding,padding,padding,padding);
  safe.setGravity(Gravity.CENTER_VERTICAL);safe.setBackgroundColor(Color.WHITE);
  safe.setFitsSystemWindows(true);
  TextView message=new TextView(this);message.setTextColor(Color.BLACK);message.setTextSize(16);
  message.setText("Ilova xavfsiz ishga tushmadi. Qayta urinib ko‘ring. Yordam uchun kod: "+code+" / Android API "+android.os.Build.VERSION.SDK_INT);
  safe.addView(message,new LinearLayout.LayoutParams(-1,-2));
  Button retry=new Button(this);retry.setText("Qayta urinish");retry.setFilterTouchesWhenObscured(true);retry.setOnClickListener(v->recreate());
  safe.addView(retry,new LinearLayout.LayoutParams(-1,-2));
  setContentView(safe);
 }
 private void configureSystemBars(){
  // Cosmetic framework differences must not prevent launch.
  try{getWindow().setStatusBarColor(Color.TRANSPARENT);getWindow().setNavigationBarColor(Color.TRANSPARENT);}catch(RuntimeException|LinkageError ignored){}
  updateBars();
 }
 @Override protected void onResume(){super.onResume();if(!startupReady)return;foreground=true;if(!workspace.isEmpty()&&finance!=null&&locked&&biometricSignal==null)showGate();}
 @Override protected void onPause(){foreground=false;lockEpoch++;if(confirmation!=null){confirmation.dismiss();confirmation=null;}if(biometricSignal==null&&!workspace.isEmpty()&&finance!=null){if(!locked)resumeScreen=screen;locked=true;showGate();}super.onPause();}
 @Override protected void onStop(){foreground=false;lockEpoch++;locked=true;cancelBiometric();if(!workspace.isEmpty()&&finance!=null){resumeScreen=screen.equals("lock")||screen.equals("pin-setup")?resumeScreen:screen;showGate();}super.onStop();}
 private void updateBars(){try{WindowInsetsController c=getWindow().getInsetsController();int flags=WindowInsetsController.APPEARANCE_LIGHT_STATUS_BARS|WindowInsetsController.APPEARANCE_LIGHT_NAVIGATION_BARS;if(c!=null)c.setSystemBarsAppearance(dark?0:flags,flags);}catch(RuntimeException|LinkageError ignored){/* Cosmetic only; security flags remain active. */}}
 private int dp(float n){return Math.round(n*getResources().getDisplayMetrics().density);}
 private GradientDrawable shape(int color,int radius){GradientDrawable d=new GradientDrawable();d.setColor(color);d.setCornerRadius(dp(radius));return d;}
 private GradientDrawable outlined(int color,int radius){GradientDrawable d=shape(color,radius);d.setStroke(dp(1),LINE);return d;}
 private android.graphics.drawable.Drawable ripple(int color,boolean primary){return new android.graphics.drawable.RippleDrawable(android.content.res.ColorStateList.valueOf(dark?0x33ffffff:0x22112b29),primary?shape(color,14):outlined(color,14),null);}
 private TextView text(String s,int size,int color,boolean bold){TextView v=new TextView(this);v.setText(s);v.setTextSize(size);v.setTextColor(color);if(bold)v.setTypeface(null,Typeface.BOLD);return v;}
 private void add(LinearLayout parent,View v,int bottom){LinearLayout.LayoutParams p=new LinearLayout.LayoutParams(-1,-2);p.bottomMargin=dp(bottom);parent.addView(v,p);}
 private Button button(String label, Runnable action, boolean primary){Button b=new Button(this);b.setText(label);b.setAllCaps(false);b.setTextSize(14);b.setTypeface(null,Typeface.BOLD);b.setMinHeight(dp(48));b.setMinimumHeight(dp(48));b.setPadding(dp(12),dp(10),dp(12),dp(10));b.setTextColor(primary?Color.WHITE:INK);b.setBackground(ripple(primary?CARD:SURFACE,primary));b.setStateListAnimator(null);b.setFilterTouchesWhenObscured(true);b.setOnClickListener(v->{if(!busy&&foreground){hideKeyboard();action.run();}});return b;}
 private void base(String title,boolean signedIn){
  getWindow().addFlags(WindowManager.LayoutParams.FLAG_SECURE);updateBars();bar=null;
  root=new LinearLayout(this);root.setOrientation(LinearLayout.VERTICAL);root.setBackgroundColor(BG);root.setFocusableInTouchMode(true);
  root.setOnApplyWindowInsetsListener((v,i)->{android.graphics.Insets bars=i.getInsets(WindowInsets.Type.systemBars()|WindowInsets.Type.displayCutout());android.graphics.Insets ime=i.getInsets(WindowInsets.Type.ime());v.setPadding(bars.left,bars.top,bars.right,Math.max(bars.bottom,ime.bottom));if(bar!=null)bar.setVisibility(i.isVisible(WindowInsets.Type.ime())?View.GONE:View.VISIBLE);return WindowInsets.CONSUMED;});
  setContentView(root);root.requestApplyInsets();
  LinearLayout header=new LinearLayout(this);header.setOrientation(LinearLayout.VERTICAL);header.setPadding(dp(20),dp(12),dp(20),dp(10));
  LinearLayout brand=new LinearLayout(this);brand.setGravity(Gravity.CENTER_VERTICAL);android.widget.ImageView logo=new android.widget.ImageView(this);logo.setImageResource(R.drawable.ic_test_app);logo.setImportantForAccessibility(View.IMPORTANT_FOR_ACCESSIBILITY_NO);LinearLayout.LayoutParams logoParams=new LinearLayout.LayoutParams(dp(32),dp(32));logoParams.rightMargin=dp(9);brand.addView(logo,logoParams);TextView mark=text("Fintak",15,ACCENT,true);brand.addView(mark,new LinearLayout.LayoutParams(0,-2,1));TextView mode=text("SINOV",10,MUTED,true);mode.setPadding(dp(9),dp(4),dp(9),dp(4));mode.setBackground(outlined(SURFACE,20));brand.addView(mode);add(header,brand,10);add(header,text(title,25,INK,true),0);root.addView(header);
  ScrollView scroll=new ScrollView(this);scroll.setFillViewport(true);scroll.setClipToPadding(false);scroll.setVerticalScrollBarEnabled(false);body=new LinearLayout(this);body.setOrientation(LinearLayout.VERTICAL);body.setPadding(dp(20),dp(4),dp(20),dp(20));scroll.addView(body);root.addView(scroll,new LinearLayout.LayoutParams(-1,0,1));
  status=text("",14,INK,false);status.setPadding(dp(12),dp(10),dp(12),dp(10));status.setBackground(outlined(SURFACE,12));status.setAccessibilityLiveRegion(View.ACCESSIBILITY_LIVE_REGION_POLITE);status.setVisibility(View.GONE);status.addTextChangedListener(new android.text.TextWatcher(){public void beforeTextChanged(CharSequence t,int a,int c,int f){}public void onTextChanged(CharSequence t,int a,int b,int c){status.setVisibility(t.length()==0?View.GONE:View.VISIBLE);}public void afterTextChanged(android.text.Editable e){}});add(body,status,8);
  if(signedIn){bar=new LinearLayout(this);bar.setPadding(dp(8),dp(6),dp(8),dp(6));bar.setBackgroundColor(SURFACE);View separator=new View(this);separator.setBackgroundColor(LINE);root.addView(separator,new LinearLayout.LayoutParams(-1,dp(1)));root.addView(bar);nav("Asosiy","home",R.drawable.ic_home);nav("Budjet","budget",R.drawable.ic_budget);nav("To‘lovlar","payments",R.drawable.ic_payments);nav("Profil","profile",R.drawable.ic_profile);}
 root.requestFocus();root.requestApplyInsets();
 }
 private void nav(String label,String target,int icon){boolean active=NativeStyle.tab(screen).equals(target);Button b=button(label,()->show(target),false);b.setTextSize(11);b.setGravity(Gravity.CENTER);b.setTypeface(null,active?Typeface.BOLD:Typeface.NORMAL);b.setTextColor(active?ACCENT:MUTED);b.setBackground(active?shape(dark?0xff203a33:0xffe0f2ea,14):shape(SURFACE,14));android.graphics.drawable.Drawable d=getDrawable(icon).mutate();d.setTint(active?ACCENT:MUTED);d.setBounds(0,0,dp(22),dp(22));b.setCompoundDrawables(null,d,null,null);b.setCompoundDrawablePadding(dp(3));b.setPadding(dp(2),dp(6),dp(2),dp(6));b.setSelected(active);b.setContentDescription(label);LinearLayout.LayoutParams p=new LinearLayout.LayoutParams(0,-2,1);p.setMargins(dp(2),0,dp(2),0);bar.addView(b,p);}
 private EditText field(String label,String value,int type){add(body,text(label,13,INK,true),3);EditText v=new EditText(this);v.setSingleLine(true);v.setTextSize(16);v.setTextColor(INK);v.setHintTextColor(MUTED);v.setBackground(outlined(SURFACE,12));v.setBackgroundTintList(null);v.setPadding(dp(14),dp(10),dp(14),dp(10));v.setMinHeight(dp(48));v.setInputType(type);v.setTextColor(INK);v.setHintTextColor(MUTED);v.setContentDescription(label);v.setImportantForAutofill(View.IMPORTANT_FOR_AUTOFILL_NO);v.setFilterTouchesWhenObscured(true);v.setSaveEnabled(false);v.setText(value);add(body,v,12);return v;}
 private static String value(EditText v){return v.getText().toString().trim();}
 private static JSONObject json(Object... kv)throws JSONException{JSONObject j=new JSONObject();for(int i=0;i<kv.length;i+=2)j.put((String)kv[i],kv[i+1]);return j;}
 private void hideKeyboard(){View v=getCurrentFocus();if(v!=null){((InputMethodManager)getSystemService(Context.INPUT_METHOD_SERVICE)).hideSoftInputFromWindow(v.getWindowToken(),0);v.clearFocus();}}
 private void run(Work task,Runnable success){if(busy)return;busy=true;hideKeyboard();status.setText("Server bilan bog‘lanmoqda…");worker.execute(()->{try{task.run();runOnUiThread(()->{busy=false;if(!isFinishing()&&!isDestroyed())success.run();});}catch(Exception e){int code=e instanceof Api.Failure?((Api.Failure)e).status:0;runOnUiThread(()->{busy=false;if(isFinishing()||isDestroyed())return;if(code==401&&(!workspace.isEmpty()||!accountEmail.isEmpty())){api.clear();workspace="";finance=null;showAuth(false);status.setText("Sessiya tugadi. Qayta kiring.");}else {if(locked&&!workspace.isEmpty()&&finance!=null)showGate();status.setText(code==425?"Oldingi moliyaviy so‘rov natijasi noma’lum. Aynan o‘sha so‘rovni takrorlang yoki server balansini tekshiring.":code==429?"Juda ko‘p urinish. Keyinroq urinib ko‘ring.":code==0?"Serverga ulanib bo‘lmadi yoki javob yaroqsiz.":"So‘rov rad etildi. Ma’lumotlarni tekshiring.");}});}});}
 private void showIdentityOptions(){
  demoIdentityReviewed=false;demoPhoneReviewed=false;screen="identity";base("Shaxsni tasdiqlash",false);
  add(body,text("1 / 4  ·  Shaxsni aniqlash",14,GREEN,true),12);
  add(body,text("OneID va MyID hozir ulanmagan. Haqiqiy identifikatsiya amalga oshirilmaydi.",14,MUTED,false),16);
  add(body,button("OneID orqali tasdiqlash",()->status.setText("OneID hali ulanmagan. Faqat demo ma’lumotlardan foydalaning."),true),10);
  add(body,button("MyID orqali tasdiqlash",()->status.setText("MyID hali ulanmagan. Kamera yoki biometrik ma’lumot olinmaydi."),false),10);
  add(body,button("Demo ma’lumotlar bilan davom etish",()->showPassport(),false),10);
  add(body,button("Kirish sahifasi",()->showAuth(false),false),0);
 }
 private void showPassport(){
  demoIdentityReviewed=false;demoPhoneReviewed=false;screen="passport";base("Pasport va shaxsiy ma’lumotlar",false);
  add(body,text("2 / 4  ·  Faqat sun’iy ma’lumotlar. Haqiqiy pasport yoki JSHSHIR kiritmang. Maydonlar serverga yuborilmaydi.",14,MUTED,false),12);
  EditText first=field("Ism","Demo",InputType.TYPE_CLASS_TEXT),last=field("Familiya","Sinov",InputType.TYPE_CLASS_TEXT),middle=field("Otasining ismi","Demo",InputType.TYPE_CLASS_TEXT);
  EditText passport=field("Pasport / ID karta seriya va raqami","DEMO00001",InputType.TYPE_CLASS_TEXT),pinfl=field("JSHSHIR (PINFL)","00000000000000",InputType.TYPE_CLASS_NUMBER),birth=field("Tug‘ilgan sana (YYYY-MM-DD)","2000-01-01",InputType.TYPE_CLASS_TEXT);
  add(body,button("Demo ma’lumotlarni davom ettirish",()->{
   if(!"Demo".equals(value(first))||!"Sinov".equals(value(last))||!"Demo".equals(value(middle))||!"DEMO00001".equals(value(passport))||!"00000000000000".equals(value(pinfl))||!"2000-01-01".equals(value(birth))){status.setText("Sinovda faqat ko‘rsatilgan sun’iy qiymatlarga ruxsat beriladi.");return;}
   demoIdentityReviewed=true;showPhone();
  },true),10);
  add(body,button("Ortga",()->showIdentityOptions(),false),0);
 }
 private void showPhone(){
  if(!demoIdentityReviewed){showIdentityOptions();return;}
  demoPhoneReviewed=false;screen="phone";base("Telefon va SMS kodi",false);
  add(body,text("3 / 4  ·  SMS xizmati ulanmagan. Faqat demo raqam va 000000 kodidan foydalaning.",14,MUTED,false),12);
  EditText phone=field("Telefon raqami","+998 00 000 00 00",InputType.TYPE_CLASS_PHONE),code=field("SMS tasdiqlash kodi","000000",InputType.TYPE_CLASS_NUMBER);
  add(body,button("SMS kod yuborish",()->status.setText("SMS provayder ulanmagan. Hech qanday SMS yuborilmadi."),false),10);
  add(body,button("Demo kodni tasdiqlash",()->{if(!"+998 00 000 00 00".equals(value(phone))||!"000000".equals(value(code))){status.setText("Faqat sun’iy demo raqam va kod ishlatiladi.");return;}demoPhoneReviewed=true;showAuth(true);},true),10);
  add(body,button("Ortga",()->showPassport(),false),0);
 }
 private void showAuth(boolean register){
  if(register&&(!demoIdentityReviewed||!demoPhoneReviewed)){showIdentityOptions();return;}
  if(!register){demoIdentityReviewed=false;demoPhoneReviewed=false;pin.clear();locked=true;disableBiometrics();accountName="";accountEmail="";studentProfile=false;availableWorkspaces=new JSONArray();policy=null;demoCardAdded=false;demoReceipts.clear();}screen=register?"register":"login";base(register?"Ro‘yxatdan o‘tish":"Tizimga kirish",false);
  add(body,text("Sinov serveri • faqat @example.test akkauntlari. Haqiqiy shaxsiy ma’lumot kiritmang.",14,MUTED,false),16);
  if(register)add(body,text("4 / 4  ·  Test akkaunti. Shaxs va telefon haqiqiy tasdiqlanmagan.",14,GREEN,true),12);
  EditText name=register?field("Ism","Demo Sinov",InputType.TYPE_CLASS_TEXT|InputType.TYPE_TEXT_FLAG_CAP_WORDS):null;
  EditText email=field("Test email","",InputType.TYPE_CLASS_TEXT|InputType.TYPE_TEXT_VARIATION_EMAIL_ADDRESS);
  EditText pass=field("Parol","",InputType.TYPE_CLASS_TEXT|InputType.TYPE_TEXT_VARIATION_PASSWORD);
  EditText again=register?field("Parolni takrorlang","",InputType.TYPE_CLASS_TEXT|InputType.TYPE_TEXT_VARIATION_PASSWORD):null;
  EditText invite=register&&Api.HOSTED?field("Sinov taklif kodi","",InputType.TYPE_CLASS_TEXT|InputType.TYPE_TEXT_VARIATION_PASSWORD):null;
  add(body,button(register?"Akkaunt yaratish":"Kirish",()->{
   String mail=value(email).toLowerCase(Locale.ROOT),pw=pass.getText().toString(),nm=name==null?"":value(name);
   if(!mail.matches("^[a-z0-9][a-z0-9._+-]{0,63}@example\\.test$")||pw.length()<15||pw.length()>64||(register&&(!nm.equals("Demo Sinov")||!pw.equals(again.getText().toString())))){status.setText("Test email va 15–64 belgili mos parol kiriting.");return;}
   final String inviteCode=invite==null?null:value(invite);if(invite!=null&&!inviteCode.matches("[a-f0-9]{64}")){status.setText("Operator bergan 64 belgili test kodini kiriting.");return;}
   pass.setText("");if(again!=null)again.setText("");if(invite!=null)invite.setText("");
   run(()->{api.clear();try{JSONObject r=api.request(register?"/api/auth/sign-up/email":"/api/auth/sign-in/email",register?json("name",nm,"email",mail,"password",pw):json("email",mail,"password",pw),inviteCode);if(r.optBoolean("twoFactorRedirect"))throw new Api.Failure(403);JSONObject session=api.request("/api/auth/get-session",null);if(!mail.equalsIgnoreCase(session.getJSONObject("user").getString("email")))throw new Api.Failure(401);accountEmail=mail;accountName=session.getJSONObject("user").optString("name","Demo");if(Api.HOSTED){policy=api.request("/api/legal",null);if(policy.optBoolean("accepted"))openPersonal();}else openPersonal();}catch(Exception e){workspace="";finance=null;api.clear();throw e;}},()->{demoIdentityReviewed=false;demoPhoneReviewed=false;locked=true;resumeScreen="home";if(Api.HOSTED&&workspace.isEmpty())showConsent();else showGate();});
  },true),10);
  add(body,button(register?"Kirish sahifasi":"Ro‘yxatdan o‘tish",()->{if(register)showAuth(false);else showIdentityOptions();},false),8);
  if(!register){add(body,button("Parolni unutdingizmi?",this::showRecovery,false),8);add(body,button("Xush kelibsiz sahifasi",this::showWelcome,false),0);}

 }

 private void readWorkspaces()throws Exception{JSONObject result=api.request("/api/workspaces",null);JSONArray list=result.getJSONArray("workspaces");studentProfile=result.optBoolean("student");availableWorkspaces=list;}
 private void openWorkspace(String id,String type)throws Exception{if(!"PERSONAL".equals(type)&&!"FAMILY".equals(type))throw new IllegalArgumentException();JSONObject next=api.request("/api/finance?workspace="+java.net.URLEncoder.encode(id,"UTF-8"),null);workspace=id;finance=next;workspaceType=type;}
 private void openPersonal()throws Exception{readWorkspaces();JSONObject selected=null;for(int i=0;i<availableWorkspaces.length();i++){JSONObject item=availableWorkspaces.getJSONObject(i);if(selected==null||"PERSONAL".equals(item.optString("type")))selected=item;if("PERSONAL".equals(item.optString("type")))break;}if(selected!=null){openWorkspace(selected.getString("id"),selected.getString("type"));return;}String id=api.request("/api/workspaces",json("type","PERSONAL")).getString("id");openWorkspace(id,"PERSONAL");readWorkspaces();}
 private void showConsent(){
  screen="consent";base("Sinov shartlari va maxfiylik",false);
  if(policy==null||!policy.optString("termsHash").matches("[a-f0-9]{64}")||!policy.optString("privacyHash").matches("[a-f0-9]{64}")||policy.optString("version").isEmpty()){add(body,text("Hujjatlar olinmadi. Qayta kiring.",16,MUTED,false),12);add(body,button("Chiqish",this::signOut,true),0);return;}
  JSONArray docs=policy.optJSONArray("documents");boolean terms=false,privacy=false;
  if(docs!=null&&docs.length()==2)for(int i=0;i<docs.length();i++){JSONObject doc=docs.optJSONObject(i);if(doc==null)continue;String kind=doc.optString("kind");if("terms".equals(kind))terms=true;if("privacy".equals(kind))privacy=true;add(body,text(doc.optString("title"),19,INK,true),8);add(body,text(doc.optString("intro"),14,MUTED,false),8);JSONArray sections=doc.optJSONArray("sections");if(sections!=null)for(int j=0;j<sections.length();j++){JSONArray part=sections.optJSONArray(j);if(part!=null&&part.length()==2){add(body,text(part.optString(0),15,INK,true),4);add(body,text(part.optString(1),14,INK,false),10);}}}
  if(!terms||!privacy){add(body,text("Ikkala hujjat ham olinishi kerak.",16,MUTED,false),12);add(body,button("Chiqish",this::signOut,true),0);return;}
  CheckBox accept=new CheckBox(this),ack=new CheckBox(this);accept.setText("Sinov shartlariga roziman");ack.setText("Maxfiylik eslatmasi bilan tanishdim");accept.setTextColor(INK);ack.setTextColor(INK);accept.setMinHeight(dp(48));ack.setMinHeight(dp(48));add(body,accept,8);add(body,ack,12);
  add(body,button("Tasdiqlash va davom etish",()->{if(!accept.isChecked()||!ack.isChecked()){status.setText("Ikkala tasdiq ham talab qilinadi.");return;}run(()->{JSONObject result=api.request("/api/legal",json("version",policy.getString("version"),"termsHash",policy.getString("termsHash"),"privacyHash",policy.getString("privacyHash"),"termsAccepted",true,"privacyAcknowledged",true));if(!result.optBoolean("accepted"))throw new Api.Failure(409);openPersonal();},()->{policy=null;locked=true;resumeScreen="home";showGate();});},true),12);
  add(body,button("Chiqish",this::signOut,false),0);
 }
 private void showWelcome(){
  screen="welcome";base("Moliyangiz nazoratda",false);android.widget.ImageView welcomeLogo=new android.widget.ImageView(this);welcomeLogo.setImageResource(R.drawable.ic_test_app);welcomeLogo.setImportantForAccessibility(View.IMPORTANT_FOR_ACCESSIBILITY_NO);LinearLayout.LayoutParams logoSize=new LinearLayout.LayoutParams(dp(92),dp(92));logoSize.gravity=Gravity.CENTER_HORIZONTAL;logoSize.bottomMargin=dp(20);body.addView(welcomeLogo,logoSize);
  add(body,text("Maoshdan maoshgacha reja, kunlik limit va moliyaviy xavfsizlik.",24,INK,true),16);
  add(body,text("Hakaton sinovi. Faqat sun’iy ma’lumotlardan foydalaning. Haqiqiy bank yoki identifikatsiya xizmatlari ulanmagan.",14,MUTED,false),16);
  add(body,button("Kirish",()->showAuth(false),true),10);
  add(body,button("Ro‘yxatdan o‘tish",this::showIdentityOptions,false),0);
 }
 private void showRecovery(){
  screen="recovery";base("Parolni tiklash",false);
  add(body,text("Parolni tiklash provayderi ulanmagan. Bu faqat interfeys; akkaunt paroli o‘zgarmaydi.",14,MUTED,false),12);
  EditText email=field("Test email","demo@example.test",InputType.TYPE_CLASS_TEXT|InputType.TYPE_TEXT_VARIATION_EMAIL_ADDRESS);
  add(body,button("Tiklash kodini yuborish",()->{if(!value(email).matches("^[a-z0-9._+-]+@example\\.test$")){status.setText("Faqat test email kiriting.");return;}status.setText("Xizmat ulanmagan. Kod yuborilmadi.");},false),12);
  EditText code=field("Tasdiqlash kodi","000000",InputType.TYPE_CLASS_NUMBER);
  code.setFilters(new android.text.InputFilter[]{new android.text.InputFilter.LengthFilter(6)});
  add(body,button("Kodni tasdiqlash",()->{if(!"000000".equals(value(code))){status.setText("Demo kod: 000000");return;}status.setText("Demo bosqich. Haqiqiy tasdiqlash yoki parolni almashtirish bajarilmadi.");},true),12);
  add(body,button("Kirishga qaytish",()->showAuth(false),false),0);
 }
 private void cancelBiometric(){if(biometricSignal!=null){CancellationSignal old=biometricSignal;biometricSignal=null;old.cancel();}}
 private boolean strongBiometrics(){try{BiometricManager manager=getSystemService(BiometricManager.class);return manager!=null&&manager.canAuthenticate(BiometricManager.Authenticators.BIOMETRIC_STRONG)==BiometricManager.BIOMETRIC_SUCCESS;}catch(RuntimeException|LinkageError unavailable){return false;}}
 private void showGate(){
  if(workspace.isEmpty()||finance==null){showAuth(false);return;}
  locked=true;
  if(!pin.ready()){
   screen="pin-setup";base("PIN kod o‘rnatish",false);
   add(body,text("6 xonali ilova kodi. Sinov sessiyasi uchun; ilova jarayoni tugasa qayta login talab qilinadi.",14,MUTED,false),12);
   EditText first=pinField("Yangi PIN"),again=pinField("PIN kodni takrorlang");
   add(body,button("PIN kodni saqlash",()->{
    String v=value(first),confirm=value(again);first.setText("");again.setText("");
    if(!validNewPin(v,confirm)){status.setText("Mos keladigan, taxmin qilish qiyin 6 xonali PIN kiriting.");return;}
    try{pin.enroll(v);unlockAfterServerCheck();}catch(Exception e){pin.clear();status.setText("Qurilma xavfsizlik kaliti yaratilmadi.");}
   },true),10);
  }else{
   screen="lock";base("Ilova qulflangan",false);
   add(body,text("Davom etish uchun PIN yoki yoqilgan tizim biometrikasidan foydalaning.",14,MUTED,false),12);
   EditText code=pinField("PIN kod");
   add(body,button("Qulfni ochish",()->{String v=value(code);code.setText("");try{if(pin.verify(v)){unlockAfterServerCheck();return;}if(pin.exhausted()){signOut();return;}status.setText("PIN noto‘g‘ri. Qolgan urinishlar: "+pin.remaining());}catch(Exception e){signOut();}},true),10);
   add(body,button("Barmoq izi / yuz orqali kirish",()->{if(biometricEnabled&&strongBiometrics())promptBiometric(false);else status.setText("Biometrik kirish yoqilmagan yoki qurilmada mavjud emas. PIN kiriting.");},false),10);
  }
  add(body,button("Akkauntdan chiqish",this::signOut,false),0);
 }
 private EditText pinField(String label){EditText v=field(label,"",InputType.TYPE_CLASS_NUMBER|InputType.TYPE_NUMBER_VARIATION_PASSWORD);v.setFilters(new android.text.InputFilter[]{new android.text.InputFilter.LengthFilter(6)});v.setImportantForAutofill(View.IMPORTANT_FOR_AUTOFILL_NO);return v;}
 private void disableBiometrics(){cancelBiometric();biometricEnabled=false;biometric.clear();}
 private void unlockAfterServerCheck(){if(!foreground||!locked||busy||!pin.ready())return;final long epoch=lockEpoch;run(this::refresh,()->{if(!foreground||epoch!=lockEpoch||!pin.ready()){showGate();return;}locked=false;show(resumeScreen);});}
 private void promptBiometric(boolean enroll){
  if(!foreground||!pin.ready()||!strongBiometrics()||(!enroll&&!locked)||(enroll&&locked))return;
  cancelBiometric();
  final SessionBiometric.Challenge challenge;try{challenge=biometric.begin(enroll);}catch(Exception e){disableBiometrics();status.setText("Biometrik kalit yaroqsiz. PIN orqali kiring va qayta sozlang.");return;}
  CancellationSignal signal=new CancellationSignal();biometricSignal=signal;
  BiometricPrompt prompt=new BiometricPrompt.Builder(this)
   .setTitle(enroll?"Biometrik kirishni yoqish":"Ilovani ochish")
   .setSubtitle("Qurilmangizdagi kuchli biometrika")
   .setAllowedAuthenticators(BiometricManager.Authenticators.BIOMETRIC_STRONG)
   .setNegativeButton("PIN kod",getMainExecutor(),(dialog,which)->{if(biometricSignal==signal){biometricSignal=null;if(enroll)disableBiometrics();}})
   .build();
  prompt.authenticate(new BiometricPrompt.CryptoObject(challenge.operation),signal,getMainExecutor(),new BiometricPrompt.AuthenticationCallback(){
   @Override public void onAuthenticationSucceeded(BiometricPrompt.AuthenticationResult result){
    if(biometricSignal!=signal||!foreground||workspace.isEmpty()||!pin.ready())return;
    biometricSignal=null;try{if(result.getCryptoObject()==null||!challenge.finish(result.getCryptoObject().getMac()))throw new SecurityException("Invalid biometric proof");if(enroll&&!locked){biometricEnabled=true;status.setText("Biometrik kirish yoqildi.");}else if(!enroll&&locked&&biometricEnabled){pin.resetFailures();unlockAfterServerCheck();}}catch(Exception e){disableBiometrics();status.setText("Biometrik tasdiq kaliti yaroqsiz. PIN kiriting.");}
   }
   @Override public void onAuthenticationError(int error,CharSequence message){if(biometricSignal==signal){biometricSignal=null;if(enroll)disableBiometrics();status.setText("Biometrik tasdiqlash bajarilmadi. PIN mavjud.");}}
  });
 }
 private void signOut(){
  if(busy)return;disableBiometrics();locked=true;lockEpoch++;pin.clear();workspace="";finance=null;
  showAuth(false);final boolean[] revoked={false};run(()->{try{JSONObject result=api.request("/api/auth/sign-out",json());revoked[0]=result.optBoolean("success",false);}catch(Exception ignored){}finally{api.clear();}},()->{showAuth(false);status.setText(revoked[0]?"Sessiya serverda va qurilmada yopildi.":"Lokal sessiya yopildi. Server sessiyasi bekor qilingani tasdiqlanmadi.");});
 }

 private String screenTitle(String target){switch(target){case "home":return "Moliyaviy nazorat";case "budget":return "Budjet rejasi";case "ledger":return "Tranzaksiyalar";case "tools":return "Vositalar";case "income":return "Daromadlar";case "calendar":return "Moliyaviy kalendar";case "goals":return "Jamg‘arma maqsadlari";case "forecast":return "Maoshgacha prognoz";case "analytics":return "Moliyaviy statistika";case "simulator":return "Xarid simulyatori";case "assistant":return "Moliyaviy yordamchi";case "family":return "Oilaviy moliya";case "debt":return "Qarz nazorati";case "contribution":return "Oilaviy hissa";case "protection":return "Student Protect";case "student-consent":return "Rozilik va maxfiylik";case "help":return "Moliyaviy yordam";case "education":return "Moliyaviy savodxonlik";case "payments":return "To‘lovlar";case "cards":return "Bank kartalari";case "card-add":return "Demo karta qo‘shish";case "transfer":return "Smart Transfer";case "service-pay":return "Smart Pay";case "payment-history":return "To‘lovlar tarixi";case "identity-profile":return "Shaxsiy ma’lumotlar";case "security-center":return "Xavfsizlik markazi";case "pin-change":return "PIN kodni o‘zgartirish";case "support":return "Texnik yordam";case "settings":return "Sozlamalar";case "privacy":return "Sinov maxfiyligi";case "terms":return "Sinov shartlari";default:return "Profil";}}
 private boolean validNewPin(String v,String confirm){if(!v.matches("[0-9]{6}")||!v.equals(confirm)||v.equals("123456")||v.equals("654321"))return false;for(int i=1;i<v.length();i++)if(v.charAt(i)!=v.charAt(0))return true;return false;}
 private void profileBack(){add(body,button("Profilga qaytish",()->show("profile"),false),0);}
 private String toMinor(String value,boolean zero){if(!value.matches("[0-9]{1,10}"))throw new IllegalArgumentException();long n=Long.parseLong(value);if(n>1000000000L||(!zero&&n==0))throw new IllegalArgumentException();return Long.toString(n*100);}
 private String minorMoney(String value){try{return new java.math.BigDecimal(new java.math.BigInteger(value),2).stripTrailingZeros().toPlainString()+" so‘m";}catch(Exception e){return "Ma’lumot yo‘q";}}
 private static final String[] CONSENT_SCOPES={"finance.summary.read","student.risk.read","student.notification.read","student.help.read"};
 private static final String[] CONSENT_LABELS={"Budjet xulosasi","Moliyaviy xavf","Himoya bildirishnomalari","Yordam so‘rovi xulosasi"};
 private String consentLabel(String scope){for(int i=0;i<CONSENT_SCOPES.length;i++)if(CONSENT_SCOPES[i].equals(scope))return CONSENT_LABELS[i];return "Noma’lum doira";}
 private void consentChange(JSONObject data){run(()->{api.request("/api/security",data);readWorkspaces();},()->{if(!foreground||locked){show("student-consent");return;}show("student-consent");loadStudentConsent();});}
 private void loadStudentConsent(){final JSONObject[] result={null};run(()->{result[0]=api.request("/api/security",null);},()->{if(!foreground||locked||!"student-consent".equals(screen))return;show("student-consent");renderStudentConsent(result[0]);});}
 private void renderStudentConsent(JSONObject data){
  String own=data.optString("userId");TextView testId=text("Sizning test ID: "+own,14,INK,false);testId.setTextIsSelectable(true);add(body,testId,10);
  JSONObject identity=data.optJSONObject("identity");
  if(identity==null){add(body,text("OneID/MyID haqiqiy xizmat emas. Faqat test rolini tanlang; bu rasmiy identifikatsiya hisoblanmaydi.",14,MUTED,false),8);
   add(body,button("Talaba (OneID DEMO)",()->confirmAction("Sun’iy talaba profilini yaratish?",()->consentChange(json("action","simulateIdentity","role","STUDENT","provider","ONEID"))),true),8);
   add(body,button("Yordamchi (MyID DEMO)",()->confirmAction("Sun’iy yordamchi profilini yaratish?",()->consentChange(json("action","simulateIdentity","role","SUPPORTER","provider","MYID"))),false),8);
  }else if("STUDENT".equals(identity.optString("role"))){
   EditText recipient=field("Yordamchining test ID si","",InputType.TYPE_CLASS_TEXT);
   Spinner scopes=new Spinner(this);scopes.setContentDescription("Rozilik doirasi");scopes.setAdapter(new ArrayAdapter<String>(this,android.R.layout.simple_spinner_dropdown_item,CONSENT_LABELS));add(body,scopes,8);
   add(body,button("Rozilik so‘rovini yuborish",()->{String id=value(recipient);if(id.isEmpty()||id.length()>128||own.equals(id)){status.setText("Yordamchi ID sini tekshiring.");return;}String scope=CONSENT_SCOPES[scopes.getSelectedItemPosition()];confirmAction("Faqat "+consentLabel(scope)+" doirasida yordamchiga rozilik so‘rovi yuborilsinmi?",()->consentChange(json("action","requestConsent","recipientId",id,"scope",scope)));},true),12);
  }
  JSONArray grants=data.optJSONArray("grants");if(grants==null||grants.length()==0){add(body,text("Roziliklar yo‘q.",14,MUTED,false),8);return;}
  for(int i=0;i<grants.length();i++){JSONObject g=grants.optJSONObject(i);if(g==null)continue;String id=g.optString("id"),scope=g.optString("scope"),state=g.optString("status"),subject=g.optString("subjectId");boolean recipient=own.equals(g.optString("recipientId")),active=g.optBoolean("effectiveActive");String label=consentLabel(scope);if(id.isEmpty())continue;
   add(body,text(label+" · "+(recipient?"Kiruvchi":"Chiquvchi")+" · "+(active?"Faol":"PENDING".equals(state)?"Kutilmoqda":"REVOKED".equals(state)?"Bekor qilingan":"Faol emas"),16,INK,true),6);add(body,text("Amal qilish muddati: "+g.optString("expiresAt"),12,MUTED,false),8);
   if(recipient&&"PENDING".equals(state))add(body,button("Qabul qilish",()->confirmAction(label+" roziligini qabul qilasizmi?",()->consentChange(json("action","acceptConsent","id",id))),true),6);
   if("PENDING".equals(state)||"ACTIVE".equals(state))add(body,button("Rozilikni bekor qilish",()->confirmAction("Ulashish huquqi bekor qilinsinmi?",()->consentChange(json("action","revokeConsent","id",id))),false),6);
   if(recipient&&active)add(body,button("Ruxsat etilgan xulosani ko‘rish",()->readStudentSummary(subject,scope),false),10);
  }
 }
 private void readStudentSummary(String subject,String scope){if(!java.util.Arrays.asList(CONSENT_SCOPES).contains(scope))return;status.setText("");final JSONObject[] result={null};run(()->{result[0]=api.request("/api/protection?subject="+java.net.URLEncoder.encode(subject,"UTF-8")+"&scope="+java.net.URLEncoder.encode(scope,"UTF-8"),null);},()->{if(!foreground||locked||!"student-consent".equals(screen))return;Object summary=result[0].opt("data");String label=consentLabel(scope);String out="Ma’lumot mavjud emas";if(summary instanceof JSONObject){JSONObject row=(JSONObject)summary;if("finance.summary.read".equals(scope))out="Balans: "+minorMoney(row.optString("balanceMinor"))+"\nKunlik limit: "+minorMoney(row.optString("dailyLimitMinor"));else if("student.risk.read".equals(scope))out="Xavf holati: "+row.optString("risk");}else if(summary instanceof JSONArray){JSONArray rows=(JSONArray)summary;StringBuilder b=new StringBuilder();for(int i=0;i<rows.length();i++){JSONObject row=rows.optJSONObject(i);if(row!=null)b.append("student.help.read".equals(scope)?row.optString("category")+" · "+minorMoney(row.optString("amountMinor")):row.optString("kind")).append(" · ").append(row.optString("createdAt")).append("\n");}out=b.length()==0?"Qaydlar yo‘q":b.toString();}status.setText(label+" (sun’iy test)\n"+out);});}
 private void answerLesson(String id,boolean answer){final JSONObject[] result={null};run(()->{result[0]=api.request("/api/protection",json("action","lesson","lessonId",id,"answer",answer));},()->{if(locked||!foreground){show("education");return;}status.setText(result[0].optBoolean("correct")?"To‘g‘ri. Natija saqlandi.":"Noto‘g‘ri. Darsni qayta o‘qing.");});}
 private void section(String title){add(body,text(title,17,INK,true),8);}
 private void metric(LinearLayout row,String label,String value){LinearLayout c=new LinearLayout(this);c.setOrientation(LinearLayout.VERTICAL);c.setPadding(dp(12),dp(10),dp(12),dp(10));c.setBackground(outlined(SURFACE,16));add(c,text(label,12,MUTED,false),5);add(c,text(value,17,INK,true),0);LinearLayout.LayoutParams lp=new LinearLayout.LayoutParams(0,-2,1);lp.setMargins(dp(3),0,dp(3),0);row.addView(c,lp);}
 private void routeGrid(String[] routes){
  int columns=getResources().getConfiguration().screenWidthDp<340||getResources().getConfiguration().fontScale>1.2f?1:2;
  for(int i=0;i<routes.length;i+=columns){LinearLayout row=new LinearLayout(this);row.setOrientation(LinearLayout.HORIZONTAL);for(int j=0;j<columns;j++){if(i+j>=routes.length){row.addView(new View(this),new LinearLayout.LayoutParams(0,1,1));continue;}String route=routes[i+j];String title=route.equals("tools")?"Moliyaviy vositalar":route.equals("budget")?"Budjetni sozlash":screenTitle(route);Button b=button(title,()->show(route),false);b.setGravity(Gravity.START|Gravity.CENTER_VERTICAL);b.setMinHeight(dp(64));LinearLayout.LayoutParams lp=new LinearLayout.LayoutParams(0,-1,1);lp.setMargins(dp(3),0,dp(3),0);row.addView(b,lp);}add(body,row,8);}
 }
 private void toolsBack(){add(body,button("Vositalarga qaytish",()->show("tools"),false),0);}
 private void confirmAction(String title,Runnable action){if(locked||!foreground||busy)return;if(confirmation!=null)confirmation.dismiss();confirmation=new android.app.AlertDialog.Builder(this).setMessage(title).setNegativeButton("Bekor qilish",null).setPositiveButton("Tasdiqlash",(d,w)->{if(!locked&&foreground&&!busy)action.run();}).create();confirmation.setOnDismissListener(d->confirmation=null);confirmation.show();confirmation.getWindow().addFlags(WindowManager.LayoutParams.FLAG_SECURE);confirmation.getButton(android.app.AlertDialog.BUTTON_POSITIVE).setFilterTouchesWhenObscured(true);}
 private void financeAction(String action,String id,String route){run(()->{api.request("/api/finance",json("workspace",workspace,"action",action,"id",id));refresh();},()->show(route));}
 private void switchWorkspace(String type){run(()->{String next=api.request("/api/workspaces",json("type",type)).getString("id");openWorkspace(next,type);readWorkspaces();},()->show("home"));}
 private void refresh()throws Exception{finance=api.request("/api/finance?workspace="+java.net.URLEncoder.encode(workspace,"UTF-8"),null);}
 private String money(long n){return String.format(Locale.US,"%,d",n).replace(',',' ')+" so‘m";}
 private void show(String target){if(workspace.isEmpty()||finance==null){showAuth(false);return;}if(locked||!foreground){resumeScreen=target;showGate();return;}screen=target;base(screenTitle(target),true);
  if(Api.HOSTED&&java.util.Arrays.asList("debt","protection","student-consent","help","education").contains(target)){add(body,text("Bu modul HTTPS qurilma sinovida hali ulanmagan. Lokal sinov versiyasida mavjud.",16,MUTED,false),12);toolsBack();return;}
  if(target.equals("home")){
   LinearLayout card=new LinearLayout(this);card.setOrientation(LinearLayout.VERTICAL);card.setPadding(dp(20),dp(18),dp(20),dp(18));card.setBackground(shape(CARD,22));add(card,text("Joriy balans",14,Color.WHITE,false),8);add(card,text(money(finance.optLong("balance")),32,Color.WHITE,true),8);JSONObject forecast=finance.optJSONObject("forecast");add(card,text(forecast==null?"Kunlik limit: reja kerak":"Kunlik limit: "+money(forecast.optLong("limit")),16,Color.WHITE,true),0);add(body,card,12);
   JSONObject profile=finance.optJSONObject("profile");LinearLayout metrics=new LinearLayout(this);metrics.setOrientation(LinearLayout.HORIZONTAL);
   metric(metrics,"Zaxira",profile==null?"Reja kerak":money(profile.optLong("reserve")));metric(metrics,isStudent()?"Daromadgacha":"Maoshgacha",forecast==null?"Reja kerak":forecast.optInt("days")+" kun");add(body,metrics,12);
   add(body,text("Moliyaviy muhit: "+profileLabel(),13,MUTED,true),8);
   if(isStudent()){section("Talabalik budjeti");routeGrid(new String[]{"income","goals","protection","education"});}else if("FAMILY".equals(workspaceType)){section("Oilaviy budjet");routeGrid(new String[]{"family","contribution","calendar","goals"});}routeGrid(new String[]{"budget","ledger","income","tools"});
   add(body,button("Serverdan yangilash",()->run(this::refresh,()->show("home")),false),0);
  }else if(target.equals("budget")){
   JSONObject p=finance.optJSONObject("profile");if(!workspaceOwner()){add(body,text("Oilaviy rejani faqat muhit egasi o‘zgartira oladi.",15,MUTED,false),12);if(p!=null){add(body,text("Zaxira: "+money(p.optLong("reserve"))+"\nKunlik reja: "+money(p.optLong("dailySpend"))+"\nKeyingi daromad: "+p.optString("payday"),16,INK,false),12);}return;}int number=InputType.TYPE_CLASS_NUMBER;EditText opening=field("Boshlang‘ich balans",p==null?"0":p.optString("openingBalance"),number|InputType.TYPE_NUMBER_FLAG_SIGNED),reserve=field("Zaxira",p==null?"0":p.optString("reserve"),number),daily=field("Kunlik xarajat",p==null?"0":p.optString("dailySpend"),number),payday=field(isStudent()?"Stipendiya yoki daromad sanasi (YYYY-MM-DD)":"Maosh sanasi (YYYY-MM-DD)",p==null?LocalDate.parse(finance.optString("today")).plusDays(12).toString():p.optString("payday"),InputType.TYPE_CLASS_TEXT);
   add(body,button("Rejani saqlash",()->{try{long o=Long.parseLong(value(opening)),r=Long.parseLong(value(reserve)),d=Long.parseLong(value(daily));String day=LocalDate.parse(value(payday)).toString();run(()->{api.request("/api/finance",json("workspace",workspace,"action","profile","openingBalance",o,"reserve",r,"dailySpend",d,"payday",day));refresh();},()->{show("home");status.setText("Reja serverga saqlandi.");});}catch(Exception ex){status.setText("Qiymatlarni tekshiring.");}},true),0);
  }else if(target.equals("ledger")){
   EditText name=field("Xarajat nomi","",InputType.TYPE_CLASS_TEXT),amount=field("Summa","",InputType.TYPE_CLASS_NUMBER),category=field("Kategoriya",isStudent()?"Transport":"Boshqa",InputType.TYPE_CLASS_TEXT);
   add(body,button("Xarajatni saqlash",()->{try{String n=value(name),cat=value(category);long a=Long.parseLong(value(amount));if(n.isEmpty()||cat.isEmpty()||cat.length()>100||a<1)throw new IllegalArgumentException();run(()->{api.request("/api/finance",json("workspace",workspace,"action","entry","kind","EXPENSE","name",n,"category",cat,"amount",a,"date",finance.getString("today")));refresh();},()->{show("ledger");status.setText("Xarajat serverga saqlandi.");});}catch(Exception ex){status.setText("Qiymatlarni tekshiring.");}},true),12);
   JSONArray rows=finance.optJSONArray("entries");if(rows!=null)for(int i=0;i<rows.length();i++){JSONObject row=rows.optJSONObject(i);if(row!=null)add(body,text(row.optString("name")+" · "+money(row.optLong("amount")),16,INK,false),12);}
  }else if(target.equals("tools")){
   add(body,text("Har bir vosita alohida ochiladi. Ma’lumotlar test serveridan olinadi.",14,MUTED,false),12);
   section("Rejalashtirish");routeGrid(new String[]{"income","calendar","goals","simulator","debt"});section("Tahlil va prognoz");routeGrid(new String[]{"forecast","analytics","assistant"});section("Oila va himoya");routeGrid(new String[]{"family","contribution","protection","student-consent","help","education"});
  }else if(target.equals("income")){
   EditText name=field(isStudent()?"Stipendiya yoki daromad nomi":"Daromad nomi","",InputType.TYPE_CLASS_TEXT),amount=field("Daromad summasi","",InputType.TYPE_CLASS_NUMBER);
   add(body,button("Daromadni saqlash",()->{try{String n=value(name);long v=Long.parseLong(value(amount));if(n.isEmpty()||n.length()>100||v<1||v>1000000000L)throw new IllegalArgumentException();run(()->{api.request("/api/finance",json("workspace",workspace,"action","entry","kind","INCOME","name",n,"category","Demo daromad","amount",v,"date",finance.getString("today")));refresh();},()->show("income"));}catch(Exception e){status.setText("Qiymatlarni tekshiring.");}},true),12);
   JSONArray rows=finance.optJSONArray("entries");if(rows!=null)for(int i=0;i<rows.length();i++){JSONObject item=rows.optJSONObject(i);if(item!=null&&"INCOME".equals(item.optString("kind")))add(body,text(item.optString("name")+" · +"+money(item.optLong("amount")),16,INK,false),12);}
   toolsBack();
  }else if(target.equals("calendar")){
   if(workspaceOwner()){EditText name=field("Reja nomi","",InputType.TYPE_CLASS_TEXT),amount=field("Reja summasi","",InputType.TYPE_CLASS_NUMBER),date=field("Sana (YYYY-MM-DD)",finance.optString("today"),InputType.TYPE_CLASS_TEXT);
   Spinner kind=new Spinner(this);kind.setContentDescription("Reja turi");kind.setAdapter(new ArrayAdapter<String>(this,android.R.layout.simple_spinner_dropdown_item,new String[]{"Xarajat","Daromad"}));add(body,kind,10);
   add(body,button("Rejani qo‘shish",()->{try{String n=value(name),day=LocalDate.parse(value(date)).toString(),k=kind.getSelectedItemPosition()==0?"EXPENSE":"INCOME";long v=Long.parseLong(value(amount));if(n.isEmpty()||n.length()>100||v<1||v>1000000000L)throw new IllegalArgumentException();run(()->{api.request("/api/finance",json("workspace",workspace,"action","plan","kind",k,"name",n,"amount",v,"date",day));refresh();},()->show("calendar"));}catch(Exception e){status.setText("Qiymatlarni tekshiring.");}},true),12);}else add(body,text("Rejalarni faqat muhit egasi o‘zgartiradi.",14,MUTED,false),10);
   JSONArray rows=finance.optJSONArray("planned");if(rows!=null)for(int i=0;i<rows.length();i++){JSONObject item=rows.optJSONObject(i);if(item==null)continue;String id=item.optString("id");add(body,text(item.optString("name")+" · "+item.optString("date")+" · "+money(item.optLong("amount")),15,INK,false),6);if(workspaceOwner()&&!id.isEmpty()){add(body,button("Bekor qilish",()->confirmAction("Rejani bekor qilasizmi?",()->financeAction("deletePlan",id,"calendar")),false),8);}}
   toolsBack();
  }else if(target.equals("goals")){
   add(body,text("Jamg‘arma maqsadi — reja qaydi. Pul avtomatik ajratilmaydi yoki ko‘chirilmaydi.",14,MUTED,false),12);
   if(workspaceOwner()){EditText name=field("Maqsad nomi","",InputType.TYPE_CLASS_TEXT),amount=field("Maqsad summasi","",InputType.TYPE_CLASS_NUMBER);
   add(body,button("Maqsad yaratish",()->{try{String n=value(name);long v=Long.parseLong(value(amount));if(n.isEmpty()||n.length()>100||v<1||v>1000000000L)throw new IllegalArgumentException();run(()->{api.request("/api/finance",json("workspace",workspace,"action","goal","name",n,"target",v,"saved",0));refresh();},()->show("goals"));}catch(Exception e){status.setText("Qiymatlarni tekshiring.");}},true),12);}else add(body,text("Maqsadlarni faqat muhit egasi o‘zgartiradi.",14,MUTED,false),10);
   JSONArray rows=finance.optJSONArray("goals");if(rows!=null)for(int i=0;i<rows.length();i++){JSONObject item=rows.optJSONObject(i);if(item==null)continue;String id=item.optString("id");long targetAmount=item.optLong("target"),saved=item.optLong("saved");add(body,text(item.optString("name")+" · "+money(saved)+" / "+money(targetAmount),16,INK,true),8);
    ProgressBar progress=new ProgressBar(this,null,android.R.attr.progressBarStyleHorizontal);progress.setMax(100);progress.setProgress(targetAmount>0?(int)Math.min(100,100*saved/targetAmount):0);add(body,progress,8);
    if(workspaceOwner()){EditText recorded=field("Jamg‘arilgan summa",String.valueOf(saved),InputType.TYPE_CLASS_NUMBER);
    add(body,button("Qaydni yangilash",()->{try{long v=Long.parseLong(value(recorded));if(v<0||v>targetAmount)throw new IllegalArgumentException();run(()->{api.request("/api/finance",json("workspace",workspace,"action","updateGoal","id",id,"saved",v));refresh();},()->show("goals"));}catch(Exception e){status.setText("Maqsad summasidan oshmasligi kerak.");}},false),8);
    add(body,button("Maqsadni o‘chirish",()->confirmAction("Maqsadni o‘chirasizmi?",()->financeAction("deleteGoal",id,"goals")),false),12);}
   }
   toolsBack();
  }else if(target.equals("forecast")){
   JSONObject forecast=finance.optJSONObject("forecast");
   if(forecast==null||forecast.optInt("days")<1)add(body,text("Prognoz uchun budjet va maosh sanasini sozlang.",16,MUTED,false),12);
   else{
    add(body,text("Maoshgacha "+forecast.optInt("days")+" kun",18,INK,true),8);
    add(body,text("Kunlik xavfsiz limit: "+money(forecast.optLong("limit")),24,GREEN,true),12);
    add(body,text("Kutilayotgan yakuniy balans: "+money(forecast.optLong("endBalance")),17,INK,true),10);
    String risk=forecast.optString("risk");String label="SHORTFALL".equals(risk)?"Yetishmovchilik xavfi":"RESERVE".equals(risk)?"Zaxiraga tegish xavfi":"UNFUNDED".equals(risk)?"Reja to‘liq qoplanmagan":"OK".equals(risk)?"Reja bo‘yicha xavf aniqlanmadi":"Prognozni tekshiring";
    add(body,text("Risk Radar: "+label,15,MUTED,false),12);
    JSONArray rows=forecast.optJSONArray("rows");if(rows!=null)for(int i=0;i<rows.length();i++){JSONObject item=rows.optJSONObject(i);if(item!=null)add(body,text(item.optString("date")+" · "+money(item.optLong("balance")),14,INK,false),7);}
    add(body,text("Server hisob-kitobi. Prognoz kafolat emas.",13,MUTED,false),12);
   }
   toolsBack();
  }else if(target.equals("analytics")){
   long income=0,expense=0;JSONArray rows=finance.optJSONArray("entries");int count=rows==null?0:rows.length();
   if(rows!=null)for(int i=0;i<rows.length();i++){JSONObject item=rows.optJSONObject(i);if(item!=null){if("INCOME".equals(item.optString("kind")))income+=item.optLong("amount");else if("EXPENSE".equals(item.optString("kind")))expense+=item.optLong("amount");}}
   add(body,text("Jami qayd etilgan daromad",14,MUTED,false),6);add(body,text(money(income),27,GREEN,true),12);
   add(body,text("Jami qayd etilgan xarajat",14,MUTED,false),6);add(body,text(money(expense),27,INK,true),12);
   add(body,text("Tranzaksiyalar soni: "+count,15,INK,false),12);
   add(body,text("Joriy moliyaviy muhitdagi barcha qaydlar. Boshlang‘ich balans daromad hisoblanmaydi.",14,MUTED,false),12);
   toolsBack();
  }else if(target.equals("simulator")){
   add(body,text("Xaridning ta’sirini server hisoblaydi. Balans va tranzaksiyalar o‘zgarmaydi.",14,MUTED,false),12);
   EditText amount=field("Xarid narxi","",InputType.TYPE_CLASS_NUMBER);
   add(body,button("Xaridni tekshirish",()->{try{long v=Long.parseLong(value(amount));if(v<1||v>1000000000L)throw new IllegalArgumentException();final JSONObject[] result={null};run(()->{result[0]=api.request("/api/native-test/simulate",json("workspace",workspace,"amount",v));},()->{if(!foreground||locked){show("simulator");return;}JSONObject r=result[0];if(r==null||!r.has("afterBalance")||!r.has("afterLimit")){status.setText("Budjet va maosh sanasini sozlang.");return;}status.setText("Xariddan keyingi balans: "+money(r.optLong("afterBalance"))+"\nYangi kunlik limit: "+money(r.optLong("afterLimit"))+"\nXarid amalga oshirilmadi.");});}catch(Exception e){status.setText("To‘g‘ri summa kiriting.");}},true),12);toolsBack();
  }else if(target.equals("assistant")){
   add(body,text("Serverdagi moliyaviy qoidalarga asoslangan tavsiyalar. Tashqi AI ulanmagan.",14,MUTED,false),12);
   String[] names={"Budjet","Yetishmovchilik","Xarajatlar","Oila","Jamg‘arma"},topics={"budget","rescue","expenses","family","savings"};
   for(int i=0;i<topics.length;i++){String topic=topics[i];add(body,button(names[i],()->{final JSONObject[] result={null};run(()->{result[0]=api.request("/api/assistant",json("workspace",workspace,"topic",topic,"useGemini",false));},()->{if(locked||!foreground){show("assistant");return;}status.setText(result[0]!=null&&"rules".equals(result[0].optString("source"))?result[0].optString("text"):"Tavsiyani olish imkoni bo‘lmadi.");});},false),8);}toolsBack();
  }else if(target.equals("family")){
   add(body,text("Shaxsiy va oilaviy budjetlar serverda alohida saqlanadi. Faqat a’zo bo‘lgan muhitlar ochiladi.",14,MUTED,false),12);
   add(body,text("Faol muhit: "+("FAMILY".equals(workspaceType)?"Oilaviy":"Shaxsiy"),17,INK,true),12);
   add(body,button("Muhitlar ro‘yxatini yangilash",()->run(this::readWorkspaces,()->show("family")),false),8);
   for(int i=0;i<availableWorkspaces.length();i++){JSONObject item=availableWorkspaces.optJSONObject(i);if(item==null)continue;String wid=item.optString("id"),type=item.optString("type");if(wid.equals(workspace))continue;add(body,button(item.optString("name")+" · "+("OWNER".equals(item.optString("role"))?"Egasi":"A’zo"),()->run(()->openWorkspace(wid,type),()->show("home")),false),8);}
   add(body,button("Shaxsiy budjet yaratish / ochish",()->switchWorkspace("PERSONAL"),false),8);
   add(body,button("Oilaviy budjet yaratish / ochish",()->switchWorkspace("FAMILY"),true),12);
   if("FAMILY".equals(workspaceType)){
    JSONArray rows=finance.optJSONArray("members");if(rows!=null)for(int i=0;i<rows.length();i++){JSONObject member=rows.optJSONObject(i);if(member==null)continue;JSONObject user=member.optJSONObject("user");String label=user==null?"A’zo":user.optString("name"),uid=member.optString("userId");add(body,text(label+" · "+("OWNER".equals(member.optString("role"))?"Administrator":"A’zo"),15,INK,false),8);
     if(!Api.HOSTED&&workspaceOwner()&&"MEMBER".equals(member.optString("role"))&&!uid.isEmpty())add(body,button("A’zolikni bekor qilish: "+label,()->confirmAction("A’zoning kirish huquqini bekor qilasizmi?",()->run(()->{api.request("/api/family",json("action","revokeMember","workspace",workspace,"userId",uid));refresh();},()->show("family"))),false),8);
    }
    if(!Api.HOSTED&&workspaceOwner())add(body,button("Bir martalik taklif kodi",()->{final JSONObject[] result={null};run(()->{result[0]=api.request("/api/family",json("action","invite","workspace",workspace));},()->{if(locked||!foreground){show("family");return;}status.setText("24 soatlik bir martalik kod:\n"+result[0].optString("token")+"\nFaqat taklif qilingan odamga yuboring.");status.setTextIsSelectable(true);});},true),8);
    if(!Api.HOSTED&&!workspaceOwner())add(body,button("Oilaviy muhitdan chiqish",()->confirmAction("Oilaviy muhitdan chiqasizmi?",()->run(()->{api.request("/api/family",json("action","leave","workspace",workspace));openPersonal();},()->show("home"))),false),8);
   }
   if(!Api.HOSTED){EditText invite=field("Oilaviy taklif kodi","",InputType.TYPE_CLASS_TEXT);add(body,button("Oilaga qo‘shilish",()->{String code=value(invite);invite.setText("");if(!code.matches("[a-f0-9]{48}")){status.setText("Taklif kodini tekshiring.");return;}run(()->{JSONObject result=api.request("/api/family",json("action","accept","token",code));openWorkspace(result.getString("workspaceId"),"FAMILY");readWorkspaces();},()->show("family"));},true),8);}else add(body,text("Taklif va a’zolikni o‘zgartirish faqat lokal sinovda mavjud.",14,MUTED,false),8);
   toolsBack();
  }else if(target.equals("debt")){
   add(body,text("V2 ledger sinovi. Ushbu hisob eski budjet balansidan alohida. Qarz olish yoki qaytarish haqiqiy pul harakati emas.",14,MUTED,false),12);
   add(body,button("Qarz holatini serverdan olish",()->{final JSONObject[] data={null};run(()->{data[0]=api.request("/api/smart-finance?workspace="+java.net.URLEncoder.encode(workspace,"UTF-8"),null);},()->{if(locked||!foreground){show("debt");return;}JSONObject d=data[0];if(d==null||!"V2_TEST_ONLY".equals(d.optString("mode"))){status.setText("Ledger holati olinmadi.");return;}status.setText("V2 qarz: "+minorMoney(d.optString("debtMinor"))+"\nV2 hamyon: "+minorMoney(d.optString("walletMinor"))+"\nEski budjetga qo‘shilmaydi.");});},true),10);
   add(body,button("Qarz olish",()->status.setText("Yagona ledger migratsiyasi yakunlanmaguncha yangi qarz yozuvi kiritilmaydi."),false),8);
   add(body,button("Qarzni qaytarish",()->status.setText("Yagona ledger migratsiyasi yakunlanmaguncha qarz to‘lovi kiritilmaydi."),false),8);
   toolsBack();
  }else if(target.equals("contribution")){
   add(body,text("Faqat hisob-kitob. Daromadlarni a’zolar roziligi bilan kiriting. Pul o‘tkazilmaydi.",14,MUTED,false),12);
   EditText total=field("Umumiy xarajat (so‘m)","1000000",InputType.TYPE_CLASS_NUMBER),incomes=field("Daromadlar (vergul bilan)","3000000, 2000000",InputType.TYPE_CLASS_TEXT);
   Spinner mode=new Spinner(this);mode.setAdapter(new ArrayAdapter<String>(this,android.R.layout.simple_spinner_dropdown_item,new String[]{"Proporsional","Teng"}));add(body,mode,12);
   add(body,button("Hissani hisoblash",()->{try{String[] values=value(incomes).split(",",-1);if(values.length<2||values.length>20)throw new IllegalArgumentException();JSONArray array=new JSONArray();for(String item:values)array.put(toMinor(item.trim(),true));String sum=toMinor(value(total),true),kind=mode.getSelectedItemPosition()==0?"proportional":"equal";final JSONObject[] data={null};run(()->{data[0]=api.request("/api/native-test/contribution",json("totalMinor",sum,"incomesMinor",array,"mode",kind));},()->{if(locked||!foreground){show("contribution");return;}JSONArray rows=data[0].optJSONArray("rows");if(rows==null){status.setText("Hisoblash imkoni bo‘lmadi.");return;}StringBuilder out=new StringBuilder();for(int i=0;i<rows.length();i++){JSONObject row=rows.optJSONObject(i);if(row!=null)out.append(i+1).append(". A’zo: ").append(minorMoney(row.optString("amountMinor"))).append(row.optBoolean("exceedsIncome")?" · Daromaddan yuqori":"").append("\n");}status.setText(out.toString());});}catch(Exception e){status.setText("2–20 a’zo va to‘g‘ri summalarni kiriting.");}},true),12);toolsBack();
  }else if(target.equals("protection")){
   add(body,text("Student Protect • sun’iy sinov. Real bank tranzaksiyalariga yoki boshqa shaxs akkauntiga ta’sir qilmaydi.",14,MUTED,false),12);
   add(body,button("Himoya holatini olish",()->{final JSONObject[] data={null};run(()->{data[0]=api.request("/api/protection",null);},()->{if(locked||!foreground){show("protection");return;}JSONObject d=data[0],settings=d.optJSONObject("settings");status.setText("Demo rejimi: "+d.optString("mode")+"\nRisk bloki: "+(settings!=null&&settings.optBoolean("blockRisk")?"yoqilgan":"o‘chirilgan")+"\nBildirishnomalar: "+(settings!=null&&settings.optBoolean("notify")?"yoqilgan":"o‘chirilgan")+"\nPauza: "+(settings==null||settings.isNull("pauseUntil")?"yo‘q":settings.optString("pauseUntil")));});},true),12);
   add(body,button("Risk blokini yoqish va 15 daqiqa pauza",()->confirmAction("Demo himoya: pauza tugamaguncha uni qisqartirib bo‘lmaydi.",()->run(()->api.request("/api/protection",json("action","settings","blockRisk",true,"notify",true,"pauseMinutes",15)),()->{if(locked||!foreground){show("protection");return;}status.setText("Demo himoya sozlamasi saqlandi.");})),false),8);
   add(body,button("Student identifikatsiyasi (DEMO)",()->show("student-consent"),false),8);
   add(body,button("Rozilik va ma’lumot ulashish",()->show("student-consent"),false),8);
   add(body,button("Moliyaviy yordam",()->show("help"),false),8);toolsBack();
  }else if(target.equals("student-consent")){
   add(body,text("Faqat sun’iy test identifikatsiyasi. Talaba ma’lumotini faqat o‘zi tanlagan doirada va yordamchi tasdiqlagach ko‘rish mumkin. Istalgan vaqtda bekor qiling.",14,MUTED,false),12);
   add(body,button("Roziliklar va test ID ni yuklash",this::loadStudentConsent,true),12);add(body,button("Student Protect ga qaytish",()->show("protection"),false),8);
  }else if(target.equals("help")){
   add(body,text("Sinov so‘rovi. Pul, kredit yoki kafolatlangan yordam taqdim etilmaydi.",14,MUTED,false),12);
   Spinner cat=new Spinner(this);cat.setAdapter(new ArrayAdapter<String>(this,android.R.layout.simple_spinner_dropdown_item,new String[]{"Oziq-ovqat","Transport","Ta’lim","Zarur to‘lov"}));add(body,cat,12);
   EditText amount=field("Demo yordam summasi (so‘m)","10000",InputType.TYPE_CLASS_NUMBER);
   String[] cats={"FOOD","TRANSPORT","EDUCATION","ESSENTIAL_BILL"};
   add(body,button("Demo yordam so‘rovi",()->{try{String n=toMinor(value(amount),false),category=cats[cat.getSelectedItemPosition()];if(Long.parseLong(n)>100000000L)throw new IllegalArgumentException();String key=java.util.UUID.randomUUID().toString();confirmAction("Faqat demo so‘rov yaratilsinmi?",()->run(()->api.request("/api/protection",json("action","help","key",key,"category",category,"amountMinor",n)),()->{if(locked||!foreground){show("help");return;}status.setText("Demo so‘rov serverda qayd etildi. Pul yuborilmadi.");}));}catch(Exception e){status.setText("Summani tekshiring.");}},true),12);
   add(body,button("So‘rovlar holati",()->{final JSONObject[] data={null};run(()->{data[0]=api.request("/api/protection",null);},()->{if(locked||!foreground){show("help");return;}JSONArray rows=data[0].optJSONArray("help");StringBuilder out=new StringBuilder();if(rows!=null)for(int i=0;i<rows.length();i++){JSONObject row=rows.optJSONObject(i);if(row!=null)out.append(row.optString("category")).append(" · ").append(minorMoney(row.optString("amountMinor"))).append(" · ").append(row.optString("status")).append("\n");}status.setText(out.length()==0?"So‘rovlar yo‘q":out.toString());});},false),8);toolsBack();
  }else if(target.equals("education")){
   add(body,text("Moliyaviy savodxonlik • 3 ta qisqa dars va test.",14,MUTED,false),12);
   String[] lessonIds={"reserve","debt","unknown"},titles={"Zaxira","Qarz","To‘lov xavfsizligi"},explanations={"Majburiy xarajat va zaxirani ajratib, qolgan pulni kunlarga taqsimlang.","Qarz — daromad emas; uni qaytarish majburiyati bor.","To‘lov holati noma’lum bo‘lsa, qayta yubormay holatini aniqlang."},questions={"Zaxirani xariddan oldin ajratamizmi?","Qarz haqiqiy daromadmi?","Noma’lum to‘lovni darhol qayta yuborish kerakmi?"};
   for(int i=0;i<lessonIds.length;i++){String id=lessonIds[i];add(body,text(titles[i],18,INK,true),5);add(body,text(explanations[i],14,MUTED,false),5);add(body,text(questions[i],15,INK,false),6);add(body,button("Ha",()->answerLesson(id,true),false),5);add(body,button("Yo‘q",()->answerLesson(id,false),false),12);}toolsBack();
  }else if(target.equals("payments")){
   add(body,text("DEMO • Pul o‘tkazilmaydi. Bank va to‘lov provayderi ulanmagan.",15,MUTED,true),12);
   for(String route:new String[]{"cards","transfer","service-pay","payment-history"})add(body,button(screenTitle(route),()->show(route),false),10);
  }else if(target.equals("cards")){
   add(body,text(demoCardAdded?"DEMO UZCARD •••• 0000":"Demo karta hali qo‘shilmagan",22,INK,true),12);
   add(body,text("Haqiqiy karta rekvizitlari olinmaydi.",14,MUTED,false),12);
   add(body,button("Karta qo‘shish",()->show("card-add"),true),10);
   if(demoCardAdded)add(body,button("Demo kartani olib tashlash",()->{demoCardAdded=false;show("cards");},false),10);
   add(body,button("To‘lovlarga qaytish",()->show("payments"),false),0);
  }else if(target.equals("card-add")){
   add(body,text("Sun’iy karta namunasini tanlang. Karta raqami, amal qilish muddati yoki CVV yuborilmaydi.",14,MUTED,false),12);
   add(body,text("UZCARD •••• 0000   /   DEMO",20,GREEN,true),16);
   add(body,button("Demo kartani qo‘shish",()->{demoCardAdded=true;show("cards");},true),10);
   add(body,button("Haqiqiy kartani ulash",()->status.setText("Bank provayderi ulanmagan."),false),10);
   add(body,button("Ortga",()->show("cards"),false),0);
  }else if(target.equals("transfer")||target.equals("service-pay")){
   boolean transfer=target.equals("transfer");
   add(body,text("Faqat simulyatsiya. Hech qanday to‘lov yoki bank so‘rovi yuborilmaydi.",14,MUTED,false),12);
   add(body,text("Qabul qiluvchi: "+(transfer?"DEMO karta •••• 1111":"DEMO kommunal xizmat"),18,INK,true),12);
   EditText amount=field("Demo summa","10000",InputType.TYPE_CLASS_NUMBER);
   add(body,button("Demo operatsiyani ko‘rish",()->{try{long v=Long.parseLong(value(amount));if(v<1||v>1000000000L)throw new IllegalArgumentException();if(!demoCardAdded){status.setText("Avval demo karta qo‘shing.");return;}confirmAction("Faqat demo: "+money(v)+". Haqiqiy pul yechilmaydi.",()->{if(demoReceipts.size()>=100)demoReceipts.remove(0);demoReceipts.add((transfer?"Smart Transfer":"Smart Pay")+" · "+money(v)+" · SIMULYATSIYA");show("payment-history");});}catch(Exception e){status.setText("Demo summani tekshiring.");}},true),12);
   add(body,button("To‘lovlarga qaytish",()->show("payments"),false),0);
  }else if(target.equals("payment-history")){
   add(body,text("Faqat ushbu test sessiyasidagi simulyatsiyalar. Bank operatsiyalari emas.",14,MUTED,false),12);
   if(demoReceipts.isEmpty())add(body,text("Demo tarix bo‘sh",16,MUTED,false),12);
   for(int i=demoReceipts.size()-1;i>=0;i--)add(body,text(demoReceipts.get(i),15,INK,false),10);
   add(body,button("To‘lovlarga qaytish",()->show("payments"),false),0);
  }else if(target.equals("identity-profile")){
   getWindow().addFlags(WindowManager.LayoutParams.FLAG_SECURE);
   add(body,text("Test akkaunt: "+accountName,18,INK,true),8);
   add(body,text(accountEmail,15,INK,false),12);
   add(body,text("OneID: ulanmagan · MyID: ulanmagan · SMS: tasdiqlanmagan",14,MUTED,false),12);
   add(body,text("Pasport / JSHSHIR / telefon: haqiqiy ma’lumotlar saqlanmagan.",14,MUTED,false),12);
   add(body,button("OneID orqali tasdiqlash",()->status.setText("OneID ulanmagan."),false),8);
   add(body,button("MyID orqali tasdiqlash",()->status.setText("MyID ulanmagan."),false),8);profileBack();
  }else if(target.equals("security-center")){
   getWindow().addFlags(WindowManager.LayoutParams.FLAG_SECURE);
   add(body,text("PIN: "+(pin.ready()?"O‘rnatilgan":"O‘rnatilmagan"),16,INK,true),10);
   add(body,text("Biometrika: "+(biometricEnabled?"Yoqilgan":"O‘chirilgan"),16,INK,true),10);
   add(body,button("PIN kodni o‘zgartirish",()->show("pin-change"),false),8);
   add(body,button("Biometrik kirishni sozlash",()->{if(strongBiometrics())promptBiometric(true);else status.setText("Qurilmada kuchli biometrika mavjud emas yoki sozlanmagan.");},false),8);
   add(body,button("Biometrik kirishni o‘chirish",()->{disableBiometrics();show("security-center");},false),8);
   add(body,button("Ilovani qulflash",()->{resumeScreen="home";locked=true;showGate();},true),8);
   add(body,text("Faol qurilmalar: faqat joriy test sessiyasi. Masofaviy qurilmalarni boshqarish ulanmagan.",14,MUTED,false),12);
   profileBack();
  }else if(target.equals("pin-change")){
   getWindow().addFlags(WindowManager.LayoutParams.FLAG_SECURE);
   EditText old=pinField("Amaldagi PIN"),first=pinField("Yangi PIN"),again=pinField("PIN kodni takrorlang");
   add(body,button("PIN kodni yangilash",()->{String previous=value(old),next=value(first),confirm=value(again);old.setText("");first.setText("");again.setText("");if(!validNewPin(next,confirm)||next.equals(previous)){status.setText("Yangi mos va murakkabroq PIN kiriting.");return;}try{if(!pin.verify(previous)){if(pin.exhausted())signOut();else status.setText("Amaldagi PIN noto‘g‘ri. Qolgan urinishlar: "+pin.remaining());return;}pin.enroll(next);disableBiometrics();show("security-center");status.setText("PIN yangilandi. Biometrikani qayta yoqing.");}catch(Exception e){signOut();}},true),12);profileBack();
  }else if(target.equals("settings")){
   add(body,text("Interfeys tili: O‘zbekcha",16,INK,true),10);
   add(body,button("Til sozlamalari",()->status.setText("Hozir faqat o‘zbek tili mavjud."),false),8);
   add(body,button(dark?"Yorug‘ rejimga o‘tish":"Tungi rejimga o‘tish",()->{getPreferences(MODE_PRIVATE).edit().putBoolean("dark_mode",!dark).apply();palette();show("settings");},false),8);
   add(body,button("Bildirishnomalar",()->status.setText("Push xizmati ulanmagan."),false),8);
   add(body,button("Tariflar",()->status.setText("Sinov mahsuloti. Pullik tarif ulanmagan."),false),8);
   add(body,button("Akkauntni o‘chirish",()->status.setText("O‘chirish xizmati hali ulanmagan; ma’lumotlar o‘chirilmagan."),false),8);profileBack();
  }else if(target.equals("support")){
   add(body,text("Sinovda yuzaga kelgan muammo haqida ma’lumot: ekran nomi, amallar va xato. Parol, PIN, karta yoki pasport ma’lumotlarini bermang.",14,MUTED,false),12);
   add(body,button("Yordamga murojaat",()->status.setText("Yordam kanali hali ulanmagan. Xabar yuborilmadi."),false),12);profileBack();
  }else if(target.equals("privacy")||target.equals("terms")){
   add(body,text("VAQTINCHALIK SINOV ESLATMASI",14,GREEN,true),12);
   add(body,text(target.equals("privacy")?"Faqat sun’iy akkaunt va moliyaviy qaydlar. Haqiqiy shaxsiy, bank yoki biometrik ma’lumot kiritmang. Yakuniy maxfiylik siyosati emas.":"Moliyaviy rejalashtirish va simulyatsiya. Haqiqiy pul, kredit yoki bank operatsiyasi bajarilmaydi. Yakuniy ommaviy oferta emas.",16,INK,false),12);profileBack();
  }else{
   add(body,text("Serverdagi test sessiyasi. Parol va sessiya diskda saqlanmaydi.",14,MUTED,false),16);
   for(String route:new String[]{"identity-profile","security-center","settings","support","privacy","terms"})add(body,button(screenTitle(route),()->show(route),false),8);
   add(body,button("Chiqish",this::signOut,true),0);
  }
 }
 @Override public void onBackPressed(){if(!startupReady){super.onBackPressed();return;}if(busy)return;if(locked&&!workspace.isEmpty()){if(screen.equals("pin-setup")||screen.equals("lock"))signOut();return;}if(!workspace.isEmpty()&&java.util.Arrays.asList("income","calendar","goals","forecast","analytics","simulator","assistant","family","debt","contribution","protection","help","education").contains(screen))show("tools");else if(!workspace.isEmpty()&&java.util.Arrays.asList("cards","transfer","service-pay","payment-history").contains(screen))show("payments");else if(!workspace.isEmpty()&&screen.equals("card-add"))show("cards");else if(!workspace.isEmpty()&&java.util.Arrays.asList("identity-profile","security-center","pin-change","settings","support","privacy","terms").contains(screen))show("profile");else if(!workspace.isEmpty()&&!screen.equals("home"))show("home");else if(screen.equals("consent"))signOut();else if(screen.equals("register"))showPhone();else if(screen.equals("phone"))showPassport();else if(screen.equals("passport"))showIdentityOptions();else if(screen.equals("identity")||screen.equals("recovery"))showAuth(false);else if(screen.equals("login"))showWelcome();else super.onBackPressed();}
 @Override protected void onDestroy(){cancelBiometric();if(confirmation!=null)confirmation.dismiss();pin.clear();biometric.clear();super.onDestroy();worker.shutdownNow();}
}

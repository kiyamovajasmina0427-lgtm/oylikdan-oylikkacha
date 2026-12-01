package uz.oylikplus.connectedtest;

import android.app.Activity;
import android.os.Bundle;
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
 private static final int INK=Color.rgb(17,43,41), GREEN=Color.rgb(6,95,70), BG=Color.rgb(245,248,247), MUTED=Color.rgb(64,91,87);
 private final Api api=new Api();
 private final ExecutorService worker=Executors.newSingleThreadExecutor();
 private LinearLayout root,body,bar;
 private TextView status;
 private String workspace="",screen="login";
 private JSONObject finance;
 private boolean busy=false;
 interface Work { void run() throws Exception; }
 @Override public void onCreate(Bundle state){super.onCreate(state);getWindow().setDecorFitsSystemWindows(false);getWindow().setStatusBarColor(Color.TRANSPARENT);getWindow().setNavigationBarColor(Color.TRANSPARENT);getWindow().getInsetsController().setSystemBarsAppearance(WindowInsetsController.APPEARANCE_LIGHT_STATUS_BARS|WindowInsetsController.APPEARANCE_LIGHT_NAVIGATION_BARS,WindowInsetsController.APPEARANCE_LIGHT_STATUS_BARS|WindowInsetsController.APPEARANCE_LIGHT_NAVIGATION_BARS);showAuth(false);}
 private int dp(float n){return Math.round(n*getResources().getDisplayMetrics().density);}
 private GradientDrawable shape(int color,int radius){GradientDrawable d=new GradientDrawable();d.setColor(color);d.setCornerRadius(dp(radius));return d;}
 private TextView text(String s,int size,int color,boolean bold){TextView v=new TextView(this);v.setText(s);v.setTextSize(size);v.setTextColor(color);if(bold)v.setTypeface(null,Typeface.BOLD);return v;}
 private void add(LinearLayout parent,View v,int bottom){LinearLayout.LayoutParams p=new LinearLayout.LayoutParams(-1,-2);p.bottomMargin=dp(bottom);parent.addView(v,p);}
 private Button button(String label, Runnable action, boolean primary){Button b=new Button(this);b.setText(label);b.setAllCaps(false);b.setTextSize(14);b.setMinHeight(dp(48));b.setTextColor(primary?Color.WHITE:GREEN);b.setBackground(shape(primary?GREEN:Color.WHITE,12));b.setOnClickListener(v->{if(!busy)action.run();});return b;}
 private void base(String title,boolean signedIn){
  root=new LinearLayout(this);root.setOrientation(LinearLayout.VERTICAL);root.setBackgroundColor(BG);
  root.setOnApplyWindowInsetsListener((v,i)->{android.graphics.Insets bars=i.getInsets(WindowInsets.Type.systemBars()|WindowInsets.Type.displayCutout());android.graphics.Insets ime=i.getInsets(WindowInsets.Type.ime());v.setPadding(bars.left,bars.top,bars.right,Math.max(bars.bottom,ime.bottom));return WindowInsets.CONSUMED;});
  setContentView(root);root.requestApplyInsets();
  LinearLayout header=new LinearLayout(this);header.setOrientation(LinearLayout.VERTICAL);header.setPadding(dp(20),dp(12),dp(20),dp(10));
  add(header,text("OYLIK+  /  CONNECTED TEST",11,GREEN,true),6);add(header,text(title,26,INK,true),0);root.addView(header);
  ScrollView scroll=new ScrollView(this);scroll.setFillViewport(true);body=new LinearLayout(this);body.setOrientation(LinearLayout.VERTICAL);body.setPadding(dp(20),dp(4),dp(20),dp(20));scroll.addView(body);root.addView(scroll,new LinearLayout.LayoutParams(-1,0,1));
  status=text("",14,MUTED,false);status.setAccessibilityLiveRegion(View.ACCESSIBILITY_LIVE_REGION_POLITE);add(body,status,8);
  if(signedIn){bar=new LinearLayout(this);bar.setPadding(dp(8),dp(6),dp(8),dp(6));bar.setBackgroundColor(Color.WHITE);root.addView(bar);nav("Asosiy","home");nav("Budjet","budget");nav("Tranzaksiyalar","ledger");nav("Profil","profile");}
 }
 private void nav(String label,String target){Button b=button(label,()->show(target),screen.equals(target));b.setTextSize(11);LinearLayout.LayoutParams p=new LinearLayout.LayoutParams(0,dp(52),1);p.setMargins(dp(2),0,dp(2),0);bar.addView(b,p);}
 private EditText field(String label,String value,int type){add(body,text(label,13,INK,true),3);EditText v=new EditText(this);v.setSingleLine(true);v.setTextSize(16);v.setTextColor(INK);v.setHintTextColor(MUTED);v.setBackground(shape(Color.WHITE,12));v.setPadding(dp(14),dp(10),dp(14),dp(10));v.setMinHeight(dp(48));v.setInputType(type);v.setContentDescription(label);v.setSaveEnabled(false);v.setText(value);add(body,v,12);return v;}
 private static String value(EditText v){return v.getText().toString().trim();}
 private static JSONObject json(Object... kv)throws JSONException{JSONObject j=new JSONObject();for(int i=0;i<kv.length;i+=2)j.put((String)kv[i],kv[i+1]);return j;}
 private void hideKeyboard(){View v=getCurrentFocus();if(v!=null){((InputMethodManager)getSystemService(Context.INPUT_METHOD_SERVICE)).hideSoftInputFromWindow(v.getWindowToken(),0);v.clearFocus();}}
 private void run(Work task,Runnable success){if(busy)return;busy=true;hideKeyboard();status.setText("Server bilan bog‘lanmoqda…");worker.execute(()->{try{task.run();runOnUiThread(()->{busy=false;if(!isFinishing()&&!isDestroyed())success.run();});}catch(Exception e){int code=e instanceof Api.Failure?((Api.Failure)e).status:0;runOnUiThread(()->{busy=false;if(isFinishing()||isDestroyed())return;if(code==401&&!workspace.isEmpty()){api.clear();workspace="";finance=null;showAuth(false);status.setText("Sessiya tugadi. Qayta kiring.");}else status.setText(code==429?"Juda ko‘p urinish. Keyinroq urinib ko‘ring.":code==0?"Serverga ulanib bo‘lmadi yoki javob yaroqsiz.":"So‘rov rad etildi. Ma’lumotlarni tekshiring.");});}});}
 private void showAuth(boolean register){
  screen=register?"register":"login";base(register?"Ro‘yxatdan o‘tish":"Tizimga kirish",false);
  add(body,text("Sinov serveri • faqat @example.test akkauntlari. Haqiqiy shaxsiy ma’lumot kiritmang.",14,MUTED,false),16);
  EditText name=register?field("Ism","",InputType.TYPE_CLASS_TEXT|InputType.TYPE_TEXT_FLAG_CAP_WORDS):null;
  EditText email=field("Test email","",InputType.TYPE_CLASS_TEXT|InputType.TYPE_TEXT_VARIATION_EMAIL_ADDRESS);
  EditText pass=field("Parol","",InputType.TYPE_CLASS_TEXT|InputType.TYPE_TEXT_VARIATION_PASSWORD);
  EditText again=register?field("Parolni takrorlang","",InputType.TYPE_CLASS_TEXT|InputType.TYPE_TEXT_VARIATION_PASSWORD):null;
  add(body,button(register?"Akkaunt yaratish":"Kirish",()->{
   String mail=value(email).toLowerCase(Locale.ROOT),pw=pass.getText().toString(),nm=name==null?"":value(name);
   if(!mail.matches("^[a-z0-9][a-z0-9._+-]{0,63}@example\\.test$")||pw.length()<15||pw.length()>64||(register&&(nm.isEmpty()||nm.length()>100||!pw.equals(again.getText().toString())))){status.setText("Test email va 15–64 belgili mos parol kiriting.");return;}
   pass.setText("");if(again!=null)again.setText("");
   run(()->{api.clear();try{JSONObject r=api.request(register?"/api/auth/sign-up/email":"/api/auth/sign-in/email",register?json("name",nm,"email",mail,"password",pw):json("email",mail,"password",pw));if(r.optBoolean("twoFactorRedirect"))throw new Api.Failure(403);JSONObject session=api.request("/api/auth/get-session",null);if(!mail.equalsIgnoreCase(session.getJSONObject("user").getString("email")))throw new Api.Failure(401);workspace=api.request("/api/workspaces",json("type","PERSONAL")).getString("id");refresh();}catch(Exception e){workspace="";finance=null;api.clear();throw e;}},()->show("home"));
  },true),10);
  add(body,button(register?"Kirish sahifasi":"Ro‘yxatdan o‘tish",()->showAuth(!register),false),0);
 }
 private void refresh()throws Exception{finance=api.request("/api/finance?workspace="+java.net.URLEncoder.encode(workspace,"UTF-8"),null);}
 private String money(long n){return String.format(Locale.US,"%,d",n).replace(',',' ')+" so‘m";}
 private void show(String target){if(workspace.isEmpty()||finance==null){showAuth(false);return;}screen=target;base(target.equals("home")?"Moliyaviy nazorat":target.equals("budget")?"Budjet rejasi":target.equals("ledger")?"Tranzaksiyalar":"Profil",true);
  if(target.equals("home")){
   LinearLayout card=new LinearLayout(this);card.setOrientation(LinearLayout.VERTICAL);card.setPadding(dp(20),dp(18),dp(20),dp(18));card.setBackground(shape(GREEN,22));add(card,text("Joriy balans",14,Color.WHITE,false),8);add(card,text(money(finance.optLong("balance")),32,Color.WHITE,true),8);JSONObject forecast=finance.optJSONObject("forecast");add(card,text(forecast==null?"Kunlik limit: reja kerak":"Kunlik limit: "+money(forecast.optLong("limit")),16,Color.WHITE,true),0);add(body,card,14);add(body,button("Serverdan yangilash",()->run(this::refresh,()->show("home")),false),8);add(body,button("Budjetni sozlash",()->show("budget"),true),8);add(body,button("Xarajat kiritish",()->show("ledger"),false),0);
  }else if(target.equals("budget")){
   JSONObject p=finance.optJSONObject("profile");int number=InputType.TYPE_CLASS_NUMBER;EditText opening=field("Boshlang‘ich balans",p==null?"0":p.optString("openingBalance"),number|InputType.TYPE_NUMBER_FLAG_SIGNED),reserve=field("Zaxira",p==null?"0":p.optString("reserve"),number),daily=field("Kunlik xarajat",p==null?"0":p.optString("dailySpend"),number),payday=field("Maosh sanasi (YYYY-MM-DD)",p==null?LocalDate.parse(finance.optString("today")).plusDays(12).toString():p.optString("payday"),InputType.TYPE_CLASS_TEXT);
   add(body,button("Rejani saqlash",()->{try{long o=Long.parseLong(value(opening)),r=Long.parseLong(value(reserve)),d=Long.parseLong(value(daily));String day=LocalDate.parse(value(payday)).toString();run(()->{api.request("/api/finance",json("workspace",workspace,"action","profile","openingBalance",o,"reserve",r,"dailySpend",d,"payday",day));refresh();},()->{show("home");status.setText("Reja serverga saqlandi.");});}catch(Exception ex){status.setText("Qiymatlarni tekshiring.");}},true),0);
  }else if(target.equals("ledger")){
   EditText name=field("Xarajat nomi","",InputType.TYPE_CLASS_TEXT),amount=field("Summa","",InputType.TYPE_CLASS_NUMBER);
   add(body,button("Xarajatni saqlash",()->{try{String n=value(name);long a=Long.parseLong(value(amount));if(n.isEmpty()||a<1)throw new IllegalArgumentException();run(()->{api.request("/api/finance",json("workspace",workspace,"action","entry","kind","EXPENSE","name",n,"category","Demo","amount",a,"date",finance.getString("today")));refresh();},()->{show("ledger");status.setText("Xarajat serverga saqlandi.");});}catch(Exception ex){status.setText("Qiymatlarni tekshiring.");}},true),12);
   JSONArray rows=finance.optJSONArray("entries");if(rows!=null)for(int i=0;i<rows.length();i++){JSONObject row=rows.optJSONObject(i);if(row!=null)add(body,text(row.optString("name")+" · "+money(row.optLong("amount")),16,INK,false),12);}
  }else{
   add(body,text("Serverdagi test sessiyasi. Parol va sessiya diskda saqlanmaydi.",14,MUTED,false),16);
   add(body,button("Chiqish",()->run(()->{try{api.request("/api/auth/sign-out",json());}finally{api.clear();workspace="";finance=null;}},()->showAuth(false)),true),0);
  }
 }
 @Override public void onBackPressed(){if(busy)return;if(!workspace.isEmpty()&&!screen.equals("home"))show("home");else if(screen.equals("register"))showAuth(false);else super.onBackPressed();}
 @Override protected void onDestroy(){super.onDestroy();worker.shutdownNow();}
}

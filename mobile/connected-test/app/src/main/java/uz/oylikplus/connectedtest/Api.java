package uz.oylikplus.connectedtest;

import java.io.*;
import java.net.*;
import java.nio.charset.StandardCharsets;
import java.util.*;
import org.json.JSONObject;

/** Isolated local CI transport only. No configurable host, credential persistence, redirect or remote origin. */
final class Api {
 static final String ORIGIN = BuildConfig.TEST_ORIGIN;
 static final boolean HOSTED=BuildConfig.HOSTED_TEST;
 private String pendingFinanceBody,pendingFinanceKey;
 private final CookieManager cookies = new CookieManager(null, CookiePolicy.ACCEPT_ORIGINAL_SERVER);
 private static final Set<String> PATHS = Set.of("/api/auth/sign-up/email", "/api/auth/sign-in/email", "/api/auth/sign-out", "/api/auth/get-session", "/api/workspaces", "/api/finance", "/api/assistant", "/api/native-test/simulate", "/api/native-test/contribution", "/api/smart-finance", "/api/protection", "/api/legal", "/api/family", "/api/security");
 static final class Failure extends Exception {
  final int status;
  Failure(int status) { super("Request failed"); this.status = status; }
 }
 synchronized void clear() { cookies.getCookieStore().removeAll();pendingFinanceBody=null;pendingFinanceKey=null; }
 synchronized JSONObject request(String path, JSONObject body) throws Exception {return request(path,body,null);}
 synchronized JSONObject request(String path, JSONObject body,String invite) throws Exception {
  URI uri = URI.create(ORIGIN + path);
  if (!ORIGIN.equals(uri.getScheme()+"://"+uri.getRawAuthority()) || !PATHS.contains(uri.getPath()) || uri.getFragment()!=null) throw new SecurityException("Local test origin only");
  if(HOSTED&&(!"https".equals(uri.getScheme())||uri.getUserInfo()!=null))throw new SecurityException("HTTPS required");
  if(HOSTED&&("/api/smart-finance".equals(uri.getPath())||"/api/protection".equals(uri.getPath())||"/api/family".equals(uri.getPath())||"/api/security".equals(uri.getPath())))throw new Failure(403);
  if(invite!=null&&(!HOSTED||!"/api/auth/sign-up/email".equals(path)||!invite.matches("[a-f0-9]{64}")))throw new SecurityException("Invalid invite usage");
  boolean financeWrite=body!=null&&"/api/finance".equals(uri.getPath());
  if(financeWrite){String payload=body.toString();if(pendingFinanceKey!=null&&!payload.equals(pendingFinanceBody))throw new Failure(425);if(pendingFinanceKey==null){pendingFinanceBody=payload;pendingFinanceKey=UUID.randomUUID().toString();}}
  try{JSONObject result=exchange(uri,body,invite,financeWrite?pendingFinanceKey:null);if(financeWrite){pendingFinanceBody=null;pendingFinanceKey=null;}return result;}
  catch(Failure e){if(financeWrite&&e.status>=400&&e.status<500&&e.status!=408&&e.status!=425&&e.status!=429){pendingFinanceBody=null;pendingFinanceKey=null;}throw e;}
 }
 private JSONObject exchange(URI uri,JSONObject body,String invite,String key)throws Exception {
  HttpURLConnection c = (HttpURLConnection) uri.toURL().openConnection();
  try {
   c.setConnectTimeout(12000); c.setReadTimeout(12000); c.setInstanceFollowRedirects(false); c.setUseCaches(false);
   c.setRequestMethod(body == null ? "GET" : "POST");
   c.setRequestProperty("Accept","application/json");c.setRequestProperty("Cache-Control","no-store");
   c.setRequestProperty("Origin",ORIGIN);if(key!=null)c.setRequestProperty("Idempotency-Key",key);
   if(invite!=null)c.setRequestProperty("x-oylik-preview-invite",invite);
   for (Map.Entry<String,List<String>> h : cookies.get(uri, Collections.emptyMap()).entrySet())
    for(String v:h.getValue()) c.addRequestProperty(h.getKey(),v);
   if(body!=null) {
    byte[] bytes=body.toString().getBytes(StandardCharsets.UTF_8);if(bytes.length>16384)throw new IOException("Request limit");
    c.setDoOutput(true); c.setRequestProperty("Content-Type","application/json"); c.setFixedLengthStreamingMode(bytes.length);
    try(OutputStream out=c.getOutputStream()){out.write(bytes);}
   }
   int status=c.getResponseCode();
   if(status<200 || status>=300) throw new Failure(status);
   String type=c.getContentType();if(type==null||!type.toLowerCase(Locale.ROOT).startsWith("application/json"))throw new IOException("Unexpected response type");
   cookies.put(uri,c.getHeaderFields());
   try(InputStream in=c.getInputStream(); ByteArrayOutputStream out=new ByteArrayOutputStream()){
    byte[] buf=new byte[4096]; int n;
    while((n=in.read(buf))!=-1){ if(out.size()+n>1048576)throw new IOException("Response limit"); out.write(buf,0,n); }
    return new JSONObject(out.toString("UTF-8"));
   }
  } finally { c.disconnect(); }
 }
}

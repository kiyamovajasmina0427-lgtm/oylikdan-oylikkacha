package uz.oylikplus.connectedtest;

import android.security.keystore.KeyGenParameterSpec;
import android.security.keystore.KeyProperties;
import java.security.KeyStore;
import java.security.MessageDigest;
import java.security.SecureRandom;
import java.nio.charset.StandardCharsets;
import java.util.Arrays;
import javax.crypto.KeyGenerator;
import javax.crypto.Mac;
import javax.crypto.SecretKey;

/** Process-session-only verifier. No PIN or verifier saved to disk; Keystore key is non-exportable. */
final class SessionPin {
 private static final String ALIAS="oylik_connected_test_pin_v1";
 private byte[] salt, verifier;
 private int failures;
 boolean ready(){return verifier!=null;}
 int remaining(){return Math.max(0,5-failures);}
 boolean exhausted(){return failures>=5;}
 void resetFailures(){failures=0;}
 void enroll(String value)throws Exception{
  clear();
  KeyGenerator generator=KeyGenerator.getInstance(KeyProperties.KEY_ALGORITHM_HMAC_SHA256,"AndroidKeyStore");
  generator.init(new KeyGenParameterSpec.Builder(ALIAS,KeyProperties.PURPOSE_SIGN|KeyProperties.PURPOSE_VERIFY).setDigests(KeyProperties.DIGEST_SHA256).build());
  generator.generateKey();
  salt=new byte[32];new SecureRandom().nextBytes(salt);
  verifier=mac(value);failures=0;
 }
 private byte[] mac(String value)throws Exception{
  KeyStore store=KeyStore.getInstance("AndroidKeyStore");store.load(null);
  SecretKey key=(SecretKey)store.getKey(ALIAS,null);if(key==null||salt==null)throw new SecurityException("Missing key");
  Mac mac=Mac.getInstance("HmacSHA256");mac.init(key);mac.update(salt);
  byte[] bytes=value.getBytes(StandardCharsets.US_ASCII);
  try{return mac.doFinal(bytes);}finally{Arrays.fill(bytes,(byte)0);}
 }
 boolean verify(String value)throws Exception{
  if(!ready()||exhausted())return false;
  if(!value.matches("[0-9]{6}")){failures++;return false;}
  byte[] actual=mac(value);boolean ok;
  try{ok=MessageDigest.isEqual(verifier,actual);}finally{Arrays.fill(actual,(byte)0);}
  if(ok)failures=0;else failures++;return ok;
 }
 void clear(){
  if(salt!=null)Arrays.fill(salt,(byte)0);if(verifier!=null)Arrays.fill(verifier,(byte)0);
  salt=null;verifier=null;failures=0;
  try{KeyStore store=KeyStore.getInstance("AndroidKeyStore");store.load(null);if(store.containsAlias(ALIAS))store.deleteEntry(ALIAS);}catch(Exception ignored){}
 }
}

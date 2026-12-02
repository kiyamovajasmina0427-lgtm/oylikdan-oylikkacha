package uz.oylikplus.connectedtest;

import android.security.keystore.KeyGenParameterSpec;
import android.security.keystore.KeyProperties;
import java.security.KeyStore;
import java.security.SecureRandom;
import java.util.Arrays;
import javax.crypto.KeyGenerator;
import javax.crypto.Mac;
import javax.crypto.SecretKey;

/** Process-session biometric opt-in. Each proof requires fresh strong biometric authentication. */
final class SessionBiometric {
 private static final String ALIAS="oylik_device_test_biometric_v1";
 static final class Challenge {
  final Mac operation;
  private final byte[] nonce=new byte[32];
  private boolean used;
  Challenge(Mac operation){this.operation=operation;new SecureRandom().nextBytes(nonce);}
  boolean finish(Mac authenticated)throws Exception{
   if(used||authenticated==null||authenticated!=operation)return false;
   used=true;byte[] result=null;
   try{result=authenticated.doFinal(nonce);return result.length==32;}
   finally{Arrays.fill(nonce,(byte)0);if(result!=null)Arrays.fill(result,(byte)0);}
  }
 }
 Challenge begin(boolean enroll)throws Exception{
  KeyStore store=KeyStore.getInstance("AndroidKeyStore");store.load(null);
  if(enroll){
   clear();
   KeyGenerator generator=KeyGenerator.getInstance(KeyProperties.KEY_ALGORITHM_HMAC_SHA256,"AndroidKeyStore");
   generator.init(new KeyGenParameterSpec.Builder(ALIAS,KeyProperties.PURPOSE_SIGN)
     .setDigests(KeyProperties.DIGEST_SHA256)
     .setUserAuthenticationRequired(true)
     .setUserAuthenticationParameters(0,KeyProperties.AUTH_BIOMETRIC_STRONG)
     .setInvalidatedByBiometricEnrollment(true).build());
   generator.generateKey();
   store.load(null);
  }
  SecretKey key=(SecretKey)store.getKey(ALIAS,null);if(key==null)throw new SecurityException("Biometric key missing");
  Mac mac=Mac.getInstance("HmacSHA256");mac.init(key);
  return new Challenge(mac);
 }
 void clear(){
  try{KeyStore store=KeyStore.getInstance("AndroidKeyStore");store.load(null);if(store.containsAlias(ALIAS))store.deleteEntry(ALIAS);}catch(Exception ignored){}
 }
}

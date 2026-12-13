package dev.elsewhere.mobile;
import java.nio.charset.StandardCharsets;
import java.security.SecureRandom;
import java.util.Arrays;
import javax.crypto.Cipher;
import javax.crypto.SecretKeyFactory;
import javax.crypto.spec.GCMParameterSpec;
import javax.crypto.spec.PBEKeySpec;
import javax.crypto.spec.SecretKeySpec;
final class HandoffCrypto {
 static final int MAX=500000;
 static byte[] random(int n){byte[] b=new byte[n];new SecureRandom().nextBytes(b);return b;}
 static byte[] crypt(boolean encrypt,byte[] data,char[] password,byte[] salt,byte[] iv)throws Exception{
  if(password.length<12||password.length>256||salt.length!=16||iv.length!=12||data.length>MAX+16)throw new IllegalArgumentException("Invalid handoff limits");
  PBEKeySpec spec=new PBEKeySpec(password,salt,310000,256);byte[] key=null;
  try{key=SecretKeyFactory.getInstance("PBKDF2WithHmacSHA256").generateSecret(spec).getEncoded();Cipher cipher=Cipher.getInstance("AES/GCM/NoPadding");cipher.init(encrypt?Cipher.ENCRYPT_MODE:Cipher.DECRYPT_MODE,new SecretKeySpec(key,"AES"),new GCMParameterSpec(128,iv));cipher.updateAAD("elsewhere-sync-v1".getBytes(StandardCharsets.UTF_8));return cipher.doFinal(data);}
  finally{spec.clearPassword();if(key!=null)Arrays.fill(key,(byte)0);}
 }
}

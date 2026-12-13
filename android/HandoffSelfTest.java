package dev.elsewhere.mobile;
import java.nio.charset.StandardCharsets;
import java.util.Base64;
import java.util.Arrays;
public final class HandoffSelfTest {
 public static void main(String[] args)throws Exception{
  byte[] salt=new byte[16],iv=new byte[12],plain="Elsewhere handoff fixture".getBytes(StandardCharsets.UTF_8);
  char[] p="cross-device fixture password".toCharArray();
  byte[] expected=Base64.getDecoder().decode(args[0]);
  if(!Arrays.equals(expected,HandoffCrypto.crypt(true,plain,p,salt,iv)))throw new AssertionError("Node/Java encryption mismatch");
  if(!Arrays.equals(plain,HandoffCrypto.crypt(false,expected,p,salt,iv)))throw new AssertionError("Cross-device decryption failed");
  try{HandoffCrypto.crypt(false,expected,"wrong fixture password".toCharArray(),salt,iv);throw new AssertionError("Wrong passphrase accepted");}catch(javax.crypto.AEADBadTagException expectedError){}
  System.out.println("Node/Java AES-GCM handoff interoperability passed.");
 }
}

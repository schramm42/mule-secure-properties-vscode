import com.mulesoft.modules.configuration.properties.api.EncryptionAlgorithm;
import com.mulesoft.modules.configuration.properties.api.EncryptionMode;
import org.mule.encryption.Encrypter;

import java.nio.charset.StandardCharsets;
import java.util.Base64;

public class GenVectors {
    static final String PLAINTEXT = "Hello, MuleSoft! 12345";

    // algorithm name + a valid key whose UTF-8 byte length matches the algorithm
    static final String[][] CASES = {
        {"AES", "0123456789abcdef"},                 // 16 -> AES-128
        {"AES", "0123456789abcdef01234567"},         // 24 -> AES-192
        {"AES", "0123456789abcdef0123456789abcdef"}, // 32 -> AES-256
        {"Blowfish", "0123456789abcdef"},            // 16
        {"DES", "01234567"},                         // 8
        {"DESede", "0123456789abcdef01234567"},      // 24
        {"RC2", "0123456789abcdef"},                 // 16
    };

    public static void main(String[] args) throws Exception {
        StringBuilder sb = new StringBuilder();
        sb.append("[\n");
        boolean first = true;
        for (String[] c : CASES) {
            EncryptionAlgorithm algo = EncryptionAlgorithm.valueOf(c[0]);
            String key = c[1];
            for (EncryptionMode mode : EncryptionMode.values()) {
                for (boolean randomIV : new boolean[]{false, true}) {
                    try {
                        Encrypter enc = algo.getBuilder()
                            .using(mode).forKey(key).useRandomIVs(randomIV).build();
                        byte[] ct = enc.encrypt(PLAINTEXT.getBytes(StandardCharsets.UTF_8));
                        String b64 = Base64.getEncoder().encodeToString(ct);
                        if (!first) sb.append(",\n");
                        first = false;
                        sb.append("  {")
                          .append("\"algorithm\":\"").append(c[0]).append("\",")
                          .append("\"mode\":\"").append(mode.name()).append("\",")
                          .append("\"key\":\"").append(key).append("\",")
                          .append("\"useRandomIV\":").append(randomIV).append(",")
                          .append("\"plaintext\":\"").append(PLAINTEXT).append("\",")
                          .append("\"ciphertextBase64\":\"").append(b64).append("\"")
                          .append("}");
                    } catch (Exception e) {
                        System.err.println("SKIP " + c[0] + "/" + mode + " randomIV=" + randomIV
                            + " -> " + e.getClass().getSimpleName() + ": " + e.getMessage());
                    }
                }
            }
        }
        sb.append("\n]\n");
        System.out.print(sb);
    }
}

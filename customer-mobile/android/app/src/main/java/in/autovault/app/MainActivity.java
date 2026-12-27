package in.autovault.app;

import android.Manifest;
import android.content.ClipData;
import android.content.Intent;
import android.content.pm.PackageManager;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.util.Base64;
import android.webkit.JavascriptInterface;
import androidx.core.app.ActivityCompat;
import androidx.core.content.ContextCompat;
import androidx.core.content.FileProvider;
import com.getcapacitor.BridgeActivity;
import java.io.File;
import java.io.FileOutputStream;
import java.io.InputStream;
import java.net.HttpURLConnection;
import java.net.URL;
import java.util.ArrayList;
import java.util.List;
import org.json.JSONArray;

public class MainActivity extends BridgeActivity {
    private static final int PERMISSION_REQUEST_CODE = 1001;

    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);
        if (getBridge() != null && getBridge().getWebView() != null) {
            getBridge().getWebView().addJavascriptInterface(new NativeShareBridge(), "AutoVaultNativeShare");
        }
        requestRuntimePermissions();
    }

    private class NativeShareBridge {
        @JavascriptInterface
        public boolean isAvailable() {
            return true;
        }

        @JavascriptInterface
        public void shareToWhatsApp(final String imageUrlsJson, final String messageText, final boolean preferWhatsApp) {
            new Thread(() -> {
                ArrayList<Uri> uris = new ArrayList<>();
                try {
                    File cacheDir = new File(getCacheDir(), "shared_listings");
                    if (!cacheDir.exists()) cacheDir.mkdirs();
                    File[] oldFiles = cacheDir.listFiles();
                    if (oldFiles != null) {
                        for (File f : oldFiles) {
                            // Clear previously cached share photos
                            f.delete();
                        }
                    }

                    JSONArray arr = new JSONArray(imageUrlsJson != null ? imageUrlsJson : "[]");
                    int maxPhotos = Math.min(arr.length(), 10);
                    for (int i = 0; i < maxPhotos; i++) {
                        String rawUrl = arr.optString(i, "");
                        if (rawUrl == null || rawUrl.trim().isEmpty()) continue;
                        String ext = ".jpg";
                        File outFile = null;
                        boolean saved = false;

                        if (rawUrl.startsWith("data:image/") && rawUrl.contains(",")) {
                            if (rawUrl.startsWith("data:image/png")) ext = ".png";
                            else if (rawUrl.startsWith("data:image/webp")) ext = ".webp";
                            outFile = new File(cacheDir, "autovault-car-" + (i + 1) + ext);
                            String base64Part = rawUrl.substring(rawUrl.indexOf(',') + 1);
                            byte[] decoded = Base64.decode(base64Part, Base64.DEFAULT);
                            try (FileOutputStream fos = new FileOutputStream(outFile)) {
                                fos.write(decoded);
                                saved = decoded.length > 0;
                            }
                        } else if (rawUrl.startsWith("http://") || rawUrl.startsWith("https://")) {
                            HttpURLConnection conn = null;
                            try {
                                URL url = new URL(rawUrl);
                                conn = (HttpURLConnection) url.openConnection();
                                conn.setConnectTimeout(10000);
                                conn.setReadTimeout(15000);
                                conn.setInstanceFollowRedirects(true);
                                conn.setRequestProperty("User-Agent", "AutoVaultAndroid/1.0");
                                if (conn.getResponseCode() >= 200 && conn.getResponseCode() < 300) {
                                    String contentType = conn.getContentType();
                                    if (contentType != null) {
                                        if (contentType.contains("png")) ext = ".png";
                                        else if (contentType.contains("webp")) ext = ".webp";
                                    }
                                    outFile = new File(cacheDir, "autovault-car-" + (i + 1) + ext);
                                    try (InputStream is = conn.getInputStream();
                                         FileOutputStream fos = new FileOutputStream(outFile)) {
                                        byte[] buf = new byte[8192];
                                        int read;
                                        int total = 0;
                                        while ((read = is.read(buf)) != -1) {
                                            fos.write(buf, 0, read);
                                            total += read;
                                        }
                                        saved = total > 0;
                                    }
                                }
                            } catch (Exception ignored) {
                            } finally {
                                if (conn != null) conn.disconnect();
                            }
                        }

                        if (saved && outFile != null && outFile.exists()) {
                            Uri contentUri = FileProvider.getUriForFile(
                                MainActivity.this,
                                getPackageName() + ".fileprovider",
                                outFile
                            );
                            uris.add(contentUri);
                        }
                    }
                } catch (Exception ignored) {}

                runOnUiThread(() -> launchNativeShareIntent(uris, messageText != null ? messageText : "", preferWhatsApp));
            }).start();
        }
    }

    private void launchNativeShareIntent(ArrayList<Uri> uris, String messageText, boolean preferWhatsApp) {
        Intent intent;
        if (uris.size() > 1) {
            intent = new Intent(Intent.ACTION_SEND_MULTIPLE);
            intent.setType("image/*");
            intent.putParcelableArrayListExtra(Intent.EXTRA_STREAM, uris);
        } else if (uris.size() == 1) {
            intent = new Intent(Intent.ACTION_SEND);
            intent.setType("image/*");
            intent.putExtra(Intent.EXTRA_STREAM, uris.get(0));
        } else {
            intent = new Intent(Intent.ACTION_SEND);
            intent.setType("text/plain");
        }

        intent.putExtra(Intent.EXTRA_TEXT, messageText);
        intent.addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION);

        if (!uris.isEmpty()) {
            ClipData clip = ClipData.newRawUri("AutoVault Listing Photos", uris.get(0));
            for (int i = 1; i < uris.size(); i++) {
                clip.addItem(new ClipData.Item(uris.get(i)));
            }
            intent.setClipData(clip);
        }

        if (preferWhatsApp) {
            String[] waPackages = new String[] { "com.whatsapp", "com.whatsapp.w4b" };
            for (String pkg : waPackages) {
                try {
                    Intent waIntent = new Intent(intent);
                    waIntent.setPackage(pkg);
                    if (waIntent.resolveActivity(getPackageManager()) != null) {
                        startActivity(waIntent);
                        return;
                    }
                } catch (Exception ignored) {}
            }
        }

        startActivity(Intent.createChooser(intent, "Share Vehicle Listing"));
    }

    private void requestRuntimePermissions() {
        if (Build.VERSION.SDK_INT < Build.VERSION_CODES.M) return;

        String[] requiredPermissions = new String[] {
            Manifest.permission.CAMERA,
            Manifest.permission.RECORD_AUDIO,
            Manifest.permission.ACCESS_FINE_LOCATION,
            Manifest.permission.ACCESS_COARSE_LOCATION
        };

        List<String> missing = new ArrayList<>();
        for (String perm : requiredPermissions) {
            if (ContextCompat.checkSelfPermission(this, perm) != PackageManager.PERMISSION_GRANTED) {
                missing.add(perm);
            }
        }

        if (!missing.isEmpty()) {
            ActivityCompat.requestPermissions(this, missing.toArray(new String[0]), PERMISSION_REQUEST_CODE);
        }
    }
}

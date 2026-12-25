import re,sys,os,shutil,subprocess
m='android/app/src/main/AndroidManifest.xml'
s=open(m,encoding='utf8').read()
izin=['RECORD_AUDIO','VIBRATE','WAKE_LOCK','MODIFY_AUDIO_SETTINGS','BLUETOOTH','BLUETOOTH_ADMIN','BLUETOOTH_CONNECT','REQUEST_INSTALL_PACKAGES']
ek=''.join('    <uses-permission android:name="android.permission.%s"/>\n'%i for i in izin if 'permission.%s"'%i not in s)
# Android 12+: Bluetooth araması konum için kullanılmaz; konum izni yalnız "Konumu kaydet" (ve Android 11 altı Bluetooth) için
if 'permission.BLUETOOTH_SCAN"' not in s: ek+='    <uses-permission android:name="android.permission.BLUETOOTH_SCAN" android:usesPermissionFlags="neverForLocation"/>\n'
if 'permission.ACCESS_FINE_LOCATION"' not in s: ek+='    <uses-permission android:name="android.permission.ACCESS_FINE_LOCATION"/>\n'
if 'permission.ACCESS_COARSE_LOCATION"' not in s: ek+='    <uses-permission android:name="android.permission.ACCESS_COARSE_LOCATION"/>\n'
ek+='    <uses-feature android:name="android.hardware.bluetooth_le" android:required="false"/>\n    <queries><intent><action android:name="android.speech.RecognitionService"/></intent><intent><action android:name="android.intent.action.TTS_SERVICE"/></intent></queries>\n'
s=s.replace('</manifest>',ek+'</manifest>')
# ölçü linkleri programda açılsın
if 'armodeolcu' not in s:
    f=''.join('            <intent-filter><action android:name="android.intent.action.VIEW"/><category android:name="android.intent.category.DEFAULT"/><category android:name="android.intent.category.BROWSABLE"/><data %s/></intent-filter>\n'%d for d in ('android:scheme="armodeolcu"','android:scheme="https" android:host="arigumit87.github.io" android:pathPrefix="/armode-olcu"'))
    # ölçü dosyası: dosyaya dokununca programda açılabilsin
    f+=''.join('            <intent-filter><action android:name="android.intent.action.VIEW"/><category android:name="android.intent.category.DEFAULT"/><data android:scheme="content" android:mimeType="%s"/></intent-filter>\n'%t for t in ('application/json','text/plain','application/octet-stream'))
    assert '</activity>' in s
    s=s.replace('</activity>',f+'        </activity>',1)
s=s.replace('<activity ','<activity android:screenOrientation="portrait" ',1) if 'screenOrientation' not in s else s
open(m,'w',encoding='utf8').write(s)
# ikon
boy={'mdpi':48,'hdpi':72,'xhdpi':96,'xxhdpi':144,'xxxhdpi':192}
res='android/app/src/main/res'
shutil.rmtree(res+'/mipmap-anydpi-v26',ignore_errors=True)
for d,b in boy.items():
    for ad in ('ic_launcher.png','ic_launcher_round.png','ic_launcher_foreground.png'):
        f='%s/mipmap-%s/%s'%(res,d,ad)
        if os.path.exists(f) or ad!='ic_launcher_foreground.png':
            subprocess.check_call(['convert','../icon-512.png','-resize','%dx%d'%(b,b),f])
# sistem çubuklarının altına girmesin
java='''package tr.armode.olcu;

import android.graphics.Color;
import android.os.Bundle;
import android.view.View;
import androidx.core.graphics.Insets;
import androidx.core.view.ViewCompat;
import androidx.core.view.WindowInsetsCompat;
import androidx.core.view.WindowCompat;
import androidx.core.view.WindowInsetsControllerCompat;
import com.getcapacitor.BridgeActivity;

public class MainActivity extends BridgeActivity {
    @Override
    public void onCreate(Bundle savedInstanceState) {
        registerPlugin(RehberPlugin.class);
        registerPlugin(KurulumPlugin.class);
        super.onCreate(savedInstanceState);
        WindowInsetsControllerCompat wc = WindowCompat.getInsetsController(getWindow(), getWindow().getDecorView());
        wc.setAppearanceLightStatusBars(true);
        wc.setAppearanceLightNavigationBars(true);
        View root = findViewById(android.R.id.content);
        root.setBackgroundColor(Color.WHITE);
        ViewCompat.setOnApplyWindowInsetsListener(root, (v, w) -> {
            Insets i = w.getInsets(WindowInsetsCompat.Type.systemBars() | WindowInsetsCompat.Type.displayCutout() | WindowInsetsCompat.Type.ime());
            v.setPadding(i.left, i.top, i.right, i.bottom);
            return WindowInsetsCompat.CONSUMED;
        });
    }
}
'''
open('android/app/src/main/java/tr/armode/olcu/MainActivity.java','w',encoding='utf8').write(java)
# rehberden kişi seçme: telefonun kişi seçicisi açılır, rehber izni gerekmez
rehber='''package tr.armode.olcu;

import android.app.Activity;
import android.content.Intent;
import android.database.Cursor;
import android.net.Uri;
import android.provider.ContactsContract.CommonDataKinds.Phone;
import androidx.activity.result.ActivityResult;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.ActivityCallback;
import com.getcapacitor.annotation.CapacitorPlugin;

@CapacitorPlugin(name = "Rehber")
public class RehberPlugin extends Plugin {
    @PluginMethod
    public void sec(PluginCall call) {
        startActivityForResult(call, new Intent(Intent.ACTION_PICK, Phone.CONTENT_URI), "secildi");
    }

    @ActivityCallback
    private void secildi(PluginCall call, ActivityResult sonuc) {
        if (call == null) return;
        JSObject r = new JSObject();
        Intent d = sonuc.getData();
        if (sonuc.getResultCode() == Activity.RESULT_OK && d != null && d.getData() != null) {
            Uri u = d.getData();
            try (Cursor c = getContext().getContentResolver().query(u, new String[]{Phone.DISPLAY_NAME, Phone.NUMBER}, null, null, null)) {
                if (c != null && c.moveToFirst()) {
                    r.put("ad", c.getString(0));
                    r.put("tel", c.getString(1));
                }
            } catch (Exception e) {
                call.reject("okunamadi");
                return;
            }
        }
        call.resolve(r);
    }
}
'''
open('android/app/src/main/java/tr/armode/olcu/RehberPlugin.java','w',encoding='utf8').write(rehber)
# "Güncelle": indirilen APK için Android'in kurulum ekranını açar (onayı kullanıcı verir)
kurulum='''package tr.armode.olcu;

import android.content.Context;
import android.content.Intent;
import android.media.AudioAttributes;
import android.media.AudioFormat;
import android.media.AudioManager;
import android.media.AudioTrack;
import android.net.Uri;
import android.print.PrintAttributes;
import android.print.PrintManager;
import androidx.core.content.FileProvider;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;
import java.io.File;

@CapacitorPlugin(name = "Kurulum")
public class KurulumPlugin extends Plugin {
    @PluginMethod
    public void kur(PluginCall call) {
        try {
            File f = new File(getContext().getCacheDir(), "ARMODE-Olcu.apk");
            Uri u = FileProvider.getUriForFile(getContext(), getContext().getPackageName() + ".fileprovider", f);
            Intent i = new Intent(Intent.ACTION_VIEW);
            i.setDataAndType(u, "application/vnd.android.package-archive");
            i.addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION | Intent.FLAG_ACTIVITY_NEW_TASK);
            getContext().startActivity(i);
            call.resolve();
        } catch (Exception e) {
            call.reject("kurulamadi");
        }
    }

    // 3B çizim sahnesi yatay kullanılabilir; uygulamanın geri kalanı dikey
    @PluginMethod
    public void yon(PluginCall call) {
        final boolean yatay = "yatay".equals(call.getString("yon", "dikey"));
        getActivity().runOnUiThread(() -> {
            getActivity().setRequestedOrientation(yatay ? android.content.pm.ActivityInfo.SCREEN_ORIENTATION_SENSOR_LANDSCAPE : android.content.pm.ActivityInfo.SCREEN_ORIENTATION_PORTRAIT);
            call.resolve();
        });
    }

    // çizim sahnesinde durum ve gezinme çubuklarını gizler
    @PluginMethod
    public void tam(PluginCall call) {
        final boolean ac = Boolean.TRUE.equals(call.getBoolean("ac", false));
        getActivity().runOnUiThread(() -> {
            android.view.Window w = getActivity().getWindow();
            androidx.core.view.WindowInsetsControllerCompat c = androidx.core.view.WindowCompat.getInsetsController(w, w.getDecorView());
            c.setSystemBarsBehavior(androidx.core.view.WindowInsetsControllerCompat.BEHAVIOR_SHOW_TRANSIENT_BARS_BY_SWIPE);
            if (ac) c.hide(androidx.core.view.WindowInsetsCompat.Type.systemBars());
            else c.show(androidx.core.view.WindowInsetsCompat.Type.systemBars());
            call.resolve();
        });
    }

    // render görüntüsünü telefonun galerisine (Resimler/ARMODE) yazar; izin gerekmez (Android 10+)
    @PluginMethod
    public void galeri(PluginCall call) {
        if (android.os.Build.VERSION.SDK_INT < 29) { call.reject("eski android"); return; }
        try {
            android.content.ContentValues v = new android.content.ContentValues();
            v.put(android.provider.MediaStore.Images.Media.DISPLAY_NAME, call.getString("ad", "ARMODE.jpg"));
            v.put(android.provider.MediaStore.Images.Media.MIME_TYPE, "image/jpeg");
            v.put(android.provider.MediaStore.Images.Media.RELATIVE_PATH, "Pictures/ARMODE");
            android.content.ContentResolver cr = getContext().getContentResolver();
            Uri u = cr.insert(android.provider.MediaStore.Images.Media.EXTERNAL_CONTENT_URI, v);
            try (java.io.OutputStream o = cr.openOutputStream(u)) {
                o.write(android.util.Base64.decode(call.getString("data", ""), android.util.Base64.DEFAULT));
            }
            call.resolve();
        } catch (Exception e) {
            call.reject("yazilamadi");
        }
    }

    private boolean kisik = false;

    private void ses(boolean kis) {
        if (kis == kisik) return;
        kisik = kis;
        AudioManager am = (AudioManager) getContext().getSystemService(Context.AUDIO_SERVICE);
        int[] yollar = { AudioManager.STREAM_MUSIC, AudioManager.STREAM_SYSTEM, AudioManager.STREAM_NOTIFICATION };
        for (int y : yollar) {
            try { am.adjustStreamVolume(y, kis ? AudioManager.ADJUST_MUTE : AudioManager.ADJUST_UNMUTE, 0); } catch (Exception e) { }
        }
    }

    // sesli girişin onay tınlaması: alarm kanalından çalar, kısılan medya sesinden etkilenmez
    @PluginMethod
    public void cin(PluginCall call) {
        if (!Boolean.TRUE.equals(call.getBoolean("dene", false))) {
            final boolean ok = Boolean.TRUE.equals(call.getBoolean("ok", true));
            new Thread(() -> tinla(ok)).start();
        }
        call.resolve();
    }

    private void tinla(boolean ok) {
        AudioTrack tr = null;
        try {
            int hz = 44100, len = hz * 55 / 100;
            // {frekans, baslangic sn, sure sn, siddet}
            double[][] notalar = ok
                ? new double[][] { { 784, 0, .16, .16 }, { 1175, .09, .28, .14 }, { 1568, .09, .28, .04 } }
                : new double[][] { { 330, 0, .18, .12 }, { 262, .12, .26, .10 } };
            short[] pcm = new short[len];
            for (int i = 0; i < len; i++) {
                double t = i / (double) hz, v = 0;
                for (double[] n : notalar) {
                    double x = t - n[1];
                    if (x < 0 || x > n[2]) continue;
                    double zarf = x < .015 ? x / .015 : Math.pow(0.001, (x - .015) / (n[2] - .015));
                    v += n[3] * zarf * Math.sin(2 * Math.PI * n[0] * x);
                }
                pcm[i] = (short) (Math.max(-1, Math.min(1, v * 1.8)) * 32767);
            }
            tr = new AudioTrack.Builder()
                .setAudioAttributes(new AudioAttributes.Builder().setUsage(AudioAttributes.USAGE_ALARM).setContentType(AudioAttributes.CONTENT_TYPE_SONIFICATION).build())
                .setAudioFormat(new AudioFormat.Builder().setEncoding(AudioFormat.ENCODING_PCM_16BIT).setSampleRate(hz).setChannelMask(AudioFormat.CHANNEL_OUT_MONO).build())
                .setBufferSizeInBytes(len * 2)
                .setTransferMode(AudioTrack.MODE_STATIC)
                .build();
            tr.write(pcm, 0, len);
            tr.play();
            Thread.sleep(900);
        } catch (Exception e) {
        } finally {
            if (tr != null) tr.release();
        }
    }

    @PluginMethod
    public void sessiz(PluginCall call) {
        ses(Boolean.TRUE.equals(call.getBoolean("ac", false)));
        call.resolve();
    }

    @Override
    protected void handleOnPause() {
        ses(false);
        super.handleOnPause();
    }

    @PluginMethod
    public void yazdir(final PluginCall call) {
        final String ad = call.getString("ad", "ARMODE Olcu");
        getActivity().runOnUiThread(() -> {
            try {
                PrintManager pm = (PrintManager) getActivity().getSystemService(Context.PRINT_SERVICE);
                pm.print(ad, getBridge().getWebView().createPrintDocumentAdapter(ad), new PrintAttributes.Builder().setMediaSize(PrintAttributes.MediaSize.ISO_A4).build());
                call.resolve();
            } catch (Exception e) {
                call.reject("yazdirilamadi");
            }
        });
    }
}
'''
open('android/app/src/main/java/tr/armode/olcu/KurulumPlugin.java','w',encoding='utf8').write(kurulum)

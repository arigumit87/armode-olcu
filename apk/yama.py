import re,sys,os,shutil,subprocess
m='android/app/src/main/AndroidManifest.xml'
s=open(m,encoding='utf8').read()
izin=['RECORD_AUDIO','VIBRATE','WAKE_LOCK','MODIFY_AUDIO_SETTINGS','BLUETOOTH','BLUETOOTH_ADMIN','BLUETOOTH_SCAN','BLUETOOTH_CONNECT','ACCESS_FINE_LOCATION']
ek=''.join('    <uses-permission android:name="android.permission.%s"/>\n'%i for i in izin if 'permission.%s"'%i not in s)
ek+='    <uses-feature android:name="android.hardware.bluetooth_le" android:required="false"/>\n    <queries><intent><action android:name="android.speech.RecognitionService"/></intent></queries>\n'
s=s.replace('</manifest>',ek+'</manifest>')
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

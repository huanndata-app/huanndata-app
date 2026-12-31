package app.annadata;

import android.app.Activity;
import android.content.ActivityNotFoundException;
import android.content.ClipData;
import android.content.Intent;
import android.graphics.Color;
import android.graphics.Insets;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.provider.MediaStore;
import android.speech.RecognizerIntent;
import android.speech.tts.TextToSpeech;
import android.util.Base64;
import android.view.View;
import android.view.WindowInsets;
import android.webkit.JavascriptInterface;
import android.webkit.ValueCallback;
import android.webkit.WebChromeClient;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.widget.FrameLayout;
import android.widget.Toast;
import org.json.JSONArray;
import org.json.JSONObject;
import java.io.File;
import java.io.FileOutputStream;
import java.io.InputStream;
import java.io.OutputStream;
import java.nio.charset.StandardCharsets;
import java.text.SimpleDateFormat;
import java.util.ArrayList;
import java.util.Date;
import java.util.Locale;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;

public final class MainActivity extends Activity {
    private static final int PICK=10, CAPTURE=11, SAVE=12, SPEECH=13;
    private static final int GRANTS=Intent.FLAG_GRANT_READ_URI_PERMISSION|Intent.FLAG_GRANT_WRITE_URI_PERMISSION;
    private volatile DisplayPrefs display;
    @Override public void onConfigurationChanged(android.content.res.Configuration config){
        super.onConfigurationChanged(config);refreshDisplay();
    }
    private void refreshDisplay(){
        display=new DisplayPrefs(this);display.applyBars();
        if(speech!=null){speech.stop();speech.shutdown();speech=null;}
        if(web!=null){
            if(web.getParent() instanceof FrameLayout)((FrameLayout)web.getParent()).setBackgroundColor(display.background);
            web.setBackgroundColor(display.background);
            web.evaluateJavascript("window.dispatchEvent(new Event('displaychange'))",null);
        }
    }
    private WebView web;
    private ValueCallback<Uri[]> chooser;
    private Uri camera;
    private final ArrayList<File> captured=new ArrayList<>();
    private byte[] pendingSave;
    private final ExecutorService io=Executors.newSingleThreadExecutor();
    private TextToSpeech speech;
    private boolean canSpeak;
    private String firstReading;

    @Override protected void onCreate(Bundle state){
        super.onCreate(state);
        refreshDisplay();Photos.clearOld(this);
        FrameLayout frame=new FrameLayout(this);
        frame.setBackgroundColor(display.background);
        setContentView(frame);
        if(Build.VERSION.SDK_INT>=30) configureInsets(frame);
        if(Build.VERSION.SDK_INT>=33) getOnBackInvokedDispatcher().registerOnBackInvokedCallback(0,this::back);
        try {
            web=new WebView(this);
        }catch(RuntimeException | LinkageError unavailable){
            showRecovery(frame);
            return;
        }
        // Older Chromium can abort inside the accelerated Skia glyph renderer.
        android.content.pm.PackageInfo provider=WebView.getCurrentWebViewPackage();
        if(provider!=null && provider.versionName!=null && provider.versionName.matches("([0-6]?[0-9]|7[0-4])[.].*"))
            web.setLayerType(android.view.View.LAYER_TYPE_SOFTWARE,null);
        web.setBackgroundColor(display.background);
        frame.addView(web,new FrameLayout.LayoutParams(-1,-1));
        WebSettings settings=web.getSettings();
        settings.setJavaScriptEnabled(true);
        settings.setDomStorageEnabled(true);
        settings.setAllowFileAccess(false);
        settings.setAllowContentAccess(false);
        settings.setMixedContentMode(WebSettings.MIXED_CONTENT_NEVER_ALLOW);
        settings.setJavaScriptCanOpenWindowsAutomatically(false);
        settings.setSupportMultipleWindows(false);
        settings.setCacheMode(WebSettings.LOAD_NO_CACHE);
        web.setWebViewClient(new Assets(this));
        web.setWebChromeClient(new WebChromeClient(){
            @Override public boolean onShowFileChooser(WebView browser,ValueCallback<Uri[]> cb,FileChooserParams p){
                if(chooser!=null){cb.onReceiveValue(null);return true;}
                chooser=cb;
                boolean images=false;
                for(String type:p.getAcceptTypes()) if(type.startsWith("image/"))images=true;
                if(images && p.isCaptureEnabled()) launchCamera();
                else openFile(images);
                return true;
            }
        });
        web.addJavascriptInterface(new Phone(),"AnnadataAndroid");
        web.loadUrl(Assets.ROOT+("market".equals(getIntent().getStringExtra("tab"))?"#market":""));
    }

    void rendererStopped(WebView failed){
        if(web!=failed)return;
        chooser=null;
        FrameLayout frame=(FrameLayout)failed.getParent();
        frame.removeView(failed);
        failed.destroy();
        web=null;
        showRecovery(frame);
    }
    private void showRecovery(FrameLayout frame){
        if(isFinishing() || isDestroyed())return;

        android.widget.LinearLayout panel=new android.widget.LinearLayout(this);
        panel.setOrientation(android.widget.LinearLayout.VERTICAL);
        panel.setGravity(android.view.Gravity.CENTER);
        int pad=(int)(24*getResources().getDisplayMetrics().density);
        panel.setPadding(pad,pad,pad,pad);
        android.widget.TextView message=new android.widget.TextView(this);
        message.setText(display.tr("હું અન્નદાતા\n\nએપની સ્ક્રીન બંધ થઈ ગઈ છે. ફરી ખોલો. જો આ ફરી થાય તો Play Storeમાંથી Android System WebView અને Chrome અપડેટ કરો."));
        message.setGravity(android.view.Gravity.CENTER);
        message.setTextSize(18);
        message.setTextColor(display.dark?0xffa2edbb:Color.rgb(22,78,55));
        message.setPadding(0,0,0,pad);
        panel.addView(message);
        android.widget.Button again=new android.widget.Button(this);
        again.setText(display.tr("ફરી ખોલો"));
        again.setOnClickListener(v->recreate());
        panel.addView(again);
        android.widget.Button online=new android.widget.Button(this);
        online.setText(display.tr("મારી ખાનગી વેબ એપ ખોલો"));
        online.setOnClickListener(v->new Phone().openWeb());
        panel.addView(online);
        android.widget.Button back=new android.widget.Button(this);
        back.setText(display.tr("ભાવ અને પાનની તપાસ પર પાછા જાઓ"));
        back.setOnClickListener(v->finish());
        panel.addView(back);
        frame.addView(panel,new FrameLayout.LayoutParams(-1,-1));
    }

    private void configureInsets(View frame){
        getWindow().setDecorFitsSystemWindows(false);
        frame.setOnApplyWindowInsetsListener((v,window)->{
            Insets bars=window.getInsets(WindowInsets.Type.systemBars()|WindowInsets.Type.displayCutout()|WindowInsets.Type.ime());
            v.setPadding(bars.left,bars.top,bars.right,bars.bottom);
            return WindowInsets.CONSUMED;
        });
    }
    @Override public void onBackPressed(){back();}
    private void back(){
        if(web==null){finish();return;}
        web.evaluateJavascript("(function(){var d=document.querySelector('dialog[open] button.circle')||document.querySelector('.scrim .sheet .primary');if(d){d.click();return true;}return false})()",closed->{
            if("true".equals(closed)||isFinishing())return;
            if(web!=null && web.canGoBack())web.goBack();else finish();
        });
    }
    private void toast(String message){
        runOnUiThread(()->Toast.makeText(this,display.tr(message),Toast.LENGTH_SHORT).show());
    }
    private void finishPicker(Uri u){
        ValueCallback<Uri[]> cb=chooser;
        chooser=null;
        if(cb!=null) cb.onReceiveValue(u==null?null:new Uri[]{u});
    }
    private void openFile(boolean images){
        Intent i=new Intent(Intent.ACTION_OPEN_DOCUMENT).addCategory(Intent.CATEGORY_OPENABLE)
            .setType(images?"image/*":"*/*").addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION);
        try{startActivityForResult(i,PICK);}catch(RuntimeException e){finishPicker(null);toast("ફાઇલ પસંદ કરી શકાઈ નથી.");}
    }
    private void launchCamera(){
        camera=Photos.allocate(this,true);
        Intent i=new Intent(MediaStore.ACTION_IMAGE_CAPTURE);
        i.putExtra(MediaStore.EXTRA_OUTPUT,camera);
        i.setClipData(ClipData.newRawUri("પાકનો ફોટો",camera));
        i.addFlags(GRANTS);
        try{startActivityForResult(i,CAPTURE);}
        catch(RuntimeException e){revokeUriPermission(camera,GRANTS);camera=null;toast("કૅમેરા મળી શક્યો નથી. ફોટો પસંદ કરો.");openFile(true);}
    }
    @Override protected void onActivityResult(int request,int result,Intent data){
        super.onActivityResult(request,result,data);
        boolean ok=result==RESULT_OK;
        Uri selected=ok && data!=null?data.getData():null;
        if(selected!=null && (!"content".equals(selected.getScheme()) ||
            (getPackageName()+".photos").equals(selected.getAuthority())))selected=null;
        if(request==PICK)finishPicker(selected);
        else if(request==CAPTURE){
            Uri output=camera;
            camera=null;
            if(output==null){finishPicker(null);return;}
            revokeUriPermission(output,GRANTS);
            File f=Photos.file(this,output);
            if(ok && f.length()>0){
                captured.add(f);
                finishPicker(output);
            }else{
                f.delete();
                finishPicker(selected);
                if(ok && selected==null)toast("ફોટો મળ્યો નથી. ગેલેરીમાંથી પસંદ કરો.");
            }
        }else if(request==SAVE){
            final byte[] bytes=pendingSave;
            pendingSave=null;
            final Uri target=selected;
            if(target!=null && bytes!=null)io.execute(()->{
                try(OutputStream out=getContentResolver().openOutputStream(target,"wt")){
                    out.write(bytes);out.flush();
                    toast("ફાઇલ સાચવી લીધી.");
                }catch(Exception e){toast("ફાઇલ સાચવી શકાઈ નથી.");}
            });
        }else if(request==SPEECH){
            ArrayList<String> words=ok&&data!=null?data.getStringArrayListExtra(RecognizerIntent.EXTRA_RESULTS):null;
            heard(words==null || words.isEmpty()?"":words.get(0));
        }
    }
    private void heard(String text){
        if(web==null)return;
        web.evaluateJavascript("window.dispatchEvent(new CustomEvent('annadata-speech',{detail:"+JSONObject.quote(text)+"}))",null);
    }
    private void save(byte[] bytes, String mime, String ext){
        runOnUiThread(()->{
            if(pendingSave!=null || isFinishing())return;
            pendingSave=bytes;
            Intent i=new Intent(Intent.ACTION_CREATE_DOCUMENT).addCategory(Intent.CATEGORY_OPENABLE).setType(mime);
            String time=new SimpleDateFormat("yyyy-MM-dd-HHmmss",Locale.US).format(new Date());
            i.putExtra(Intent.EXTRA_TITLE,"annadata-"+time+ext);
            try{startActivityForResult(i,SAVE);}catch(RuntimeException e){pendingSave=null;toast("ફાઇલ સાચવી શકાઈ નથી.");}
        });
    }
    private byte[] jpeg(String url){
        if(url==null||url.length()>4000000 || !url.startsWith("data:image/jpeg;base64,"))throw new IllegalArgumentException();
        return Base64.decode(url.substring(23),Base64.DEFAULT);
    }
    private void read(String text){
        if(speech==null){
            firstReading=text;
            speech=new TextToSpeech(this,status->{
                if(speech==null)return;
                canSpeak=status==TextToSpeech.SUCCESS && speech.setLanguage(Locale.forLanguageTag(display.lang+"-IN"))>=0;
                read(firstReading);
            });
        }else if(!canSpeak || speech.speak(text,TextToSpeech.QUEUE_FLUSH,null,"farm")==TextToSpeech.ERROR)
            toast("ફોનમાં ગુજરાતી અવાજ સેટ કરો.");
    }
    // Exposed only on the local, script-restricted app origin. No generic file or network APIs.
    public final class Phone {
        @JavascriptInterface public String appearance(){return display.state();}
        @JavascriptInterface public void settings(){
            runOnUiThread(()->display.show(MainActivity.this::refreshDisplay));
        }
        // The dashboard uses Android inference too, even without WebAssembly SIMD.
        @JavascriptInterface public void inspectLeaf(String request,String url,String crop){
            if(request==null||!request.matches("[a-zA-Z0-9-]{1,48}")||io.isShutdown())return;
            io.execute(()->{
                String report;
                try{
                    byte[] data=jpeg(url);
                    android.graphics.BitmapFactory.Options options=new android.graphics.BitmapFactory.Options();
                    options.inJustDecodeBounds=true;
                    android.graphics.BitmapFactory.decodeByteArray(data,0,data.length,options);
                    if(options.outWidth<1||options.outHeight<1||options.outHeight>1100||options.outWidth>1100)
                        throw new IllegalArgumentException();
                    android.graphics.Bitmap image=android.graphics.BitmapFactory.decodeByteArray(data,0,data.length);
                    JSONObject config=new JSONObject(new String(Leaf.asset(MainActivity.this,"native.json"),StandardCharsets.UTF_8));
                    report=Leaf.classify(MainActivity.this,Leaf.scores(MainActivity.this,image),crop,config);
                }catch(Exception|LinkageError|OutOfMemoryError e){
                    report="AI તપાસ પૂરી થઈ નથી. મુખ્ય સ્ક્રીન પર પાન તપાસો ખોલીને ફરી પ્રયત્ન કરો.";
                }
                String script="window.dispatchEvent(new CustomEvent('leaf-"+request+"',{detail:"+JSONObject.quote(report)+"}))";
                runOnUiThread(()->{if(web!=null&&!isDestroyed())web.evaluateJavascript(script,null);});
            });
        }
        @JavascriptInterface public String selectedMarket(){
            return getSharedPreferences(QuickActivity.PREFERENCES,0).getString("yard","");
        }
        @JavascriptInterface public void selectMarket(String yard){
            if(yard!=null && !yard.isEmpty() && yard.length()<=120)
                getSharedPreferences(QuickActivity.PREFERENCES,0).edit().putString("yard",yard).apply();
        }
        @JavascriptInterface public void backup(String text){
            try{
                if(text==null||text.length()>3000000)throw new IllegalArgumentException();
                new JSONObject(text);
                byte[] bytes=text.getBytes(StandardCharsets.UTF_8);
                if(bytes.length>3000000)throw new IllegalArgumentException();
                save(bytes,"application/json",".json");
            }catch(Exception e){toast("બૅકઅપ બનાવી શકાયો નથી.");}
        }
        @JavascriptInterface public void savePhoto(String url){
            try{save(jpeg(url),"image/jpeg",".jpg");}catch(Exception e){toast("ફોટો સાચવી શકાયો નથી.");}
        }
        @JavascriptInterface public void share(String message,String photos){
            try{
                if(message==null||message.length()>6000||photos==null||photos.length()>12000000)throw new IllegalArgumentException();
                JSONArray list=new JSONArray(photos);
                if(list.length()>3)throw new IllegalArgumentException();
                ArrayList<Uri> items=new ArrayList<>();
                for(int k=0;k<list.length();k++){
                    Uri u=Photos.allocate(MainActivity.this,false);
                    try(FileOutputStream out=new FileOutputStream(Photos.file(MainActivity.this,u))){
                        out.write(jpeg(list.getString(k)));
                    }
                    items.add(u);
                }
                Intent send=new Intent(items.size()>1?Intent.ACTION_SEND_MULTIPLE:Intent.ACTION_SEND);
                send.putExtra(Intent.EXTRA_TEXT,message);
                send.setType(items.isEmpty()?"text/plain":"image/jpeg");
                if(!items.isEmpty()){
                    if(items.size()==1)send.putExtra(Intent.EXTRA_STREAM,items.get(0));
                    else send.putParcelableArrayListExtra(Intent.EXTRA_STREAM,items);
                    ClipData clip=ClipData.newRawUri("પાક",items.get(0));
                    for(int n=1;n<items.size();n++)clip.addItem(new ClipData.Item(items.get(n)));
                    send.setClipData(clip);
                    send.addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION);
                }
                runOnUiThread(()->{
                    try{startActivity(Intent.createChooser(send,display.tr("રિપોર્ટ મોકલો")));}
                    catch(ActivityNotFoundException e){toast("શેર કરવા માટે એપ મળી નથી.");}
                });
            }catch(Exception e){toast("રિપોર્ટ શેર કરી શકાયો નથી.");}
        }
        @JavascriptInterface public void speak(String text){
            if(text!=null && text.length()<=4000)runOnUiThread(()->read(text));
        }
        @JavascriptInterface public void listen(){
            runOnUiThread(()->{
                Intent i=new Intent(RecognizerIntent.ACTION_RECOGNIZE_SPEECH);
                i.putExtra(RecognizerIntent.EXTRA_LANGUAGE_MODEL,RecognizerIntent.LANGUAGE_MODEL_FREE_FORM);
                i.putExtra(RecognizerIntent.EXTRA_LANGUAGE,display.lang+"-IN");
                i.putExtra(RecognizerIntent.EXTRA_PROMPT,display.tr("તમારો પ્રશ્ન પૂછો"));
                try{startActivityForResult(i,SPEECH);}
                catch(RuntimeException e){heard("");toast("અવાજની સેવા મળી નથી. પ્રશ્ન લખો.");}
            });
        }
        @JavascriptInterface public void openWeb(){
            try(InputStream in=getAssets().open("online.txt")){
                byte[] bytes=new byte[512];
                String url=new String(bytes,0,in.read(bytes),StandardCharsets.US_ASCII).trim();
                if(!url.matches("https://[a-z0-9-]+\\.chatgpt\\.site/?"))throw new IllegalArgumentException();
                runOnUiThread(()->Assets.open(MainActivity.this,Uri.parse(url)));
            }catch(Exception e){toast("આ આવૃત્તિમાં વેબ લિંક જોડેલી નથી.");}
        }
    }

    @Override protected void onDestroy(){
        finishPicker(null);
        if(camera!=null)revokeUriPermission(camera,GRANTS);
        for(File f:captured)f.delete();
        if(speech!=null){speech.stop();speech.shutdown();speech=null;}
        io.shutdown();
        if(web!=null){
            web.removeJavascriptInterface("AnnadataAndroid");
            ((FrameLayout)web.getParent()).removeView(web);
            web.destroy();
        }
        super.onDestroy();
    }
}

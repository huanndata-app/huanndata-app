package app.annadata;

import android.app.Activity;
import android.content.ClipData;
import android.content.Intent;
import android.graphics.Bitmap;
import android.graphics.Color;
import android.graphics.Typeface;
import android.graphics.drawable.GradientDrawable;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.provider.MediaStore;
import android.view.Gravity;
import android.view.View;
import android.view.ViewGroup;
import android.view.WindowInsets;
import android.widget.*;
import java.io.File;
import java.text.NumberFormat;
import java.util.ArrayList;
import java.util.Locale;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;
import org.json.JSONArray;
import org.json.JSONObject;

/** Launch directly into prices or the scanner, including on phones without WebView. */
public final class QuickActivity extends Activity {
    private int GREEN=0xff154e36,INK=0xff203b2d,LIGHT=0xffe5f2e7,WHITE=Color.WHITE,
        GOLD=0xffffd356,MUTED=0xff526959,PAPER=0xfff5f8f3;
    private static final int PICK=25,CAPTURE=26;
    private static final int GRANTS=Intent.FLAG_GRANT_READ_URI_PERMISSION|Intent.FLAG_GRANT_WRITE_URI_PERMISSION;
    private final ExecutorService worker=Executors.newSingleThreadExecutor();
    private JSONObject config;
    private LinearLayout market;
    private ScrollView scanner;
    private Button priceTab,leafTab,take,pick,run;
    private Spinner yard,day,crop;
    private TextView caption,summary;
    private ListView list;
    private JSONArray days;
    // Only the current photo's scores, in memory. Always recheck the selected crop.
    private Leaf.Scores lastScores;
    static final String PREFERENCES="annadata_markets";
    private ImageView preview;
    private Bitmap picture;
    private Uri camera;
    private Typeface regular,bold;
    private int loaded=-1;

    private int dp(int n){return Math.round(n*getResources().getDisplayMetrics().density);}
    private GradientDrawable card(int color,int radius){
        GradientDrawable bg=new GradientDrawable();bg.setColor(color);bg.setCornerRadius(dp(radius));return bg;
    }
    private LinearLayout box(boolean horizontal){
        LinearLayout layout=new LinearLayout(this);
        layout.setOrientation(horizontal?LinearLayout.HORIZONTAL:LinearLayout.VERTICAL);
        if(horizontal)layout.setGravity(Gravity.CENTER_VERTICAL);
        return layout;
    }
    private TextView label(String text,int size,int color,boolean heavy){
        TextView t=new TextView(this);
        t.setText(display.tr(text));t.setTextColor(color);t.setTextSize(size);t.setTypeface(heavy?bold:regular);
        t.setGravity(Gravity.CENTER_VERTICAL);return t;
    }
    private Button action(String title,String tag,View.OnClickListener tap){
        Button b=new Button(this);
        b.setTag(tag);b.setText(display.tr(title));b.setAllCaps(false);b.setTextSize(15);
        b.setTextColor(GREEN);b.setTypeface(bold);b.setMinWidth(0);b.setMinimumWidth(0);
        b.setBackground(card(LIGHT,14));b.setPadding(dp(8),dp(6),dp(8),dp(6));
        b.setMinHeight(dp(48));b.setOnClickListener(tap);return b;
    }
    private void add(LinearLayout parent,View child,int top){
        LinearLayout.LayoutParams p=new LinearLayout.LayoutParams(-1,-2);
        p.topMargin=dp(top);parent.addView(child,p);
    }
    private void flex(LinearLayout row,View child,float weight,int gap){
        LinearLayout.LayoutParams p=new LinearLayout.LayoutParams(0,-2,weight);
        p.leftMargin=dp(gap);row.addView(child,p);
    }
    private Spinner spinner(String tag){
        Spinner s=new Spinner(this);
        s.setTag(tag);s.setMinimumHeight(dp(48));s.setBackground(card(WHITE,12));return s;
    }
    private void options(Spinner s,ArrayList<String> choices){
        s.setAdapter(new ArrayAdapter<String>(this,android.R.layout.simple_spinner_dropdown_item,choices){
            private View row(int index,boolean collapsed){
                TextView t=label(getItem(index),15,GREEN,true);
                if(collapsed)t.append("   ▾");else t.setBackgroundColor(WHITE);
                t.setPadding(dp(10),dp(7),dp(6),dp(7));t.setMinHeight(dp(48));return t;
            }
            @Override public View getView(int pos,View reuse,ViewGroup p){return row(pos,true);}
            @Override public View getDropDownView(int pos,View reuse,ViewGroup p){return row(pos,false);}
        });
    }
    private interface Select{void choose(int index);}
    private void listen(Spinner s,Select fn){
        s.setOnItemSelectedListener(new AdapterView.OnItemSelectedListener(){
            public void onItemSelected(AdapterView<?> a,View v,int pos,long id){fn.choose(pos);}
            public void onNothingSelected(AdapterView<?> a){}
        });
    }
    private void openFull(String page){
        Intent intent=new Intent(this,MainActivity.class);
        intent.putExtra("tab",page);startActivity(intent);
    }
    @Override protected void onCreate(Bundle state){
        super.onCreate(state);
        if(state!=null)camera=state.getParcelable("camera");
        display=new DisplayPrefs(this);
        display.applyBars();
        if(state==null && isTaskRoot() && android.animation.ValueAnimator.areAnimatorsEnabled()){
            setContentView(new HarvestIntro(this,display,this::openMarket));
        }else openMarket();
    }
    private void openMarket(){
        if(isDestroyed()||isFinishing())return;
        Photos.clearOld(this);
        render();
    }
    private DisplayPrefs display;
    private String result="";
    private int shownCrop;
    private boolean working;
    private void showResult(String value){
        result=value;summary.setText(display.tr(value));
    }
    @Override public void onConfigurationChanged(android.content.res.Configuration config){
        super.onConfigurationChanged(config);refresh();
    }
    private void refresh(){
        if(yard!=null && !display.state().equals(new DisplayPrefs(this).state()))render();
    }
    private void render(){
        boolean scanning=leafTab!=null&&leafTab.isSelected();
        int previous=loaded, date=day==null?0:day.getSelectedItemPosition();
        shownCrop=crop==null?0:Math.max(0,crop.getSelectedItemPosition());
        loaded=-1;
        display=new DisplayPrefs(this);
        display.applyBars();
        boolean dark=display.dark;
        GREEN=dark?0xff92e4b0:0xff154e36;INK=dark?0xffecf6ef:0xff203b2d;
        LIGHT=dark?0xff234232:0xffe5f2e7;WHITE=dark?0xff192d24:Color.WHITE;
        MUTED=dark?0xffbad1c2:0xff526959;PAPER=display.background;
        regular=display.lang.equals("gu")?Typeface.createFromAsset(getAssets(),"site/gu-Regular.ttf"):Typeface.DEFAULT;
        bold=display.lang.equals("gu")?Typeface.createFromAsset(getAssets(),"site/gu-Bold.ttf"):Typeface.DEFAULT_BOLD;
        LinearLayout root=box(false);
        root.setBackgroundColor(PAPER);
        int pad=dp(16);
        root.setPadding(pad,dp(10),pad,dp(8));
        if(Build.VERSION.SDK_INT>=30){
            getWindow().setDecorFitsSystemWindows(false);
            root.setOnApplyWindowInsetsListener((v,w)->{
                android.graphics.Insets in=w.getInsets(WindowInsets.Type.systemBars()|WindowInsets.Type.displayCutout());
                v.setPadding(pad+in.left,dp(10)+in.top,pad+in.right,dp(8)+in.bottom);
                return WindowInsets.CONSUMED;
            });
        }
        setContentView(root);
        LinearLayout header=box(true);
        ImageView logo=new ImageView(this);
        logo.setBackground(card(WHITE,100));
        logo.setClipToOutline(true);
        logo.setImageResource(getResources().getIdentifier("farm_mark","drawable",getPackageName()));
        header.addView(logo,dp(36),dp(36));
        flex(header,label("હું અન્નદાતા",17,GREEN,true),1,8);
        header.addView(action("સંપૂર્ણ એપ  ›","full",v->openFull("home")));
        Button settings=action("⚙","settings",v->display.show(this::refresh));
        settings.setContentDescription(display.tr("સેટિંગ્સ"));
        settings.setTextSize(23);settings.setTypeface(Typeface.DEFAULT);
        LinearLayout.LayoutParams icon=new LinearLayout.LayoutParams(dp(48),-2);icon.leftMargin=dp(6);
        header.addView(settings,icon);add(root,header,0);
        LinearLayout tabs=box(true);
        priceTab=action("બજાર ભાવ","prices",v->select(false));
        leafTab=action("પાન તપાસો · AI","scan",v->select(true));
        flex(tabs,priceTab,1,0);flex(tabs,leafTab,1,8);
        add(root,tabs,12);
        try{
            config=new JSONObject(new String(Leaf.asset(this,"native.json"),"UTF-8"));
            market=prices();
            scanner=scan();
            root.addView(market,new LinearLayout.LayoutParams(-1,0,1));
            root.addView(scanner,new LinearLayout.LayoutParams(-1,0,1));
            if(loaded==previous && date>=0 && date<day.getCount()){day.setSelection(date);setDay(date);}
            crop.setSelection(shownCrop);
            if(picture!=null)preview.setImageBitmap(picture);
            busy(working);showResult(result);
            select(scanning);
        }catch(Exception e){
            tabs.setVisibility(View.GONE);
            add(root,label("ભાવ ખૂલી શક્યા નથી. ઉપરથી સંપૂર્ણ એપ ખોલો.",16,GREEN,true),18);
        }
    }
    private void select(boolean scan){
        market.setVisibility(scan?View.GONE:View.VISIBLE);
        scanner.setVisibility(scan?View.VISIBLE:View.GONE);
        priceTab.setBackground(card(scan?LIGHT:GREEN,14));priceTab.setTextColor(scan?GREEN:WHITE);
        leafTab.setBackground(card(scan?GREEN:LIGHT,14));leafTab.setTextColor(scan?WHITE:GREEN);
        priceTab.setSelected(!scan);leafTab.setSelected(scan);
    }
    private LinearLayout prices() throws Exception{
        LinearLayout content=box(false),filters=box(true),titles=box(true);
        flex(titles,label("શહેર / માર્કેટ યાર્ડ",13,MUTED,true),1,0);
        flex(titles,label("ભાવની તારીખ",13,MUTED,true),1,8);
        add(content,titles,16);
        yard=spinner("yard");day=spinner("day");
        flex(filters,yard,1,0);flex(filters,day,1,8);
        add(content,filters,4);
        ArrayList<String> names=new ArrayList<>();
        JSONArray markets=config.getJSONArray("markets");
        for(int i=0;i<markets.length();i++)names.add(markets.getString(i));
        options(yard,names);
        int first=names.indexOf(getSharedPreferences(PREFERENCES,0).getString("yard",getPreferences(0).getString("yard","જૂનાગઢ")));
        yard.setSelection(Math.max(0,first));
        caption=label("",14,GREEN,true);caption.setTag("unit");
        add(content,caption,12);
        list=new ListView(this);
        list.setTag("list");list.setBackground(card(WHITE,14));
        list.setDivider(new android.graphics.drawable.ColorDrawable(LIGHT));
        list.setDividerHeight(dp(1));list.setPadding(dp(12),0,dp(12),0);
        LinearLayout.LayoutParams lp=new LinearLayout.LayoutParams(-1,0,1);
        lp.topMargin=dp(8);
        content.addView(list,lp);
        add(content,action("નવા ભાવ અને પાકની શોધ  ›","online",v->openFull("market")),10);
        listen(yard,this::setYard);
        listen(day,this::setDay);
        setYard(Math.max(first,0));
        return content;
    }
    @Override protected void onResume(){
        super.onResume();refresh();
        if(yard==null||yard.getAdapter()==null)return;
        String selected=getSharedPreferences(PREFERENCES,0).getString("yard","");
        for(int i=0;i<yard.getCount();i++){
            if(selected.equals(yard.getItemAtPosition(i))){
                if(loaded!=i){yard.setSelection(i);setYard(i);}
                break;
            }
        }
    }
    private void setYard(int index){
        if(loaded==index)return;
        try{
            days=new JSONArray(new String(Leaf.asset(this,"markets/"+index+".json"),"UTF-8"));
            ArrayList<String> dates=new ArrayList<>();
            for(int i=0;i<days.length();i++){
                String d=days.getJSONObject(i).getString("date");
                dates.add(d.substring(8)+"-"+d.substring(5,7)+"-"+d.substring(0,4));
            }
            loaded=index;
            getSharedPreferences(PREFERENCES,0).edit().putString("yard",yard.getItemAtPosition(index).toString()).apply();
            options(day,dates);day.setSelection(0);setDay(0);
        }catch(Exception e){list.setAdapter(null);caption.setText(display.tr("ભાવ મળ્યા નથી"));}
    }
    private void setDay(int index){
        try{
            JSONObject info=days.getJSONObject(index);
            final JSONArray rows=info.getJSONArray("lines");
            int count=info.getJSONArray("rows").length();
            caption.setText(display.tr("પ્રતિ 20 કિલો  ·  સંગ્રહિત")+"  ·  "+count+"\n"+display.tr("મુખ્ય પાક પહેલાં"));
            final NumberFormat format=NumberFormat.getNumberInstance(Locale.forLanguageTag("en-IN"));
            list.setAdapter(new BaseAdapter(){
                public int getCount(){return rows.length();}
                public long getItemId(int i){return i;}
                public Object getItem(int i){return rows.optJSONObject(i);}
                public boolean isEnabled(int i){return false;}
                public View getView(int i,View reusable,ViewGroup p){
                    JSONObject line=rows.optJSONObject(i);
                    JSONArray r=line.optJSONArray("row");
                    String other=line.optString("other","");
                    String name=display.tr(r==null?line.optString("crop"):r.optString(0));
                    LinearLayout item;
                    if(reusable==null){
                        item=box(true);item.setMinimumHeight(dp(52));
                        item.setPadding(0,dp(8),0,dp(8));
                        flex(item,label("",15,INK,false),1,0);
                        item.addView(label("",15,GREEN,true));
                    }else item=(LinearLayout)reusable;
                    TextView label=(TextView)item.getChildAt(0), value=(TextView)item.getChildAt(1);
                    if(other.length()>0)name+="\n"+display.tr("બીજું યાર્ડ")+" · "+display.tr(other);
                    item.setBackgroundColor(other.length()>0?LIGHT:Color.TRANSPARENT);
                    label.setText(name);
                    label.setTextColor(other.length()>0?GREEN:INK);
                    value.setTextColor(r==null?MUTED:GREEN);
                    value.setTextSize(r==null?12:15);
                    value.setMaxWidth(getResources().getDisplayMetrics().widthPixels/2);
                    value.setGravity(Gravity.END|Gravity.CENTER_VERTICAL);
                    value.setText(r==null?display.tr("આ તારીખે ભાવ નથી"):
                        "₹"+format.format(r.optDouble(1))+(r.length()==3?" – ₹"+format.format(r.optDouble(2)):"\n"+display.tr("પ્રચલિત ભાવ")));
                    return item;
                }
            });
        }catch(Exception e){list.setAdapter(null);caption.setText(display.tr("આ તારીખના ભાવ મળ્યા નથી"));}
    }

    private ScrollView scan()throws Exception{
        ScrollView scroll=new ScrollView(this);
        LinearLayout page=box(false);
        scroll.addView(page);
        add(page,label("AI માટે ઉપલબ્ધ પાક",14,MUTED,true),16);
        crop=spinner("crop");
        JSONArray crops=config.getJSONArray("crops");
        ArrayList<String> names=new ArrayList<>();
        for(int i=0;i<crops.length();i++)names.add(crops.getJSONArray(i).getString(0));
        options(crop,names);
        add(page,crop,4);
        add(page,label(display.tr("નવી પ્રાયોગિક તપાસ")+" · "+display.tr("કપાસ")+", "+display.tr("એરંડા")+", "+display.tr("ડુંગળી")+", "+display.tr("બાજરી"),13,MUTED,false),6);
        add(page,label("કુદરતી પ્રકાશમાં એક પાનનો નજીકથી સ્પષ્ટ ફોટો લો.",15,INK,false),12);
        preview=new ImageView(this);preview.setContentDescription(display.tr("પાનનો ફોટો"));
        preview.setScaleType(ImageView.ScaleType.FIT_CENTER);preview.setBackground(card(WHITE,14));
        preview.setImageResource(getResources().getIdentifier("farm_mark","drawable",getPackageName()));
        preview.setPadding(dp(8),dp(8),dp(8),dp(8));
        page.addView(preview,new LinearLayout.LayoutParams(-1,dp(160)));
        LinearLayout actions=box(true);
        take=action("કૅમેરા","camera",v->capture());
        pick=action("ગેલેરી","gallery",v->gallery());
        flex(actions,take,1,0);flex(actions,pick,1,8);add(page,actions,10);
        run=action("પાન તપાસો","run",v->analyze());
        run.setBackground(card(GOLD,14));run.setTextColor(0xff154e36);add(page,run,10);
        summary=label("",16,GREEN,true);summary.setTag("result");summary.setTextIsSelectable(true);
        add(page,summary,12);listen(crop,i->{if(shownCrop!=i){shownCrop=i;showResult("");}});
        add(page,label(display.tr("ફોટો ફોનમાં જ તપાસાય છે.")+" "+display.tr(config.getString("advice")),14,MUTED,false),7);
        add(page,label("તમારા પાક માટે AI ઉપલબ્ધ ન હોય તો સંપૂર્ણ એપમાંથી ફોટો નિષ્ણાતને મોકલી શકો છો.",14,MUTED,false),7);
        return scroll;
    }
    private void gallery(){
        try{startActivityForResult(new Intent(Intent.ACTION_OPEN_DOCUMENT).addCategory(Intent.CATEGORY_OPENABLE)
            .setType("image/*").addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION),PICK);}
        catch(RuntimeException e){showResult("ગેલેરી ખૂલી નથી. બીજો વિકલ્પ અજમાવો.");}
    }
    private void capture(){
        camera=Photos.allocate(this,true);
        Intent i=new Intent(MediaStore.ACTION_IMAGE_CAPTURE).putExtra(MediaStore.EXTRA_OUTPUT,camera);
        i.setClipData(ClipData.newRawUri("પાકનો ફોટો",camera));i.addFlags(GRANTS);
        try{startActivityForResult(i,CAPTURE);}
        catch(RuntimeException e){revokeUriPermission(camera,GRANTS);camera=null;gallery();}
    }
    private void busy(boolean active){
        working=active;
        for(View v:new View[]{take,pick,crop,run})v.setEnabled(!active);
        run.setAlpha(active?0.6f:1f);
    }
    @Override protected void onSaveInstanceState(Bundle out){
        super.onSaveInstanceState(out);out.putParcelable("camera",camera);
    }
    @Override protected void onActivityResult(int request,int result,Intent data){
        super.onActivityResult(request,result,data);
        if(request!=PICK&&request!=CAPTURE)return;
        select(true);
        Uri picked=data==null?null:data.getData();
        if(picked!=null&&(!"content".equals(picked.getScheme())||(getPackageName()+".photos").equals(picked.getAuthority())))picked=null;
        File temporary=null;
        if(request==CAPTURE&&camera!=null){
            revokeUriPermission(camera,GRANTS);
            temporary=Photos.file(this,camera);
            if(temporary.length()>0)picked=camera;
            camera=null;
        }
        if(result!=RESULT_OK||picked==null){
            if(temporary!=null)temporary.delete();
            if(result==RESULT_OK)showResult("ફોટો મળ્યો નથી. ગેલેરીમાંથી પસંદ કરો.");
            return;
        }
        final File temp=temporary;
        final Uri uri=picked;
        picture=null;
        lastScores=null;
        preview.setImageDrawable(null);
        busy(true);showResult("ફોટો તૈયાર થાય છે…");
        worker.execute(()->{
            try{
                Bitmap image=Leaf.decode(this,uri);
                runOnUiThread(()->{
                    if(isDestroyed())return;
                    picture=image;preview.setImageBitmap(image);busy(false);showResult("");
                });
            }catch(Exception|OutOfMemoryError e){failed("ફોટો ખૂલ્યો નથી. બીજો સ્પષ્ટ ફોટો પસંદ કરો.");}
            finally{if(temp!=null)temp.delete();}
        });
    }
    private void failed(String text){
        runOnUiThread(()->{if(!isDestroyed()){busy(false);showResult(text);}});
    }
    private void analyze(){
        if(picture==null){showResult("પહેલાં પાનનો ફોટો પસંદ કરો.");return;}
        final Bitmap image=picture;
        final Leaf.Scores previous=lastScores;
        final String kind=config.optJSONArray("crops").optJSONArray(crop.getSelectedItemPosition()).optString(1);
        busy(true);showResult("AI પાન તપાસી રહ્યું છે…");
        scanner.post(()->scanner.fullScroll(View.FOCUS_DOWN));
        worker.execute(()->{
            try{
                Leaf.Scores values=previous==null ? Leaf.scores(this,image) : previous;
                String report=Leaf.classify(this,values,kind,config);
                runOnUiThread(()->{
                    if(isDestroyed())return;
                    if(picture!=image)return;
                    lastScores=values;
                    busy(false);showResult(report);
                    scanner.post(()->scanner.fullScroll(View.FOCUS_DOWN));
                });
            }catch(Exception|LinkageError|OutOfMemoryError e){
                failed("AI તપાસ પૂરી થઈ નથી. સંપૂર્ણ એપમાં સ્કેન ખોલીને ફરી પ્રયત્ન કરો.");
            }
        });
    }
    @Override protected void onDestroy(){
        worker.shutdown();
        super.onDestroy();
    }
}

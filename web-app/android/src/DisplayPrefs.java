package app.annadata;

import android.app.Activity;
import android.app.AlertDialog;
import android.content.Context;
import android.content.SharedPreferences;
import android.content.res.Configuration;
import android.view.View;
import android.view.Window;
import android.widget.LinearLayout;
import android.widget.RadioButton;
import android.widget.RadioGroup;
import android.widget.ScrollView;
import android.widget.TextView;
import java.util.regex.Matcher;
import java.util.regex.Pattern;
import org.json.JSONArray;
import org.json.JSONObject;

/** One preference store and vocabulary for both screens. Never translate the stored farm data. */
final class DisplayPrefs {
    private static final String[] MODES={"system","light","dark"}, LANGS={"gu","hi","en"};
    private static final Pattern WORD=Pattern.compile("[\\u0a80-\\u0aff]+|[A-Za-z]+");
    private final SharedPreferences store;
    private final Activity host;
    private static JSONObject words;
    private final String mode;
    final String lang;
    final boolean dark;
    final int background;
    AlertDialog dialog;

    DisplayPrefs(Activity a){
        host=a;
        store=a.getSharedPreferences("display",Context.MODE_PRIVATE);
        lang=store.getString("language","gu");
        mode=store.getString("mode","system");
        dark=mode.equals("dark") || (mode.equals("system") &&
            (a.getResources().getConfiguration().uiMode & Configuration.UI_MODE_NIGHT_MASK)==Configuration.UI_MODE_NIGHT_YES);
        background=dark?0xff101c17:0xfff5f8f3;
        try{ if(words==null)words=new JSONObject(new String(Leaf.asset(a,"strings.json"),"UTF-8")); }
        catch(Exception e){throw new IllegalStateException("Missing vocabulary",e);}
    }
    String state(){
        return "{\"language\":\""+lang+"\",\"mode\":\""+mode+"\",\"dark\":"+dark+"}";
    }
    void applyBars(){
        Window w=host.getWindow();
        w.setStatusBarColor(background);
        w.setNavigationBarColor(android.os.Build.VERSION.SDK_INT>=30?background:0xff143e29);
        if(android.os.Build.VERSION.SDK_INT>=30 && w.getInsetsController()!=null){
            int status=android.view.WindowInsetsController.APPEARANCE_LIGHT_STATUS_BARS;
            int navigation=android.view.WindowInsetsController.APPEARANCE_LIGHT_NAVIGATION_BARS;
            w.getInsetsController().setSystemBarsAppearance(dark?0:status|navigation,status|navigation);
        }else w.getDecorView().setSystemUiVisibility(dark?0:View.SYSTEM_UI_FLAG_LIGHT_STATUS_BAR);
        w.setBackgroundDrawable(new android.graphics.drawable.ColorDrawable(background));
    }
    private String exact(String s){
        JSONArray a=words.optJSONArray(s);
        return a==null?s:a.optString(lang.equals("en")?0:lang.equals("hi")?1:2,s);
    }
    String tr(String s){
        if(words.has(s))return exact(s);
        String prefix="પ્રાયોગિક AI · સંભવિત મેળ – ";
        if(s.startsWith(prefix)){
            String term=s.substring(prefix.length()).split("\n",2)[0];
            return exact(prefix.trim())+" "+exact(term)+"\n"+exact("આ અંતિમ નિદાન નથી.");
        }
        if(s.startsWith("AI મુજબ સંભવિત મેળ – ") && s.contains("\nમોડેલ સ્કોર ")){
            String[] parts=s.substring("AI મુજબ સંભવિત મેળ – ".length()).split("\nમોડેલ સ્કોર ",2);
            return exact("AI મુજબ સંભવિત મેળ –")+" "+exact(parts[0])+"\n"+exact("મોડેલ સ્કોર")+" "+
                parts[1].replace("% · આ અંતિમ નિદાન નથી.",exact("% · આ અંતિમ નિદાન નથી."));
        }
        Matcher m=WORD.matcher(s);
        StringBuffer out=new StringBuffer();
        while(m.find())m.appendReplacement(out,Matcher.quoteReplacement(exact(m.group())));
        m.appendTail(out);
        return out.toString();
    }
    private String[] choice(LinearLayout box,String title,String tag,String[] values,String[] labels,String selected){
        TextView name=new TextView(box.getContext());
        name.setText(tr(title));name.setTextSize(16);name.setTextColor(dark?0xff9ce5b9:0xff145237);
        box.addView(name);
        RadioGroup group=new RadioGroup(box.getContext());
        String[] result={selected};
        for(int i=0;i<values.length;i++){
            String value=values[i];
            RadioButton button=new RadioButton(box.getContext());
            button.setId(View.generateViewId());button.setTag(tag+value);button.setText(labels[i]);
            button.setTextColor(dark?0xfff0fff5:0xff183626);
            button.setButtonTintList(android.content.res.ColorStateList.valueOf(dark?0xff89ddaa:0xff176041));
            button.setMinHeight(Math.round(48*host.getResources().getDisplayMetrics().density));
            group.addView(button,-1,-2);if(value.equals(selected))group.check(button.getId());
            button.setOnCheckedChangeListener((v,on)->{if(on)result[0]=value;});
        }
        box.addView(group);
        return result;
    }
    void show(Runnable refresh){
        if(host.isFinishing()||host.isDestroyed()||(dialog!=null&&dialog.isShowing()))return;
        AlertDialog.Builder builder=new AlertDialog.Builder(host,dark?android.R.style.Theme_Material_Dialog_Alert:android.R.style.Theme_Material_Light_Dialog_Alert);
        ScrollView scroll=new ScrollView(builder.getContext());
        LinearLayout box=new LinearLayout(builder.getContext());
        box.setOrientation(LinearLayout.VERTICAL);
        int pad=Math.round(24*host.getResources().getDisplayMetrics().density);
        box.setPadding(pad,pad/2,pad,0);scroll.addView(box);
        String[] m=choice(box,"દેખાવ","mode-",MODES,new String[]{tr("સિસ્ટમ મુજબ"),tr("લાઇટ"),tr("ડાર્ક")},mode);
        String[] l=choice(box,"ભાષા","lang-",LANGS,new String[]{"ગુજરાતી","हिन्दी","English"},lang);
        dialog=builder.setTitle(tr("સેટિંગ્સ")).setView(scroll).setNegativeButton(tr("રદ કરો"),null)
            .setPositiveButton(tr("સાચવો"),(d,i)->{
                store.edit().putString("mode",m[0]).putString("language",l[0]).apply();refresh.run();
            }).show();
        for(int which:new int[]{-1,-2})dialog.getButton(which).setTextColor(dark?0xff9ce5b9:0xff145237);
    }
}

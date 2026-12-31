package app.annadata;

import ai.onnxruntime.OnnxTensor;
import ai.onnxruntime.OrtEnvironment;
import ai.onnxruntime.OrtSession;
import android.content.Context;
import android.graphics.Bitmap;
import android.graphics.BitmapFactory;
import android.graphics.Canvas;
import android.graphics.Color;
import android.graphics.ImageDecoder;
import android.graphics.Paint;
import android.graphics.RectF;
import android.net.Uri;
import android.os.Build;
import java.io.ByteArrayOutputStream;
import java.io.IOException;
import java.io.InputStream;
import java.nio.FloatBuffer;
import java.util.Collections;
import org.json.JSONArray;
import org.json.JSONObject;

/** Native offline version of the same leaf classifier and confidence checks. */
final class Leaf {
    static byte[] asset(Context context,String name) throws IOException {
        try(InputStream in=context.getAssets().open(name);ByteArrayOutputStream out=new ByteArrayOutputStream()){
            byte[] buf=new byte[65536];
            int n;
            while((n=in.read(buf))!=-1)out.write(buf,0,n);
            return out.toByteArray();
        }
    }

    static Bitmap decode(Context c, Uri uri) throws IOException {
        if(Build.VERSION.SDK_INT>=28){
            ImageDecoder.Source source=ImageDecoder.createSource(c.getContentResolver(),uri);
            return ImageDecoder.decodeBitmap(source,(decoder,info,s)->{
                int w=info.getSize().getWidth(), h=info.getSize().getHeight();
                checkSize(w,h);
                float ratio=Math.min(1f,1100f/Math.max(w,h));
                decoder.setTargetSize(Math.round(w*ratio),Math.round(h*ratio));
                decoder.setAllocator(ImageDecoder.ALLOCATOR_SOFTWARE);
            });
        }
        BitmapFactory.Options options=new BitmapFactory.Options();
        options.inJustDecodeBounds=true;
        try(InputStream in=c.getContentResolver().openInputStream(uri)){BitmapFactory.decodeStream(in,null,options);}
        checkSize(options.outWidth,options.outHeight);
        options.inJustDecodeBounds=false;
        options.inSampleSize=1;
        while(Math.max(options.outWidth,options.outHeight)/options.inSampleSize>1400)options.inSampleSize*=2;
        try(InputStream in=c.getContentResolver().openInputStream(uri)){
            Bitmap image=BitmapFactory.decodeStream(in,null,options);
            if(image==null)throw new IOException();
            return image;
        }
    }
    private static void checkSize(int w,int h){
        if(Math.min(w,h)<100 || (long)w*h>50000000 || Math.max(w,h)>20L*Math.min(w,h))
            throw new IllegalArgumentException();
    }

    static Scores scores(Context c,Bitmap image) throws Exception {
        JSONObject meta=new JSONObject(new String(asset(c,"site/models/labels.json"),"UTF-8"));
        JSONObject prep=meta.getJSONObject("preprocessing");
        int size=prep.getInt("crop_size"), resize=prep.getInt("resize_size");
        int width=image.getWidth(),height=image.getHeight();
        Bitmap square=Bitmap.createBitmap(size,size,Bitmap.Config.ARGB_8888);
        Canvas canvas=new Canvas(square);
        canvas.drawColor(Color.WHITE);
        float ratio=(float)resize/Math.min(width,height);
        float dx=(size-width*ratio)/2, dy=(size-height*ratio)/2;
        canvas.drawBitmap(image,null,new RectF(dx,dy,size-dx,size-dy),new Paint(Paint.FILTER_BITMAP_FLAG));
        int n=size*size;
        int[] pixels=new int[n];
        square.getPixels(pixels,0,size,0,0,size,size);
        square.recycle();
        float[] inputs=new float[3*n];
        double[] mean=new double[3],sd=new double[3];
        for(int k=0;k<3;k++){
            mean[k]=prep.getJSONArray("mean").getDouble(k);
            sd[k]=prep.getJSONArray("std").getDouble(k);
        }
        long light=0;
        int color=0;
        for(int i=0;i<n;i++){
            int p=pixels[i], r=Color.red(p),g=Color.green(p),b=Color.blue(p);
            light+=r+g+b;
            if((g>r*1.07&&g>b*1.17&&g>40)||(r>105&&g>95&&b<g*0.72&&r>g*0.9&&r<g*1.38)
                  ||(r>55&&r>g*1.27&&g>b*1.16&&r<218))color++;
            for(int k=0;k<3;k++)inputs[k*n+i]=(float)((((p>>(16-8*k))&255)/255.0-mean[k])/sd[k]);
        }
        if(light<35*3L*n || light>230*3L*n || color<0.06*n)
            return null;
        OrtEnvironment env=OrtEnvironment.getEnvironment();
        try(OrtSession.SessionOptions opt=new OrtSession.SessionOptions()){
            opt.setIntraOpNumThreads(2);
            opt.setInterOpNumThreads(1);
            try(OrtSession model=env.createSession(asset(c,"site/models/sarox-v2.onnx"),opt);
                OnnxTensor tensor=OnnxTensor.createTensor(env,FloatBuffer.wrap(inputs),new long[]{1,3,size,size});
                OrtSession.Result result=model.run(Collections.singletonMap("input",tensor))){
                float[][] output=(float[][])result.get("logits").get().getValue();
                float[][] field=(float[][])result.get("field").get().getValue();
                return new Scores(output[0],field[0]);
            }
        }
    }

    private static final String UNSURE="પસંદ કરેલા પાક સાથે વિશ્વસનીય મેળ મળ્યો નથી. સાદી પૃષ્ઠભૂમિ સામે એક પાનનો ફોટો ફરી લો.";
    static final class Scores {
        final float[] base, field;
        Scores(float[] base, float[] field){ this.base=base; this.field=field; }
    }
    private static String fieldMatch(Context c,float[] values,String crop)throws Exception{
        JSONObject meta=new JSONObject(new String(asset(c,"site/models/field.json"),"UTF-8"));
        JSONArray labels=meta.getJSONArray("labels"), enabled=meta.getJSONArray("enabled");
        int n=labels.length(), top=0;
        if(values==null||values.length!=2*n)return null;
        for(int i=0;i<2*n;i++){
            if(!Float.isFinite(values[i]))return null;
            if(i<n && values[i]>values[top])top=i;
        }
        boolean active=false;
        for(int i=0;i<enabled.length();i++)if(enabled.getInt(i)==top)active=true;
        if(!active||values[n+top]<meta.getJSONArray("similarity").getDouble(top))return null;
        String label=labels.getString(top);
        if(!label.startsWith(crop+"|leaf|"))return null;
        double sum=0;
        for(int j=0;j<n;j++)sum+=Math.exp((double)values[j]-values[top]);
        return 1/sum>=meta.getDouble("minimum")?label.split("[|]")[2]:null;
    }
    static String classify(Context context,Scores scores,String crop,JSONObject config) throws Exception {
        if(scores==null)return "પ્રકાશ અથવા પાનનો ભાગ પૂરતો નથી. કુદરતી પ્રકાશમાં નજીકથી ફરી ફોટો લો.";
        boolean cotton="cotton".equals(crop);
        boolean extended=cotton||"castor".equals(crop)||"onion".equals(crop)||"pearl_millet".equals(crop);
        String base=(!extended||cotton)?original(context,scores.base,crop,config):UNSURE;
        if(!extended)return base;
        String extra=fieldMatch(context,scores.field,crop);
        if(extra==null)return base;
        String term=config.getJSONObject("terms").getString(extra);
        if(cotton && !base.equals(UNSURE) && !base.startsWith("AI મુજબ સંભવિત મેળ – "+term+"\n"))return UNSURE;
        return "પ્રાયોગિક AI · સંભવિત મેળ – "+term+"\nઆ અંતિમ નિદાન નથી.";
    }
    private static String original(Context context,float[] values,String crop,JSONObject config) throws Exception {
        if(values==null)return "પ્રકાશ અથવા પાનનો ભાગ પૂરતો નથી. કુદરતી પ્રકાશમાં નજીકથી ફરી ફોટો લો.";
        JSONObject meta=new JSONObject(new String(asset(context,"site/models/labels.json"),"UTF-8"));
        String unsure=UNSURE;
        JSONArray labels=meta.getJSONArray("labels"), exclude=meta.getJSONArray("restrict");
        if(values.length!=labels.length())return unsure;
        JSONObject calibration=meta.getJSONObject("calibration");
        double temperature=calibration.getDouble("temperature"),sum=0;
        int top=0;
        for(int i=0;i<values.length;i++){
            if(!Float.isFinite(values[i]))return unsure;
            if(values[i]>values[top])top=i;
        }
        for(int i=0;i<exclude.length();i++)if(exclude.getInt(i)==top)return unsure;
        for(float value:values)sum+=Math.exp((value-values[top])/temperature);
        double score=1/sum,energy=-values[top]-temperature*Math.log(sum);
        if(score<Math.max(0.8,calibration.getDouble("abstain_threshold")) || energy>calibration.getDouble("energy_threshold"))return unsure;
        String[] info=labels.getString(top).split("[|]");
        if(info.length!=3||!crop.equals(info[0])||!"leaf".equals(info[1]))return unsure;
        String condition=config.getJSONObject("terms").optString(info[2],info[2].replace('_',' '));
        return "AI મુજબ સંભવિત મેળ – "+condition+"\nમોડેલ સ્કોર "+Math.round(100*score)+"% · આ અંતિમ નિદાન નથી.";
    }
}

package app.annadata;

import android.animation.ValueAnimator;
import android.app.Activity;
import android.graphics.*;
import android.view.View;
import android.view.animation.LinearInterpolator;

/** Local launch artwork. Market files are opened only after the intro finishes. */
final class HarvestIntro extends View {
    private final Paint paint=new Paint(Paint.ANTI_ALIAS_FLAG | Paint.FILTER_BITMAP_FLAG);
    private final Path field=new Path();
    private final RectF bounds=new RectF();
    private final Bitmap logo;
    private final String title;
    private final Typeface font;
    private final boolean dark;
    private final ValueAnimator clock=ValueAnimator.ofFloat(0,1);
    private Runnable done;
    private float progress;
    HarvestIntro(Activity app, DisplayPrefs display, Runnable start){
        super(app);
        setTag("intro");
        dark=display.dark;
        title=display.tr("હું અન્નદાતા");
        font=display.lang.equals("gu")?Typeface.createFromAsset(getResources().getAssets(),"site/gu-Bold.ttf"):Typeface.DEFAULT_BOLD;
        logo=BitmapFactory.decodeResource(getResources(),getResources().getIdentifier("farm_mark","drawable",app.getPackageName()));
        done=start;
        setContentDescription(title+" · "+display.tr("છોડો"));
        setOnClickListener(v->finishIntro());
        clock.setDuration(1450);
        clock.setInterpolator(new LinearInterpolator());
        clock.addUpdateListener(a->{
            progress=(Float)a.getAnimatedValue();
            invalidate();
            if(progress>=1)post(this::finishIntro);
        });
    }
    @Override protected void onAttachedToWindow(){
        super.onAttachedToWindow();
        if(done!=null)clock.start();
    }
    @Override protected void onDetachedFromWindow(){
        clock.cancel();done=null;super.onDetachedFromWindow();
    }
    private void finishIntro(){
        if(done==null)return;
        Runnable action=done;done=null;clock.cancel();action.run();
    }
    private float ease(float offset,float length){
        float t=Math.min(1,Math.max(0,(progress-offset)/length));
        return 1-(1-t)*(1-t)*(1-t);
    }
    @Override protected void onDraw(Canvas canvas){
        float w=getWidth(),h=getHeight(),u=Math.min(Math.min(w,h),520*getResources().getDisplayMetrics().density);
        float x=w/2,y=h*.45f-u*.035f;
        canvas.drawColor(dark?0xff101c17:0xfff7f9ee);
        float rise=ease(0,.78f);
        paint.setColor(dark?0xff544724:0xffffda79);
        canvas.drawCircle(w*.72f,h*(1.08f-.25f*rise),u*.106f,paint);
        for(int i=0;i<3;i++){
            float lift=ease(i*.09f,.64f);
            field.reset();
            field.moveTo(0,h);
            field.lineTo(0,h*(1-lift*(i==1?.12f:.19f-.06f*i)));
            field.cubicTo(w*.37f,h*(1-.32f*lift+i*.085f*lift),w*.64f,h*(1-(i==1?.25f:.07f)*lift),w,h*(1-(.2f-i*.044f)*lift));
            field.lineTo(w,h);field.close();
            paint.setColor(dark?(i==0?0xff355e40:i==1?0xff244a35:0xff173828):(i==0?0xffbfdc91:i==1?0xff5d9d61:0xff216346));
            canvas.drawPath(field,paint);
        }
        float r=u*.173f*(.76f+.24f*ease(0,.54f));
        canvas.save();
        canvas.translate(x,y+(1-ease(0,.53f))*u*.065f);
        paint.setColor(dark?0xff284633:0xffe3efd4);
        canvas.drawCircle(0,0,r+u*.031f*rise,paint);
        float track=r+u*.018f;
        paint.setColor(dark?0xffedc86a:0xffae7725);
        paint.setStyle(Paint.Style.STROKE);paint.setStrokeCap(Paint.Cap.ROUND);paint.setStrokeWidth(2*getResources().getDisplayMetrics().density);
        bounds.set(-track,-track,track,track);
        canvas.drawArc(bounds,-90,360*ease(.03f,.88f),false,paint);
        paint.setStyle(Paint.Style.FILL);
        field.reset();field.addCircle(0,0,r,Path.Direction.CW);canvas.clipPath(field);
        bounds.set(-r,-r,r,r);paint.setAlpha((int)(255*ease(0,.35f)));
        if(logo!=null)canvas.drawBitmap(logo,null,bounds,paint);
        canvas.restore();
        float reveal=ease(.19f,.47f);
        paint.setColor(dark?0xffb5ebbe:0xff164d33);
        paint.setAlpha((int)(255*reveal));paint.setTextAlign(Paint.Align.CENTER);
        paint.setTextSize(u*.084f);paint.setTypeface(font);
        canvas.drawText(title,x,y+u*(.355f-.035f*reveal),paint);
    }
}

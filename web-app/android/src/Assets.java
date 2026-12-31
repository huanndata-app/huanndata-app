package app.annadata;

import android.app.Activity;
import android.content.Intent;
import android.content.res.AssetManager;
import android.net.Uri;
import android.webkit.WebResourceRequest;
import android.webkit.WebResourceResponse;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.widget.Toast;
import java.io.ByteArrayInputStream;
import java.io.ByteArrayOutputStream;
import java.io.IOException;
import java.io.InputStream;
import java.io.OutputStream;
import java.net.HttpURLConnection;
import java.net.URL;
import java.nio.charset.StandardCharsets;
import java.util.Collections;
import java.util.HashMap;
import java.util.Map;

/** Only the bundled documents can run in this WebView. */
final class Assets extends WebViewClient {
    static final String ROOT = "https://appassets.androidplatform.net/";
    private final AssetManager assets;
    private final MainActivity activity;
    Assets(MainActivity owner) { activity=owner; assets=owner.getAssets(); }
    @Override public boolean onRenderProcessGone(WebView view, android.webkit.RenderProcessGoneDetail detail) {
        activity.rendererStopped(view);
        return true;
    }

    static void open(Activity context, Uri uri) {
        boolean dial = "tel".equals(uri.getScheme()) && uri.toString().matches("tel:[+]?[0-9]+");
        if (!dial && (!"https".equals(uri.getScheme()) || uri.getHost() == null)) return;
        try {
            Intent i = new Intent(dial ? Intent.ACTION_DIAL : Intent.ACTION_VIEW, uri);
            if (!dial) i.addCategory(Intent.CATEGORY_BROWSABLE);
            context.startActivity(i);
        } catch (RuntimeException e) {
            Toast.makeText(context,new DisplayPrefs(context).tr("આ લિંક ખોલવાની એપ મળી નથી."),Toast.LENGTH_SHORT).show();
        }
    }

    @Override public boolean shouldOverrideUrlLoading(WebView web, WebResourceRequest r) {
        Uri u = r.getUrl();
        if (!r.isForMainFrame()) return true;
        if (u.toString().startsWith(ROOT) && ("/".equals(u.getPath()) || "/index.html".equals(u.getPath()))) return false;
        if (r.hasGesture()) open(activity,u);
        return true;
    }

    private static WebResourceResponse reject(int code) {
        return new WebResourceResponse("text/plain","utf-8",code,"Unavailable",
            Collections.singletonMap("Cache-Control","no-store"),new ByteArrayInputStream(new byte[0]));
    }
    private static String mime(String file) {
        if (file.endsWith(".html")) return "text/html";
        if (file.endsWith(".mjs") || file.endsWith(".js")) return "text/javascript";
        if (file.endsWith(".css")) return "text/css";
        if (file.endsWith(".json")) return "application/json";
        if (file.endsWith(".wasm")) return "application/wasm";
        if (file.endsWith(".ttf")) return "font/ttf";
        if (file.endsWith(".webp")) return "image/webp";
        if (file.endsWith(".png")) return "image/png";
        return "application/octet-stream";
    }
    @Override public WebResourceResponse shouldInterceptRequest(WebView web, WebResourceRequest req) {
        Uri u = req.getUrl();
        if (!"GET".equals(req.getMethod())) return reject(405);
        if (!req.isForMainFrame() && "https".equals(u.getScheme()) && "api.open-meteo.com".equals(u.getAuthority())
                && "/v1/forecast".equals(u.getPath())) return null;
        if (!u.toString().startsWith(ROOT)) return reject(403);
        String path = u.getPath();
        if (path == null || path.contains("..") || path.contains("\\") || path.contains("\0")) return reject(403);
        if (path.equals("/")) path="/index.html";
        if (req.isForMainFrame() && !"/index.html".equals(path)) return reject(403);
        if (path.startsWith("/data/")) {
            try {return feed(path.substring(6));}
            catch(IOException | RuntimeException e){return reject(503);}
        }
        String file = path.substring(1);
        String type=mime(file);
        Map<String,String> headers = new HashMap<>();
        headers.put("X-Content-Type-Options","nosniff");
        headers.put("Referrer-Policy","no-referrer");
        if ("text/html".equals(type)) {
            headers.put("Cache-Control","no-store");
            headers.put("Content-Security-Policy",
                "default-src 'none'; script-src 'self' 'wasm-unsafe-eval'; style-src 'self' 'unsafe-inline'; "+
                "connect-src 'self' https://api.open-meteo.com; worker-src 'self' blob:; img-src 'self' data: blob:; "+
                "font-src 'self'; frame-src 'none'; base-uri 'none'; object-src 'none'; form-action 'none'");
        }
        try {
            return new WebResourceResponse(type,type.startsWith("text/")?"UTF-8":null,200,"OK",headers,
                    assets.open("site/"+file,AssetManager.ACCESS_STREAMING));
        } catch(IOException e){return reject(404);}
    }

    // Fixed upstream hosts and parameters, no WebView credentials or arbitrary URL forwarding.
    static WebResourceResponse feed(String path) throws IOException {
        String url;
        byte[] post = null;
        if ("states".equals(path) || "history".equals(path)) {
            url = "https://raw.githubusercontent.com/vivekg7/mandi/data/"+path+"/gujarat.json";
        } else if (path.matches("rajkot/20[0-9]{2}-[0-9]{2}-[0-9]{2}|junagadh/20[0-9]{2}-[0-9]{2}-[0-9]{2}/[123]")) {
            String[] parts=path.split("/");
            String[] date=parts[1].split("-");
            String query="date="+date[2]+"%2F"+date[1]+"%2F"+date[0];
            if ("rajkot".equals(parts[0])) {
                url="https://www.apmcrajkot.com/home/get_daily_rates";
                post=query.getBytes(StandardCharsets.US_ASCII);
            } else {
                url="https://apmcjunagadh.org/daily-rates-ajax-list?"+query+"&jansi_type="+parts[2];
            }
        } else return reject(404);
        HttpURLConnection conn=(HttpURLConnection)new URL(url).openConnection();
        conn.setInstanceFollowRedirects(false);
        conn.setConnectTimeout(6500);
        conn.setReadTimeout(9000);
        conn.setUseCaches(false);
        try {
            if (post!=null) {
                conn.setRequestMethod("POST");
                conn.setDoOutput(true);
                conn.setRequestProperty("Content-Type","application/x-www-form-urlencoded");
                conn.setFixedLengthStreamingMode(post.length);
                try(OutputStream out=conn.getOutputStream()){out.write(post);}
            }
            if(conn.getResponseCode()!=200)return reject(503);
            try(InputStream input=conn.getInputStream();ByteArrayOutputStream bytes=new ByteArrayOutputStream()){
                byte[] buffer=new byte[8192];
                int n;
                while((n=input.read(buffer))!=-1) {
                    if(bytes.size()+n>2500000)throw new IOException("Feed exceeds size limit");
                    bytes.write(buffer,0,n);
                }
                Map<String,String> headers=new HashMap<>();
                headers.put("X-Content-Type-Options","nosniff");
                headers.put("Cache-Control","no-store");
                return new WebResourceResponse("text/plain","UTF-8",200,"OK",headers,
                    new ByteArrayInputStream(bytes.toByteArray()));
            }
        } finally {conn.disconnect();}
    }
}

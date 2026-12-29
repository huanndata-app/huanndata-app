package app.annadata;

import android.content.ContentProvider;
import android.content.ContentValues;
import android.content.Context;
import android.database.Cursor;
import android.database.MatrixCursor;
import android.net.Uri;
import android.os.ParcelFileDescriptor;
import android.provider.OpenableColumns;
import java.io.File;
import java.io.FileNotFoundException;
import java.util.UUID;

/** Temporary camera output and read-only images handed to the chosen share target. */
public final class Photos extends ContentProvider {
    private static final String AUTH="in.huannadata.khedut.photos";
    static Uri allocate(Context c, boolean camera) {
        return Uri.parse("content://"+AUTH+"/"+(camera?"camera":"share")+"-"+UUID.randomUUID()+".jpg");
    }
    static File file(Context c,Uri u){
        if (u==null || !AUTH.equals(u.getAuthority()) || u.getPath()==null ||
                !u.getPath().matches("/(share|camera)-[a-f0-9-]{36}\\.jpg")) throw new SecurityException();
        return new File(c.getCacheDir(), u.getLastPathSegment());
    }
    static void clearOld(Context c) {
        File[] files = c.getCacheDir().listFiles();
        if(files!=null) for(File f:files) {
            if(f.getName().matches("(share|camera)-[a-f0-9-]{36}\\.jpg")
                    && f.lastModified()<System.currentTimeMillis()-3600000L)f.delete();
        }
    }
    @Override public boolean onCreate(){return true;}
    @Override public String getType(Uri u){file(getContext(),u);return "image/jpeg";}
    @Override public ParcelFileDescriptor openFile(Uri u,String mode) throws FileNotFoundException {
        File f=file(getContext(),u);
        if(!"r".equals(mode)&&!f.getName().startsWith("camera-"))throw new SecurityException();
        return ParcelFileDescriptor.open(f,ParcelFileDescriptor.parseMode(mode));
    }
    @Override public Cursor query(Uri u,String[] projection,String s,String[] args,String order){
        File f=file(getContext(),u);
        if(projection==null)projection=new String[]{OpenableColumns.DISPLAY_NAME,OpenableColumns.SIZE};
        MatrixCursor cursor=new MatrixCursor(projection,1);
        MatrixCursor.RowBuilder row=cursor.newRow();
        for(String field:projection){
            if(OpenableColumns.DISPLAY_NAME.equals(field))row.add(f.getName());
            else if(OpenableColumns.SIZE.equals(field))row.add(f.length());
            else row.add(null);
        }
        return cursor;
    }
    @Override public Uri insert(Uri u,ContentValues v){throw new UnsupportedOperationException();}
    @Override public int update(Uri u,ContentValues v,String s,String[] a){throw new UnsupportedOperationException();}
    @Override public int delete(Uri u,String s,String[] a){throw new UnsupportedOperationException();}
}

package org.summits.fourseasons;

import android.app.Activity;
import android.content.Intent;
import android.content.ActivityNotFoundException;
import android.graphics.Color;
import android.net.Uri;
import android.os.Bundle;
import android.view.ViewGroup;
import android.webkit.JavascriptInterface;
import android.webkit.WebResourceRequest;
import android.webkit.WebResourceResponse;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.widget.FrameLayout;
import android.widget.Toast;
import androidx.browser.customtabs.CustomTabsIntent;
import androidx.webkit.WebViewAssetLoader;
import java.io.ByteArrayInputStream;
import java.io.OutputStream;
import java.nio.charset.StandardCharsets;

public class AcademyActivity extends Activity {
    static final String HOST="appassets.androidplatform.net";
    static final String HOME="https://"+HOST+"/assets/academy/index.html";
    static final int EXPORT=921;
    private WebView web;
    private String pendingExport;
    @Override public void onCreate(Bundle savedState) {
        super.onCreate(savedState);
        getWindow().setStatusBarColor(Color.rgb(12,25,30));getWindow().setNavigationBarColor(Color.rgb(12,25,30));
        FrameLayout frame=new FrameLayout(this);frame.setBackgroundColor(Color.rgb(12,25,30));
        web=new WebView(this);web.setBackgroundColor(Color.rgb(12,25,30));frame.addView(web,new FrameLayout.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT,ViewGroup.LayoutParams.MATCH_PARENT));
        frame.setOnApplyWindowInsetsListener((v,insets)->{frame.setPadding(insets.getSystemWindowInsetLeft(),insets.getSystemWindowInsetTop(),insets.getSystemWindowInsetRight(),insets.getSystemWindowInsetBottom());return insets;});
        setContentView(frame);
        // Only bundled resources execute in this private WebView; the real online tutor and sources open externally.
        WebViewAssetLoader loader=new WebViewAssetLoader.Builder().addPathHandler("/assets/",new WebViewAssetLoader.AssetsPathHandler(this)).build();
        web.getSettings().setJavaScriptEnabled(true);
        web.getSettings().setDomStorageEnabled(true);
        web.getSettings().setAllowFileAccess(false);
        web.getSettings().setAllowContentAccess(false);
        web.getSettings().setBlockNetworkLoads(true);
        web.getSettings().setMixedContentMode(android.webkit.WebSettings.MIXED_CONTENT_NEVER_ALLOW);
        web.addJavascriptInterface(new ExportBridge(),"AndroidKit");
        web.setWebViewClient(new WebViewClient(){
            @Override public WebResourceResponse shouldInterceptRequest(WebView view,WebResourceRequest request){
                Uri u=request.getUrl();
                if("https".equals(u.getScheme())&&HOST.equals(u.getHost())&&u.getPath()!=null&&u.getPath().startsWith("/assets/academy/")){
                    WebResourceResponse response=loader.shouldInterceptRequest(u);if(response!=null)return response;
                }
                return new WebResourceResponse("text/plain","UTF-8",403,"Blocked",java.util.Collections.emptyMap(),new ByteArrayInputStream(new byte[0]));
            }
            @Override public boolean shouldOverrideUrlLoading(WebView view, WebResourceRequest request){
                Uri u=request.getUrl();
                if("https".equals(u.getScheme())&&HOST.equals(u.getHost())&&u.getPath()!=null&&u.getPath().startsWith("/assets/academy/"))return false;
                if(request.isForMainFrame()&&request.hasGesture()&&"https".equals(u.getScheme())) openExternal(u);
                return true;
            }
        });
        // WebChromeClient is needed for local prompt/confirmation dialogs.
        web.setWebChromeClient(new android.webkit.WebChromeClient());
        web.loadUrl(HOME);
    }
    private void openExternal(Uri u){try{new CustomTabsIntent.Builder().setShowTitle(true).build().launchUrl(this,u);}catch(ActivityNotFoundException ex){try{startActivity(new Intent(Intent.ACTION_VIEW,u));}catch(ActivityNotFoundException e){Toast.makeText(this,"No browser installed.",Toast.LENGTH_LONG).show();}}}
    public class ExportBridge {
        @JavascriptInterface public void exportMarkdown(String text){if(text==null||text.length()>2_000_000)return;runOnUiThread(()->{pendingExport=text;Intent i=new Intent(Intent.ACTION_CREATE_DOCUMENT);i.addCategory(Intent.CATEGORY_OPENABLE);i.setType("text/markdown");i.putExtra(Intent.EXTRA_TITLE,"four-seasons-field-notes.md");try{startActivityForResult(i,EXPORT);}catch(ActivityNotFoundException e){pendingExport=null;Toast.makeText(AcademyActivity.this,"No document provider available.",Toast.LENGTH_LONG).show();}});}
        @JavascriptInterface public void openLegacy(){runOnUiThread(()->startActivity(new Intent(AcademyActivity.this,MainActivity.class)));}
    }
    @Override protected void onActivityResult(int requestCode,int resultCode,Intent data){super.onActivityResult(requestCode,resultCode,data);if(requestCode==EXPORT){String note=pendingExport;pendingExport=null;if(resultCode==RESULT_OK&&data!=null&&data.getData()!=null&&note!=null){try(OutputStream os=getContentResolver().openOutputStream(data.getData())){if(os==null)throw new java.io.IOException("No output");os.write(note.getBytes(StandardCharsets.UTF_8));Toast.makeText(this,"Field notes exported.",Toast.LENGTH_SHORT).show();}catch(Exception e){Toast.makeText(this,"Export failed.",Toast.LENGTH_LONG).show();}}}}
    @Override protected void onDestroy(){if(web!=null){web.removeJavascriptInterface("AndroidKit");web.destroy();}super.onDestroy();}
}

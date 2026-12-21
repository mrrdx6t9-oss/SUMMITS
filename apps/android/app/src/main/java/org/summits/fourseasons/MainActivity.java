package org.summits.fourseasons;

import android.app.Activity;
import android.content.ActivityNotFoundException;
import android.content.Intent;
import android.graphics.Color;
import android.graphics.Typeface;
import android.graphics.drawable.GradientDrawable;
import android.net.Uri;
import android.os.Bundle;
import android.view.View;
import android.view.WindowInsets;
import android.widget.*;
import androidx.browser.customtabs.CustomTabsIntent;
import java.text.SimpleDateFormat;
import java.util.Date;
import java.util.Locale;

public class MainActivity extends Activity {
    private static final String WORKSPACE = "https://summits-git-feat-premium-gateway-mrrdx6t9-7877.vercel.app/?workspace=learning";
    private static final int BG=Color.rgb(16,39,44), PANEL=Color.rgb(25,55,59), INK=Color.rgb(243,238,226), MUTED=Color.rgb(180,201,195), GREEN=Color.rgb(181,217,156);
    private LinearLayout root;
    private EditText topic, notes;
    private TextView saved, message;
    private android.content.SharedPreferences prefs;
    @Override public void onCreate(Bundle state) {
        super.onCreate(state);
        prefs=getSharedPreferences("offline-journal",MODE_PRIVATE);
        getWindow().setStatusBarColor(BG);getWindow().setNavigationBarColor(BG);
        ScrollView scroll=new ScrollView(this);scroll.setFillViewport(true);scroll.setBackgroundColor(BG);
        root=new LinearLayout(this);root.setOrientation(LinearLayout.VERTICAL);root.setPadding(dp(24),dp(24),dp(24),dp(24));scroll.addView(root);
        if(android.os.Build.VERSION.SDK_INT>=23)scroll.setOnApplyWindowInsetsListener((v,insets)->{root.setPadding(dp(24)+insets.getSystemWindowInsetLeft(),dp(24)+insets.getSystemWindowInsetTop(),dp(24)+insets.getSystemWindowInsetRight(),dp(24)+insets.getSystemWindowInsetBottom());return insets;});
        ImageView mark=new ImageView(this);mark.setImageResource(org.summits.fourseasons.R.drawable.ic_expedition);root.addView(mark,new LinearLayout.LayoutParams(dp(100),dp(100)));
        label("SUMMITS  /  FIELD KIT",12,GREEN,false);label("Four Seasons",38,INK,true);label("Every ascent starts here.",19,MUTED,false);
        button("Open my expedition  ↗",true,v->openWorkspace());
        label("Preview · Use your existing SUMMITS membership in the browser. No credentials are stored in this app.",14,MUTED,false);
        label("Offline field journal",25,INK,true);label("Save practice notes on this device. Local drafts do not count as assessed mastery or sync automatically.",14,MUTED,false);
        topic=edit("Today's topic",1);notes=edit("Explain what you learned…",5);
        topic.setText(prefs.getString("topic",""));notes.setText(prefs.getString("notes",""));
        button("Save field record",true,v->save());
        message=label("",14,GREEN,false);
        saved=label(prefs.getString("records","No records yet."),15,INK,false);
        button("Export / share Markdown",false,v->share());
        button("Clear saved records",false,v->new android.app.AlertDialog.Builder(this).setTitle("Delete all local records?").setMessage("Export a copy first. This cannot be undone.").setNegativeButton("Cancel",null).setPositiveButton("Delete",(d,w)->{prefs.edit().remove("records").apply();saved.setText("No records yet.");}).show());
        setContentView(scroll);
    }
    private int dp(int n){return Math.round(n*getResources().getDisplayMetrics().density);}
    private GradientDrawable bg(int color){GradientDrawable g=new GradientDrawable();g.setColor(color);g.setCornerRadius(dp(12));return g;}
    private TextView label(String value,int size,int color,boolean bold){TextView t=new TextView(this);t.setText(value);t.setTextColor(color);t.setTextSize(size);if(bold)t.setTypeface(Typeface.create("serif",Typeface.BOLD));t.setPadding(0,dp(8),0,dp(8));root.addView(t);return t;}
    private void button(String title,boolean primary,View.OnClickListener action){Button b=new Button(this);b.setAllCaps(false);b.setText(title);b.setTextColor(primary?BG:INK);b.setBackground(bg(primary?GREEN:PANEL));b.setMinHeight(dp(48));b.setOnClickListener(action);LinearLayout.LayoutParams lp=new LinearLayout.LayoutParams(-1,-2);lp.setMargins(0,dp(10),0,dp(10));root.addView(b,lp);}
    private EditText edit(String hint,int lines){EditText e=new EditText(this);e.setTextColor(INK);e.setHintTextColor(MUTED);e.setHint(hint);e.setBackground(bg(PANEL));e.setPadding(dp(12),dp(12),dp(12),dp(12));e.setMinLines(lines);e.setGravity(android.view.Gravity.TOP);e.setInputType(android.text.InputType.TYPE_CLASS_TEXT|(lines>1?android.text.InputType.TYPE_TEXT_FLAG_MULTI_LINE:0));e.setFilters(new android.text.InputFilter[]{new android.text.InputFilter.LengthFilter(lines>1?16000:160)});LinearLayout.LayoutParams lp=new LinearLayout.LayoutParams(-1,-2);lp.setMargins(0,dp(6),0,dp(6));root.addView(e,lp);return e;}
    private void save(){String title=topic.getText().toString().trim();if(title.isEmpty()){message.setText("Enter a topic first.");return;}String rec="## "+title+"\n"+new SimpleDateFormat("yyyy-MM-dd HH:mm",Locale.ROOT).format(new Date())+"\n\n"+notes.getText()+"\n\n---\n\n";String old=prefs.getString("records","");if(old.length()+rec.length()>500000){message.setText("Journal full. Export your notes before clearing records.");return;}boolean ok=prefs.edit().putString("records",rec+old).remove("topic").remove("notes").commit();if(ok){saved.setText(rec+old);topic.setText("");notes.setText("");message.setText("Saved on this device.");}else message.setText("Unable to save.");}
    private void share(){Intent send=new Intent(Intent.ACTION_SEND);send.setType("text/markdown");send.putExtra(Intent.EXTRA_TEXT,prefs.getString("records","No field records yet."));startActivity(Intent.createChooser(send,"Export field notes"));}
    @Override protected void onPause(){super.onPause();if(topic!=null)prefs.edit().putString("topic",topic.getText().toString()).putString("notes",notes.getText().toString()).apply();}
    private void openWorkspace(){Uri url=Uri.parse(WORKSPACE);try{new CustomTabsIntent.Builder().setShowTitle(true).build().launchUrl(this,url);}catch(ActivityNotFoundException e){try{startActivity(new Intent(Intent.ACTION_VIEW,url));}catch(ActivityNotFoundException ex){message.setText("Install a supported browser to open the expedition.");}}}
}

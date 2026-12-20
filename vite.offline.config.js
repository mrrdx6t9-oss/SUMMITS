export default {
 base:"./",publicDir:false,define:{"process.env.NODE_ENV": JSON.stringify("production")},
 build:{outDir:"offline-dist",emptyOutDir:true,lib:{entry:"src/offline-main.jsx",name:"SummitsLearning",formats:["iife"],fileName:()=>"library.js",cssFileName:"library"},rollupOptions:{output:{inlineDynamicImports:true}}}
};

import {build} from "vite";
import {readFile,writeFile,mkdir} from "node:fs/promises";

// Single-file edition for players without access to the private preview.
const bundle = await build({
  configFile:false,publicDir:false,
  build:{
    write:false,modulePreload:false,cssCodeSplit:false,assetsInlineLimit:100000,
    rollupOptions:{input:"src/main.ts",output:{format:"es",codeSplitting:false}}
  }
});
const output=(Array.isArray(bundle)?bundle[0]:bundle).output;
const script=output.find(a=>a.type==="chunk").code.replaceAll(/<\/script/gi,"<\\/script");
const css=output.find(a=>a.fileName.endsWith(".css")).source;
const html=(await readFile("index.html","utf8"))
  .replace("</head>",()=>"<style>"+css+"</style></head>")
  .replace(/<script type="module".*?<\/script>/,()=>"<script type=module>"+script+"</script>");
await mkdir("dist",{recursive:true});
await writeFile("dist/Manila-Rush.html",html);

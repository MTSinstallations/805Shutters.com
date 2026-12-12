const sharp = require("sharp");
const path = require("node:path");
const output = path.resolve(__dirname, "../../../public/images/contract-illustrations/controls-v1");
async function exportSheet(sheet, names, columns = 3) {
  const file = path.join(__dirname, sheet + ".png");
  const {width, height} = await sharp(file).metadata();
  const w = Math.floor(width / columns), h = Math.floor(height / Math.ceil(names.length / columns));
  for (const [i, name] of names.entries()) {
    if (!name) continue;
    const crop = await sharp(file).extract({left:i%columns*w,top:Math.floor(i/columns)*h,width:w,height:h}).toBuffer();
    const sketch = sharp(crop);
    if (sheet === "parts") sketch.trim({background:"#ffffff",threshold:30});
    const result = await sketch.webp({quality:93}).toFile(path.join(output, name+".webp"));
    console.log(name, result.width, result.height);
  }
}
exportSheet("bases", ["vertical","vertical-left","vertical-split",null,"woven-tdbu","zebra"]);
exportSheet("parts", ["wand","motor-wand","beaded-chain"]);
exportSheet("stack", ["drape-left","drape-split","drape-center","cell-split","cell-left","roman-tdbu"]);
exportSheet("guided", ["guided","guided-dual","guided-frame","guided-dual-frame","guided-sloped","top-down"]);
exportSheet("panels", ["panels-2","panels-3","panels-4","panels-5","roller-reverse","motor-track"]);

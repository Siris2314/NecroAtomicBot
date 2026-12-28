// Picture classification with nsfwjs. The model ships with the package and is loaded on first use,
// so servers that never enable the filter do not pay for it.
const { createCanvas, loadImage } = require("./canvas");

const LIMITS = { Hentai: 50, Porn: 50, Sexy: 80 };
let loading;

async function loadModel() {
  const tf = require("@tensorflow/tfjs");
  tf.enableProdMode();
  await tf.ready();
  const model = await require("nsfwjs").load("MobileNetV2");
  return { tf, model };
}

async function classify(url) {
  loading ??= loadModel().catch((error) => {
    loading = undefined;
    throw error;
  });
  const { tf, model } = await loading;
  const image = await loadImage(url);
  const canvas = createCanvas(224, 224);
  const ctx = canvas.getContext("2d");
  ctx.fillStyle = "#ffffff";
  ctx.fillRect(0, 0, 224, 224);
  ctx.drawImage(image, 0, 0, 224, 224);
  const { data } = ctx.getImageData(0, 0, 224, 224);
  const pixels = new Int32Array(224 * 224 * 3);
  for (let from = 0, to = 0; from < data.length; from += 4) {
    pixels[to++] = data[from];
    pixels[to++] = data[from + 1];
    pixels[to++] = data[from + 2];
  }
  const tensor = tf.tensor3d(pixels, [224, 224, 3], "int32");
  try {
    return await model.classify(tensor);
  } finally {
    tensor.dispose();
  }
}

const isNSFW = async (url) =>
  (await classify(url)).some(({ className, probability }) => probability * 100 > (LIMITS[className] ?? 101));

module.exports = { classify, isNSFW };

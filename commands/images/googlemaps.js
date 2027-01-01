const { EmbedBuilder } = require("discord.js");
const { createCanvas, font, loadImage, toPNG } = require("../../classes/canvas");
const { getBuffer, getJSON } = require("../../classes/http");
const { truncate } = require("../../classes/util");

const TILE = 256;
const WIDTH = 900;
const HEIGHT = 500;
// OpenStreetMap asks programs to say what they are.
const headers = { "User-Agent": "discord-map-command/1.0" };

/** How far to zoom in, so that the whole place is on the map. */
function zoomFor([south, north, west, east]) {
  const height = (north - south) * 1.8;
  const width = east - west;
  // Far away islands, or land on both sides of the date line, stretch a country around the whole world.
  if (width > 180) return height > 100 ? 4 : Math.max(3, fit(height));
  return Math.max(2, Math.min(17, fit(Math.max(height, width, 0.001))));
}
const fit = (degrees) => Math.floor(Math.log2(360 / degrees)) + 1;

/** Puts the map tiles around a place together and marks the place. */
async function drawMap(latitude, longitude, zoom) {
  const size = TILE * 2 ** zoom;
  const radians = (latitude * Math.PI) / 180;
  const left = ((longitude + 180) / 360) * size - WIDTH / 2;
  const top = ((1 - Math.asinh(Math.tan(radians)) / Math.PI) / 2) * size - HEIGHT / 2;

  const canvas = createCanvas(WIDTH, HEIGHT);
  const ctx = canvas.getContext("2d");
  const tiles = [];
  for (let x = Math.floor(left / TILE); x * TILE < left + WIDTH; x++) {
    for (let y = Math.max(0, Math.floor(top / TILE)); y * TILE < top + HEIGHT && y < 2 ** zoom; y++) tiles.push([x, y]);
  }
  await Promise.all(
    tiles.map(async ([x, y]) => {
      const column = ((x % 2 ** zoom) + 2 ** zoom) % 2 ** zoom;
      const image = await loadImage(await getBuffer(`https://tile.openstreetmap.org/${zoom}/${column}/${y}.png`, { headers }));
      ctx.drawImage(image, Math.round(x * TILE - left), Math.round(y * TILE - top));
    })
  );

  ctx.translate(WIDTH / 2, HEIGHT / 2);
  ctx.fillStyle = "#ea4335";
  ctx.strokeStyle = "#ffffff";
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(0, -32, 16, Math.PI * 0.85, Math.PI * 0.15);
  ctx.lineTo(0, 0);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.resetTransform();

  ctx.fillStyle = "rgba(255, 255, 255, 0.8)";
  ctx.fillRect(WIDTH - 235, HEIGHT - 24, 235, 24);
  ctx.fillStyle = "#333333";
  ctx.font = font(14);
  ctx.fillText("© OpenStreetMap contributors", WIDTH - 225, HEIGHT - 7);
  return toPNG(canvas);
}

module.exports = {
  name: "googlemaps",
  description: "Returns map of a location provided",
  usage: "<location>",
  async execute(message, args) {
    const q = args.join(" ");
    if (!q) return message.channel.send("Provide a valid location");
    await message.channel.sendTyping();
    const [place] = await getJSON("https://nominatim.openstreetmap.org/search", { query: { q, format: "jsonv2", limit: 1 }, headers });
    if (!place) return message.channel.send("I could not find that place");
    const zoom = zoomFor(place.boundingbox.map(Number));
    return message.channel.send({
      embeds: [
        new EmbedBuilder()
          .setTitle(truncate(place.display_name, 256))
          .setURL(`https://www.google.com/maps/search/?${new URLSearchParams({ api: "1", query: q })}`)
          .setImage("attachment://map.png"),
      ],
      files: [{ attachment: await drawMap(Number(place.lat), Number(place.lon), zoom), name: "map.png" }],
    });
  },
};

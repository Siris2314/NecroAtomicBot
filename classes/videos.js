const { EmbedBuilder } = require("discord.js");
const { info } = require("./music/ytdlp");
const { formatSeconds, truncate } = require("./util");

const day = (date) => (date ? `${date.slice(0, 4)}-${date.slice(4, 6)}-${date.slice(6)}` : "Unknown");

/** The first YouTube result for a search, or null. */
async function videoEmbed(query) {
  const { entries } = await info(`ytsearch1:${query}`, ["--flat-playlist"]);
  const [found] = entries ?? [];
  if (!found) return null;
  const url = `https://www.youtube.com/watch?v=${found.id}`;
  // The search result lacks the upload date. When YouTube refuses the details, the rest is still shown.
  const video = { ...found, ...(await info(url, ["--no-playlist"]).catch(() => ({}))) };
  const embed = new EmbedBuilder()
    .setTitle(truncate(video.title, 256))
    .setURL(url)
    .setImage(`https://i.ytimg.com/vi/${found.id}/hqdefault.jpg`)
    .setColor("Red")
    .setDescription(truncate(video.description, 500) || "No Description")
    .addFields(
      { name: "Length", value: video.duration ? formatSeconds(video.duration) : "Unknown", inline: true },
      { name: "Uploaded", value: day(video.upload_date), inline: true },
      { name: "Views", value: (video.view_count ?? 0).toLocaleString("en-US"), inline: true }
    )
    .setTimestamp();
  if (video.channel) embed.setAuthor({ name: truncate(video.channel, 256), url: video.channel_url ?? undefined });
  return embed;
}

module.exports = { videoEmbed };

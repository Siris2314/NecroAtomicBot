const { EmbedBuilder } = require("discord.js");
const { getJSON, getPublicFile } = require("../../classes/http");
const { truncate } = require("../../classes/util");

const number = (value) => (value ?? 0).toLocaleString("en-US");

/** A picture as a file, because Instagram does not let Discord show its links. */
const picture = async (url, name) => {
  if (!url) return null;
  try {
    return { attachment: await getPublicFile(url, { timeout: 10_000, maxSize: 4 * 1024 * 1024 }), name };
  } catch (error) {
    console.error("instagram picture:", error.message);
    return null;
  }
};

module.exports = {
  name: "instagram",
  description: "Returns Instagram Profile",
  usage: "<username>",
  async execute(message, args) {
    const username = args[0]?.replace(/^@/, "");
    if (!/^[\w.]{1,30}$/.test(username ?? "")) return message.channel.send("Please Enter a username to find");
    // Instagram itself refuses bots, so the profile comes from SerpApi.
    if (!process.env.serpapi) return message.channel.send("This command needs a free key from https://serpapi.com in the `serpapi` setting.");
    const url = `https://www.instagram.com/${username}/`;
    await message.channel.sendTyping();
    let data;
    try {
      data = await getJSON("https://serpapi.com/search.json", { query: { engine: "instagram_profile", profile_id: username, api_key: process.env.serpapi } });
      if (data.error && !/not found/i.test(data.error)) throw new Error(data.error);
    } catch (error) {
      // Also happens when the searches of this month are used up.
      console.error("instagram:", error.message);
      return message.channel.send(`I cannot look up profiles right now. Here is the link: ${url}`);
    }
    const user = data.profile_results;
    if (!user) return message.channel.send("I could not find that Instagram profile");

    const [post] = user.posts ?? [];
    const [avatar, latest] = await Promise.all([picture(user.profile_pic_url, "avatar.jpg"), picture(post?.display_url, "post.jpg")]);
    const embed = new EmbedBuilder()
      .setTitle(truncate(`${user.full_name || username} (@${username})${user.is_verified ? " ✔️" : ""}${user.is_private ? " 🔒" : ""}`, 256))
      .setURL(url)
      .setDescription(truncate(user.biography, 2000) || null)
      .setColor("#E1306C")
      .addFields(
        { name: "Followers", value: number(user.followers), inline: true },
        { name: "Following", value: number(user.following), inline: true }
      )
      .setThumbnail(avatar ? "attachment://avatar.jpg" : null)
      .setImage(latest ? "attachment://post.jpg" : null)
      .setFooter({ text: message.author.tag, iconURL: message.author.displayAvatarURL() })
      .setTimestamp();
    if (post) {
      const link = `https://www.instagram.com/p/${post.shortcode}/`;
      embed.addFields({ name: "Latest post", value: `${truncate(post.media_captions?.[0], 300)}\n[Open the post](${link})`.trim() });
    }
    return message.channel.send({ embeds: [embed], files: [avatar, latest].filter(Boolean) });
  },
};

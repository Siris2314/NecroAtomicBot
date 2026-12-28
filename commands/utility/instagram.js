const { EmbedBuilder } = require("discord.js");
const { getJSON } = require("../../classes/http");
const paginate = require("../../classes/paginator");
const { truncate } = require("../../classes/util");

const number = (value) => (value ?? 0).toLocaleString("en-US");

module.exports = {
  name: "instagram",
  description: "Returns Instagram Profile",
  usage: "<username>",
  async execute(message, args) {
    const username = args[0]?.replace(/^@/, "");
    if (!/^[\w.]{1,30}$/.test(username ?? "")) return message.channel.send("Please Enter a username to find");
    const url = `https://www.instagram.com/${username}/`;
    const session = process.env.instaID;
    let user;
    try {
      const { data } = await getJSON("https://www.instagram.com/api/v1/users/web_profile_info/", {
        query: { username },
        headers: { "X-IG-App-ID": "936619743392459", ...(session ? { Cookie: `sessionid=${session}` } : {}) },
      });
      user = data.user;
    } catch (error) {
      // Instagram only answers requests with a login since 2026.
      console.error("instagram:", error.message);
      return message.channel.send(`Instagram does not show profile details to bots any more. Here is the profile: ${url}`);
    }
    if (!user) return message.channel.send("Couldnt look into user");

    const heading = truncate(`${user.full_name || username} (@${username}) ${user.is_verified ? "✔️" : ""}${user.is_private ? "🔒" : ""}`, 256);
    const base = () =>
      new EmbedBuilder()
        .setTitle("**Instagram**")
        .setURL(url)
        .setColor("Random")
        .setTimestamp()
        .setFooter({ text: message.author.tag, iconURL: message.author.displayAvatarURL() });
    const media = user.edge_owner_to_timeline_media;
    const pages = [
      base()
        .setThumbnail(user.profile_pic_url_hd)
        .addFields(
          { name: heading, value: truncate(`${user.biography} ${url}`, 1024) },
          { name: "TotalPosts", value: number(media?.count), inline: true },
          { name: "Followers", value: number(user.edge_followed_by?.count), inline: true },
          { name: "Followings", value: number(user.edge_follow?.count), inline: true }
        ),
    ];
    const post = media?.edges?.[0]?.node;
    if (post) {
      pages.push(
        base()
          .setImage(post.thumbnail_src)
          .addFields(
            { name: heading, value: `https://www.instagram.com/p/${post.shortcode}` },
            { name: "Stats", value: `❤️ : \`${number(post.edge_liked_by?.count)}\` 📋: \`${number(post.edge_media_to_comment?.count)}\`` }
          )
      );
    }
    return paginate(message, pages);
  },
};

const { EmbedBuilder } = require("discord.js");
const { getJSON, HttpError } = require("../../classes/http");
const { truncate } = require("../../classes/util");

const number = (value) => (value ?? 0).toLocaleString("en-US");

module.exports = {
  name: "twitter",
  description: "returns twitter profile",
  usage: "<username>",
  async execute(message, args) {
    const username = args[0]?.replace(/^@/, "");
    if (!/^\w{1,15}$/.test(username ?? "")) return message.channel.send("Please provide a username");
    let user;
    try {
      ({ user } = await getJSON(`https://api.fxtwitter.com/${username}`));
    } catch (error) {
      if (error instanceof HttpError && error.status === 404) return message.channel.send("This user does not exist");
      throw error;
    }
    return message.channel.send({
      embeds: [
        new EmbedBuilder()
          .setAuthor({ name: truncate(`${user.name} (@${user.screen_name})`, 256), url: `https://x.com/${user.screen_name}` })
          .setDescription(truncate(user.description, 4096) || null)
          .addFields(
            {
              name: "Counts",
              value: `- **Followers:** ${number(user.followers)}\n- **Following:** ${number(user.following)}\n- **Tweets:** ${number(user.tweets)}`,
              inline: true,
            },
            { name: "Created Since:", value: user.joined ? `<t:${Math.floor(new Date(user.joined).getTime() / 1000)}:D>` : "Unknown", inline: true }
          )
          .setThumbnail(user.avatar_url?.replace("_normal", "") ?? null)
          .setImage(user.banner_url || null)
          .setFooter({ text: `Twitter User ID: ${user.id}` }),
      ],
    });
  },
};

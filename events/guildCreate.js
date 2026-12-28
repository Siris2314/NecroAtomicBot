const { Events } = require("discord.js");
const { asset } = require("../classes/canvas");

module.exports = {
  name: Events.GuildCreate,
  async execute(client, guild) {
    const owner = await client.users.fetch(guild.ownerId);
    const prefix = process.env.prefix || "!necro";
    await owner
      .send({
        content: `\`\`\`Greetings ${owner.username}, thank you for inviting me to your server, I am NecroAtomicBot a multiple purpose bot built to serve all your Discord needs.\nMy default prefix is ${prefix} to change it simply use ${prefix} prefix <custom prefix> to change it. Thanks again for inviting me. ALSO IMPORTANT PLEASE GIVE ME ADMIN PERMS TO USE ALL MY FUNCTIONALITIES \`\`\``,
        files: [{ attachment: asset("bot_long_banner.png"), name: "banner.png" }],
      })
      .catch(() => console.log(`Cannot send the welcome message to the owner of ${guild.name}, their DMs are closed`));
  },
};

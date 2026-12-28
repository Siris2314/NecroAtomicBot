const { ApplicationCommandOptionType } = require("discord.js");
const { getBuffer } = require("../../classes/http");

const MAX_SIZE = 9 * 1024 * 1024;

module.exports = {
    name: 'transcript',
    description: 'Get transcripts from a channel',
    permission:"Administrator",
    options: [

        {
            name:'channel',
            description:'Select the channel you want to get transcripts from',
            type:ApplicationCommandOptionType.Channel,
            required:true
        }


    ],
  run: async (client, interaction) => {
    const channel = interaction.options.getChannel("channel");
    if (!channel.isTextBased()) return interaction.followUp("You can only get transcripts from text channels!");
    if (!channel.permissionsFor(interaction.member).has(["ViewChannel", "ReadMessageHistory"])) {
      return interaction.followUp("You cannot read that channel yourself");
    }
    const messages = [...(await channel.messages.fetch({ limit: 100 })).values()].reverse();
    const lines = messages.map((message) => {
      const embeds = message.embeds.map((embed) => JSON.stringify(embed)).join(" ");
      const files = message.attachments.map((file) => file.url).join(" ");
      return `[${message.createdAt.toISOString()}] ${message.author.tag} (${message.author.id}): ${[message.content, embeds, files].filter(Boolean).join(" ")}`;
    });

    // The pictures themselves, as far as they fit into one message.
    const files = [{ attachment: Buffer.from(lines.join("\n")), name: `transcript-${channel.name}.txt` }];
    let size = files[0].attachment.length;
    let left = 0;
    for (const attachment of messages.flatMap((message) => [...message.attachments.values()])) {
      if (files.length === 10 || size + attachment.size > MAX_SIZE) {
        left++;
        continue;
      }
      try {
        files.push({ attachment: await getBuffer(attachment.url), name: attachment.name });
        size += attachment.size;
      } catch {
        left++;
      }
    }
    await interaction.followUp({
      content: `Transcript of the last ${messages.length} messages in ${channel}${left ? `. ${left} more files are only linked in the text.` : ""}`,
      files,
    });
  },
};

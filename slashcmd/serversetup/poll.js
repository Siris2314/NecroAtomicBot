const { EmbedBuilder, ActionRowBuilder, ButtonBuilder, ApplicationCommandOptionType, ButtonStyle } = require("discord.js");
const Polls = require("../../schemas/poll");
const { chunk } = require("../../classes/util");

const EMOJIS = ["1️⃣", "2️⃣", "3️⃣", "4️⃣", "5️⃣", "6️⃣", "7️⃣", "8️⃣", "9️⃣", "🔟"];

module.exports = {
  name: "poll",
  description: "Creates a poll with many options",
  options: [
    { name: "title", description: "The title of poll", type: ApplicationCommandOptionType.String, required: true, maxLength: 250 },
    ...EMOJIS.map((_, index) => ({
      name: `choice${index + 1}`,
      description: "A choice",
      type: ApplicationCommandOptionType.String,
      required: index < 2,
      maxLength: 250,
    })),
  ],
  run: async (client, interaction) => {
    const choices = EMOJIS.map((emoji, index) => ({
      emoji, number: index + 1, text: interaction.options.getString(`choice${index + 1}`),
    })).filter((choice) => choice.text);

    const embed = new EmbedBuilder()
      .setTitle(`**${interaction.options.getString("title")}**`)
      .setColor("#6F8FAF")
      .addFields(choices.map(({ emoji, text }) => ({ name: `${emoji} ${text}`, value: "\u200b" })))
      .setTimestamp();
    const buttons = choices.map(({ emoji, number }) =>
      new ButtonBuilder().setCustomId(`poll${number}`).setEmoji(emoji).setLabel("0").setStyle(ButtonStyle.Secondary)
    );
    const message = await interaction.followUp({
      content: `📊 ${interaction.user} started a poll`,
      embeds: [embed],
      components: chunk(buttons, 5).map((row) => new ActionRowBuilder().addComponents(row)),
    });
    await Polls.create({ messageId: message.id, users: [] });
  },
};

const { ApplicationCommandOptionType } = require("discord.js");
const Akinator = require("../../classes/akinatorclass");

const LANGUAGES = {
  English: "en", Arabic: "ar", Spanish: "es", French: "fr", Italian: "it", Japanese: "jp", Russian: "ru", Portuguese: "pt", Turkish: "tr", Chinese: "cn",
};

module.exports = {
  name: "akinator",
  description: "Akinator Game! 🧞",
  options: [
    {
      name: "language",
      description: "Select the language you prefer. (default: English)",
      type: ApplicationCommandOptionType.String,
      required: false,
      choices: Object.entries(LANGUAGES).map(([name, value]) => ({ name, value })),
    },
  ],
  run: async (client, interaction) => {
    const game = new Akinator(interaction.options.getString("language") ?? "en");
    try {
      await game.start();
    } catch (error) {
      console.error("akinator:", error.message);
      return interaction.followUp("Akinator does not answer right now. Please try again later.");
    }

    const message = await interaction.followUp({ embeds: [game.embed], components: game.buttons });
    while (true) {
      const press = await message
        .awaitMessageComponent({ filter: (i) => i.user.id === interaction.user.id, time: 60_000 })
        .catch(() => null);
      // The message or its channel may be gone by now.
      if (!press) return message.edit({ content: "Game timeout", embeds: [], components: [] }).catch(() => null);
      await press.deferUpdate();
      const [, choice] = press.customId.split(":");
      if (choice === "right") {
        return message.edit({ content: "Great, guessed right one more time! 🧞", embeds: [game.embed], components: [] });
      }
      try {
        await (choice === "wrong" ? game.reject() : game.answer(Number(choice)));
      } catch (error) {
        console.error("akinator:", error.message);
        return message.edit({ content: "Akinator stopped answering.", embeds: [], components: [] });
      }
      await message.edit({ embeds: [game.embed], components: game.buttons });
      if (game.gaveUp) return undefined;
    }
  },
};

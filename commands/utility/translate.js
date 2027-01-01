const { EmbedBuilder } = require("discord.js");
const { translate } = require("../../classes/lookup");
const { truncate } = require("../../classes/util");

const languages = new Intl.DisplayNames(["en"], { type: "language", fallback: "none" });
const block = (text) => `\`\`\`${truncate(text.replaceAll("`", "'"), 1000)}\`\`\``;

module.exports = {
  name: "translate",
  description: "Translate command",
  usage: "<language code, for example es> <text>",
  async execute(message, args) {
    const [language, ...words] = args;
    if (!/^[a-z]{2,3}(-[a-z]{2,4})?$/i.test(language ?? "") || !languages.of(language)) return message.channel.send("Please specify a language code first, for example `es`");
    if (!words.length) return message.channel.send("Please specify text to translate");
    const text = words.join(" ");
    const translated = await translate(text, language);
    return message.channel.send({
      embeds: [
        new EmbedBuilder()
          .setTitle(`${message.author.username}'s Translation`)
          .addFields(
            { name: "Original Text", value: block(text) },
            { name: "Language", value: block(`${translated.from} to ${language}`) },
            { name: "Translated Text", value: block(translated.text) }
          )
          .setColor("Random")
          .setTimestamp(),
      ],
    });
  },
};

const { ActionRowBuilder, ApplicationCommandOptionType, ButtonBuilder, ButtonStyle, EmbedBuilder, MessageFlags } = require("discord.js");
const { AkinatorClient, AkinatorError, Answers, Languages, Themes } = require("akinator-client");
const { truncate } = require("../../classes/util");

const TIMEOUT = 120_000; // for each question
const playing = new Set(); // users with a running game

const LANGUAGES = ["English", "Arabic", "Spanish", "French", "Italian", "Japanese", "Russian", "Portuguese", "Turkish", "Chinese"];
const ANSWERS = [
  [Answers.Yes, "Yes", "👍"],
  [Answers.No, "No", "👎"],
  [Answers.IDontKnow, "Don't Know", "❔"],
  [Answers.Probably, "Probably", "🤔"],
  [Answers.ProbablyNot, "Probably Not", "🙄"],
];

const button = (id, label, emoji, style) =>
  new ButtonBuilder().setCustomId(`akinator:${id}`).setLabel(label).setEmoji(emoji).setStyle(style);

function questionView(game) {
  // Other languages use Akinator's own translation of the answers.
  const label = (answer, english) => (game.language === Languages.English ? english : truncate(game.answers[answer] ?? english, 80));
  return {
    content: "",
    embeds: [
      new EmbedBuilder()
        .setColor("Random")
        .setTitle(truncate(`${game.step + 1}. ${game.question}`, 256))
        .setFooter({ text: `Progress: ${Math.round(game.progression)}% • You have 2 minutes to answer.` }),
    ],
    // A row holds five buttons at most.
    components: [
      new ActionRowBuilder().addComponents(
        ANSWERS.map(([answer, english, emoji]) => button(answer, label(answer, english), emoji, ButtonStyle.Primary))
      ),
      new ActionRowBuilder().addComponents(button("back", "Back", "↩️", ButtonStyle.Secondary).setDisabled(game.step === 0)),
    ],
  };
}

function guessView({ name, description, pictureUrl }) {
  return {
    content: "",
    embeds: [
      new EmbedBuilder()
        .setColor("Random")
        .setTitle("Is this your character?")
        .setDescription(truncate(`**${name}**\n${description ?? ""}`, 4096))
        .setImage(/^https?:/.test(pictureUrl) ? pictureUrl : null),
    ],
    components: [
      new ActionRowBuilder().addComponents(
        button("right", "Yes", "✅", ButtonStyle.Success),
        button("wrong", "No, keep asking", "❌", ButtonStyle.Danger)
      ),
    ],
  };
}

const endView = (content) => ({ content, embeds: [], components: [] });

function errorView(error) {
  console.error("akinator:", error);
  if (error instanceof AkinatorError && error.code === "ANTI_BOT_CHALLENGE") {
    return endView("🧞 Akinator is checking for robots and did not let me in. Please try `/akinator` again in a few minutes!");
  }
  return endView("Akinator does not answer right now. Please try again later.");
}

/** Sends the player's choice to Akinator and returns what to show next. */
async function play(game, choice) {
  if (choice === "back") await game.back();
  else if (choice === "wrong") await game.continue();
  else await game.answer(Number(choice));

  if (game.ko) return endView("You win! I do not know your character.");
  return game.won ? guessView(game.winResult) : questionView(game);
}

async function run(client, interaction) {
  const { user } = interaction;
  if (playing.has(user.id)) return interaction.followUp("You already have a game of Akinator running. Finish it first!");
  playing.add(user.id);

  try {
    const language = interaction.options.getString("language") ?? Languages.English;
    const game = new AkinatorClient({ language, theme: Themes.Character, childMode: true });
    let view = await game.start().then(() => questionView(game)).catch(errorView);
    let message = await interaction.editReply(view);
    // Each press brings a fresh token, so a long game can go on after the first one expires.
    let latest = interaction;

    const filter = (press) => {
      if (press.user.id === user.id) return true;
      press.reply({ content: "This is not your game. Start your own with `/akinator`.", flags: MessageFlags.Ephemeral }).catch(() => {});
      return false;
    };

    while (view.components.length) {
      const press = await message.awaitMessageComponent({ filter, time: TIMEOUT }).catch(() => null);
      if (!press) {
        // The message or its channel may be gone by now.
        return await latest.editReply(endView("Game timeout. Start a new one with `/akinator`.")).catch(() => null);
      }
      await press.deferUpdate();
      latest = press;

      const choice = press.customId.split(":")[1];
      if (choice === "right") {
        // Only tells Akinator that it was right, so the game is over either way.
        await game.submitWin().catch((error) => console.error("akinator:", error));
        return await press.editReply({ content: "Great, guessed right one more time! 🧞", components: [] });
      }
      view = await play(game, choice).catch(errorView);
      message = await press.editReply(view);
    }
    return undefined;
  } finally {
    playing.delete(user.id);
  }
}

module.exports = {
  name: "akinator",
  description: "Akinator Game! 🧞",
  options: [
    {
      name: "language",
      description: "Select the language you prefer. (default: English)",
      type: ApplicationCommandOptionType.String,
      required: false,
      choices: LANGUAGES.map((name) => ({ name, value: Languages[name] })),
    },
  ],
  run,
};

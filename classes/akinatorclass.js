// Plays Akinator through its website, which is the only interface there is.
const { ActionRowBuilder, ButtonBuilder, ButtonStyle, EmbedBuilder } = require("discord.js");
const { getJSON, getText } = require("./http");
const { decode } = require("./lookup");
const { truncate } = require("./util");

const EMOJIS = ["👍", "👎", "❔", "🤔", "🙄"];
const ANSWER_IDS = ["a_yes", "a_no", "a_dont_know", "a_probably", "a_probaly_not"]; // the typo is theirs
const MAX_STEPS = 79;

class Akinator {
  constructor(region = "en") {
    this.url = `https://${region}.akinator.com`;
    this.step = 0;
    this.progress = "0.00000";
    this.question = "";
    this.answers = [];
    this.guess = null;
    this.rejected = "";
    this.gaveUp = false;
  }

  get ended() { return Boolean(this.guess) || this.gaveUp; }

  form(values = {}) {
    return new URLSearchParams({ step: String(this.step), progression: this.progress, sid: "1", cm: "false", ...this.keys, ...values });
  }

  async start() {
    const page = await getText(`${this.url}/game`, { method: "POST", body: new URLSearchParams({ sid: "1", cm: "false" }) });
    const find = (pattern) => {
      const match = page.match(pattern)?.[1];
      if (!match) throw new Error("Akinator changed its website");
      return match;
    };
    this.question = decode(find(/id="question-label">([\s\S]+?)<\/p>/));
    this.keys = { session: find(/session: '(.+?)'/), signature: find(/signature: '(.+?)'/) };
    this.answers = ANSWER_IDS.map((id) => decode(find(new RegExp(`id="${id}"[^>]*>([\\s\\S]+?)</a>`))));
  }

  read(result) {
    if (result.id_base_proposition) {
      this.guess = {
        name: decode(result.name_proposition), description: decode(result.description_proposition ?? ""), image: result.photo,
      };
      this.guessId = result.id_base_proposition;
      return;
    }
    if (!result.question) {
      this.gaveUp = true; // no more questions
      return;
    }
    this.step = Number(result.step);
    this.progress = String(result.progression);
    this.question = decode(result.question);
  }

  async answer(index) {
    if (this.step >= MAX_STEPS) {
      this.gaveUp = true;
      return;
    }
    const body = this.form({ answer: String(index), step_last_proposition: this.rejected });
    this.read(await getJSON(`${this.url}/answer`, { method: "POST", body }));
  }

  /** The guess was wrong: go on with more questions. */
  async reject() {
    this.rejected = String(this.step);
    this.guess = null;
    this.read(await getJSON(`${this.url}/exclude`, { method: "POST", body: this.form({ forward_answer: "1" }) }));
  }

  get embed() {
    const embed = new EmbedBuilder().setColor("Random");
    if (this.gaveUp) return embed.setTitle("You win! I do not know your character.");
    if (!this.guess) {
      return embed.setTitle(truncate(`${this.step + 1}. ${this.question}`, 256)).setFooter({ text: "You have 60 seconds to answer." });
    }
    return embed
      .setTitle("Is this your character?")
      .setDescription(`**${this.guess.name}**\n${this.guess.description}`)
      .setImage(/^https?:/.test(this.guess.image) ? this.guess.image : null);
  }

  get buttons() {
    if (this.gaveUp) return [];
    const row = new ActionRowBuilder();
    if (this.guess) {
      return [
        row.addComponents(
          new ButtonBuilder().setCustomId("akinator:right").setLabel("Yes").setEmoji("✅").setStyle(ButtonStyle.Success),
          new ButtonBuilder().setCustomId("akinator:wrong").setLabel("No, keep asking").setEmoji("❌").setStyle(ButtonStyle.Danger)
        ),
      ];
    }
    return [
      row.addComponents(
        this.answers.map((answer, i) =>
          new ButtonBuilder().setCustomId(`akinator:${i}`).setLabel(truncate(answer, 80)).setEmoji(EMOJIS[i]).setStyle(ButtonStyle.Primary)
        )
      ),
    ];
  }
}

module.exports = Akinator;
